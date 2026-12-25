begin;

alter table public.vp_garments drop constraint vp_garments_category_check;
alter table public.vp_garments add constraint vp_garments_category_check
  check (category in ('top','bottom','shoes','layer','hat','accessory','underwear','socks','one_piece','other'));
alter table public.vp_outfit_pieces drop constraint vp_outfit_pieces_pkey,
  add primary key (outfit_id,garment_id),
  add column position integer check (position > 0);
-- Archives written before this migration have no position. New outfits retain
-- the order supplied by the stylist or wearer, including inner and outer layers.
with numbered as (
  select outfit_id,garment_id,row_number() over (partition by outfit_id order by
    array_position(array['top','bottom','shoes','layer','hat','accessory'],category),garment_id) as n
  from public.vp_outfit_pieces
)
update public.vp_outfit_pieces p set position=n.n
from numbered n where n.outfit_id=p.outfit_id and n.garment_id=p.garment_id;

create or replace function public.vp_store_outfit(p_owner uuid,p_id uuid,p_day date,p_occasion text,p_explanation text,
  p_source text,p_ids uuid[],p_forecast jsonb) returns uuid language plpgsql security invoker set search_path='' as $$
declare categories text[]; total integer;
begin
  perform 1 from public.vp_members where user_id=p_owner for update;
  if not found then raise exception 'Wardrobe access required' using errcode='42501'; end if;
  select count(*),array_agg(distinct category) into total,categories from (
    select category from public.vp_garments where owner_id=p_owner and available and id=any(p_ids) for share
  ) candidates;
  if total<2 or total<>cardinality(p_ids) or not ('shoes'=any(categories) and
      ('one_piece'=any(categories) or categories @> array['top','bottom'])) then
    raise exception 'Choose available, distinct pieces for a complete outfit' using errcode='22023';
  end if;
  insert into public.vp_outfits(id,owner_id,day,occasion,explanation,source,forecast,created_at)
    values(p_id,p_owner,p_day,p_occasion,p_explanation,p_source,p_forecast,clock_timestamp());
  insert into public.vp_outfit_pieces(owner_id,outfit_id,garment_id,category,position)
    select p_owner,p_id,g.id,g.category,s.n from unnest(p_ids) with ordinality s(id,n)
    join public.vp_garments g on g.owner_id=p_owner and g.id=s.id;
  return p_id;
end; $$;

create or replace function public.vp_confirm_wear(p_outfit uuid, p_day date, p_feedback text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); result uuid; snapshot jsonb; valid boolean; categories text[];
begin
  if actor is null or not public.vp_is_member() then raise exception 'Wardrobe access required' using errcode='42501'; end if;
  perform 1 from public.vp_outfits where id=p_outfit and owner_id=actor for update;
  if not found then raise exception 'Outfit unavailable' using errcode='22023'; end if;
  select id into result from public.vp_wears where outfit_id=p_outfit and owner_id=actor;
  if found then return result; end if;
  select jsonb_agg(jsonb_build_object('id',id,'name',name,'category',category) order by position nulls last,category,name,id),
    bool_and(available and category=slot),array_agg(distinct category) into snapshot,valid,categories from (
    select g.id,g.name,g.category,g.available,p.category as slot,p.position
    from public.vp_outfit_pieces p join public.vp_garments g on g.id=p.garment_id and g.owner_id=p.owner_id
    where p.outfit_id=p_outfit and p.owner_id=actor for share of g
  ) actual;
  if valid is not true or not ('shoes'=any(categories) and
      ('one_piece'=any(categories) or categories @> array['top','bottom'])) then
    raise exception 'Update the outfit to use a complete set of available pieces' using errcode='22023';
  end if;
  insert into public.vp_wears(owner_id,outfit_id,day,feedback,pieces)
    values(actor,p_outfit,p_day,p_feedback,snapshot) returning id into result;
  return result;
end; $$;
create or replace function public.vp_claim_daily_outfit(p_owner uuid, p_day date, p_retry boolean)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare job public.vp_daily_outfits; saved uuid;
begin
  perform 1 from public.vp_members where user_id=p_owner for update;
  if not found then raise exception 'Wardrobe access required' using errcode='42501'; end if;
  select id into saved from public.vp_outfits where owner_id=p_owner and day=p_day order by created_at desc,id desc limit 1;
  if found then return jsonb_build_object('status','ready','id',saved); end if;
  if not (select count(*) filter(where category='shoes')>0 and
    (count(*) filter(where category='one_piece')>0 or
     count(distinct category) filter(where category in ('top','bottom'))=2)
    from public.vp_garments where owner_id=p_owner and available) then
    return jsonb_build_object('status','incomplete');
  end if;
  insert into public.vp_daily_outfits(owner_id,day) values(p_owner,p_day) on conflict do nothing;
  select * into job from public.vp_daily_outfits where owner_id=p_owner and day=p_day for update;
  if (job.status='failed' and p_retry) or job.status='ready'
    or (job.status='running' and job.updated_at < now()-interval '5 minutes') then
    update public.vp_daily_outfits set ticket=gen_random_uuid(),status='queued',message=null,updated_at=now()
      where owner_id=p_owner and day=p_day returning * into job;
  end if;
  return jsonb_build_object('status',job.status,'ticket',job.ticket,'message',job.message);
end; $$;

notify pgrst,'reload schema';
commit;
