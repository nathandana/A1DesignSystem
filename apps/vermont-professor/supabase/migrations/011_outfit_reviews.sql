begin;

alter table public.vp_outfits add column wear_review jsonb,
  add column verified_from uuid,
  add foreign key (owner_id, verified_from) references public.vp_outfits(owner_id, id) on delete cascade;
create index vp_reviewed_outfits on public.vp_outfits(owner_id, day desc) where wear_review is not null;

-- Resolve a logged variant back to its suggestion. An existing wear snapshot
-- keeps the original garment names even if the catalog has since changed.
create function public.vp_review_suggestions(p_day date, p_outfit uuid default null)
returns table(id uuid,day date,occasion text,suggested jsonb,review jsonb,feedback text)
language sql stable security invoker set search_path='' as $$
  select o.id,o.day,o.occasion,coalesce(o.wear_review->'suggested',w.pieces,(
    select jsonb_agg(jsonb_build_object('id',g.id,'name',g.name,'category',p.category)
      order by p.position nulls last,p.category,g.name,g.id)
    from public.vp_outfit_pieces p join public.vp_garments g on g.owner_id=p.owner_id and g.id=p.garment_id
    where p.owner_id=o.owner_id and p.outfit_id=o.id), '[]'::jsonb),o.wear_review,w.feedback
  from public.vp_outfits o left join public.vp_wears w on w.owner_id=o.owner_id and w.outfit_id=o.id
  where o.owner_id=(select auth.uid()) and o.verified_from is null and
    ((p_outfit is null and o.day=p_day) or o.id=(
      select coalesce(v.verified_from,v.id) from public.vp_outfits v where v.owner_id=o.owner_id and v.id=p_outfit))
  order by o.created_at desc,o.id desc;
$$;

create function public.vp_verify_outfit(p_outfit uuid,p_previous uuid,p_request uuid,p_outcome text,
  p_ids uuid[],p_changes text,p_feeling text,p_item_notes jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); original public.vp_outfits; previous_wear public.vp_wears;
  suggested jsonb; actual jsonb:='[]'; actual_id uuid; prior_id uuid;
begin
  if actor is null or not public.vp_is_member() then raise exception 'Wardrobe access required' using errcode='42501'; end if;
  perform 1 from public.vp_members where user_id=actor for update;
  select * into original from public.vp_outfits where owner_id=actor and id=p_outfit and verified_from is null for update;
  if not found then raise exception 'Suggestion unavailable' using errcode='22023'; end if;
  if p_request is null or p_outcome is null or p_outcome not in ('as_suggested','changed','skipped')
    or p_changes is null or length(p_changes)>800 or p_feeling is null or length(p_feeling)>800
    or jsonb_typeof(p_item_notes) is distinct from 'object' then
    raise exception 'Invalid outfit review' using errcode='22023';
  end if;
  if original.wear_review->>'version'=p_request::text then return p_outfit; end if;
  if (original.wear_review->>'version')::uuid is distinct from p_previous then
    return null; -- A stale editor gets a conflict without retrying the transaction.
  end if;
  select s.suggested into suggested from public.vp_review_suggestions(null,p_outfit) s;
  prior_id:=coalesce((original.wear_review->>'actual_outfit')::uuid,p_outfit);
  select * into previous_wear from public.vp_wears where owner_id=actor and outfit_id=prior_id for update;
  if p_outcome='as_suggested' then actual:=suggested; actual_id:=p_outfit;
  elsif p_outcome='changed' then
    if coalesce(cardinality(p_ids),0)=0 or cardinality(p_ids)<>(select count(distinct x) from unnest(p_ids) x) then
      raise exception 'Select the actual garments once each' using errcode='22023'; end if;
    select jsonb_agg(coalesce(prior.piece,proposed.piece,jsonb_build_object('id',g.id,'name',g.name,'category',g.category)) order by s.n)
      into actual from unnest(p_ids) with ordinality s(id,n)
      join public.vp_garments g on g.owner_id=actor and g.id=s.id
      left join lateral (select e as piece from jsonb_array_elements(previous_wear.pieces) e where e->>'id'=s.id::text limit 1) prior on true
      left join lateral (select e as piece from jsonb_array_elements(suggested) e where e->>'id'=s.id::text limit 1) proposed on true;
    if coalesce(jsonb_array_length(actual),0)<>cardinality(p_ids) then raise exception 'Garment unavailable' using errcode='22023'; end if;
    if actual=suggested then actual_id:=p_outfit;
    elsif actual=original.wear_review->'actual' and prior_id<>p_outfit then actual_id:=prior_id;
    else
      actual_id:=gen_random_uuid();
      insert into public.vp_outfits(id,owner_id,day,occasion,explanation,source,forecast,verified_from)
        values(actual_id,actor,original.day,original.occasion,'','manual',original.forecast,p_outfit);
      insert into public.vp_outfit_pieces(owner_id,outfit_id,garment_id,category,position)
        select actor,actual_id,(e->>'id')::uuid,e->>'category',n
        from jsonb_array_elements(actual) with ordinality s(e,n);
    end if;
  end if;
  if p_outcome<>'skipped' and coalesce(jsonb_array_length(actual),0)=0 then raise exception 'Choose the pieces worn' using errcode='22023'; end if;
  if exists(select 1 from jsonb_each(p_item_notes) n where jsonb_typeof(n.value)<>'string' or
      length(n.value#>>'{}')>400 or not exists(select 1 from jsonb_array_elements(suggested||actual) e where e->>'id'=n.key)) then
    raise exception 'Garment notes must refer to pieces in this review' using errcode='22023'; end if;
  if actual_id is null then
    delete from public.vp_wears where owner_id=actor and id=previous_wear.id;
  elsif previous_wear.id is not null then
    update public.vp_wears set outfit_id=actual_id,feedback=p_feeling,pieces=actual where owner_id=actor and id=previous_wear.id;
  else
    insert into public.vp_wears(owner_id,outfit_id,day,feedback,pieces) values(actor,actual_id,original.day,p_feeling,actual);
  end if;
  update public.vp_outfits set wear_review=jsonb_build_object('version',p_request,'outcome',p_outcome,
    'changes',p_changes,'feeling',p_feeling,'item_notes',p_item_notes,'suggested',suggested,'actual',actual,
    'actual_outfit',actual_id,'verified_at',clock_timestamp()) where owner_id=actor and id=p_outfit;
  return p_outfit;
end; $$;

create function public.vp_garment_feedback(p_garment uuid)
returns table(outfit uuid,day date,worn boolean,garment_note text,changes text,feeling text,combination jsonb)
language sql stable security invoker set search_path='' as $$
  select o.id,o.day,o.wear_review->'actual' @> jsonb_build_array(jsonb_build_object('id',p_garment)),
    o.wear_review->'item_notes'->>p_garment::text,o.wear_review->>'changes',o.wear_review->>'feeling',o.wear_review->'actual'
  from public.vp_outfits o where o.owner_id=(select auth.uid()) and o.wear_review is not null
    and (o.wear_review->'suggested' @> jsonb_build_array(jsonb_build_object('id',p_garment))
      or o.wear_review->'actual' @> jsonb_build_array(jsonb_build_object('id',p_garment)))
  order by o.day desc,o.created_at desc,o.id desc limit 8;
$$;
revoke all on function public.vp_review_suggestions(date,uuid), public.vp_verify_outfit(uuid,uuid,uuid,text,uuid[],text,text,jsonb),
  public.vp_garment_feedback(uuid) from public,anon;
grant execute on function public.vp_review_suggestions(date,uuid), public.vp_verify_outfit(uuid,uuid,uuid,text,uuid[],text,text,jsonb),
  public.vp_garment_feedback(uuid) to authenticated;

create or replace function public.vp_claim_daily_outfit(p_owner uuid, p_day date, p_retry boolean)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare job public.vp_daily_outfits; saved uuid;
begin
  perform 1 from public.vp_members where user_id=p_owner for update;
  if not found then raise exception 'Wardrobe access required' using errcode='42501'; end if;
  select id into saved from public.vp_outfits where owner_id=p_owner and day=p_day and verified_from is null order by created_at desc,id desc limit 1;
  if found then return jsonb_build_object('status','ready','id',saved); end if;
  if not (select count(*) filter(where category='shoes')>0 and
    (count(*) filter(where category='one_piece')>0 or
     count(distinct category) filter(where category in ('top','bottom'))=2)
    from public.vp_garments where owner_id=p_owner and available) then
    return jsonb_build_object('status','incomplete');
  end if;
  insert into public.vp_daily_outfits(owner_id,day) values(p_owner,p_day) on conflict do nothing;
  select * into job from public.vp_daily_outfits where owner_id=p_owner and day=p_day for update;
  if (job.status='failed' and p_retry) or job.status='ready'
    or (job.status='running' and job.updated_at < now()-interval '5 minutes') then
    update public.vp_daily_outfits set ticket=gen_random_uuid(),status='queued',message=null,updated_at=now()
      where owner_id=p_owner and day=p_day returning * into job;
  end if;
  return jsonb_build_object('status',job.status,'ticket',job.ticket,'message',job.message);
end; $$;

create or replace function public.vp_finish_styling(p_owner uuid,p_id uuid,p_day date,p_base uuid,p_ids uuid[],
  p_occasion text,p_explanation text,p_forecast jsonb,p_previous_memory text,p_memory text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare latest uuid; memory text;
begin
  select coalesce(learned_style,'') into memory from public.vp_members where user_id=p_owner for update;
  if not found then raise exception 'Wardrobe access required' using errcode='42501'; end if;
  if exists(select 1 from public.vp_outfits where owner_id=p_owner and day=p_day and id=p_id) then return p_id; end if;
  select id into latest from public.vp_outfits where owner_id=p_owner and day=p_day and verified_from is null order by created_at desc,id desc limit 1;
  if p_base is null then
    update public.vp_daily_outfits set status='ready',updated_at=now() where owner_id=p_owner and day=p_day and ticket=p_id and status='running';
    if not found then raise exception 'Daily request has changed' using errcode='22023'; end if;
    if latest is not null then return latest; end if;
  else
    if latest is distinct from p_base then raise exception 'Outfit changed' using errcode='22023'; end if;
    if p_memory is not null then
      if memory is distinct from p_previous_memory then raise exception 'Style preferences changed' using errcode='22023'; end if;
      update public.vp_members set learned_style=nullif(p_memory,'') where user_id=p_owner;
    end if;
  end if;
  return public.vp_store_outfit(p_owner,p_id,p_day,p_occasion,p_explanation,'stylist',p_ids,p_forecast);
end; $$;

create or replace function public.vp_ensure_daily_preview(p_owner uuid, p_day date, p_outfit uuid default null) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare outfit public.vp_outfits; job public.vp_image_jobs; main_photo text;
begin
  select * into outfit from public.vp_outfits where owner_id = p_owner and day = p_day and verified_from is null
    order by created_at desc, id desc limit 1 for no key update;
  if not found or (p_outfit is not null and p_outfit <> outfit.id) then return null; end if;
  if outfit.preview_path is not null then return jsonb_build_object('ready', true); end if;
  select photo_path into main_photo from public.vp_reference_photos where owner_id = p_owner
    order by is_default desc, created_at, id limit 1;
  if main_photo is null then return null; end if;

  select * into job from public.vp_image_jobs where owner_id = p_owner and outfit_id = outfit.id
    order by created_at desc, id desc limit 1;
  if job.id is null or (job.status = 'failed' and not (main_photo = any(job.reference_paths))) then
    insert into public.vp_image_jobs(id, owner_id, outfit_id, reference_paths)
      values(gen_random_uuid(), p_owner, outfit.id, array[main_photo])
      on conflict do nothing returning * into job;
    if not found then
      select * into job from public.vp_image_jobs where owner_id = p_owner and outfit_id = outfit.id
        order by created_at desc, id desc limit 1;
    end if;
  end if;
  return jsonb_build_object('id',job.id,'ticket',job.ticket,'status',job.status,'message',job.message);
end; $$;

create or replace function public.vp_confirm_wear(p_outfit uuid, p_day date, p_feedback text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); result uuid; snapshot jsonb; valid boolean; categories text[]; review jsonb;
begin
  if actor is null or not public.vp_is_member() then raise exception 'Wardrobe access required' using errcode='42501'; end if;
  perform 1 from public.vp_members where user_id=actor for update;
  select wear_review into review from public.vp_outfits where id=p_outfit and owner_id=actor and verified_from is null for update;
  if not found then raise exception 'Outfit unavailable' using errcode='22023'; end if;
  if review is not null then
    select id into result from public.vp_wears where owner_id=actor and outfit_id=(review->>'actual_outfit')::uuid;
    if found then return result; end if;
    raise exception 'Edit this verified outfit from History' using errcode='22023';
  end if;
  select id into result from public.vp_wears where outfit_id=p_outfit and owner_id=actor;
  if found then return result; end if;
  select jsonb_agg(jsonb_build_object('id',id,'name',name,'category',category) order by position nulls last,category,name,id),
    bool_and(available and category=slot),array_agg(distinct category) into snapshot,valid,categories from (
    select g.id,g.name,g.category,g.available,p.category as slot,p.position
    from public.vp_outfit_pieces p join public.vp_garments g on g.id=p.garment_id and g.owner_id=p.owner_id
    where p.outfit_id=p_outfit and p.owner_id=actor for share of g
  ) actual;
  if valid is not true or not ('shoes'=any(categories) and
      ('one_piece'=any(categories) or categories @> array['top','bottom'])) then
    raise exception 'Update the outfit to use a complete set of available pieces' using errcode='22023';
  end if;
  insert into public.vp_wears(owner_id,outfit_id,day,feedback,pieces)
    values(actor,p_outfit,p_day,p_feedback,snapshot) returning id into result;
  return result;
end; $$;

notify pgrst,'reload schema';
commit;
