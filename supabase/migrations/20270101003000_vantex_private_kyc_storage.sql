
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vantex-kyc', 'vantex-kyc', false, 10485760, array['image/jpeg','image/png','application/pdf'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "vantex_kyc_upload_own_folder"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'vantex-kyc'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy "vantex_kyc_read_own_folder"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'vantex-kyc'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);
