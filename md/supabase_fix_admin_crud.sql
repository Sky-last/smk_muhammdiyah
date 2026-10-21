-- ============================================================
-- PERBAIKAN CRUD ADMIN (idempotent, aman dijalankan berulang)
--
-- Gejala yang ditangani:
--   - Simpan/hapus guru, jurusan, eskul, fasilitas, galeri gagal
--   - Error "column ... does not exist" / "violates row-level security"
--   - Data Siswa tetap bisa karena create memakai RPC security definer
--     yang tidak melewati RLS tabel, sedangkan CRUD CMS menulis
--     langsung ke tabel.
--
-- Jalankan sekali di Supabase SQL Editor. Script ini:
--   1. Memastikan is_admin() benar + hak eksekusi
--   2. Menambah kolom CMS yang mungkin belum ada
--   3. Membuat tabel eskul/fasilitas/galeri bila belum ada
--   4. Mengaktifkan RLS + policy admin di semua tabel konten
--   5. Memastikan bucket storage CMS + policy-nya
--   6. Menampilkan hasil verifikasi
-- ============================================================

-- ------------------------------------------------------------
-- 1. HELPER ADMIN
-- ------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- ------------------------------------------------------------
-- 2. KOLOM CMS JURUSAN
-- ------------------------------------------------------------
alter table public.majors
  add column if not exists tagline text,
  add column if not exists warna text,
  add column if not exists warna_soft text,
  add column if not exists ikon text,
  add column if not exists kurikulum jsonb default '[]',
  add column if not exists fasilitas jsonb default '[]',
  add column if not exists karir jsonb default '[]',
  add column if not exists sertifikasi jsonb default '[]',
  add column if not exists foto_url text,
  add column if not exists is_active boolean default true;

-- ------------------------------------------------------------
-- 3. KOLOM CMS GURU
-- ------------------------------------------------------------
alter table public.teachers
  add column if not exists gelar text,
  add column if not exists department text,
  add column if not exists email text,
  add column if not exists jam_kerja text,
  add column if not exists foto_url text,
  add column if not exists is_active boolean default true,
  add column if not exists sort_order integer default 0,
  add column if not exists profile_id uuid references public.profiles(id) on delete set null;

-- sertifikasi lama bertipe text -> jadikan jsonb (dipakai CMS & landing)
do $$
begin
  if (select data_type from information_schema.columns
      where table_schema = 'public' and table_name = 'teachers'
        and column_name = 'sertifikasi') = 'text' then
    alter table public.teachers
      alter column sertifikasi type jsonb using to_jsonb(sertifikasi);
  end if;
end $$;

-- ------------------------------------------------------------
-- 4. TABEL ESKUL & FASILITAS (buat bila belum ada)
-- ------------------------------------------------------------
create table if not exists public.eskul (
  id uuid primary key default gen_random_uuid(),
  nama text unique not null,
  kategori text,
  image_url text,
  warna text,
  warna_soft text,
  deskripsi text,
  jadwal text,
  pembina text,
  prestasi text,
  jumlah_anggota integer default 0,
  max_anggota integer,
  is_active boolean default true,
  created_at timestamptz default now()
);

alter table public.eskul
  add column if not exists kategori text,
  add column if not exists image_url text,
  add column if not exists warna text,
  add column if not exists warna_soft text,
  add column if not exists deskripsi text,
  add column if not exists jadwal text,
  add column if not exists pembina text,
  add column if not exists prestasi text,
  add column if not exists jumlah_anggota integer default 0,
  add column if not exists max_anggota integer,
  add column if not exists is_active boolean default true;

create table if not exists public.facilities (
  id uuid primary key default gen_random_uuid(),
  judul text not null,
  kategori text,
  image_url text,
  specs text,
  deskripsi text,
  tags jsonb default '[]',
  badge text,
  is_active boolean default true,
  sort_order integer default 0,
  created_at timestamptz default now()
);

alter table public.facilities
  add column if not exists kategori text,
  add column if not exists image_url text,
  add column if not exists specs text,
  add column if not exists deskripsi text,
  add column if not exists tags jsonb default '[]',
  add column if not exists badge text,
  add column if not exists is_active boolean default true,
  add column if not exists sort_order integer default 0;

-- ------------------------------------------------------------
-- 5. TABEL GALERI (buat bila belum ada)
-- ------------------------------------------------------------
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

alter table public.gallery
  add column if not exists kategori text,
  add column if not exists tanggal text,
  add column if not exists deskripsi text,
  add column if not exists image_url text,
  add column if not exists rotate numeric default 0,
  add column if not exists sort_order integer default 0,
  add column if not exists is_active boolean default true;

-- ------------------------------------------------------------
-- 6. KOLOM TABEL LAIN YANG DIPAKAI FRONTEND
-- ------------------------------------------------------------
alter table public.videos
  add column if not exists kreator text,
  add column if not exists software jsonb default '[]',
  add column if not exists durasi_text text,
  add column if not exists deskripsi text;

alter table public.classes
  add column if not exists wali_kelas_id uuid references public.teachers(id) on delete set null;

alter table public.schedules
  add column if not exists ruang text;

alter table public.suggestions
  add column if not exists kategori text;

-- ------------------------------------------------------------
-- 7. RLS: ADMIN BOLEH KELOLA SEMUA TABEL KONTEN
-- ------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'majors','teachers','site_settings','videos','classes','students',
    'eskul','facilities','gallery','suggestions','ppdb_registrations'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "admin full akses %I" on public.%I', t, t);
    execute format(
      'create policy "admin full akses %I" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())',
      t, t
    );
  end loop;
end $$;

-- ------------------------------------------------------------
-- 8. PUBLIC READ (konten landing page)
-- ------------------------------------------------------------
drop policy if exists "public baca jurusan aktif" on public.majors;
create policy "public baca jurusan aktif"
  on public.majors for select to anon, authenticated
  using (is_active = true);

drop policy if exists "public baca guru aktif" on public.teachers;
create policy "public baca guru aktif"
  on public.teachers for select to anon, authenticated
  using (is_active = true);

drop policy if exists "public baca settings" on public.site_settings;
create policy "public baca settings"
  on public.site_settings for select to anon, authenticated
  using (true);

drop policy if exists "public baca eskul aktif" on public.eskul;
create policy "public baca eskul aktif"
  on public.eskul for select to anon, authenticated
  using (is_active = true);

drop policy if exists "public baca fasilitas aktif" on public.facilities;
create policy "public baca fasilitas aktif"
  on public.facilities for select to anon, authenticated
  using (is_active = true);

drop policy if exists "public baca gallery aktif" on public.gallery;
create policy "public baca gallery aktif"
  on public.gallery for select to anon, authenticated
  using (is_active = true);

-- ------------------------------------------------------------
-- 9. HAK AKSES TABEL (jika grant pernah hilang/tertimpa)
-- ------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on public.majors, public.teachers, public.site_settings,
  public.eskul, public.facilities, public.gallery to anon, authenticated;
grant select, insert, update, delete on public.majors, public.teachers,
  public.site_settings, public.eskul, public.facilities, public.gallery,
  public.classes, public.students, public.suggestions,
  public.ppdb_registrations to authenticated;

-- ------------------------------------------------------------
-- 10. STORAGE FOTO CMS
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public) values
  ('branding',       'branding',       true),
  ('teacher-photos', 'teacher-photos', true),
  ('eskul',          'eskul',          true),
  ('fasilitas',      'fasilitas',      true),
  ('galeri',         'galeri',         true)
on conflict (id) do update set public = true;

drop policy if exists "public baca foto cms" on storage.objects;
create policy "public baca foto cms"
  on storage.objects for select to anon, authenticated
  using (bucket_id in ('branding', 'teacher-photos', 'eskul', 'fasilitas', 'galeri'));

drop policy if exists "admin kelola foto cms" on storage.objects;
create policy "admin kelola foto cms"
  on storage.objects for all to authenticated
  using (public.is_admin() and bucket_id in ('branding', 'teacher-photos', 'eskul', 'fasilitas', 'galeri'))
  with check (public.is_admin() and bucket_id in ('branding', 'teacher-photos', 'eskul', 'fasilitas', 'galeri'));

-- ------------------------------------------------------------
-- 11. VERIFIKASI
-- ------------------------------------------------------------
select 'KOLOM CMS' as bagian, table_name, column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and (table_name, column_name) in (
    ('majors', 'tagline'), ('majors', 'warna'), ('majors', 'kurikulum'),
    ('majors', 'fasilitas'), ('majors', 'karir'), ('majors', 'sertifikasi'),
    ('teachers', 'department'), ('teachers', 'email'), ('teachers', 'jam_kerja'),
    ('teachers', 'sertifikasi'), ('gallery', 'is_active'), ('facilities', 'tags')
  )
order by table_name, column_name;

select 'POLICY ADMIN' as bagian, tablename, policyname, cmd
from pg_policies
where schemaname = 'public'
  and policyname like 'admin full akses %'
order by tablename;

select 'CEK ADMIN' as bagian, p.nama, p.role
from public.profiles p
where p.role = 'admin';
