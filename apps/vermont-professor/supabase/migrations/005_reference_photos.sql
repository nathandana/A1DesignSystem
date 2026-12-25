begin;

create table public.vp_reference_photos (
  id uuid primary key, owner_id uuid not null references public.vp_members(user_id) on delete cascade,
  label text not null check (length(btrim(label)) between 1 and 100),
  view_kind text not null check (view_kind in ('full_length','face','side','back','other')),
  photo_path text not null unique check (starts_with(photo_path, owner_id::text || '/references/' || id::text || '/')),
  is_default boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index vp_one_default_reference on public.vp_reference_photos(owner_id) where is_default;
create index vp_reference_owner on public.vp_reference_photos(owner_id, created_at);
create trigger vp_reference_updated before update on public.vp_reference_photos for each row execute function public.vp_touch_garment();
alter table public.vp_reference_photos enable row level security;
revoke all on public.vp_reference_photos from public, anon, authenticated;
grant select on public.vp_reference_photos to authenticated;
grant all on public.vp_reference_photos to service_role;
create policy vp_read_references on public.vp_reference_photos for select to authenticated
  using (owner_id = (select auth.uid()) and (select public.vp_is_member()));

-- Remember retired private files until Storage confirms their removal.
create table public.vp_retired_photos (
  owner_id uuid not null references public.vp_members(user_id) on delete cascade,
  path text primary key check (starts_with(path, owner_id::text || '/'))
);
alter table public.vp_retired_photos enable row level security;
revoke all on public.vp_retired_photos from public, anon, authenticated;
grant select, delete on public.vp_retired_photos to authenticated;
grant all on public.vp_retired_photos to service_role;
create policy vp_clean_own_photos on public.vp_retired_photos for all to authenticated
  using (owner_id = (select auth.uid()) and (select public.vp_is_member()));

create function public.vp_change_reference(p_action text, p_id uuid, p_label text default null, p_kind text default null,
  p_path text default null, p_version timestamptz default null) returns text
language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid(); previous public.vp_reference_photos; replacement uuid;
begin
  perform 1 from public.vp_members where user_id = actor for update;
  if not found then raise exception 'Wardrobe access required' using errcode = '42501'; end if;
  select * into previous from public.vp_reference_photos where owner_id = actor and id = p_id;
  if p_action = 'add' then
    if previous.id is not null then return previous.photo_path; end if;
    insert into public.vp_reference_photos(id, owner_id, label, view_kind, photo_path, is_default)
      values(p_id, actor, p_label, p_kind, p_path, not exists(select 1 from public.vp_reference_photos where owner_id = actor));
    return p_path;
  end if;
  if previous.id is null and p_action = 'remove' then return null; end if;
  if previous.id is null then raise exception 'Reference unavailable' using errcode = '22023'; end if;
  if p_action = 'default' then
    if not previous.is_default then
      update public.vp_reference_photos set is_default = false where owner_id = actor and is_default;
      update public.vp_reference_photos set is_default = true where owner_id = actor and id = p_id;
    end if;
    return previous.photo_path;
  end if;
  if previous.updated_at is distinct from p_version then raise exception 'Reference changed' using errcode = '22023'; end if;
  if p_action = 'edit' then
    update public.vp_reference_photos set label = p_label, view_kind = p_kind, photo_path = coalesce(p_path, photo_path)
      where owner_id = actor and id = p_id;
    if p_path is null or p_path = previous.photo_path then return previous.photo_path; end if;
  elsif p_action = 'remove' then
    delete from public.vp_reference_photos where owner_id = actor and id = p_id;
    if previous.is_default then
      select id into replacement from public.vp_reference_photos where owner_id = actor
        order by (view_kind = 'full_length') desc, created_at, id limit 1;
      update public.vp_reference_photos set is_default = true where owner_id = actor and id = replacement;
    end if;
  else raise exception 'Invalid reference action' using errcode = '22023';
  end if;
  insert into public.vp_retired_photos values(actor, previous.photo_path) on conflict do nothing;
  return p_path;
end; $$;
revoke all on function public.vp_change_reference(text,uuid,text,text,text,timestamptz) from public, anon;
grant execute on function public.vp_change_reference(text,uuid,text,text,text,timestamptz) to authenticated;

alter table public.vp_outfits add column preview_path text check (
  preview_path is null or starts_with(preview_path, owner_id::text || '/outfits/' || id::text || '/'));
alter table public.vp_image_jobs alter column garment_id drop not null, alter column garment_version drop not null,
  add column outfit_id uuid, add column reference_paths text[] not null default '{}',
  add foreign key(owner_id, outfit_id) references public.vp_outfits(owner_id,id) on delete cascade,
  add check ((garment_id is not null and garment_version is not null and outfit_id is null and cardinality(reference_paths) = 0)
    or (outfit_id is not null and garment_id is null and garment_version is null and reference_path is null and cardinality(reference_paths) > 0));
create unique index vp_one_outfit_preview on public.vp_image_jobs(owner_id,outfit_id)
  where outfit_id is not null and status in ('queued','running');

create function public.vp_finish_outfit_preview(p_job uuid, p_path text) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare job public.vp_image_jobs; old_path text;
begin
  select * into job from public.vp_image_jobs where id = p_job and outfit_id is not null and status = 'running' for update;
  if not found then return false; end if;
  perform 1 from public.vp_members where user_id = job.owner_id for update;
  if (select count(*) from public.vp_reference_photos where owner_id = job.owner_id and photo_path = any(job.reference_paths)) <> cardinality(job.reference_paths) then
    update public.vp_image_jobs set status = 'failed', message = 'A reference photo changed. Choose your views again.', updated_at = now() where id = p_job;
    return false;
  end if;
  select preview_path into old_path from public.vp_outfits where id = job.outfit_id and owner_id = job.owner_id for update;
  update public.vp_outfits set preview_path = p_path where id = job.outfit_id and owner_id = job.owner_id;
  if old_path is not null and old_path <> p_path then
    insert into public.vp_retired_photos values(job.owner_id, old_path) on conflict do nothing;
  end if;
  update public.vp_image_jobs set status = 'completed', message = null, updated_at = now() where id = p_job;
  return true;
end; $$;
revoke all on function public.vp_finish_outfit_preview(uuid,text) from public, anon, authenticated;
grant execute on function public.vp_finish_outfit_preview(uuid,text) to service_role;

-- Keep the original snapshot checks and extend the same transaction to the photo library.
alter function public.vp_export(uuid) rename to vp_export_core;
alter function public.vp_restore(uuid,jsonb) rename to vp_restore_core;
create function public.vp_export(p_owner uuid) returns jsonb language sql stable security invoker set search_path = '' as $$
  select public.vp_export_core(p_owner) || jsonb_build_object('version', 2, 'references', coalesce(
    (select jsonb_agg(r order by r.id) from public.vp_reference_photos r where r.owner_id = p_owner), '[]'::jsonb));
$$;
create function public.vp_restore(p_owner uuid, p_archive jsonb) returns void language plpgsql security invoker set search_path = '' as $$
declare refs jsonb := case when p_archive->>'version' = '1' then '[]'::jsonb else p_archive->'references' end;
begin
  if coalesce(p_archive->>'version','') not in ('1','2') or jsonb_typeof(refs) is distinct from 'array'
     or exists(select 1 from jsonb_array_elements(refs) r where (r->>'owner_id')::uuid is distinct from p_owner) then
    raise exception 'Invalid wardrobe photo archive';
  end if;
  perform public.vp_restore_core(p_owner, p_archive || '{"version":1}'::jsonb);
  if exists(select 1 from public.vp_reference_photos where owner_id = p_owner) then raise exception 'Restore to an empty photo library'; end if;
  insert into public.vp_reference_photos select * from jsonb_populate_recordset(null::public.vp_reference_photos, refs);
end; $$;
revoke all on function public.vp_export(uuid),public.vp_restore(uuid,jsonb) from public, anon, authenticated;
grant execute on function public.vp_export(uuid),public.vp_restore(uuid,jsonb) to service_role;
notify pgrst, 'reload schema';
commit;
