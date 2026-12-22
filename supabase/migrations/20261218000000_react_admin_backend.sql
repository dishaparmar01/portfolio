-- Add the additional content sections needed by the React admin while
-- preserving the existing portfolio_content records and JSONB structure.
do $$
declare
  section_constraint text;
begin
  select con.conname
  into section_constraint
  from pg_constraint con
  join pg_class rel on rel.oid = con.conrelid
  join pg_namespace ns on ns.oid = rel.relnamespace
  where ns.nspname = 'public'
    and rel.relname = 'portfolio_content'
    and con.contype = 'c'
    and pg_get_constraintdef(con.oid) like '%section%';

  if section_constraint is not null then
    execute format('alter table public.portfolio_content drop constraint %I', section_constraint);
  end if;
end;
$$;

alter table public.portfolio_content
  add constraint portfolio_content_section_check
  check (section in (
    'profile',
    'about',
    'experience',
    'projects',
    'skills',
    'education',
    'certifications',
    'achievements',
    'gallery',
    'contact',
    'site'
  ));

create index if not exists portfolio_content_section_published_order_idx
  on public.portfolio_content (section, is_published, sort_order, title);

alter table public.portfolio_content enable row level security;

-- Keep all existing publication and admin policies compatible with the extended sections.
drop policy if exists "Public can read published portfolio content" on public.portfolio_content;
create policy "Public can read published portfolio content"
on public.portfolio_content
for select
to anon, authenticated
using (is_published);

drop policy if exists "Portfolio admins can read all portfolio content" on public.portfolio_content;
create policy "Portfolio admins can read all portfolio content"
on public.portfolio_content
for select
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin');

drop policy if exists "Portfolio admins can insert portfolio content" on public.portfolio_content;
create policy "Portfolio admins can insert portfolio content"
on public.portfolio_content
for insert
to authenticated
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin');

drop policy if exists "Portfolio admins can update portfolio content" on public.portfolio_content;
create policy "Portfolio admins can update portfolio content"
on public.portfolio_content
for update
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin');

drop policy if exists "Portfolio admins can delete portfolio content" on public.portfolio_content;
create policy "Portfolio admins can delete portfolio content"
on public.portfolio_content
for delete
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin');

create table if not exists public.resume_metadata (
  id uuid primary key default gen_random_uuid(),
  filename text not null,
  storage_path text not null,
  file_type text not null default 'application/pdf',
  file_size bigint not null check (file_size >= 0),
  version integer not null default 1 check (version >= 1),
  is_active boolean not null default false,
  uploaded_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists resume_metadata_storage_path_key
  on public.resume_metadata (storage_path);

create unique index if not exists resume_metadata_one_active_idx
  on public.resume_metadata (is_active)
  where is_active;

create or replace function public.set_resume_metadata_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists resume_metadata_updated_at on public.resume_metadata;
create trigger resume_metadata_updated_at
before update on public.resume_metadata
for each row execute function public.set_resume_metadata_updated_at();

alter table public.resume_metadata enable row level security;

revoke all on table public.resume_metadata from public, anon, authenticated;
grant select on table public.resume_metadata to anon, authenticated;
grant insert, update, delete on table public.resume_metadata to authenticated;

drop policy if exists "Public can read active resume metadata" on public.resume_metadata;
create policy "Public can read active resume metadata"
on public.resume_metadata
for select
to anon, authenticated
using (is_active);

drop policy if exists "Portfolio admins can manage resume metadata" on public.resume_metadata;
create policy "Portfolio admins can manage resume metadata"
on public.resume_metadata
for all
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin');

create or replace function public.set_active_resume(resume_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if (auth.jwt() -> 'app_metadata' ->> 'role') is distinct from 'portfolio_admin' then
    raise exception 'Administrator access required';
  end if;

  update public.resume_metadata set is_active = false where is_active;
  update public.resume_metadata set is_active = true where id = resume_id;
end;
$$;

revoke all on function public.set_active_resume(uuid) from public, anon, authenticated;
grant execute on function public.set_active_resume(uuid) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('portfolio-media', 'portfolio-media', true, 10485760, array['image/jpeg','image/png','image/webp','image/gif','application/pdf']),
  ('portfolio-resumes', 'portfolio-resumes', false, 10485760, array['application/pdf'])
on conflict (id) do update
set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage policies: public portfolio-media reads; only portfolio_admin uploads/deletes.
drop policy if exists "Public can read portfolio media" on storage.objects;
create policy "Public can read portfolio media"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'portfolio-media');

drop policy if exists "Portfolio admins can upload portfolio media" on storage.objects;
create policy "Portfolio admins can upload portfolio media"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'portfolio-media'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin'
);

drop policy if exists "Portfolio admins can replace portfolio media" on storage.objects;
create policy "Portfolio admins can replace portfolio media"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'portfolio-media'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin'
)
with check (
  bucket_id = 'portfolio-media'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin'
);

drop policy if exists "Portfolio admins can delete portfolio media" on storage.objects;
create policy "Portfolio admins can delete portfolio media"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'portfolio-media'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin'
);

-- Resume files remain private. Only administrators can read, upload, replace, or delete.
drop policy if exists "Portfolio admins can manage resume files" on storage.objects;
create policy "Portfolio admins can manage resume files"
on storage.objects
for all
to authenticated
using (
  bucket_id = 'portfolio-resumes'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin'
)
with check (
  bucket_id = 'portfolio-resumes'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin'
);
