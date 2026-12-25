begin;
alter table public.vp_garments drop constraint vp_garments_category_check;
alter table public.vp_garments add constraint vp_garments_category_check check (category in ('top','bottom','shoes','layer','hat','accessory'));
alter table public.vp_garments add column source_details jsonb,
  add column generated_path text check (generated_path is null or starts_with(generated_path, owner_id::text || '/' || id::text || '/generated/'));

-- Enrich existing inventory IDs without overwriting any wearer edits or photographs.
create function public.vp_import_catalog(p_owner uuid, p_rows jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare total int; existing int;
begin
  perform 1 from public.vp_members where user_id=p_owner for update;
  if not found then raise exception 'Wardrobe access required' using errcode='42501'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) > 1000 then raise exception 'Invalid inventory' using errcode='22023'; end if;
  select count(*),count(g.id) into total,existing from jsonb_array_elements(p_rows) r
    left join public.vp_garments g on g.owner_id=p_owner and g.code=r->>'code';
  insert into public.vp_garments(owner_id,code,name,category,color,note,available,source_details)
    select p_owner,r->>'code',r->>'name',r->>'category',r->>'color',r->>'note',(r->>'available')::boolean,r->'details'
    from jsonb_array_elements(p_rows) r
    on conflict(owner_id,code) do update set source_details=excluded.source_details
    where vp_garments.source_details is distinct from excluded.source_details;
  return jsonb_build_object('added',total-existing,'matched',existing);
end; $$;
revoke all on function public.vp_import_catalog(uuid,jsonb) from public, anon, authenticated;
grant execute on function public.vp_import_catalog(uuid,jsonb) to service_role;

-- Only the server sees dispatch tickets and private reference paths.
create table public.vp_image_jobs (
  id uuid primary key, owner_id uuid not null, garment_id uuid not null,
  ticket uuid not null default gen_random_uuid(), garment_version timestamptz not null,
  instruction text not null default '' check(length(instruction)<=1000),
  reference_path text check(reference_path is null or starts_with(reference_path,owner_id::text || '/' || garment_id::text || '/references/')),
  status text not null default 'queued' check(status in ('queued','running','completed','failed')),
  message text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  foreign key(owner_id,garment_id) references public.vp_garments(owner_id,id) on delete cascade
);
create unique index vp_image_jobs_active on public.vp_image_jobs(owner_id,garment_id) where status in ('queued','running');
alter table public.vp_image_jobs enable row level security;
revoke all on public.vp_image_jobs from public,anon,authenticated;
grant all on public.vp_image_jobs to service_role;

-- Commit the new image and its job outcome together. A concurrent garment edit wins.
create function public.vp_finish_garment_image(p_job uuid,p_path text) returns boolean language plpgsql security invoker set search_path='' as $$
declare job public.vp_image_jobs; saved boolean;
begin
  select * into job from public.vp_image_jobs where id=p_job and status='running' for update;
  if not found then return false; end if;
  update public.vp_garments set generated_path=p_path where owner_id=job.owner_id and id=job.garment_id and updated_at=job.garment_version;
  saved := found;
  update public.vp_image_jobs set status=case when saved then 'completed' else 'failed' end,
    message=case when saved then null else 'This garment changed. Generate again using its latest details.' end,updated_at=now() where id=p_job;
  return saved;
end; $$;
revoke all on function public.vp_finish_garment_image(uuid,text) from public,anon,authenticated;
grant execute on function public.vp_finish_garment_image(uuid,text) to service_role;
create or replace function public.vp_save_outfit(p_day date, p_occasion text, p_explanation text, p_source text, p_ids uuid[])
returns uuid language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid(); result uuid; categories text[]; total int;
begin
  if actor is null or not public.vp_is_member() then raise exception 'Wardrobe access required' using errcode = '42501'; end if;
  if coalesce(cardinality(p_ids), 0) not between 3 and 6 then raise exception 'Choose one item per outfit category' using errcode = '22023'; end if;
  select count(*), array_agg(distinct category) into total, categories from (
    select g.category from public.vp_garments g where g.owner_id = actor and g.available and g.id = any(p_ids) for share
  ) candidates;
  if total <> cardinality(p_ids) or cardinality(categories) <> total or not categories @> array['top','bottom','shoes'] then
    raise exception 'Choose available pieces from each required category' using errcode = '22023';
  end if;
  insert into public.vp_outfits(owner_id, day, occasion, explanation, source)
    values (actor, p_day, p_occasion, p_explanation, p_source) returning id into result;
  insert into public.vp_outfit_pieces(owner_id, outfit_id, garment_id, category)
    select actor, result, id, category from public.vp_garments where owner_id = actor and id = any(p_ids);
  return result;
end; $$;

create or replace function public.vp_confirm_wear(p_outfit uuid, p_day date, p_feedback text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid(); result uuid; snapshot jsonb; valid boolean;
begin
  if actor is null or not public.vp_is_member() then raise exception 'Wardrobe access required' using errcode = '42501'; end if;
  perform 1 from public.vp_outfits where id = p_outfit and owner_id = actor for update;
  if not found then raise exception 'Outfit unavailable' using errcode = '22023'; end if;
  select id into result from public.vp_wears where outfit_id = p_outfit and owner_id = actor;
  if found then return result; end if;
  select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'category', category) order by slot),
    bool_and(available and category = slot) into snapshot, valid from (
    select g.id, g.name, g.category, g.available, p.category as slot
    from public.vp_outfit_pieces p join public.vp_garments g on g.id = p.garment_id and g.owner_id = p.owner_id
    where p.outfit_id = p_outfit and p.owner_id = actor for share of g
  ) actual;
  if valid is not true or jsonb_array_length(snapshot) not between 3 and 6 then raise exception 'Update the outfit to use currently available pieces' using errcode = '22023'; end if;
  insert into public.vp_wears(owner_id, outfit_id, day, feedback, pieces)
    values (actor, p_outfit, p_day, p_feedback, snapshot) returning id into result;
  return result;
end; $$;
notify pgrst,'reload schema';
commit;
