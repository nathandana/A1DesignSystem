begin;

alter table public.vp_members
  add column preview_instructions text check (length(preview_instructions) <= 1500),
  add column learned_style text check (length(learned_style) <= 1500),
  add column forecast_location jsonb,
  add column stylist_timezone text;
grant update (preview_instructions, learned_style, forecast_location, stylist_timezone)
  on public.vp_members to authenticated;

create function public.vp_save_preview_instructions(p_previous text, p_value text)
returns boolean language sql security invoker set search_path = '' as $$
  with saved as (
    update public.vp_members set preview_instructions = nullif(p_value, '')
    where user_id = (select auth.uid()) and coalesce(preview_instructions,'') in (p_previous,p_value)
    returning user_id
  ) select exists(select 1 from saved);
$$;
revoke all on function public.vp_save_preview_instructions(text,text) from public, anon;
grant execute on function public.vp_save_preview_instructions(text,text) to authenticated;

create function public.vp_edit_style_preferences(p_profile text,p_previous text,p_value text)
returns boolean language sql security invoker set search_path = '' as $$
  with saved as (
    update public.vp_members set style_profile=p_profile,learned_style=nullif(p_value,'')
    where user_id=(select auth.uid()) and coalesce(learned_style,'') in (p_previous,p_value)
    returning user_id
  ) select exists(select 1 from saved);
$$;
revoke all on function public.vp_edit_style_preferences(text,text,text) from public,anon;
grant execute on function public.vp_edit_style_preferences(text,text,text) to authenticated;

-- vp_export already snapshots the member row. Restore its optional settings even
-- when the target is an enrolled, empty wardrobe or the archive predates them.
create or replace function public.vp_restore(p_owner uuid, p_archive jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare refs jsonb := case when p_archive->>'version' = '1' then '[]'::jsonb else p_archive->'references' end;
begin
  if coalesce(p_archive->>'version','') not in ('1','2') or jsonb_typeof(refs) is distinct from 'array'
    or exists(select 1 from jsonb_array_elements(refs) r where (r->>'owner_id')::uuid is distinct from p_owner) then
    raise exception 'Invalid wardrobe photo archive';
  end if;
  perform public.vp_restore_core(p_owner, p_archive || '{"version":1}'::jsonb);
  if exists(select 1 from public.vp_reference_photos where owner_id = p_owner) then raise exception 'Restore to an empty photo library'; end if;
  insert into public.vp_reference_photos select * from jsonb_populate_recordset(null::public.vp_reference_photos, refs);
  update public.vp_members set preview_instructions = p_archive#>>'{member,preview_instructions}',
    learned_style = p_archive#>>'{member,learned_style}', stylist_timezone = p_archive#>>'{member,stylist_timezone}',
    forecast_location = nullif(p_archive#>'{member,forecast_location}', 'null'::jsonb) where user_id = p_owner;
end; $$;
notify pgrst,'reload schema';
commit;
