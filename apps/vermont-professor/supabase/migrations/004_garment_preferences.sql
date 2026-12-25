begin;

alter table public.vp_garments
  add column brand text check (length(brand) <= 120),
  add column rating numeric check (rating between 1 and 5 and mod(rating * 2, 1) = 0);
grant insert (brand, rating), update (brand, rating) on public.vp_garments to authenticated;

-- The Inventory tab uses both numbers and labels such as “4 Favorite”.
create function public.vp_affinity_rating(raw text) returns numeric
language sql immutable strict security invoker set search_path = '' as $$
  select substring(btrim(raw) from
    '^([1-4](?:[.]0|[.]5)?|5(?:[.]0)?)(?:[[:space:]]*/[[:space:]]*5)?(?:[[:space:]]+[[:alpha:]].*)?$')::numeric;
$$;
revoke all on function public.vp_affinity_rating(text) from public, anon, authenticated;
grant execute on function public.vp_affinity_rating(text) to service_role;

update public.vp_garments
set brand = nullif(btrim(source_details->>'brand'), ''),
    rating = public.vp_affinity_rating(source_details->>'affinity')
where nullif(btrim(source_details->>'brand'), '') is not null
   or public.vp_affinity_rating(source_details->>'affinity') is not null;

create or replace function public.vp_import_catalog(p_owner uuid, p_rows jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare total int; existing int;
begin
  perform 1 from public.vp_members where user_id = p_owner for update;
  if not found then raise exception 'Wardrobe access required' using errcode = '42501'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) > 1000 then
    raise exception 'Invalid inventory' using errcode = '22023';
  end if;
  select count(*), count(g.id) into total, existing from jsonb_array_elements(p_rows) r
    left join public.vp_garments g on g.owner_id = p_owner and g.code = r->>'code';

  insert into public.vp_garments as g (owner_id, code, name, category, color, note, available, source_details, brand, rating)
    select p_owner, r->>'code', r->>'name', r->>'category', r->>'color', r->>'note',
           (r->>'available')::boolean, r->'details', nullif(btrim(r->'details'->>'brand'), ''),
           public.vp_affinity_rating(r->'details'->>'affinity')
    from jsonb_array_elements(p_rows) r
    on conflict (owner_id, code) do update set
      -- Refresh each field only if the wearer still has the previous spreadsheet value.
      brand = case when excluded.source_details ? 'brand'
                   and g.brand is not distinct from nullif(btrim(g.source_details->>'brand'), '')
                   then excluded.brand else g.brand end,
      rating = case when excluded.source_details ? 'affinity'
                    and g.rating is not distinct from public.vp_affinity_rating(g.source_details->>'affinity')
                    then excluded.rating else g.rating end,
      source_details = coalesce(g.source_details, '{}'::jsonb) || excluded.source_details
    where (coalesce(g.source_details, '{}'::jsonb) || excluded.source_details) is distinct from g.source_details;
  return jsonb_build_object('added', total - existing, 'matched', existing);
end;
$$;

-- An older archive has no brand or rating keys. An explicit null in a newer archive
-- means the wearer cleared the value, so overlay the archived row on the defaults.
create or replace function public.vp_restore(p_owner uuid, p_archive jsonb) returns void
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
  insert into public.vp_members select * from jsonb_populate_record(null::public.vp_members, p_archive->'member')
    on conflict (user_id) do nothing;
  perform 1 from public.vp_members where user_id = p_owner for update;
  if exists(select 1 from public.vp_garments where owner_id = p_owner)
    or exists(select 1 from public.vp_outfits where owner_id = p_owner)
    or exists(select 1 from public.vp_ai_usage where owner_id = p_owner) then
    raise exception 'Restore to an empty wardrobe for this A1 owner';
  end if;
  update public.vp_members set style_profile = p_archive->'member'->>'style_profile',
    created_at = (p_archive->'member'->>'created_at')::timestamptz where user_id = p_owner;
  insert into public.vp_garments
    select g.* from jsonb_array_elements(p_archive->'garments') r
    cross join lateral jsonb_populate_record(null::public.vp_garments,
      jsonb_build_object('brand', nullif(btrim(r->'source_details'->>'brand'), ''),
                         'rating', public.vp_affinity_rating(r->'source_details'->>'affinity')) || r) as g;
  insert into public.vp_outfits select * from jsonb_populate_recordset(null::public.vp_outfits, p_archive->'outfits');
  insert into public.vp_outfit_pieces select * from jsonb_populate_recordset(null::public.vp_outfit_pieces, p_archive->'pieces');
  insert into public.vp_wears select * from jsonb_populate_recordset(null::public.vp_wears, p_archive->'wears');
  insert into public.vp_ai_usage select * from jsonb_populate_recordset(null::public.vp_ai_usage, p_archive->'usage');
end;
$$;
notify pgrst, 'reload schema';
commit;
