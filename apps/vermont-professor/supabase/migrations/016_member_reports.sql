begin;
create table public.vp_reports (
  id uuid primary key,
  owner_id uuid not null references public.vp_members(user_id) on delete cascade,
  kind text not null check (kind in ('bug','feature')),
  title text not null check (length(trim(title)) between 1 and 140),
  details text not null check (length(trim(details)) between 1 and 4000),
  page text not null default '/',
  status text not null default 'new' check(status in ('new','reviewing','needs_input','released')),
  resolution text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  claim_token uuid
);
create index vp_reports_queue on public.vp_reports(owner_id,status,created_at);
alter table public.vp_reports enable row level security;
revoke all on public.vp_reports from public,anon,authenticated;
grant select(id,owner_id,kind,title,details,page,status,resolution,created_at,updated_at),
  insert(id,owner_id,kind,title,details,page) on public.vp_reports to authenticated;
grant all on public.vp_reports to service_role;
create policy vp_member_reports_read on public.vp_reports for select to authenticated using(owner_id=(select auth.uid()));
create policy vp_member_reports_add on public.vp_reports for insert to authenticated with check(owner_id=(select auth.uid()) and public.vp_is_member());
notify pgrst,'reload schema';
commit;
