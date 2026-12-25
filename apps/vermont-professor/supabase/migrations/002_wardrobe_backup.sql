begin;
-- One PostgreSQL snapshot covers the entire wardrobe. Private object bytes travel separately.
create function public.vp_export(p_owner uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'version', 1, 'member', to_jsonb(m),
    'garments', coalesce((select jsonb_agg(g order by g.id) from public.vp_garments g where g.owner_id=m.user_id),'[]'::jsonb),
    'outfits', coalesce((select jsonb_agg(o order by o.id) from public.vp_outfits o where o.owner_id=m.user_id),'[]'::jsonb),
    'pieces', coalesce((select jsonb_agg(p order by p.outfit_id,p.category) from public.vp_outfit_pieces p where p.owner_id=m.user_id),'[]'::jsonb),
    'wears', coalesce((select jsonb_agg(w order by w.id) from public.vp_wears w where w.owner_id=m.user_id),'[]'::jsonb),
    'usage', coalesce((select jsonb_agg(u order by u.id) from public.vp_ai_usage u where u.owner_id=m.user_id),'[]'::jsonb)
  ) from public.vp_members m where m.user_id=p_owner;
$$;
create function public.vp_restore(p_owner uuid,p_archive jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare section text;
begin
  if (p_archive->>'version')::integer is distinct from 1 or (p_archive->'member'->>'user_id')::uuid is distinct from p_owner then
    raise exception 'Archive and A1 owner must match';
  end if;
  foreach section in array array['garments','outfits','pieces','wears','usage'] loop
    if jsonb_typeof(p_archive->section) is distinct from 'array' or exists(
      select 1 from jsonb_array_elements(p_archive->section) r where (r->>'owner_id')::uuid is distinct from p_owner
    ) then raise exception 'Invalid wardrobe archive'; end if;
  end loop;
  insert into public.vp_members select * from jsonb_populate_record(null::public.vp_members,p_archive->'member')
    on conflict(user_id) do nothing;
  perform 1 from public.vp_members where user_id=p_owner for update;
  if exists(select 1 from public.vp_garments where owner_id=p_owner)
    or exists(select 1 from public.vp_outfits where owner_id=p_owner)
    or exists(select 1 from public.vp_ai_usage where owner_id=p_owner) then
    raise exception 'Restore to an empty wardrobe for this A1 owner';
  end if;
  update public.vp_members set style_profile=p_archive->'member'->>'style_profile', created_at=(p_archive->'member'->>'created_at')::timestamptz where user_id=p_owner;
  insert into public.vp_garments select * from jsonb_populate_recordset(null::public.vp_garments,p_archive->'garments');
  insert into public.vp_outfits select * from jsonb_populate_recordset(null::public.vp_outfits,p_archive->'outfits');
  insert into public.vp_outfit_pieces select * from jsonb_populate_recordset(null::public.vp_outfit_pieces,p_archive->'pieces');
  insert into public.vp_wears select * from jsonb_populate_recordset(null::public.vp_wears,p_archive->'wears');
  insert into public.vp_ai_usage select * from jsonb_populate_recordset(null::public.vp_ai_usage,p_archive->'usage');
end; $$;
revoke all on function public.vp_export(uuid), public.vp_restore(uuid,jsonb) from public, anon, authenticated;
grant execute on function public.vp_export(uuid), public.vp_restore(uuid,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
