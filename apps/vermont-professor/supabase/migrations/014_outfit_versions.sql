begin;

-- Restoring a suggestion can reuse a previous illustration from the same wardrobe.
alter table public.vp_outfits drop constraint vp_outfits_check,
  add constraint vp_outfits_preview_owner check (
    preview_path is null or starts_with(preview_path, owner_id::text || '/outfits/')),
  add column restored_from_version uuid;

create table public.vp_outfit_versions (
  owner_id uuid not null, version_id uuid not null, outfit_id uuid not null,
  day date not null, saved_at timestamptz not null,
  kind text not null check(kind in ('suggested','manual','adjusted','preview','restored')),
  occasion text not null, explanation text not null, prompt text, forecast jsonb,
  pieces jsonb not null check(jsonb_typeof(pieces) = 'array'),
  preview_path text check(preview_path is null or starts_with(preview_path, owner_id::text || '/outfits/')),
  restored_from uuid,
  primary key(owner_id,version_id),
  foreign key(owner_id,outfit_id) references public.vp_outfits(owner_id,id) on delete cascade
);
create index vp_versions_by_day on public.vp_outfit_versions(owner_id,day,saved_at desc,version_id desc);
create index vp_versions_by_image on public.vp_outfit_versions(owner_id,preview_path) where preview_path is not null;
alter table public.vp_outfit_versions enable row level security;
revoke all on public.vp_outfit_versions from public,anon,authenticated;
grant select on public.vp_outfit_versions to authenticated;
grant all on public.vp_outfit_versions to service_role;
create policy vp_version_read on public.vp_outfit_versions for select to authenticated
  using(owner_id=(select auth.uid()) and (select public.vp_is_member()));

create function public.vp_snapshot_version(o public.vp_outfits,p_kind text,p_preview text,p_time timestamptz)
returns void language sql security invoker set search_path='' as $$
  insert into public.vp_outfit_versions as v(owner_id,version_id,outfit_id,day,saved_at,kind,occasion,explanation,prompt,forecast,pieces,preview_path,restored_from)
  select o.owner_id,coalesce(o.adjustment_version,o.id),o.id,o.day,p_time,p_kind,o.occasion,o.explanation,
    o.adjustment_prompt,o.forecast,coalesce(
      (select w.pieces from public.vp_wears w where w.owner_id=o.owner_id and w.outfit_id=o.id),
      (select jsonb_agg(jsonb_build_object('id',p.garment_id,'category',p.category,'name',g.name)
        order by p.position nulls last,p.category,p.garment_id)
        from public.vp_outfit_pieces p join public.vp_garments g on (g.owner_id,g.id)=(p.owner_id,p.garment_id)
        where (p.owner_id,p.outfit_id)=(o.owner_id,o.id)), '[]'::jsonb),
    p_preview,case when p_kind='restored' then o.restored_from_version end
  where o.verified_from is null
  on conflict(owner_id,version_id) do update set kind=excluded.kind,occasion=excluded.occasion,
    explanation=excluded.explanation,prompt=excluded.prompt,preview_path=excluded.preview_path,restored_from=excluded.restored_from;
$$;
create function public.vp_capture_new_outfits() returns trigger language plpgsql security invoker set search_path='' as $$
begin
  perform public.vp_snapshot_version(o,case when o.source='manual' then 'manual' else 'suggested' end,o.preview_path,o.created_at)
    from (select distinct owner_id,outfit_id from new_pieces) p
    join public.vp_outfits o on (o.owner_id,o.id)=(p.owner_id,p.outfit_id) where o.verified_from is null;
  return null;
end; $$;
create trigger vp_version_after_pieces after insert on public.vp_outfit_pieces
  referencing new table as new_pieces for each statement execute function public.vp_capture_new_outfits();

create function public.vp_capture_outfit_edit() returns trigger language plpgsql security invoker set search_path='' as $$
declare kind text; photo text := new.preview_path;
begin
  if new.verified_from is not null then return null; end if;
  if new.restored_from_version is distinct from old.restored_from_version then kind := 'restored';
  elsif new.adjustment_version is distinct from old.adjustment_version then
    if new.preview_path is distinct from old.preview_path then kind := 'preview';
    else
      kind := case when new.source='manual' and new.adjustment_prompt='Use the wearer’s selected garments in their saved order.' then 'manual' else 'adjusted' end;
      -- A correction can keep displaying the preceding image while its own is generated.
      photo := null;
    end if;
  else
    update public.vp_outfit_versions set preview_path=new.preview_path where owner_id=new.owner_id and version_id=coalesce(new.adjustment_version,new.id);
    return null;
  end if;
  perform public.vp_snapshot_version(new,kind,photo,clock_timestamp());
  return null;
end; $$;
create trigger vp_version_after_edit after update of adjustment_version,preview_path,restored_from_version on public.vp_outfits
  for each row execute function public.vp_capture_outfit_edit();

-- Existing individually saved suggestions are immediately available for the same date.
do $$ begin
  perform public.vp_snapshot_version(o,case when o.source='manual' then 'manual' when o.adjustment_prompt is not null then 'adjusted' else 'suggested' end,
    o.preview_path,o.created_at) from public.vp_outfits o where o.verified_from is null;
end; $$;

create function public.vp_restore_outfit_version(p_owner uuid,p_day date,p_target uuid,p_base uuid,p_version uuid,p_request uuid)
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
    jsonb_agg(entry->>'name' order by pos) filter(where g.id is null or not g.available or g.category<>entry->>'category')
    into ids,unavailable from jsonb_array_elements(target.pieces) with ordinality as items(entry,pos)
    left join public.vp_garments g on g.owner_id=p_owner and g.id=(entry->>'id')::uuid;
  if unavailable is not null or ids is null then return jsonb_build_object('reason','unavailable','pieces',coalesce(unavailable,'[]')); end if;
  perform public.vp_store_outfit(p_owner,p_request,p_day,target.occasion,target.explanation,
    case when target.kind='manual' then 'manual' else 'stylist' end,ids,target.forecast);
  update public.vp_outfits set restored_from_version=p_target,preview_path=target.preview_path,adjustment_prompt=target.prompt
    where owner_id=p_owner and id=p_request;
  return jsonb_build_object('id',p_request);
end; $$;

-- Both editing and finishing an image acquire the member, outfit and job in that order.
create or replace function public.vp_finish_outfit_preview(p_job uuid,p_path text) returns boolean
language plpgsql security invoker set search_path='' as $$
declare job public.vp_image_jobs; outfit public.vp_outfits; separate_refresh boolean;
begin
  select * into job from public.vp_image_jobs where id=p_job and outfit_id is not null and status='running';
  if not found then return false; end if;
  perform 1 from public.vp_members where user_id=job.owner_id for update;
  select * into outfit from public.vp_outfits where owner_id=job.owner_id and id=job.outfit_id for update;
  select * into job from public.vp_image_jobs where id=p_job and status='running' for update;
  if not found or outfit.id is null then return false; end if;
  if (select count(*) from public.vp_reference_photos where owner_id=job.owner_id and photo_path=any(job.reference_paths))<>cardinality(job.reference_paths) then
    update public.vp_image_jobs set status='failed',message='A reference photo changed. Choose your views again.',updated_at=now() where id=p_job;
    return false;
  end if;
  separate_refresh := outfit.preview_path is not null and exists(select 1 from public.vp_outfit_versions
    where owner_id=job.owner_id and version_id=coalesce(outfit.adjustment_version,outfit.id) and preview_path=outfit.preview_path);
  update public.vp_outfits set preview_path=p_path,
    adjustment_version=case when separate_refresh then p_job else adjustment_version end where id=outfit.id and owner_id=job.owner_id;
  if outfit.preview_path is not null and outfit.preview_path<>p_path and
    not exists(select 1 from public.vp_outfit_versions where owner_id=job.owner_id and preview_path=outfit.preview_path) and
    not exists(select 1 from public.vp_outfits where owner_id=job.owner_id and preview_path=outfit.preview_path) then
    insert into public.vp_retired_photos values(job.owner_id,outfit.preview_path) on conflict do nothing;
  end if;
  update public.vp_image_jobs set status='completed',message=null,updated_at=now() where id=p_job;
  return true;
end; $$;

-- On reload, an older image stays visible alongside the status of a failed correction.
create or replace function public.vp_ensure_outfit_image(p_owner uuid,p_outfit uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare outfit public.vp_outfits; job public.vp_image_jobs; main_photo text;
begin
  select * into outfit from public.vp_outfits where owner_id=p_owner and id=p_outfit for no key update;
  if not found then return null; end if;
  select * into job from public.vp_image_jobs where owner_id=p_owner and outfit_id=p_outfit
    order by (status in ('queued','running')) desc,created_at desc,id desc limit 1;
  if job.status in ('queued','running') or
    (outfit.preview_path is not null and job.status='failed' and job.id=outfit.adjustment_version) then
    return jsonb_build_object('id',job.id,'ticket',job.ticket,'status',job.status,'message',job.message);
  end if;
  if outfit.preview_path is not null then return jsonb_build_object('ready',true); end if;
  select photo_path into main_photo from public.vp_reference_photos where owner_id=p_owner
    order by is_default desc,created_at,id limit 1;
  if main_photo is null then return null; end if;
  if job.id is null or (job.status='failed' and not(main_photo=any(job.reference_paths))) then
    insert into public.vp_image_jobs(id,owner_id,outfit_id,reference_paths) values(gen_random_uuid(),p_owner,p_outfit,array[main_photo])
      on conflict do nothing returning * into job;
    if not found then select * into job from public.vp_image_jobs where owner_id=p_owner and outfit_id=p_outfit
      order by (status in ('queued','running')) desc,created_at desc,id desc limit 1; end if;
  end if;
  return jsonb_build_object('id',job.id,'ticket',job.ticket,'status',job.status,'message',job.message);
end; $$;

alter function public.vp_export(uuid) rename to vp_export_before_versions;
alter function public.vp_restore(uuid,jsonb) rename to vp_restore_before_versions;
create function public.vp_export(p_owner uuid) returns jsonb language sql stable security invoker set search_path='' as $$
  select public.vp_export_before_versions(p_owner) || jsonb_build_object('version',3,'outfit_versions',coalesce(
    (select jsonb_agg(v order by v.saved_at,v.version_id) from public.vp_outfit_versions v where v.owner_id=p_owner),'[]'::jsonb));
$$;
create function public.vp_restore(p_owner uuid,p_archive jsonb) returns void language plpgsql security invoker set search_path='' as $$
begin
  if p_archive->>'version' in ('1','2') then
    perform public.vp_restore_before_versions(p_owner,p_archive);
    return;
  end if;
  if p_archive->>'version' is distinct from '3' or jsonb_typeof(p_archive->'outfit_versions') is distinct from 'array'
    or exists(select 1 from jsonb_array_elements(p_archive->'outfit_versions') r where (r->>'owner_id')::uuid is distinct from p_owner)
    then raise exception 'Invalid outfit version archive'; end if;
  perform public.vp_restore_before_versions(p_owner,p_archive || '{"version":2}'::jsonb);
  -- The older restore reconstructs suggestions from pieces. Replace those generated
  -- snapshots with the exact dated changes from the archive in this transaction.
  delete from public.vp_outfit_versions where owner_id=p_owner;
  insert into public.vp_outfit_versions select * from jsonb_populate_recordset(null::public.vp_outfit_versions,p_archive->'outfit_versions');
end; $$;
revoke all on function public.vp_snapshot_version(public.vp_outfits,text,text,timestamptz),public.vp_capture_new_outfits(),public.vp_capture_outfit_edit(),
  public.vp_restore_outfit_version(uuid,date,uuid,uuid,uuid,uuid),public.vp_export(uuid),public.vp_restore(uuid,jsonb)
  from public,anon,authenticated;
grant execute on function public.vp_snapshot_version(public.vp_outfits,text,text,timestamptz),
  public.vp_restore_outfit_version(uuid,date,uuid,uuid,uuid,uuid),public.vp_export(uuid),public.vp_restore(uuid,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
