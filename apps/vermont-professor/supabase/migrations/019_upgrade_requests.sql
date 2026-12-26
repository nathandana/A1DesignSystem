begin;
-- A replacement has its own catalog identity. Buying it never moves the original.
create unique index vp_open_upgrade_for on public.vp_garments(owner_id,(source_details->>'upgrade_for'))
where catalog_state='wishlist' and not bought and source_details->>'upgrade_for' is not null;
create function public.vp_has_upgrade_tag(d jsonb) returns boolean
language sql immutable set search_path='' as $$
 select exists(select 1 from jsonb_array_elements_text(coalesce(d#>'{wearer,tags}',d->'tags','[]'::jsonb)) t where lower(trim(t))='upgrade candidate');
$$;
create function public.vp_sync_upgrade(g public.vp_garments) returns uuid
language plpgsql security invoker set search_path='' as $$
declare child uuid; details jsonb; target_name text;
begin
 if g.catalog_state<>'wardrobe' then raise exception 'Choose an owned garment'; end if;
 details:=jsonb_strip_nulls(jsonb_build_object('origin','upgrade','upgrade_for',g.id,'original_name',g.name,'upgrade_likes',g.source_details->'upgrade_likes','upgrade_improve',g.source_details->'upgrade_improve','category_override',g.source_details->'category_override','material',g.source_details->'material','size',coalesce(g.source_details->'size_override',g.source_details->'size'),'wearer',jsonb_build_object('materials',g.source_details#>'{wearer,materials}','subcategory',g.source_details#>'{wearer,subcategory}')));
 target_name:=left(g.name,100);
 select id into child from public.vp_garments where owner_id=g.owner_id and catalog_state='wishlist' and not bought and source_details->>'upgrade_for'=g.id::text for update;
 if child is null then
   -- A purchased request remains the receipt until the wearer starts another search by retagging.
   insert into public.vp_garments(owner_id,name,brand,category,color,catalog_state,available,shopping_at,source_details)
   values(g.owner_id,target_name,g.brand,g.category,g.color,'wishlist',false,now(),details) returning id into child;
 else
   update public.vp_garments set shopping_at=coalesce(shopping_at,now()), source_details=coalesce(source_details,'{}'::jsonb)||jsonb_build_object('original_name',g.name,'upgrade_likes',coalesce(g.source_details->>'upgrade_likes',''),'upgrade_improve',coalesce(g.source_details->>'upgrade_improve','')) where owner_id=g.owner_id and id=child;
 end if;
 return child;
end; $$;
create function public.vp_watch_upgrade_tag() returns trigger
language plpgsql security invoker set search_path='' as $$
declare previously boolean:=false;
begin
 if current_setting('vp.restoring',true)='yes' then return null; end if;
 if tg_op='UPDATE' then previously:=old.catalog_state='wardrobe' and public.vp_has_upgrade_tag(old.source_details); end if;
 if new.catalog_state='wardrobe' and public.vp_has_upgrade_tag(new.source_details) then
   if not previously then perform public.vp_sync_upgrade(new); end if;
 elsif previously then
   update public.vp_garments set shopping_at=null where owner_id=new.owner_id and catalog_state='wishlist' and not bought and shopping_at is not null and source_details->>'upgrade_for'=new.id::text;
 end if;
 return null;
end; $$;
create trigger vp_upgrade_tag after insert or update of source_details,catalog_state on public.vp_garments for each row execute function public.vp_watch_upgrade_tag();
create function public.vp_request_upgrade(p_owner uuid,p_garment uuid,p_likes text,p_improve text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare g public.vp_garments; d jsonb; tags jsonb;
begin
 select * into g from public.vp_garments where owner_id=p_owner and id=p_garment and catalog_state='wardrobe' for update;
 if not found then return null; end if;
 if length(p_likes)>600 or length(p_improve)>600 then raise exception 'Shorten the upgrade notes'; end if;
 d:=coalesce(g.source_details,'{}'::jsonb);
 tags:=coalesce(d#>'{wearer,tags}',d->'tags','[]'::jsonb);
 if not public.vp_has_upgrade_tag(d) then tags:=tags||'["Upgrade candidate"]'::jsonb; end if;
 d:=d||jsonb_build_object('wearer',coalesce(d->'wearer','{}'::jsonb)||jsonb_build_object('tags',tags),'upgrade_likes',trim(coalesce(p_likes,'')),'upgrade_improve',trim(coalesce(p_improve,'')));
 if d is distinct from g.source_details then update public.vp_garments set source_details=d where owner_id=p_owner and id=p_garment returning * into g; end if;
 return public.vp_sync_upgrade(g);
end; $$;
-- Restore includes both ends of existing links and must not create new purchases.
alter function public.vp_catalog_restore(uuid,jsonb) rename to vp_catalog_restore_before_upgrades;
create function public.vp_catalog_restore(p_owner uuid,p_archive jsonb) returns void language plpgsql security invoker set search_path='' as $$
begin
 perform set_config('vp.restoring','yes',true);
 perform public.vp_catalog_restore_before_upgrades(p_owner,p_archive);
 perform set_config('vp.restoring','no',true);
end; $$;
revoke all on function public.vp_has_upgrade_tag(jsonb),public.vp_sync_upgrade(public.vp_garments),public.vp_watch_upgrade_tag(),public.vp_request_upgrade(uuid,uuid,text,text),public.vp_catalog_restore(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.vp_has_upgrade_tag(jsonb) to authenticated,service_role;
grant execute on function public.vp_sync_upgrade(public.vp_garments),public.vp_request_upgrade(uuid,uuid,text,text),public.vp_catalog_restore(uuid,jsonb) to service_role;
do $$ declare g public.vp_garments; begin for g in select * from public.vp_garments where catalog_state='wardrobe' and public.vp_has_upgrade_tag(source_details) for update loop perform public.vp_sync_upgrade(g); end loop; end $$;
notify pgrst,'reload schema';
commit;
