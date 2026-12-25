begin;

alter table public.vp_outfits add column forecast jsonb;
create table public.vp_daily_outfits (
  owner_id uuid not null references public.vp_members(user_id) on delete cascade,
  day date not null, ticket uuid not null unique default gen_random_uuid(),
  status text not null default 'queued' check(status in ('queued','running','ready','failed')),
  message text, updated_at timestamptz not null default now(), primary key (owner_id, day)
);
alter table public.vp_daily_outfits enable row level security;
revoke all on public.vp_daily_outfits from public, anon, authenticated;
grant all on public.vp_daily_outfits to service_role;

create function public.vp_claim_daily_outfit(p_owner uuid, p_day date, p_retry boolean)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare job public.vp_daily_outfits; saved uuid;
begin
  perform 1 from public.vp_members where user_id=p_owner for update;
  if not found then raise exception 'Wardrobe access required' using errcode='42501'; end if;
  select id into saved from public.vp_outfits where owner_id=p_owner and day=p_day order by created_at desc,id desc limit 1;
  if found then return jsonb_build_object('status','ready','id',saved); end if;
  if (select count(distinct category) from public.vp_garments where owner_id=p_owner and available
      and category in ('top','bottom','shoes')) < 3 then return jsonb_build_object('status','incomplete'); end if;
  insert into public.vp_daily_outfits(owner_id,day) values(p_owner,p_day) on conflict do nothing;
  select * into job from public.vp_daily_outfits where owner_id=p_owner and day=p_day for update;
  if (job.status='failed' and p_retry) or job.status='ready'
    or (job.status='running' and job.updated_at < now()-interval '5 minutes') then
    update public.vp_daily_outfits set ticket=gen_random_uuid(),status='queued',message=null,updated_at=now()
      where owner_id=p_owner and day=p_day returning * into job;
  end if;
  return jsonb_build_object('status',job.status,'ticket',job.ticket,'message',job.message);
end; $$;

-- Serialize every outfit writer on the wearer. A late automatic result cannot
-- replace an outfit chosen manually or a newer natural-language adjustment.
create function public.vp_store_outfit(p_owner uuid,p_id uuid,p_day date,p_occasion text,p_explanation text,
  p_source text,p_ids uuid[],p_forecast jsonb) returns uuid language plpgsql security invoker set search_path='' as $$
declare categories text[]; total int;
begin
  perform 1 from public.vp_members where user_id=p_owner for update;
  if not found then raise exception 'Wardrobe access required' using errcode='42501'; end if;
  if coalesce(cardinality(p_ids),0) not between 3 and 6 then raise exception 'Choose one item per outfit category' using errcode='22023'; end if;
  select count(*),array_agg(distinct category) into total,categories from (
    select category from public.vp_garments where owner_id=p_owner and available and id=any(p_ids) for share
  ) candidates;
  if total<>cardinality(p_ids) or cardinality(categories)<>total or not categories @> array['top','bottom','shoes'] then
    raise exception 'Choose available pieces from each required category' using errcode='22023';
  end if;
  insert into public.vp_outfits(id,owner_id,day,occasion,explanation,source,forecast,created_at)
    values(p_id,p_owner,p_day,p_occasion,p_explanation,p_source,p_forecast,clock_timestamp());
  insert into public.vp_outfit_pieces(owner_id,outfit_id,garment_id,category)
    select p_owner,p_id,id,category from public.vp_garments where owner_id=p_owner and id=any(p_ids);
  return p_id;
end; $$;
create or replace function public.vp_save_outfit(p_day date,p_occasion text,p_explanation text,p_source text,p_ids uuid[])
returns uuid language sql security definer set search_path='' as $$
  select public.vp_store_outfit(auth.uid(),gen_random_uuid(),p_day,p_occasion,p_explanation,p_source,p_ids,null);
$$;

create function public.vp_finish_styling(p_owner uuid,p_id uuid,p_day date,p_base uuid,p_ids uuid[],
  p_occasion text,p_explanation text,p_forecast jsonb,p_previous_memory text,p_memory text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare latest uuid; memory text;
begin
  select coalesce(learned_style,'') into memory from public.vp_members where user_id=p_owner for update;
  if not found then raise exception 'Wardrobe access required' using errcode='42501'; end if;
  if exists(select 1 from public.vp_outfits where owner_id=p_owner and day=p_day and id=p_id) then return p_id; end if;
  select id into latest from public.vp_outfits where owner_id=p_owner and day=p_day order by created_at desc,id desc limit 1;
  if p_base is null then
    update public.vp_daily_outfits set status='ready',updated_at=now() where owner_id=p_owner and day=p_day and ticket=p_id and status='running';
    if not found then raise exception 'Daily request has changed' using errcode='22023'; end if;
    if latest is not null then return latest; end if;
  else
    if latest is distinct from p_base then raise exception 'Outfit changed' using errcode='22023'; end if;
    if p_memory is not null then
      if memory is distinct from p_previous_memory then raise exception 'Style preferences changed' using errcode='22023'; end if;
      update public.vp_members set learned_style=nullif(p_memory,'') where user_id=p_owner;
    end if;
  end if;
  return public.vp_store_outfit(p_owner,p_id,p_day,p_occasion,p_explanation,'stylist',p_ids,p_forecast);
end; $$;
revoke all on function public.vp_claim_daily_outfit(uuid,date,boolean), public.vp_store_outfit(uuid,uuid,date,text,text,text,uuid[],jsonb),
  public.vp_finish_styling(uuid,uuid,date,uuid,uuid[],text,text,jsonb,text,text) from public,anon,authenticated;
grant execute on function public.vp_claim_daily_outfit(uuid,date,boolean), public.vp_store_outfit(uuid,uuid,date,text,text,text,uuid[],jsonb),
  public.vp_finish_styling(uuid,uuid,date,uuid,uuid[],text,text,jsonb,text,text) to service_role;
notify pgrst,'reload schema';
commit;
