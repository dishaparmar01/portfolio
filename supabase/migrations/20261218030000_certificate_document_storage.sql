-- Certificate originals are private. Public preview images stay in portfolio-media.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-certificates',
  'portfolio-certificates',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  name = excluded.name,
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Portfolio admins can manage certificate documents" on storage.objects;
create policy "Portfolio admins can manage certificate documents"
on storage.objects
for all
to authenticated
using (
  bucket_id = 'portfolio-certificates'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin'
)
with check (
  bucket_id = 'portfolio-certificates'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin'
);
