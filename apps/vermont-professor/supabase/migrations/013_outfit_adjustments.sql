begin;
alter table public.vp_outfits add column adjustment_version uuid,
  add column adjustment_from uuid, add column adjustment_prompt text check(length(adjustment_prompt)<=600),
  add foreign key(owner_id,adjustment_from) references public.vp_outfits(owner_id,id);
create unique index vp_outfit_edit_version on public.vp_outfits(owner_id,adjustment_version) where adjustment_version is not null;

-- Serialize a second edit against the exact revision that the wearer saw.
-- Identical piece lists keep the original outfit and any confirmed wear.
create function public.vp_save_outfit_edit(p_owner uuid,p_id uuid,p_day date,p_base uuid,p_version uuid,
  p_ids uuid[],p_occasion text,p_explanation text,p_forecast jsonb,p_previous_memory text,p_memory text,
  p_prompt text,p_source text) returns uuid language plpgsql security invoker set search_path='' as $$
declare base public.vp_outfits; result uuid; current_ids uuid[]; memory text; main_photo text;
begin
  select coalesce(learned_style,'') into memory from public.vp_members where user_id=p_owner for update;
  if not found then raise exception 'Wardrobe access required' using errcode='42501'; end if;
  select id into result from public.vp_outfits where owner_id=p_owner and day=p_day and (id=p_id or adjustment_version=p_id);
  if found then return result; end if;
  select * into base from public.vp_outfits where owner_id=p_owner and day=p_day and verified_from is null
    order by created_at desc,id desc limit 1 for update;
  if base.id is null or base.id<>p_base or base.adjustment_version is distinct from p_version then return null; end if;
  if p_memory is not null then
    if memory is distinct from p_previous_memory then return null; end if;
    update public.vp_members set learned_style=nullif(p_memory,'') where user_id=p_owner;
  end if;
  select array_agg(garment_id order by position nulls last,category,garment_id) into current_ids
    from public.vp_outfit_pieces where owner_id=p_owner and outfit_id=p_base;
  if p_prompt is not null and current_ids=p_ids then
    result:=p_base;
    update public.vp_outfits set occasion=p_occasion,adjustment_prompt=p_prompt,adjustment_version=p_id
      where owner_id=p_owner and id=result;
    update public.vp_image_jobs set status='failed',message='Superseded by a newer outfit edit.',updated_at=now()
      where owner_id=p_owner and outfit_id=result and status in ('queued','running');
  else
    result:=public.vp_store_outfit(p_owner,p_id,p_day,p_occasion,p_explanation,p_source,p_ids,p_forecast);
    if p_prompt is not null then
      update public.vp_outfits set adjustment_from=p_base,adjustment_prompt=p_prompt,adjustment_version=p_id
        where owner_id=p_owner and id=result;
    end if;
  end if;
  if p_prompt is not null and result=p_base then
    select photo_path into main_photo from public.vp_reference_photos where owner_id=p_owner order by is_default desc,created_at,id limit 1;
    if main_photo is not null then insert into public.vp_image_jobs(id,owner_id,outfit_id,reference_paths)
      values(p_id,p_owner,result,array[main_photo]); end if;
  end if;
  return result;
end; $$;
revoke all on function public.vp_save_outfit_edit(uuid,uuid,date,uuid,uuid,uuid[],text,text,jsonb,text,text,text,text) from public,anon,authenticated;
grant execute on function public.vp_save_outfit_edit(uuid,uuid,date,uuid,uuid,uuid[],text,text,jsonb,text,text,text,text) to service_role;

create or replace function public.vp_ensure_outfit_image(p_owner uuid,p_outfit uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare outfit public.vp_outfits; job public.vp_image_jobs; main_photo text;
begin
  select * into outfit from public.vp_outfits where owner_id=p_owner and id=p_outfit for no key update;
  if not found then return null; end if;
  select * into job from public.vp_image_jobs where owner_id=p_owner and outfit_id=outfit.id and status in ('queued','running')
    order by created_at desc,id desc limit 1;
  if found then return jsonb_build_object('id',job.id,'ticket',job.ticket,'status',job.status,'message',job.message); end if;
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

notify pgrst,'reload schema';
commit;
