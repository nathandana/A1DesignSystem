begin;
create table public.vp_garment_care (
 owner_id uuid not null, garment_id uuid not null,
 wash text not null default '' check(length(wash)<=1000),
 dry text not null default '' check(length(dry)<=1000),
 label text not null default '' check(length(label)<=1600),
 notes text not null default '' check(length(notes)<=1000),
 interval_wears integer check(interval_wears between 1 and 100),
 updated_at timestamptz not null default now(),
 primary key(owner_id,garment_id),
 foreign key(owner_id,garment_id) references public.vp_garments(owner_id,id) on delete cascade
);
create trigger vp_touch_care before update on public.vp_garment_care for each row execute function public.vp_touch_garment();
create table public.vp_garment_care_tags (
 owner_id uuid not null, garment_id uuid not null,id uuid not null,
 path text not null unique check(starts_with(path,owner_id::text||'/'||garment_id::text||'/care/')),
 created_at timestamptz not null default now(),
 primary key(owner_id,garment_id,id),
 foreign key(owner_id,garment_id) references public.vp_garments(owner_id,id) on delete cascade
);
create table public.vp_garment_care_events (
 owner_id uuid not null, garment_id uuid not null,id uuid not null,
 kind text not null check(kind in ('wear','wash')),day date not null,
 created_at timestamptz not null default now(),
 primary key(owner_id,garment_id,id),
 foreign key(owner_id,garment_id) references public.vp_garments(owner_id,id) on delete cascade
);
create index vp_garment_care_event_day on public.vp_garment_care_events(owner_id,garment_id,day desc,created_at desc);
do $$ declare rel text; begin
 foreach rel in array array['vp_garment_care','vp_garment_care_tags','vp_garment_care_events'] loop
   execute format('alter table public.%I enable row level security',rel);
   execute format('revoke all on public.%I from public,anon,authenticated',rel);
   execute format('grant select on public.%I to authenticated',rel);
   execute format('grant all on public.%I to service_role',rel);
   execute format('create policy own_care on public.%I for select to authenticated using(owner_id=(select auth.uid()) and (select public.vp_is_member()))',rel);
 end loop;
end; $$;
create function public.vp_garment_wear_stats(p_garment uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 with wash as (
  select day,created_at from public.vp_garment_care_events where owner_id=(select auth.uid()) and garment_id=p_garment and kind='wash' order by day desc,created_at desc limit 1
 ), wear as (
  select day,created_at from public.vp_wears where owner_id=(select auth.uid()) and pieces @> jsonb_build_array(jsonb_build_object('id',p_garment::text))
  union all select day,created_at from public.vp_garment_care_events where owner_id=(select auth.uid()) and garment_id=p_garment and kind='wear'
 ), worn_days as (select day,max(created_at) as last_event from wear group by day)
 select jsonb_build_object('total',count(*),'sinceWash',count(*) filter(where not exists(select 1 from wash where (wash.day,wash.created_at)>=(worn_days.day,worn_days.last_event))),
 'lastWashed',(select day from wash),'lastWorn',max(day),'recentDays',coalesce((select jsonb_agg(day order by day desc) from (select day from worn_days order by day desc limit 12) d),'[]'))
 from worn_days;
$$;
create or replace function public.vp_last_worn() returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_object_agg(id,last_worn),'{}'::jsonb) from (
   select id,max(day) as last_worn from (
     select piece->>'id' as id,w.day from public.vp_wears w cross join lateral jsonb_array_elements(w.pieces) piece where w.owner_id=(select auth.uid()) and piece->>'id' is not null
     union all select garment_id::text,day from public.vp_garment_care_events where owner_id=(select auth.uid()) and kind='wear'
   ) observations group by id
 ) latest;
$$;
revoke all on function public.vp_garment_wear_stats(uuid) from public,anon;
grant execute on function public.vp_garment_wear_stats(uuid) to authenticated;
alter function public.vp_catalog_export(uuid) rename to vp_catalog_export_before_care;
alter function public.vp_catalog_restore(uuid,jsonb) rename to vp_catalog_restore_before_care;
create function public.vp_catalog_export(p_owner uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 select public.vp_catalog_export_before_care(p_owner)||jsonb_build_object(
 'garment_care',coalesce((select jsonb_agg(to_jsonb(r) order by garment_id) from public.vp_garment_care r where owner_id=p_owner),'[]'),
 'care_tags',coalesce((select jsonb_agg(to_jsonb(r) order by garment_id,id) from public.vp_garment_care_tags r where owner_id=p_owner),'[]'),
 'care_events',coalesce((select jsonb_agg(to_jsonb(r) order by garment_id,id) from public.vp_garment_care_events r where owner_id=p_owner),'[]'));
$$;
create function public.vp_catalog_restore(p_owner uuid,p_archive jsonb) returns void language plpgsql security invoker set search_path='' as $$
declare key text;
begin
 foreach key in array array['garment_care','care_tags','care_events'] loop
   if exists(select 1 from jsonb_array_elements(coalesce(p_archive->key,'[]')) r where (r->>'owner_id')::uuid is distinct from p_owner) then raise exception 'Care records must belong to this wearer' using errcode='22023';end if;
 end loop;
 perform public.vp_catalog_restore_before_care(p_owner,p_archive);
 insert into public.vp_garment_care select * from jsonb_populate_recordset(null::public.vp_garment_care,coalesce(p_archive->'garment_care','[]'));
 insert into public.vp_garment_care_tags select * from jsonb_populate_recordset(null::public.vp_garment_care_tags,coalesce(p_archive->'care_tags','[]'));
 insert into public.vp_garment_care_events select * from jsonb_populate_recordset(null::public.vp_garment_care_events,coalesce(p_archive->'care_events','[]'));
end; $$;
revoke all on function public.vp_catalog_export(uuid),public.vp_catalog_restore(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.vp_catalog_export(uuid),public.vp_catalog_restore(uuid,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
