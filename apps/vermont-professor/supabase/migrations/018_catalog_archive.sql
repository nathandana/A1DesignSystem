begin;
-- Take the reports and private view metadata in the same database snapshot as the catalog.
create function public.vp_catalog_export(p_owner uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select public.vp_export(p_owner) || jsonb_build_object(
 'reports',coalesce((select jsonb_agg(to_jsonb(r)-'claim_token' order by r.id) from public.vp_reports r where r.owner_id=p_owner),'[]'::jsonb),
 'angle_jobs',coalesce((select jsonb_agg(jsonb_build_object('id',j.id,'owner_id',j.owner_id,'outfit_id',j.outfit_id,'instruction',j.instruction,'reference_paths',j.reference_paths,'created_at',j.created_at,'updated_at',j.updated_at,'status',j.status) order by j.id)
 from public.vp_image_jobs j where j.owner_id=p_owner and j.status='completed' and j.instruction like 'vp-view:%'),'[]'::jsonb));
$$;
create function public.vp_catalog_restore(p_owner uuid,p_archive jsonb) returns void
language plpgsql security invoker set search_path='' as $$
begin
 if exists(select 1 from jsonb_array_elements(coalesce(p_archive->'reports','[]'::jsonb)) r where (r->>'owner_id')::uuid is distinct from p_owner)
 or exists(select 1 from jsonb_array_elements(coalesce(p_archive->'angle_jobs','[]'::jsonb)) j where (j->>'owner_id')::uuid is distinct from p_owner or j->>'status' is distinct from 'completed' or coalesce(j->>'instruction','') !~ '^vp-view:(side|back|comparison):[a-f0-9]{24}$') then
 raise exception 'Archive records must belong to this wearer' using errcode='22023';end if;
 perform public.vp_restore(p_owner,p_archive);
 insert into public.vp_reports(id,owner_id,kind,title,details,page,status,resolution,created_at,updated_at)
 select r.id,r.owner_id,r.kind,r.title,r.details,r.page,r.status,r.resolution,r.created_at,r.updated_at from jsonb_populate_recordset(null::public.vp_reports,coalesce(p_archive->'reports','[]'::jsonb)) r;
 insert into public.vp_image_jobs(id,owner_id,outfit_id,instruction,reference_paths,created_at,updated_at,status)
 select j.id,j.owner_id,j.outfit_id,j.instruction,j.reference_paths,j.created_at,j.updated_at,j.status from jsonb_populate_recordset(null::public.vp_image_jobs,coalesce(p_archive->'angle_jobs','[]'::jsonb)) j;
end; $$;
revoke all on function public.vp_catalog_export(uuid),public.vp_catalog_restore(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.vp_catalog_export(uuid),public.vp_catalog_restore(uuid,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
