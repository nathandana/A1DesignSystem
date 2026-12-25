begin;

-- Only authenticated Professor server routes read these owner-scoped documents.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('vp-history-imports','vp-history-imports',false,65536,array['application/json'])
on conflict (id) do nothing;

create policy vp_server_only_documents on storage.objects as restrictive
for all to anon,authenticated
using (bucket_id <> 'vp-history-imports')
with check (bucket_id <> 'vp-history-imports');

commit;
