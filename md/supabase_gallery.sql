-- ============================================================
-- GALLERY: Galeri kegiatan dinamis untuk landing page
-- Jalankan manual di Supabase SQL Editor (idempotent).
-- ============================================================

create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  judul text not null,
  kategori text,
  tanggal text,
  deskripsi text,
  image_url text,
  rotate numeric default 0,
  sort_order integer default 0,
  is_active boolean default true,
  created_at timestamptz default now()
);

alter table public.gallery enable row level security;

-- Publik hanya membaca item aktif; hanya admin yang bisa mengubah.
drop policy if exists "public baca gallery aktif" on public.gallery;
create policy "public baca gallery aktif"
  on public.gallery for select to anon, authenticated
  using (is_active = true);

drop policy if exists "admin kelola gallery" on public.gallery;
create policy "admin kelola gallery"
  on public.gallery for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create index if not exists gallery_sort_idx on public.gallery (sort_order);

-- Seed: salin 5 foto galeri statis saat ini (hanya bila tabel masih kosong).
insert into public.gallery (judul, kategori, tanggal, deskripsi, image_url, rotate, sort_order)
select v.* from (values
  ('Workshop Kewirausahaan Berbasis Digital', 'Kegiatan', '14 September 2023',
   'Membangun bisnis dan menghasilkan income dengan kreativitas desain dan animasi, agenda SMK PK.',
   '/images/galeri/1.jpg', -5::numeric, 1),
  ('Malam Bina Iman dan Taqwa', 'Kegiatan', '17 September 2023',
   'Sosialisasi ibadah praktis sesuai sunnah untuk meningkatkan kualitas iman dan taqwa siswa.',
   '/images/galeri/2.jpg', 4::numeric, 2),
  ('Workshop RTL Upskilling & Reskilling DKV', 'Kegiatan', '9 September 2023',
   'Mengupgrade ilmu pengetahuan dan keterampilan khususnya di bidang videografi.',
   '/images/galeri/3.jpg', -3::numeric, 3),
  ('Ujian Kompetensi Keahlian', 'Prestasi', 'T.A 2022/2023',
   'Pelaksanaan Ujian Kompetensi Keahlian SMK Muhammadiyah 8 Medan.',
   '/images/galeri/4.jpg', 5::numeric, 4),
  ('Gedung SMK Muhammadiyah 8 Medan', 'Fasilitas', 'Fasilitas Utama',
   'Gedung pembelajaran yang representatif dan nyaman untuk kegiatan belajar siswa.',
   '/images/galeri/5.jpg', -4::numeric, 5)
) as v(judul, kategori, tanggal, deskripsi, image_url, rotate, sort_order)
where not exists (select 1 from public.gallery);
