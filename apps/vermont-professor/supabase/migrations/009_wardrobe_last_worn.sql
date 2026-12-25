begin;

create function public.vp_last_worn() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_object_agg(garment_id, last_worn), '{}'::jsonb)
  from (
    select piece->>'id' as garment_id, max(w.day) as last_worn
    from public.vp_wears w
    cross join lateral jsonb_array_elements(w.pieces) as piece
    where w.owner_id = (select auth.uid()) and piece->>'id' is not null
    group by piece->>'id'
  ) as confirmed;
$$;
revoke all on function public.vp_last_worn() from public, anon;
grant execute on function public.vp_last_worn() to authenticated;
notify pgrst, 'reload schema';
commit;
