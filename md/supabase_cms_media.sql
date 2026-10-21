-- ============================================================
-- CMS MEDIA: foto guru, ekstrakurikuler, fasilitas, dan galeri
-- Jalankan manual di Supabase SQL Editor (idempotent & aman diulang).
-- ============================================================

-- Foto untuk ekstrakurikuler (fasilitas, galeri & guru sudah punya kolom).
alter table public.eskul
  add column if not exists image_url text;

-- Pastikan bucket penyimpanan foto tersedia dan publik untuk dibaca.
insert into storage.buckets (id, name, public) values
  ('teacher-photos', 'teacher-photos', true),
  ('eskul',           'eskul',           true),
  ('fasilitas',       'fasilitas',       true),
  ('galeri',          'galeri',          true)
on conflict (id) do update set public = true;

-- Publik boleh membaca foto.
drop policy if exists "public baca foto cms" on storage.objects;
create policy "public baca foto cms"
  on storage.objects for select to anon, authenticated
  using (bucket_id in ('teacher-photos', 'eskul', 'fasilitas', 'galeri'));

-- Admin (public.is_admin()) boleh upload, ganti, dan hapus foto.
drop policy if exists "admin kelola foto cms" on storage.objects;
create policy "admin kelola foto cms"
  on storage.objects for all to authenticated
  using (public.is_admin() and bucket_id in ('teacher-photos', 'eskul', 'fasilitas', 'galeri'))
  with check (public.is_admin() and bucket_id in ('teacher-photos', 'eskul', 'fasilitas', 'galeri'));
