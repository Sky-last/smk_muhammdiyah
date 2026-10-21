-- Tahap 2 CMS: bucket storage untuk logo/branding website.
-- Jalankan file ini di Supabase SQL Editor. Idempotent, aman dijalankan berulang.

insert into storage.buckets (id, name, public)
values ('branding', 'branding', true)
on conflict (id) do update set public = true;

drop policy if exists "public baca branding" on storage.objects;
create policy "public baca branding"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'branding');

drop policy if exists "admin kelola branding" on storage.objects;
create policy "admin kelola branding"
  on storage.objects for all
  to authenticated
  using (public.is_admin() and bucket_id = 'branding')
  with check (public.is_admin() and bucket_id = 'branding');
