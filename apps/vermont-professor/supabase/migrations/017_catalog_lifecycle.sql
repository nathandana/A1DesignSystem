begin;
alter table public.vp_garments add column catalog_state text not null default 'wardrobe' check (catalog_state in ('wardrobe','wishlist','deleted')),
  add column shopping_at timestamptz, add column bought boolean not null default false,
  add column date_added date;
update public.vp_garments set date_added=(created_at at time zone 'UTC')::date;
alter table public.vp_garments alter column date_added set not null;
create function public.vp_catalog_defaults() returns trigger language plpgsql set search_path='' as $$
begin
  new.catalog_state:=coalesce(new.catalog_state,'wardrobe');
  new.date_added:=coalesce(new.date_added,(new.created_at at time zone 'UTC')::date,current_date);
  new.bought:=coalesce(new.bought,false);
  if new.catalog_state<>'wardrobe' then new.available:=false; end if;
  return new;
end; $$;
create trigger vp_catalog_defaults before insert or update on public.vp_garments for each row execute function public.vp_catalog_defaults();
create index vp_garment_lifecycle on public.vp_garments(owner_id,catalog_state,date_added);

create or replace function public.vp_store_outfit(p_owner uuid,p_id uuid,p_day date,p_occasion text,p_explanation text,
  p_source text,p_ids uuid[],p_forecast jsonb) returns uuid language plpgsql security invoker set search_path='' as $$
declare categories text[]; total integer;
begin
  perform 1 from public.vp_members where user_id=p_owner for update;
  if not found then raise exception 'Wardrobe access required' using errcode='42501'; end if;
  select count(*),array_agg(distinct category) into total,categories from (
    select category from public.vp_garments where owner_id=p_owner and (available or catalog_state='wishlist') and catalog_state<>'deleted' and id=any(p_ids) for share
  ) candidates;
  if total<2 or total<>cardinality(p_ids) or not ('shoes'=any(categories) and
      ('one_piece'=any(categories) or categories @> array['top','bottom'])) then
    raise exception 'Choose available, distinct pieces for a complete outfit' using errcode='22023';
  end if;
  insert into public.vp_outfits(id,owner_id,day,occasion,explanation,source,forecast,created_at)
    values(p_id,p_owner,p_day,p_occasion,p_explanation,p_source,p_forecast,clock_timestamp());
  insert into public.vp_outfit_pieces(owner_id,outfit_id,garment_id,category,position)
    select p_owner,p_id,g.id,g.category,s.n from unnest(p_ids) with ordinality s(id,n)
    join public.vp_garments g on g.owner_id=p_owner and g.id=s.id;
  return p_id;
end; $$;

create or replace function public.vp_claim_daily_outfit(p_owner uuid, p_day date, p_retry boolean)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare job public.vp_daily_outfits; saved uuid;
begin
  perform 1 from public.vp_members where user_id=p_owner for update;
  if not found then raise exception 'Wardrobe access required' using errcode='42501'; end if;
  select id into saved from public.vp_outfits where owner_id=p_owner and day=p_day and verified_from is null order by created_at desc,id desc limit 1;
  if found then return jsonb_build_object('status','ready','id',saved); end if;
  if not exists(select 1 from public.vp_garments where owner_id=p_owner and available and catalog_state='wardrobe') then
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

create or replace function public.vp_restore_outfit_version(p_owner uuid,p_day date,p_target uuid,p_base uuid,p_version uuid,p_request uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare target public.vp_outfit_versions; current_outfit public.vp_outfits; ids uuid[]; unavailable jsonb;
begin
  perform 1 from public.vp_members where user_id=p_owner for update;
  if not found then raise exception 'Wardrobe access required' using errcode='42501'; end if;
  if exists(select 1 from public.vp_outfits where owner_id=p_owner and day=p_day and id=p_request and restored_from_version=p_target)
    then return jsonb_build_object('id',p_request); end if;
  select * into current_outfit from public.vp_outfits where owner_id=p_owner and day=p_day and verified_from is null
    order by created_at desc,id desc limit 1 for update;
  if not found or current_outfit.id<>p_base or current_outfit.adjustment_version is distinct from p_version
    then return jsonb_build_object('reason','stale'); end if;
  if coalesce(current_outfit.adjustment_version,current_outfit.id)=p_target then return jsonb_build_object('id',current_outfit.id); end if;
  select * into target from public.vp_outfit_versions where owner_id=p_owner and day=p_day and version_id=p_target;
  if not found then return jsonb_build_object('reason','missing'); end if;
  select array_agg((entry->>'id')::uuid order by pos),
    jsonb_agg(entry->>'name' order by pos) filter(where g.id is null or (not g.available and g.catalog_state<>'wishlist') or g.category<>entry->>'category')
    into ids,unavailable from jsonb_array_elements(target.pieces) with ordinality as items(entry,pos)
    left join public.vp_garments g on g.owner_id=p_owner and g.id=(entry->>'id')::uuid;
  if unavailable is not null or ids is null then return jsonb_build_object('reason','unavailable','pieces',coalesce(unavailable,'[]')); end if;
  perform public.vp_store_outfit(p_owner,p_request,p_day,target.occasion,target.explanation,
    case when target.kind='manual' then 'manual' else 'stylist' end,ids,target.forecast);
  update public.vp_outfits set restored_from_version=p_target,preview_path=target.preview_path,adjustment_prompt=target.prompt
    where owner_id=p_owner and id=p_request;
  return jsonb_build_object('id',p_request);
end; $$;

-- Proposed items and the outfit that first uses them commit together, including stale-edit retries.
create function public.vp_save_stylist_proposals(p_owner uuid,p_request jsonb) returns uuid
language plpgsql security invoker set search_path='' as $$
declare mode text:=p_request->>'mode'; rid uuid:=(p_request->>'id')::uuid; target_day date:=(p_request->>'day')::date;
  ids uuid[]; proposal jsonb; result uuid; base uuid:=(p_request->>'base')::uuid;
begin
  perform 1 from public.vp_members where user_id=p_owner for update;
  if not found then raise exception 'Wardrobe access required' using errcode='42501'; end if;
  select id into result from public.vp_outfits where owner_id=p_owner and day=target_day and (id=rid or adjustment_version=rid);
  if found then return result; end if;
  select array_agg(item::uuid order by pos) into ids from jsonb_array_elements_text(p_request->'ids') with ordinality listed(item,pos);
  for proposal in select value from jsonb_array_elements(coalesce(p_request->'proposals','[]')) loop
    if (proposal->>'id')::uuid=any(ids) then
      insert into public.vp_garments(id,owner_id,name,category,color,catalog_state,available,date_added,source_details)
      values ((proposal->>'id')::uuid,p_owner,proposal->>'name',case when proposal->>'category'='outerwear' then 'layer' else proposal->>'category' end,
        coalesce(proposal->>'color',''),'wishlist',false,target_day,
        jsonb_build_object('origin','stylist','category_override',proposal->>'category'))
      on conflict(id) do nothing;
    end if;
  end loop;
  if mode='edit' then
    result:=public.vp_save_outfit_edit(p_owner,rid,target_day,base,(p_request->>'version')::uuid,ids,p_request->>'occasion',p_request->>'explanation',p_request->'forecast',p_request->>'previous_memory',p_request->>'memory',p_request->>'prompt',p_request->>'source');
  elsif mode='daily' then
    result:=public.vp_finish_styling(p_owner,rid,target_day,null,ids,p_request->>'occasion',p_request->>'explanation',p_request->'forecast',null,null);
    if result is distinct from rid then raise exception using errcode='VP001';end if;
  elsif mode='suggest' then
    result:=public.vp_store_outfit(p_owner,rid,target_day,p_request->>'occasion',p_request->>'explanation','stylist',ids,p_request->'forecast');
  else raise exception 'Unrecognized stylist operation' using errcode='22023';end if;
  if result is null then raise exception using errcode='VP001';end if;
  return result;
exception when sqlstate 'VP001' then return null;
end; $$;
revoke all on function public.vp_save_stylist_proposals(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.vp_save_stylist_proposals(uuid,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
