begin;
-- The same private context serves interactive styling and the scheduled stylist.
create function public.vp_style_review_context(p_owner uuid,p_day date) returns jsonb
language sql stable security invoker set search_path='' as $$
  with reviews as (
    select day,created_at,occasion,forecast,wear_review r from public.vp_outfits
    where owner_id=p_owner and day<=p_day and wear_review is not null
  ), recent as (
    select * from reviews order by day desc,created_at desc limit 20
  ), observations as (
    select n.key garment,n.value note,reviews.day,reviews.created_at,
      row_number() over (partition by n.key order by reviews.day desc,reviews.created_at desc) n
    from reviews cross join lateral jsonb_each_text(r->'item_notes') n
    join public.vp_garments g on g.id=n.key::uuid and g.owner_id=p_owner and g.available
  )
  select jsonb_build_object('combinations',coalesce((select jsonb_agg(jsonb_build_object(
    'day',day,'activity',occasion,'forecast',forecast,'outcome',r->>'outcome',
    'suggestedIds',jsonb_path_query_array(r->'suggested','$[*].id'),
    'wornIds',jsonb_path_query_array(r->'actual','$[*].id'),'changes',r->>'changes','feeling',r->>'feeling')
    order by day desc,created_at desc) from recent),'[]'::jsonb),
    'garmentNotes',coalesce((select jsonb_agg(jsonb_build_object('id',garment,'day',day,'note',note)
    order by day desc,created_at desc,garment) from observations where n<=3),'[]'::jsonb));
$$;

create function public.vp_ensure_outfit_image(p_owner uuid,p_outfit uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare outfit public.vp_outfits; job public.vp_image_jobs; main_photo text;
begin
  select * into outfit from public.vp_outfits where owner_id=p_owner and id=p_outfit for no key update;
  if not found then return null; end if;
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
create or replace function public.vp_ensure_daily_preview(p_owner uuid,p_day date,p_outfit uuid default null) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare selected uuid;
begin
  select id into selected from public.vp_outfits where owner_id=p_owner and day=p_day and verified_from is null
    order by created_at desc,id desc limit 1 for no key update;
  if selected is null or (p_outfit is not null and selected<>p_outfit) then return null; end if;
  return public.vp_ensure_outfit_image(p_owner,selected);
end; $$;
create function public.vp_ensure_review_preview(p_owner uuid,p_suggestion uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare actual uuid;
begin
  select (wear_review->>'actual_outfit')::uuid into actual from public.vp_outfits where owner_id=p_owner and id=p_suggestion for no key update;
  if actual is null or not exists(select 1 from public.vp_wears where owner_id=p_owner and outfit_id=actual) then return null; end if;
  return public.vp_ensure_outfit_image(p_owner,actual);
end; $$;
revoke all on function public.vp_style_review_context(uuid,date),public.vp_ensure_outfit_image(uuid,uuid),
  public.vp_ensure_review_preview(uuid,uuid) from public,anon,authenticated;
grant execute on function public.vp_style_review_context(uuid,date),public.vp_ensure_outfit_image(uuid,uuid),
  public.vp_ensure_review_preview(uuid,uuid) to service_role;
notify pgrst,'reload schema';
commit;
