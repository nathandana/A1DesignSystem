begin;

-- Serialize automatic requests for the latest saved outfit on the wearer's local day.
-- A second tab, a reload or a reference upload can all reach this operation at once.
create function public.vp_ensure_daily_preview(p_owner uuid, p_day date, p_outfit uuid default null) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare outfit public.vp_outfits; job public.vp_image_jobs; main_photo text;
begin
  select * into outfit from public.vp_outfits where owner_id = p_owner and day = p_day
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
revoke all on function public.vp_ensure_daily_preview(uuid,date,uuid) from public, anon, authenticated;
grant execute on function public.vp_ensure_daily_preview(uuid,date,uuid) to service_role;
notify pgrst, 'reload schema';
commit;
