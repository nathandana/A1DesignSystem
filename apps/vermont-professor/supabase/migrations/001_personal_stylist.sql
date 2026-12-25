begin;

create table public.vp_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  style_profile text not null default 'Approachable heritage menswear, textured natural fabrics, muted seasonal colors and traditional tailoring. Prefer trousers, comfortable footwear and removable layers.' check (length(style_profile) <= 1500),
  created_at timestamptz not null default now()
);
alter table public.vp_members enable row level security;
create policy vp_own_membership on public.vp_members for select to authenticated using (user_id = (select auth.uid()));
create policy vp_edit_profile on public.vp_members for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.vp_members from public, anon, authenticated;
grant select, update (style_profile) on public.vp_members to authenticated;

create function public.vp_is_member() returns boolean language sql stable security invoker
set search_path = '' as $$
  select exists(select 1 from public.vp_members where user_id = (select auth.uid()));
$$;
revoke all on function public.vp_is_member() from public, anon;
grant execute on function public.vp_is_member() to authenticated;

create table public.vp_garments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.vp_members(user_id) on delete cascade,
  code text,
  name text not null check (length(trim(name)) between 1 and 100),
  category text not null check (category in ('top','bottom','shoes','layer')),
  color text not null default '' check (length(color) <= 100),
  note text not null default '' check (length(note) <= 1200),
  available boolean not null default true,
  photo_path text check (photo_path is null or starts_with(photo_path, owner_id::text || '/' || id::text || '/')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, code), unique (owner_id, id)
);
create function public.vp_touch_garment() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := clock_timestamp(); return new; end;
$$;
create trigger vp_garment_updated before update on public.vp_garments for each row execute function public.vp_touch_garment();
create table public.vp_outfits (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.vp_members(user_id) on delete cascade,
  day date not null,
  occasion text not null check(length(occasion) <= 600),
  explanation text not null check(length(explanation) <= 1200),
  source text not null check(source in ('stylist','manual')),
  created_at timestamptz not null default now(),
  unique (owner_id, id)
);
create index vp_outfits_day on public.vp_outfits(owner_id, day, created_at desc);
create table public.vp_outfit_pieces (
  owner_id uuid not null, outfit_id uuid not null, garment_id uuid not null,
  category text not null,
  primary key (outfit_id, category),
  foreign key (owner_id, outfit_id) references public.vp_outfits(owner_id, id) on delete cascade,
  foreign key (owner_id, garment_id) references public.vp_garments(owner_id, id) on delete cascade
);
create table public.vp_wears (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.vp_members(user_id) on delete cascade,
  outfit_id uuid not null unique,
  day date not null,
  feedback text not null default '' check(length(feedback) <= 800),
  pieces jsonb not null,
  created_at timestamptz not null default now(),
  foreign key (owner_id, outfit_id) references public.vp_outfits(owner_id, id) on delete cascade
);
create index vp_wears_day on public.vp_wears(owner_id, day desc, created_at desc);

do $$
declare relation text;
begin
  foreach relation in array array['vp_garments','vp_outfits','vp_outfit_pieces','vp_wears'] loop
    execute format('alter table public.%I enable row level security', relation);
    execute format('revoke all on public.%I from public, anon, authenticated', relation);
    execute format('grant select on public.%I to authenticated', relation);
    execute format('create policy %I on public.%I for select to authenticated using (owner_id = (select auth.uid()) and (select public.vp_is_member()))', relation || '_read', relation);
  end loop;
end; $$;
grant insert (id, owner_id, name, category, color, note, available, photo_path),
  update (name, category, color, note, available, photo_path) on public.vp_garments to authenticated;
create policy vp_add_garment on public.vp_garments for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select public.vp_is_member()));
create policy vp_edit_garment on public.vp_garments for update to authenticated
  using (owner_id = (select auth.uid()) and (select public.vp_is_member()))
  with check (owner_id = (select auth.uid()) and (select public.vp_is_member()));

create function public.vp_save_outfit(p_day date, p_occasion text, p_explanation text, p_source text, p_ids uuid[])
returns uuid language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid(); result uuid; categories text[]; total int;
begin
  if actor is null or not public.vp_is_member() then raise exception 'Wardrobe access required' using errcode = '42501'; end if;
  if coalesce(cardinality(p_ids), 0) not between 3 and 4 then raise exception 'Choose a top, a bottom and shoes with one optional layer' using errcode = '22023'; end if;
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

create function public.vp_confirm_wear(p_outfit uuid, p_day date, p_feedback text)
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
  if valid is not true or jsonb_array_length(snapshot) not between 3 and 4 then raise exception 'Update the outfit to use currently available pieces' using errcode = '22023'; end if;
  insert into public.vp_wears(owner_id, outfit_id, day, feedback, pieces)
    values (actor, p_outfit, p_day, p_feedback, snapshot) returning id into result;
  return result;
end; $$;
revoke all on function public.vp_save_outfit(date,text,text,text,uuid[]), public.vp_confirm_wear(uuid,date,text) from public, anon;
grant execute on function public.vp_save_outfit(date,text,text,text,uuid[]), public.vp_confirm_wear(uuid,date,text) to authenticated;

create table public.vp_ai_usage (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.vp_members(user_id) on delete cascade,
  model text not null, created_at timestamptz not null default now(),
  reserved_micro_usd bigint not null check(reserved_micro_usd > 0),
  cost_micro_usd bigint check(cost_micro_usd >= 0), input_tokens int, output_tokens int,
  status text not null default 'reserved'
);
create index vp_usage_month on public.vp_ai_usage(owner_id, created_at);
alter table public.vp_ai_usage enable row level security;
revoke all on public.vp_ai_usage from public, anon, authenticated;
grant all on public.vp_members, public.vp_garments, public.vp_outfits, public.vp_outfit_pieces, public.vp_wears, public.vp_ai_usage to service_role;
create function public.vp_reserve_usage(p_owner uuid, p_model text, p_reserve bigint, p_limit bigint)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare spent bigint; result uuid;
begin
  perform 1 from public.vp_members where user_id = p_owner for update;
  if not found then raise exception 'Wardrobe access required' using errcode = '42501'; end if;
  select coalesce(sum(coalesce(cost_micro_usd, reserved_micro_usd)), 0) into spent
    from public.vp_ai_usage where owner_id = p_owner and created_at >= date_trunc('month', now() at time zone 'UTC') at time zone 'UTC';
  if p_reserve <= 0 or p_limit < spent + p_reserve then return null; end if;
  insert into public.vp_ai_usage(owner_id, model, reserved_micro_usd) values (p_owner, p_model, p_reserve) returning id into result;
  return result;
end; $$;
revoke all on function public.vp_reserve_usage(uuid,text,bigint,bigint) from public, anon, authenticated;
grant execute on function public.vp_reserve_usage(uuid,text,bigint,bigint) to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values ('vp-garments','vp-garments',false,4194304,array['image/jpeg','image/png','image/webp']);
create policy vp_private_photo_boundary on storage.objects as restrictive for all to authenticated
  using (bucket_id <> 'vp-garments' or ((storage.foldername(name))[1] = (select auth.uid())::text and (select public.vp_is_member())))
  with check (bucket_id <> 'vp-garments' or ((storage.foldername(name))[1] = (select auth.uid())::text and (select public.vp_is_member())));
create policy vp_private_anonymous on storage.objects as restrictive for all to anon
  using (bucket_id <> 'vp-garments') with check (bucket_id <> 'vp-garments');
create policy vp_own_photos on storage.objects for all to authenticated
  using (bucket_id = 'vp-garments' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.vp_is_member()))
  with check (bucket_id = 'vp-garments' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.vp_is_member()));
notify pgrst, 'reload schema';
commit;
