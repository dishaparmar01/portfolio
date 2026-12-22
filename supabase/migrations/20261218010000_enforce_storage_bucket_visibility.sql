-- Public media is intentionally readable; resume files must remain private.
update storage.buckets
set public = true
where id = 'portfolio-media';

update storage.buckets
set public = false
where id = 'portfolio-resumes';

drop policy if exists "Public can read active resume metadata" on public.resume_metadata;
revoke select on table public.resume_metadata from public, anon;
grant select on table public.resume_metadata to authenticated;
