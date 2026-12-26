begin;

alter table public.vp_image_jobs
  add column plan_id uuid,
  add column plan_snapshot jsonb,
  add foreign key (owner_id) references public.vp_members(user_id) on delete cascade,
  drop constraint vp_image_jobs_check1,
  add constraint vp_image_job_subject check (
    (plan_id is null and plan_snapshot is null and (
      (garment_id is not null and garment_version is not null and outfit_id is null and cardinality(reference_paths) = 0)
      or (outfit_id is not null and garment_id is null and garment_version is null and reference_path is null and cardinality(reference_paths) > 0)))
    or (plan_id is not null and plan_snapshot is not null and jsonb_typeof(plan_snapshot) = 'object'
      and outfit_id is null and garment_id is null and garment_version is null and reference_path is null and cardinality(reference_paths) = 0)
  );
create unique index vp_one_plan_preview on public.vp_image_jobs(owner_id, plan_id)
  where plan_id is not null and status in ('queued', 'running', 'completed');
create index vp_plan_preview_attempts on public.vp_image_jobs(owner_id, plan_id, created_at desc)
  where plan_id is not null;

commit;
