-- ############################################################
-- # SMK MAPAN — SETUP_FULL.sql (Fase 1–3, sekali paste)      #
-- # Gabungan schema inti + modul fitur + CBT session guard.  #
-- # Idempotent: aman dijalankan ulang. Jalankan di Supabase  #
-- # Dashboard -> SQL Editor -> New query -> paste -> Run.    #
-- #                                                          #
-- # Akun demo TIDAK termasuk (Fase 4). Setelah ini jalankan: #
-- #   supabase_rebuild_demo_users.sql  (admin + siswa)       #
-- #   supabase_seed_guru.sql           (guru)                #
-- ############################################################


-- ============================================================
-- [1/9] SUMBER: supabase_all_in_one.sql
-- ============================================================

-- ============================================================
-- SMK MAPAN — SUPABASE ALL-IN-ONE
-- Gabungan: supabase_schema.sql + supabase_rls.sql
--           + supabase_lms.sql + supabase_frontend_sync.sql
--
-- Cara pakai: Supabase Dashboard → SQL Editor → New query →
-- paste SELURUH file ini → Run. Tunggu sampai selesai.
-- Aman dijalankan ulang (idempotent).
-- Total: 24 tabel + RLS + Auth trigger + Storage + seed data.
-- ============================================================


-- ############################################################
-- # BAGIAN: supabase_schema.sql
-- ############################################################

-- ============================================================
-- SKEMA DATABASE — SMK Muhammadiyah 8 Medan (Website + Mapan LMS)
-- Cara pakai: Supabase Dashboard → SQL Editor → New query →
-- paste seluruh file ini → Run
-- Aman dijalankan ulang (IF NOT EXISTS + ON CONFLICT DO NOTHING)
-- ============================================================

-- ------------------------------------------------------------
-- 1. PROFILES (role user, terhubung ke Supabase Auth)
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nama text not null,
  role text not null default 'siswa' check (role in ('admin','guru','siswa')),
  foto_url text,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 2. MAJORS (jurusan: TKJ / DKV / AKL)
-- ------------------------------------------------------------
create table if not exists public.majors (
  id uuid primary key default gen_random_uuid(),
  kode text unique not null,               -- 'TKJ', 'DKV', 'AKL'
  nama text not null,
  biaya_pendaftaran integer not null default 0,
  spp_bulanan integer not null default 0,
  materi jsonb not null default '[]',      -- array string kurikulum
  deskripsi text,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 3. TEACHERS (direktori guru)
-- ------------------------------------------------------------
create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  gelar text,
  jabatan text,
  sertifikasi text,
  foto_url text,
  bio text,
  is_active boolean default true,
  sort_order integer default 0,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 4. SITE_SETTINGS (top bar, hero, kontak, status PPDB)
-- ------------------------------------------------------------
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 5. ANNOUNCEMENTS (pengumuman)
-- ------------------------------------------------------------
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  judul text not null,
  isi text not null,
  target_role text default 'semua' check (target_role in ('semua','siswa','guru')),
  published_at timestamptz,
  is_published boolean default false,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 6. VIDEOS (showreel, modul, dokumenter)
-- ------------------------------------------------------------
create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  judul text not null,
  episode_no integer,
  kategori text not null default 'showreel'
    check (kategori in ('showreel','modul','dokumenter')),
  video_url text,
  thumbnail_url text,
  durasi_detik integer,
  is_published boolean default false,
  sort_order integer default 0,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 7. LAB_MODULES (modul lab virtual per jurusan)
-- ------------------------------------------------------------
create table if not exists public.lab_modules (
  id uuid primary key default gen_random_uuid(),
  major_id uuid references public.majors(id) on delete set null,
  judul text not null,
  deskripsi text,
  embed_url text,
  is_published boolean default false,
  sort_order integer default 0,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 8. SUGGESTIONS (form saran / kontak)
-- ------------------------------------------------------------
create table if not exists public.suggestions (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  email text,
  no_hp text,
  pesan text not null,
  status text not null default 'baru'
    check (status in ('baru','dibaca','ditindaklanjuti')),
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 9. PPDB_REGISTRATIONS (pra-pendaftaran siswa baru)
-- ------------------------------------------------------------
create table if not exists public.ppdb_registrations (
  id uuid primary key default gen_random_uuid(),
  nama_lengkap text not null,
  nisn text,
  asal_sekolah text,
  no_hp text not null,
  email text,
  major_id uuid references public.majors(id) on delete set null,
  gelombang text default 'Gelombang I',
  status text not null default 'pending'
    check (status in ('pending','diterima','ditolak','dicadangkan')),
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 10. CLASSES, SUBJECTS, SCHEDULES (jadwal LMS)
-- ------------------------------------------------------------
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  major_id uuid references public.majors(id) on delete cascade,
  tingkat integer check (tingkat in (10,11,12)),
  nama text not null,                      -- mis. 'XII TKJ 1'
  tahun_ajaran text not null,              -- mis. '2026/2027'
  wali_kelas_id uuid references public.teachers(id) on delete set null,
  created_at timestamptz default now()
);

-- Untuk database yang tabel classes-nya dibuat sebelum fitur wali kelas ada:
alter table public.classes
  add column if not exists wali_kelas_id uuid references public.teachers(id) on delete set null;

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  major_id uuid references public.majors(id) on delete set null,
  kode text,
  nama text not null,
  created_at timestamptz default now()
);

create table if not exists public.schedules (
  id uuid primary key default gen_random_uuid(),
  class_id uuid references public.classes(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  teacher_id uuid references public.teachers(id) on delete set null,
  hari text not null
    check (hari in ('senin','selasa','rabu','kamis','jumat','sabtu')),
  jam_mulai time not null,
  jam_selesai time not null,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 11. STUDENTS (data siswa, opsional terhubung ke auth)
-- ------------------------------------------------------------
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  nis text unique,
  nama text not null,
  class_id uuid references public.classes(id) on delete set null,
  no_hp text,
  alamat text,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 12. CBT: EXAMS, QUESTIONS, ATTEMPTS, ANSWERS
-- ------------------------------------------------------------
create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid references public.subjects(id) on delete set null,
  teacher_id uuid references public.teachers(id) on delete set null,
  judul text not null,
  deskripsi text,
  durasi_menit integer not null default 60,
  waktu_mulai timestamptz,
  waktu_selesai timestamptz,
  is_active boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid references public.exams(id) on delete cascade,
  tipe text not null default 'pg' check (tipe in ('pg','essay')),
  pertanyaan text not null,
  opsi jsonb default '[]',                -- array string untuk PG
  kunci_jawaban text,                     -- mis. 'A' untuk PG
  bobot integer not null default 1,
  created_at timestamptz default now()
);

create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid references public.exams(id) on delete cascade,
  student_id uuid references public.students(id) on delete cascade,
  token text unique not null default encode(gen_random_bytes(16),'hex'),
  dimulai_at timestamptz default now(),
  dikumpulkan_at timestamptz,
  nilai_akhir numeric(5,2),
  status text not null default 'berjalan'
    check (status in ('berjalan','dikumpulkan','dinilai')),
  created_at timestamptz default now()
);

create table if not exists public.answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid references public.attempts(id) on delete cascade,
  question_id uuid references public.questions(id) on delete cascade,
  jawaban text,
  benar boolean,
  skor numeric(5,2),
  created_at timestamptz default now(),
  unique (attempt_id, question_id)
);

-- ============================================================
-- ROW LEVEL SECURITY: aktif di semua tabel.
-- Default: tidak ada policy = tolak semua untuk anon/authenticated.
-- service_role (dipakai Laravel server-side) selalu bypass RLS,
-- jadi API Laravel tetap jalan normal.
-- ============================================================
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','majors','teachers','site_settings','announcements',
    'videos','lab_modules','suggestions','ppdb_registrations',
    'classes','subjects','schedules','students',
    'exams','questions','attempts','answers'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ============================================================
-- SEED DATA (dari PRD v2.0)
-- ============================================================

-- Jurusan + biaya
insert into public.majors (kode, nama, biaya_pendaftaran, spp_bulanan, materi, deskripsi) values
('TKJ','Teknik Komputer dan Jaringan',825000,275000,
 '["Administrasi Infrastruktur Jaringan","Jaringan Nirkabel/WAN","Layanan Jaringan","Perakitan Komputer","Sistem Operasi"]',
 'Program keahlian jaringan komputer, server, dan infrastruktur IT.'),
('DKV','Desain Komunikasi Visual',825000,300000,
 '["Digital Marketing","Desain Grafis/Vektor","Videografi","Fotografi","Motion Animator"]',
 'Program keahlian desain grafis, multimedia, dan industri kreatif.'),
('AKL','Akuntansi & Keuangan Lembaga',825000,275000,
 '["Bisnis & Administrasi Umum","Akuntansi Dagang & Manufaktur","Akuntansi Lembaga Pemerintah","Komputer Akuntansi (MYOB/Accurate)"]',
 'Program keahlian akuntansi, keuangan, dan administrasi perkantoran.')
on conflict (kode) do nothing;

-- Guru (dari PRD)
insert into public.teachers (nama, gelar, jabatan, sertifikasi, bio, sort_order) values
('Agung Didik Sinugroho','S.Pd','Guru Bahasa Inggris','Pengajar Aktif LMS','Guru Bahasa Inggris dan pengajar aktif di Mapan Learning Ecosystem.',1),
('Rahmat Hidayat','S.Kom','Ketua Jurusan TKJ','MikroTik MTCNA / Cisco Academy Instructor','Ketua Jurusan TKJ, instruktur jaringan tersertifikasi industri.',2),
('Siti Nurhaliza','M.Ds','Ketua Jurusan DKV','Adobe Certified Associate','Ketua Jurusan DKV, praktisi desain dan multimedia.',3),
('Fatimah Azzahra','S.E., M.Si','Ketua Jurusan AKL','Asesor LSP-P1 BNSP','Ketua Jurusan AKL, asesor kompetensi bersertifikasi BNSP.',4)
on conflict do nothing;

-- Pengaturan situs (top bar, kontak, status PPDB)
insert into public.site_settings (key, value) values
('topbar', '{"hotline":"0813-7080-6663","npsn":"10210871","akreditasi":"A","ppdb_status":"PPDB Gelombang I Dibuka"}'),
('kontak', '{"alamat":"Jl. Gedung Arca No. 52, Medan Kota, Sumatera Utara","jam_pelayanan":"Senin–Sabtu 07.30–16.00 WIB"}'),
('hero', '{"judul":"Selamat Datang di SMK Pusat Keunggulan SMK Muhammadiyah 08 Medan","deskripsi":"Mencetak generasi terampil, siap kerja di dunia industri, dan berkarakter Islami."}')
on conflict (key) do nothing;

-- Selesai. Cek di Table Editor: 17 tabel harus muncul semua. ✅

-- ############################################################
-- # BAGIAN: supabase_rls.sql
-- ############################################################

-- ============================================================
-- RLS POLICIES + AUTH TRIGGER + STORAGE
-- SMK Muhammadiyah 8 Medan
-- Cara pakai: jalankan SETELAH supabase_schema.sql
-- Supabase Dashboard → SQL Editor → New query → paste → Run
-- ============================================================

-- ------------------------------------------------------------
-- 0. HELPER: cek apakah user login adalah admin
-- (security definer = bypass RLS profiles biar nggak rekursi)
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

-- ------------------------------------------------------------
-- 0b. HELPER: id guru & id kelas dari user yang login
-- (dipakai banyak policy di bawah)
-- ------------------------------------------------------------
create or replace function public.my_teacher_id()
returns uuid
language sql
security definer
set search_path = public
as $$
  select id from public.teachers where profile_id = auth.uid() limit 1;
$$;

create or replace function public.my_class_id()
returns uuid
language sql
security definer
set search_path = public
as $$
  select class_id from public.students where profile_id = auth.uid() limit 1;
$$;

-- ------------------------------------------------------------
-- 1. AUTH TRIGGER: tiap user baru otomatis dapat row profiles
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nama, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nama', 'Pengguna Baru'),
    'siswa'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- 2. PUBLIC READ (tanpa login): konten website
-- ============================================================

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

drop policy if exists "public baca pengumuman published" on public.announcements;
create policy "public baca pengumuman published"
  on public.announcements for select to anon, authenticated
  using (is_published = true);

drop policy if exists "public baca video published" on public.videos;
create policy "public baca video published"
  on public.videos for select to anon, authenticated
  using (is_published = true);

drop policy if exists "public baca lab published" on public.lab_modules;
create policy "public baca lab published"
  on public.lab_modules for select to anon, authenticated
  using (is_published = true);

drop policy if exists "public baca kelas & mapel" on public.classes;
create policy "public baca kelas & mapel"
  on public.classes for select to anon, authenticated
  using (true);

drop policy if exists "public baca mapel" on public.subjects;
create policy "public baca mapel"
  on public.subjects for select to anon, authenticated
  using (true);

drop policy if exists "public baca jadwal" on public.schedules;
create policy "public baca jadwal"
  on public.schedules for select to anon, authenticated
  using (true);

-- ============================================================
-- 3. PUBLIC INSERT: form saran & PPDB (tanpa login)
-- ============================================================

drop policy if exists "public kirim saran" on public.suggestions;
create policy "public kirim saran"
  on public.suggestions for insert to anon, authenticated
  with check (true);

drop policy if exists "public daftar ppdb" on public.ppdb_registrations;
create policy "public daftar ppdb"
  on public.ppdb_registrations for insert to anon, authenticated
  with check (true);

-- ============================================================
-- 4. AUTHENTICATED: data milik sendiri
-- ============================================================

drop policy if exists "user baca profil sendiri" on public.profiles;
create policy "user baca profil sendiri"
  on public.profiles for select to authenticated
  using (id = auth.uid());

drop policy if exists "user update profil sendiri" on public.profiles;
create policy "user update profil sendiri"
  on public.profiles for update to authenticated
  using (id = auth.uid());

drop policy if exists "siswa baca data siswa sendiri" on public.students;
create policy "siswa baca data siswa sendiri"
  on public.students for select to authenticated
  using (profile_id = auth.uid());

drop policy if exists "siswa lihat ujian aktif" on public.exams;
create policy "siswa lihat ujian aktif"
  on public.exams for select to authenticated
  using (is_active = true);

-- Guru: kelola ujian & soal miliknya sendiri
-- (siswa TIDAK punya akses langsung ke tabel questions sama sekali)
drop policy if exists "guru kelola ujian sendiri" on public.exams;
create policy "guru kelola ujian sendiri"
  on public.exams for all to authenticated
  using (teacher_id = public.my_teacher_id())
  with check (teacher_id = public.my_teacher_id());

drop policy if exists "guru kelola soal sendiri" on public.questions;
create policy "guru kelola soal sendiri"
  on public.questions for all to authenticated
  using (
    exam_id in (select id from public.exams where teacher_id = public.my_teacher_id())
  )
  with check (
    exam_id in (select id from public.exams where teacher_id = public.my_teacher_id())
  );

-- View TANPA kunci_jawaban → inilah yang dipakai frontend siswa.
-- View dibuat oleh postgres (bypass RLS) dan hanya menampilkan soal
-- dari ujian yang aktif, jadi kunci jawaban tidak pernah bocor ke siswa.
create or replace view public.questions_safe as
  select q.id, q.exam_id, q.tipe, q.pertanyaan, q.opsi, q.bobot, q.created_at, q.gambar_url
  from public.questions q
  join public.exams e on e.id = q.exam_id
  where e.is_active = true;

grant select on public.questions_safe to authenticated;

drop policy if exists "siswa mulai attempt sendiri" on public.attempts;
create policy "siswa mulai attempt sendiri"
  on public.attempts for insert to authenticated
  with check (
    student_id in (select id from public.students where profile_id = auth.uid())
    and exists (
      select 1 from public.exams e
      where e.id = exam_id and e.is_active = true
    )
  );

drop policy if exists "siswa baca attempt sendiri" on public.attempts;
create policy "siswa baca attempt sendiri"
  on public.attempts for select to authenticated
  using (
    student_id in (select id from public.students where profile_id = auth.uid())
  );

drop policy if exists "siswa jawab soal attempt sendiri" on public.answers;
create policy "siswa jawab soal attempt sendiri"
  on public.answers for insert to authenticated
  with check (
    attempt_id in (
      select a.id from public.attempts a
      join public.students s on s.id = a.student_id
      where s.profile_id = auth.uid() and a.status = 'berjalan'
    )
  );

drop policy if exists "siswa baca jawaban sendiri" on public.answers;
create policy "siswa baca jawaban sendiri"
  on public.answers for select to authenticated
  using (
    attempt_id in (
      select a.id from public.attempts a
      join public.students s on s.id = a.student_id
      where s.profile_id = auth.uid()
    )
  );

-- ============================================================
-- 5. ADMIN: akses penuh konten + moderasi
-- ============================================================

-- Admin: full akses ke tabel konten
do $$
declare t text;
begin
  foreach t in array array[
    'majors','teachers','site_settings','announcements','videos',
    'lab_modules','classes','subjects','schedules','students',
    'exams','questions'
  ]
  loop
    execute format('drop policy if exists "admin full akses %I" on public.%I', t, t);
    execute format(
      'create policy "admin full akses %I" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())',
      t, t
    );
  end loop;
end $$;

-- Admin: moderasi saran & PPDB (baca + update status)
drop policy if exists "admin baca saran" on public.suggestions;
create policy "admin baca saran"
  on public.suggestions for select to authenticated
  using (public.is_admin());

drop policy if exists "admin update saran" on public.suggestions;
create policy "admin update saran"
  on public.suggestions for update to authenticated
  using (public.is_admin());

drop policy if exists "admin baca ppdb" on public.ppdb_registrations;
create policy "admin baca ppdb"
  on public.ppdb_registrations for select to authenticated
  using (public.is_admin());

drop policy if exists "admin update ppdb" on public.ppdb_registrations;
create policy "admin update ppdb"
  on public.ppdb_registrations for update to authenticated
  using (public.is_admin());

-- Admin: lihat semua attempt/answer (koreksi & rekap nilai)
drop policy if exists "admin baca attempts" on public.attempts;
create policy "admin baca attempts"
  on public.attempts for select to authenticated
  using (public.is_admin());

drop policy if exists "admin update attempts" on public.attempts;
create policy "admin update attempts"
  on public.attempts for update to authenticated
  using (public.is_admin());

drop policy if exists "admin baca answers" on public.answers;
create policy "admin baca answers"
  on public.answers for select to authenticated
  using (public.is_admin());

-- Admin: kelola profiles (ubah role)
drop policy if exists "admin baca profiles" on public.profiles;
create policy "admin baca profiles"
  on public.profiles for select to authenticated
  using (public.is_admin());

drop policy if exists "admin update profiles" on public.profiles;
create policy "admin update profiles"
  on public.profiles for update to authenticated
  using (public.is_admin());

-- ============================================================
-- 6. STORAGE BUCKETS
-- ============================================================

insert into storage.buckets (id, name, public) values
  ('teacher-photos', 'teacher-photos', true),
  ('thumbnails',     'thumbnails',     true),
  ('dokumen',        'dokumen',        false)
on conflict (id) do nothing;

-- Public: baca file di bucket publik
drop policy if exists "public baca file publik" on storage.objects;
create policy "public baca file publik"
  on storage.objects for select to anon, authenticated
  using (bucket_id in ('teacher-photos', 'thumbnails'));

-- Admin: upload/update/hapus file
drop policy if exists "admin kelola file" on storage.objects;
create policy "admin kelola file"
  on storage.objects for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Selesai. Tes cepat:
-- 1. Tanpa login: select * from majors → harus bisa
-- 2. Tanpa login: insert ke suggestions → harus bisa
-- 3. Tanpa login: select * from ppdb_registrations → harus DITOLAK ✅

-- ############################################################
-- # BAGIAN: supabase_lms.sql
-- ############################################################

-- ============================================================
-- TAMBAHAN LMS: Dashboard Guru & Siswa
-- SMK Muhammadiyah 8 Medan
-- Cara pakai: jalankan SETELAH supabase_schema.sql & supabase_rls.sql
-- Supabase Dashboard → SQL Editor → New query → paste → Run
-- ============================================================

-- ------------------------------------------------------------
-- 1. TEACHERS: hubungkan data guru ke akun login
-- ------------------------------------------------------------
alter table public.teachers
  add column if not exists profile_id uuid references public.profiles(id) on delete set null;

drop index if exists teachers_profile_id_key;
create unique index teachers_profile_id_key
  on public.teachers (profile_id) where profile_id is not null;

-- ------------------------------------------------------------
-- 2. MATERIALS: materi yang di-upload guru
-- ------------------------------------------------------------
create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid references public.teachers(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  class_id uuid references public.classes(id) on delete set null,
  judul text not null,
  deskripsi text,
  tipe text not null default 'file'
    check (tipe in ('file','link','teks','video')),
  file_url text,
  is_published boolean default false,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 3. ASSIGNMENTS: tugas dari guru
-- ------------------------------------------------------------
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid references public.teachers(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  class_id uuid references public.classes(id) on delete set null,
  judul text not null,
  deskripsi text,
  deadline timestamptz,
  is_published boolean default false,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 4. SUBMISSIONS: pengumpulan tugas siswa
-- ------------------------------------------------------------
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid references public.assignments(id) on delete cascade,
  student_id uuid references public.students(id) on delete cascade,
  file_url text,
  catatan text,
  nilai numeric(5,2),
  feedback text,
  status text not null default 'dikumpulkan'
    check (status in ('dikumpulkan','dinilai','revisi')),
  dikumpulkan_at timestamptz default now(),
  dinilai_at timestamptz,
  unique (assignment_id, student_id)
);

alter table public.materials enable row level security;
alter table public.assignments enable row level security;
alter table public.submissions enable row level security;

-- (helper my_teacher_id() & my_class_id() sudah didefinisikan di supabase_rls.sql)

-- ============================================================
-- 6. RLS: MATERIALS
-- Guru: full akses hanya miliknya sendiri
-- Siswa: baca yang published & untuk kelasnya
-- ============================================================

drop policy if exists "guru kelola materi sendiri" on public.materials;
create policy "guru kelola materi sendiri"
  on public.materials for all to authenticated
  using (teacher_id = public.my_teacher_id())
  with check (teacher_id = public.my_teacher_id());

drop policy if exists "siswa baca materi kelasnya" on public.materials;
create policy "siswa baca materi kelasnya"
  on public.materials for select to authenticated
  using (is_published = true and class_id = public.my_class_id());

drop policy if exists "admin kelola materi" on public.materials;
create policy "admin kelola materi"
  on public.materials for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================
-- 7. RLS: ASSIGNMENTS (pola sama dengan materials)
-- ============================================================

drop policy if exists "guru kelola tugas sendiri" on public.assignments;
create policy "guru kelola tugas sendiri"
  on public.assignments for all to authenticated
  using (teacher_id = public.my_teacher_id())
  with check (teacher_id = public.my_teacher_id());

drop policy if exists "siswa baca tugas kelasnya" on public.assignments;
create policy "siswa baca tugas kelasnya"
  on public.assignments for select to authenticated
  using (is_published = true and class_id = public.my_class_id());

drop policy if exists "admin kelola tugas" on public.assignments;
create policy "admin kelola tugas"
  on public.assignments for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================
-- 8. RLS: SUBMISSIONS
-- Siswa: kumpul & lihat miliknya sendiri
-- Guru: baca & nilai submission untuk tugasnya sendiri
-- ============================================================

drop policy if exists "siswa kumpul tugas sendiri" on public.submissions;
create policy "siswa kumpul tugas sendiri"
  on public.submissions for insert to authenticated
  with check (
    student_id in (select id from public.students where profile_id = auth.uid())
    and exists (
      select 1 from public.assignments a
      where a.id = assignment_id
        and a.is_published = true
        and a.class_id = public.my_class_id()
    )
  );

drop policy if exists "siswa baca submission sendiri" on public.submissions;
create policy "siswa baca submission sendiri"
  on public.submissions for select to authenticated
  using (
    student_id in (select id from public.students where profile_id = auth.uid())
  );

drop policy if exists "guru baca submission tugasnya" on public.submissions;
create policy "guru baca submission tugasnya"
  on public.submissions for select to authenticated
  using (
    assignment_id in (
      select id from public.assignments where teacher_id = public.my_teacher_id()
    )
  );

drop policy if exists "guru nilai submission tugasnya" on public.submissions;
create policy "guru nilai submission tugasnya"
  on public.submissions for update to authenticated
  using (
    assignment_id in (
      select id from public.assignments where teacher_id = public.my_teacher_id()
    )
  );

drop policy if exists "admin kelola submissions" on public.submissions;
create policy "admin kelola submissions"
  on public.submissions for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================
-- 9. STORAGE: bucket materi & pengumpulan tugas
-- ============================================================

insert into storage.buckets (id, name, public) values
  ('materi', 'materi', true),
  ('tugas',  'tugas',  false)
on conflict (id) do nothing;

-- File materi: public bisa baca
drop policy if exists "public baca file materi" on storage.objects;
create policy "public baca file materi"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'materi');

-- Guru: upload materi
drop policy if exists "guru upload materi" on storage.objects;
create policy "guru upload materi"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'materi' and public.my_teacher_id() is not null);

-- Siswa: upload file tugas pengumpulan
drop policy if exists "siswa upload tugas" on storage.objects;
create policy "siswa upload tugas"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'tugas');

-- Guru & admin: baca file tugas yang dikumpulkan
drop policy if exists "guru baca file tugas" on storage.objects;
create policy "guru baca file tugas"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'tugas'
    and (public.is_admin() or public.my_teacher_id() is not null)
  );

-- Selesai. Alur setup dashboard guru/siswa:
-- 1. Admin daftarkan akun guru (Auth) → isi teachers.profile_id = id user tersebut
-- 2. Admin isi schedules: guru X ngajar mapel Y di kelas Z
-- 3. Admin isi students: siswa A di kelas Z (kolom class_id)
-- 4. Guru login → upload materi / buat tugas (otomatis teacher_id = dirinya)
-- 5. Siswa login → lihat materi & tugas sesuai kelasnya ✅

-- ############################################################
-- # BAGIAN: supabase_frontend_sync.sql
-- ############################################################

-- ============================================================
-- SYNC FRONTEND: penyesuaian skema dgn kebutuhan data FE
-- SMK Muhammadiyah 8 Medan
-- File ke-4. Jalankan SETELAH supabase_lms.sql
-- Supabase Dashboard → SQL Editor → New query → paste → Run
-- Aman dijalankan ulang.
-- ============================================================

-- ============================================================
-- A. MAJORS: kolom baru sesuai data frontend
-- ============================================================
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
  add column if not exists image_style text default 'icon';

-- pindahkan data materi lama ke kurikulum
update public.majors set kurikulum = materi
where kurikulum = '[]'::jsonb and materi <> '[]'::jsonb;

-- Update 3 jurusan dgn data lengkap dari frontend + tambah TBSM
insert into public.majors
  (kode, nama, biaya_pendaftaran, spp_bulanan, tagline, warna, warna_soft, ikon,
   kurikulum, fasilitas, karir, sertifikasi, deskripsi)
values
('TKJ','Teknik Komputer dan Jaringan',825000,275000,
 'Spesialis Cloud, Infrastruktur Jaringan & Cyber Security','#0284C7','#E0F2FE','Network',
 '["Administrasi Infrastruktur Jaringan (AIJ)","Administrasi Server Jaringan (ASJ)","Teknologi Jaringan Berbasis Luas (WAN & Fiber Optic)","Perakitan Komputer & Maintenance Hardware","Sistem Keamanan Jaringan & Cloud Computing","MikroTik Certified Network Associate (MTCNA)"]',
 '["Laboratorium Cisco Networking Academy","MikroTik Training Center & Routerboard Rack","Server Data Center Mandiri ber-AC","Fiber Optic Fusion Splicer Toolset","High-Speed Gigabit LAN & IoT Sandbox"]',
 '["Network Administrator","Cloud Infrastructure Specialist","IT Support & Systems Engineer","Cybersecurity Junior Analyst","Fiber Optic Technician"]',
 '["Cisco CCNA Introduction","MikroTik MTCNA","BNSP Klaster Jaringan Komputer"]',
 'Membekali siswa dengan keahlian perakitan komputer, manajemen server cloud, konfigurasi router Mikrotik & Cisco, fiber optic, serta administrasi sistem operasi jaringan modern.'),
('DKV','Desain Komunikasi Visual',825000,300000,
 'Pencipta Karya Animasi 3D, Motion Graphic & Creative Branding','#FF6B00','#FFF7ED','Palette',
 '["Motion Graphics & 3D Modeling (Blender & After Effects)","Desain Grafis Vektor & Ilustrasi Digital (Illustrator)","Videografi, Sinematografi & Editing Audio-Visual","Fotografi Studio & Lighting Commercial","Digital Marketing & Creative Content Strategy","UI/UX Design & Prototyping Web/Mobile"]',
 '["Creative Lab Workstation iMac & Core-i7","Soundproof Green Screen & Podcast Studio","Wacom & Huion Drawing Tablets","DSLR & Mirrorless 4K Cinema Camera Kits","Continuous Softbox & Strobe Lighting Sets"]',
 '["Motion Graphic Animator","Creative Director / Art Director","UI/UX Interface Designer","Professional Video Editor & Colorist","Commercial Photographer & Brand Strategist"]',
 '["Adobe Certified Associate (Illustrator & Premiere)","BNSP Pembuatan Desain Grafis"]',
 'Mengembangkan potensi visual siswa dalam pembuatan animasi motion graphics, branding visual perusahaan, video editing profesional, fotografi studio, serta UI/UX interface digital.'),
('AKL','Akuntansi & Keuangan Lembaga',825000,275000,
 'Ahli Pembukuan Modern, Perpajakan & Perbankan Syariah Digital','#059669','#ECFDF5','Calculator',
 '["Komputer Akuntansi (MYOB Premier & Accurate Accounting)","Akuntansi Perusahaan Jasa, Dagang & Manufaktur","Akuntansi Lembaga / Instansi Pemerintah","Praktikum Perpajakan (e-SPT & PPh / PPN)","Administrasi Perbankan Syariah & Lembaga Keuangan Mikro","Manajemen Kas Kecil & Spreadsheet Finansial Lanjut"]',
 '["Laboratorium Mini Bank Syariah Mapan","Tax Center Terpadu & Simulasi DJP Online","Ruang Komputer Akuntansi Terlisensi MYOB","Mesin Kasir POS & Penghitung Uang Otomatis","Sistem Pembukuan Cloud Terintegrasi"]',
 '["Staff Akuntan Publik / Junior Auditor","Customer Service & Teller Perbankan","Tax Compliance Specialist","Financial Budgeting Officer","Wirausahawan Mandiri Finansial"]',
 '["Sertifikasi Kompetensi BNSP Teknisi Akuntansi Yunior","Certified MYOB Professional"]',
 'Mempersiapkan tenaga akuntan muda yang cakap dalam pembukuan dagang & manufaktur, otomasi akuntansi komputer (MYOB/Accurate), laporan keuangan pemerintah, dan operasional perbankan syariah.'),
('TBSM','Teknik Sepeda Motor',825000,275000,
 'Teknisi Profesional Roda Dua, Injeksi Modern & Bengkel Resmi','#DC2626','#FEE2E2','Wrench',
 '["Pemeliharaan Mesin Sepeda Motor (PMSM)","Pemeliharaan Sasis & Sistem Suspensi (PKS)","Pemeliharaan Kelistrikan & Sensor Injeksi EFI","Diagnosis Kerusakan Komputerisasi (OBD Scanner)","Manajemen Pengelolaan Bengkel & Sparepart"]',
 '["Bengkel Praktik TBSM Standar ATPM","Unit Sepeda Motor Uji Praktik Injeksi Terbaru","Hydraulic Bike Lift & Diagnostic Scanner","Toolbox Mekanik Lengkap Berstandar Industri"]',
 '["Teknisi Bengkel Resmi ATPM","Service Advisor Sepeda Motor","Owner & Wirausaha Bengkel Mandiri","Quality Control Mekanik Perakitan"]',
 '["BNSP Teknisi Sepeda Motor","Sertifikasi Uji Emisi & EFI"]',
 'Program keahlian teknik mekanik sepeda motor berstandar bengkel ATPM resmi. Mempelajari sistem kelistrikan injeksi EFI, overhaul mesin, sistem rem ABS, dan manajemen wirausaha bengkel modern.')
on conflict (kode) do update set
  nama = excluded.nama,
  biaya_pendaftaran = excluded.biaya_pendaftaran,
  spp_bulanan = excluded.spp_bulanan,
  tagline = excluded.tagline,
  warna = excluded.warna,
  warna_soft = excluded.warna_soft,
  ikon = excluded.ikon,
  kurikulum = excluded.kurikulum,
  fasilitas = excluded.fasilitas,
  karir = excluded.karir,
  sertifikasi = excluded.sertifikasi,
  deskripsi = excluded.deskripsi;

-- ============================================================
-- B. TEACHERS: kolom baru + sertifikasi jadi jsonb + seed 24 guru asli
-- ============================================================
alter table public.teachers
  add column if not exists department text,
  add column if not exists email text,
  add column if not exists jam_kerja text;

do $$
begin
  if (select data_type from information_schema.columns
      where table_schema = 'public' and table_name = 'teachers'
        and column_name = 'sertifikasi') = 'text' then
    alter table public.teachers
      alter column sertifikasi type jsonb using to_jsonb(sertifikasi);
  end if;
end $$;

-- Nama guru tidak dipaksa unik: dua guru bisa bernama sama dan CMS membuat
-- baris draf dengan nama placeholder, sehingga unique index lama membuat
-- insert guru baru gagal ("duplicate key value ... teachers_nama_key").
drop index if exists public.teachers_nama_key;
create index if not exists teachers_nama_idx on public.teachers (nama);

-- Hapus 4 nama placeholder dari PRD (tidak ada di data asli sekolah)
delete from public.teachers
where nama in ('Agung Didik Sinugroho','Rahmat Hidayat','Siti Nurhaliza','Fatimah Azzahra');

-- Seed hanya berjalan sekali: tanpa unique index pada nama, ON CONFLICT (nama)
-- tidak punya target lagi, jadi sisipan dijaga dengan pengecekan baris seed.
do $$
begin
  if not exists (select 1 from public.teachers where sort_order = 1) then
    insert into public.teachers
      (nama, jabatan, department, email, jam_kerja, bio, sertifikasi, sort_order)
    values
('Luliadi, M.Pd','Kepala Sekolah','Pimpinan Sekolah','luliadi@smkmuh8medan.sch.id','Senin – Jumat (07.30 – 16.00 WIB)',
 'Memimpin SMK Muhammadiyah 8 Medan menuju predikat SMK Pusat Keunggulan dengan fokus kurikulum berbasis industri 4.0 dan nilai-nilai Islami.',
 '["Kepala Sekolah Penggerak","Asesor Pendidikan Vokasi","Magister Pendidikan"]',1),
('Sulastri, S.Pd.I','Wakil Kepala Bidang Kurikulum','Kurikulum & Akademik','sulastri@smkmuh8medan.sch.id','Senin – Kamis (08.00 – 15.30 WIB)',
 'Bertanggung jawab menyinkronkan kurikulum sekolah dengan kebutuhan industri serta penguatan karakter Al-Islam dan Kemuhammadiyahan.',
 '["Penyusun Kurikulum Merdeka Vokasi","Pelatih Pembelajaran Aktif"]',2),
('Ahmad Antoni, A.Md','Wakil Kepala Bidang Kesiswaan','Kesiswaan & Ekstrakurikuler','ahmad.antoni@smkmuh8medan.sch.id','Senin – Jumat (07.30 – 16.00 WIB)',
 'Membimbing kedisiplinan, organisasi IPM, ekstrakurikuler Tapak Suci, seni musik, dan pembentukan karakter kepemimpinan siswa.',
 '["Pembina IPM & Kedisiplinan","Instruktur Karakter Vokasi"]',3),
('Muhammad Fitra Aldy, A.Md','Guru Produktif TKJ','Teknik Komputer & Jaringan','fitra.aldy@smkmuh8medan.sch.id','Senin – Kamis (08.00 – 15.00 WIB)',
 'Instruktur perakitan server, routing MikroTik, konfigurasi jaringan fiber optic, dan keamanan data center mandiri.',
 '["MikroTik MTCNA","Cisco Certified","Spesialis Cloud Network"]',4),
('M. Fansuri Syuhada, A.Md MM','Guru Produktif DKV','Desain Komunikasi Visual','fansuri.syuhada@smkmuh8medan.sch.id','Senin – Jumat (08.00 – 15.30 WIB)',
 'Membina siswa dalam produksi video sinematik, motion graphic 3D, ilustrasi digital, dan fotografi komersial.',
 '["Adobe Certified Expert","Creative Director Multimedia","Motion Specialist"]',5),
('Drs. Surip','Guru Produktif Akuntansi','Akuntansi & Keuangan Lembaga','surip@smkmuh8medan.sch.id','Senin – Kamis (08.00 – 14.30 WIB)',
 'Pengajar senior akuntansi keuangan, pembukuan dagang/manufaktur, dan otomasi pembukuan digital mini bank sekolah.',
 '["Certified MYOB Professional","Asesor Kompetensi BNSP","Konsultan Pajak"]',6),
('Muhammad Fauzul Iryandi, S.Kom','Guru Produktif TKJ','Teknik Komputer & Jaringan','fauzul.iryandi@smkmuh8medan.sch.id','Senin – Jumat (08.00 – 15.00 WIB)',
 'Fokus pada praktikum administrasi server Linux, routing OSPF Mikrotik, dan implementasi jaringan nirkabel enterprise.',
 '["BNSP Network Administrator","Linux Server Specialist"]',7),
('Rafika Sari, S.Kom','Guru Produktif TKJ','Teknik Komputer & Jaringan','rafika.sari@smkmuh8medan.sch.id','Senin – Kamis (08.00 – 15.00 WIB)',
 'Mengembangkan modul praktikum hardware komputer, sistem operasi jaringan, dan troubleshooting perangkat jaringan.',
 '["IT Support Specialist","Instruktur Cisco IT Essentials"]',8),
('Tengku Ahmad Faisal, S.I.Kom','Guru Produktif DKV','Desain Komunikasi Visual','ahmad.faisal@smkmuh8medan.sch.id','Selasa – Sabtu (08.00 – 15.00 WIB)',
 'Mengajar teknik videografi, sinematografi, podcasting, serta tata artistik pameran karya siswa DKV.',
 '["Digital Content Producer","Broadcasting & Audio Visual"]',9),
('Syaifah, SE, S.Pd','Guru Produk Kreatif & Kewirausahaan','Akuntansi & Bisnis','syaifah@smkmuh8medan.sch.id','Senin – Kamis (08.00 – 14.30 WIB)',
 'Membimbing siswa merintis ide bisnis kreatif, penyusunan proposal usaha, serta penjualan produk karya jurusan ke pasar nyata.',
 '["Pendamping UMKM Vokasi","Praktisi Manajemen Bisnis"]',10),
('Novriza, S.Pd','Guru Produktif TBSM','Teknik Sepeda Motor','novriza@smkmuh8medan.sch.id','Senin – Jumat (07.30 – 15.30 WIB)',
 'Ahli permesinan motor injeksi EFI, trouble shooting elektrikal motor, dan pembina uji kompetensi kejuruan TBSM.',
 '["Instruktur Bengkel Injeksi","BNSP Otomotif Roda Dua"]',11),
('Jaka Mulia Ramadhan, ST','Guru Produktif TBSM','Teknik Sepeda Motor','jaka.ramadhan@smkmuh8medan.sch.id','Senin – Kamis (08.00 – 15.00 WIB)',
 'Mengajar mekanisme katup, overhaul engine, dan teknologi motor matic generasi terbaru dengan standar industri ATPM.',
 '["Sarjana Teknik Mesin","Spesialis Sasis & Transmisi Otomatis"]',12),
('Nana Sholehayati Pohan, S.Pd','Guru Bahasa Inggris Kejuruan','Bahasa & Literasi Global','nana.pohan@smkmuh8medan.sch.id','Senin – Kamis (08.00 – 15.00 WIB)',
 'Mempersiapkan siswa vokasi agar mampu berkomunikasi teknis dalam Bahasa Inggris untuk wawancara kerja dan industri global.',
 '["TOEFL Certified","Communicative English Trainer"]',13),
('Nur Imayanti, S.Pd','Guru Matematika Terapan','Sains & Matematika','nur.imayanti@smkmuh8medan.sch.id','Senin – Jumat (08.00 – 15.00 WIB)',
 'Membantu siswa memahami penerapan matematika logika dalam perhitungan akuntansi, networking, dan grafika komputer.',
 '["Pembina Olimpiade Matematika","Instruktur Logika Algoritma"]',14),
('Andi Syahputra, M.Kom.I','Guru Al-Qur''an & PAI','Pendidikan Agama Islam','andi.syahputra@smkmuh8medan.sch.id','Senin – Kamis (07.30 – 14.00 WIB)',
 'Membina nilai moral, akhlakul karimah, keteladanan ibadah, dan kajian Islam praktis bagi generasi muda vokasi.',
 '["Hafiz Al-Qur''an","Magister Komunikasi Islam"]',15),
('Deni Ramanda Kasbi, S.Pd','Guru PKN & Sejarah','Ilmu Sosial & Humaniora','deni.kasbi@smkmuh8medan.sch.id','Senin – Jumat (08.00 – 15.00 WIB)',
 'Menanamkan nilai-nilai kebangsaan, wawasan hukum ketenagakerjaan, serta sejarah perjuangan bangsa.',
 '["Pendidik Kebangsaan","Pelatih Debat Konstitusi"]',16),
('Azandi Pratama, S.Pd','Guru PAI & Budi Pekerti','Pendidikan Agama Islam','azandi.pratama@smkmuh8medan.sch.id','Senin – Kamis (08.00 – 14.30 WIB)',
 'Berfokus pada pembentukan integritas, kejujuran kerja, dan etos ibadah di lingkungan sekolah dan tempat praktik kerja.',
 '["Konselor Remaja Islami","Trainer Tarbiyah Remaja"]',17),
('Indah Mustika, S.Pd','Guru PKN & Sejarah','Ilmu Sosial & Humaniora','indah.mustika@smkmuh8medan.sch.id','Senin – Kamis (08.00 – 15.00 WIB)',
 'Mengembangkan pembelajaran aktif interaktif yang mengasah daya nalar kritis siswa terhadap isu kebangsaan dan etika profesi.',
 '["Guru Penggerak","Pembina Literasi Sekolah"]',18),
('Ade Arihta Akbar, S.S','Guru Bahasa Arab','Bahasa & Al-Islam','ade.akbar@smkmuh8medan.sch.id','Senin – Rabu (08.00 – 14.00 WIB)',
 'Membimbing siswa dalam percakapan Bahasa Arab dasar dan pengenalan kosakata Al-Qur''an serta literatur Islam.',
 '["Penerjemah Bahasa Arab","Instruktur Muhadatsah"]',19),
('Ezaita Maisyaroh Ritonga, M.Pd','Guru Matematika Kejuruan','Sains & Matematika','ezaita.ritonga@smkmuh8medan.sch.id','Senin – Jumat (08.00 – 15.00 WIB)',
 'Mengajarkan konsep kalkulasi matematika terapan dalam analisis data, peluang statistik, dan pemodelan teknik.',
 '["Magister Pendidikan Matematika","Peneliti Model Pembelajaran Vokasi"]',20),
('Afifah Septiarini, S.Pd','Guru Bahasa Indonesia','Bahasa & Literasi Global','afifah.septiarini@smkmuh8medan.sch.id','Senin – Kamis (08.00 – 15.00 WIB)',
 'Membimbing siswa dalam penulisan laporan praktikum, karya tulis ilmiah, dan keterampilan presentasi publik profesional.',
 '["Pelatih Penulisan Kreatif & Karya Ilmiah"]',21),
('Andes Martua Harahap, M.Pd','Guru Penjaskes & Olahraga','Kebugaran & Prestasi Atlet','andes.harahap@smkmuh8medan.sch.id','Senin – Jumat (07.30 – 15.00 WIB)',
 'Melatih kebugaran fisik, daya tahan, kekompakan tim, dan sportivitas melalui cabang futsal, bola basket, dan atletik.',
 '["Pelatih Futsal & Atletik","Magister Olahraga"]',22),
('Purwanti, S.Pd','Guru Piket & Bimbingan Konseling','Layanan Siswa & Konseling','purwanti@smkmuh8medan.sch.id','Senin – Sabtu (07.30 – 15.00 WIB)',
 'Mendampingi siswa dalam mengatasi kendala belajar, penjurusan minat bakat, dan konseling pengembangan pribadi.',
 '["Konselor Pendidikan Remaja","Pengelola Disiplin Siswa"]',23),
('Nur Asni Bate''e, SE','Kepala Tata Usaha & Administrasi','Tata Usaha & Keuangan','nur.asni@smkmuh8medan.sch.id','Senin – Sabtu (07.30 – 16.00 WIB)',
 'Melayani administrasi siswa, surat keterangan, kartu pelajar RFID, dan koordinasi penerimaan peserta didik baru (PPDB).',
 '["Manajemen Arsip Digital","Administrasi Pendidikan"]',24)
    ;
  end if;
end $$;

-- ============================================================
-- C. VIDEOS: kolom kreator & software (data showcase)
-- ============================================================
alter table public.videos
  add column if not exists kreator text,
  add column if not exists software jsonb default '[]',
  add column if not exists durasi_text text,
  add column if not exists deskripsi text;

insert into public.videos
  (judul, episode_no, kategori, kreator, software, durasi_text, deskripsi, is_published, sort_order)
values
('Animasi Motion Graphic Edukasi',1,'showreel','Team Creative Mapan (DKV)',
 '["Blender 3D","Adobe After Effects","Cinema 4D"]','03:42',
 'Karya animasi 3D menceritakan pentingnya literasi digital di kalangan remaja. Menggunakan Blender 4.0 dan After Effects dengan teknik flat shaded 3D.',
 true,1),
('Perakitan Server Rack & Konfigurasi Jaringan',2,'showreel','Divisi TKJ Industri',
 '["Cisco Packet Tracer","MikroTik WinBox","Wireshark"]','05:18',
 'Dokumentasi instalasi 42U server rack, manajemen kabel patch panel berstandar TIA/EIA-568, serta setup OSPF multi-area pada routerboard MikroTik.',
 true,2),
('Otomasi Laporan Keuangan MYOB & Mini Bank',3,'showreel','Laboratorium AKL',
 '["MYOB Premier v19","Accurate 5","Microsoft Excel Lanjut"]','04:12',
 'Simulasi alur transaksi penjualan kredit, kartu persediaan metode perpetual FIFO, dan penyusunan neraca lajur otomatis dalam tempo 15 menit.',
 true,3),
('Karya Dokumenter Profil Sekolah MAPAN TV',4,'showreel','Broadcast Club & Team Creative',
 '["Premiere Pro","DaVinci Resolve","Sony FX3 Rig"]','06:30',
 'Video sinematik profil sekolah karya kolaborasi siswa DKV dan TKJ. Menyoroti kehidupan praktikum, fasilitas modern, dan prestasi lomba kejuruan nasional.',
 true,4)
on conflict do nothing;

-- ============================================================
-- D. TABEL BARU: grades, attendance, eskul, facilities
-- ============================================================

-- Nilai rapor per semester (diinput guru/wali kelas)
create table if not exists public.grades (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  teacher_id uuid references public.teachers(id) on delete set null,
  semester integer not null check (semester between 1 and 6),
  tahun_ajaran text not null,
  nilai_teori numeric(5,2),
  nilai_praktik numeric(5,2),
  nilai_akhir numeric(5,2),
  status_kompetensi text,
  created_at timestamptz default now(),
  unique (student_id, subject_id, semester, tahun_ajaran)
);

-- Presensi (mandiri oleh siswa / input guru)
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students(id) on delete cascade,
  class_id uuid references public.classes(id) on delete cascade,
  schedule_id uuid references public.schedules(id) on delete set null,
  tanggal date not null default current_date,
  jam_masuk time,
  status text not null default 'hadir'
    check (status in ('hadir','terlambat','izin','sakit','alpa')),
  metode text not null default 'mandiri'
    check (metode in ('mandiri','guru')),
  catatan text,
  created_at timestamptz default now(),
  unique (student_id, class_id, tanggal)
);

-- Ekstrakurikuler (dikelola admin, dibaca publik)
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

-- Fasilitas kampus (dikelola admin, dibaca publik)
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

alter table public.grades enable row level security;
alter table public.attendance enable row level security;
alter table public.eskul enable row level security;
alter table public.facilities enable row level security;

-- ============================================================
-- E. KOLOM TAMBAHAN di tabel yang sudah ada
-- ============================================================
alter table public.schedules
  add column if not exists ruang text;

alter table public.classes
  add column if not exists wali_kelas_id uuid references public.teachers(id) on delete set null;

alter table public.suggestions
  add column if not exists kategori text;

alter table public.materials
  add column if not exists jumlah_halaman integer,
  add column if not exists ukuran text;

alter table public.students
  add column if not exists nisn text unique;

alter table public.eskul
  add column if not exists image_url text;

-- ============================================================
-- F. PPDB: selaraskan status dengan frontend
-- ============================================================
update public.ppdb_registrations set status = 'baru' where status = 'pending';
update public.ppdb_registrations set status = 'menunggu_verifikasi' where status = 'dicadangkan';

alter table public.ppdb_registrations
  drop constraint if exists ppdb_registrations_status_check;

alter table public.ppdb_registrations
  add constraint ppdb_registrations_status_check
  check (status in ('baru','menunggu_verifikasi','diterima','ditolak'));

alter table public.ppdb_registrations
  alter column status set default 'baru';

-- ============================================================
-- G. RLS: tabel baru
-- ============================================================

-- GRADES: siswa baca miliknya; guru kelola nilai mapel yang diajarnya
drop policy if exists "siswa baca nilai sendiri" on public.grades;
create policy "siswa baca nilai sendiri"
  on public.grades for select to authenticated
  using (
    student_id in (select id from public.students where profile_id = auth.uid())
  );

drop policy if exists "guru kelola nilai mapelnya" on public.grades;
create policy "guru kelola nilai mapelnya"
  on public.grades for all to authenticated
  using (
    exists (
      select 1 from public.schedules s
      join public.students st on st.class_id = s.class_id
      where s.teacher_id = public.my_teacher_id()
        and s.subject_id = grades.subject_id
        and st.id = grades.student_id
    )
  )
  with check (
    exists (
      select 1 from public.schedules s
      join public.students st on st.class_id = s.class_id
      where s.teacher_id = public.my_teacher_id()
        and s.subject_id = grades.subject_id
        and st.id = grades.student_id
    )
  );

drop policy if exists "admin kelola nilai" on public.grades;
create policy "admin kelola nilai"
  on public.grades for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ATTENDANCE: siswa presensi mandiri + baca miliknya; guru kelola kelasnya
drop policy if exists "siswa presensi mandiri" on public.attendance;
create policy "siswa presensi mandiri"
  on public.attendance for insert to authenticated
  with check (
    student_id in (select id from public.students where profile_id = auth.uid())
    and class_id = public.my_class_id()
  );

drop policy if exists "siswa baca presensi sendiri" on public.attendance;
create policy "siswa baca presensi sendiri"
  on public.attendance for select to authenticated
  using (
    student_id in (select id from public.students where profile_id = auth.uid())
  );

drop policy if exists "guru baca presensi kelasnya" on public.attendance;
create policy "guru baca presensi kelasnya"
  on public.attendance for select to authenticated
  using (
    exists (
      select 1 from public.schedules s
      where s.teacher_id = public.my_teacher_id()
        and s.class_id = attendance.class_id
    )
  );

drop policy if exists "guru input presensi kelasnya" on public.attendance;
create policy "guru input presensi kelasnya"
  on public.attendance for insert to authenticated
  with check (
    exists (
      select 1 from public.schedules s
      where s.teacher_id = public.my_teacher_id()
        and s.class_id = attendance.class_id
    )
  );

drop policy if exists "admin kelola presensi" on public.attendance;
create policy "admin kelola presensi"
  on public.attendance for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ESKUL & FACILITIES: publik baca yang aktif; admin kelola
drop policy if exists "public baca eskul aktif" on public.eskul;
create policy "public baca eskul aktif"
  on public.eskul for select to anon, authenticated
  using (is_active = true);

drop policy if exists "admin kelola eskul" on public.eskul;
create policy "admin kelola eskul"
  on public.eskul for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "public baca fasilitas aktif" on public.facilities;
create policy "public baca fasilitas aktif"
  on public.facilities for select to anon, authenticated
  using (is_active = true);

drop policy if exists "admin kelola fasilitas" on public.facilities;
create policy "admin kelola fasilitas"
  on public.facilities for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================
-- H. STORAGE: bucket fasilitas & eskul
-- ============================================================
insert into storage.buckets (id, name, public) values
  ('fasilitas', 'fasilitas', true),
  ('eskul', 'eskul', true)
on conflict (id) do nothing;

drop policy if exists "public baca file fasilitas eskul" on storage.objects;
create policy "public baca file fasilitas eskul"
  on storage.objects for select to anon, authenticated
  using (bucket_id in ('fasilitas','eskul'));

-- ============================================================
-- I. SITE SETTINGS: profil sekolah (visi/misi/tujuan)
-- ============================================================
insert into public.site_settings (key, value) values
('profil',
 '{"kepala_sekolah":"Luliadi, M.Pd",
   "visi":"Mewujudkan Pendidikan Vokasi yang Bermutu, Menghasilkan Sumber Daya Manusia yang Berakhlak Mulia, Memiliki Karakter Wirausaha, Sesuai dengan IMTAQ & IPTEK Menuju Daya Saing Global.",
   "misi":["Memberikan pembelajaran secara optimal dalam penanaman akidah, ibadah, dan akhlak karimah berlandaskan nilai Al-Qur''an dan As-Sunnah.","Menyelenggarakan ekosistem belajar digital, lab modern, simulasi jaringan, dan integrasi kecerdasan digital menuju era Industri 4.0.","Meningkatkan kompetensi guru dan siswa melalui sertifikasi industri berstandar BNSP, sinkronisasi kurikulum, dan teaching factory nyata.","Mencetak lulusan yang sigap, tanggap, berjiwa entrepreneurship, mandiri, dan berdaya saing tinggi di pasar kerja global.","Mewujudkan lingkungan kampus vokasi yang hijau, nyaman, ramah anak, dan kondusif untuk eksplorasi kreativitas."],
   "tujuan":"Menjembatani kesenjangan antara teori akademis dan kebutuhan riil industri modern, membentuk lulusan yang tidak hanya pencari kerja (job seeker), melainkan juga pencipta lapangan kerja (job creator) yang tangguh dan berintegritas."}')
on conflict (key) do nothing;

-- ============================================================
-- J. SEED: eskul & fasilitas (dari data frontend)
-- ============================================================
insert into public.eskul
  (nama, kategori, warna, warna_soft, deskripsi, jadwal, pembina, prestasi, jumlah_anggota, max_anggota)
values
('Tapak Suci Putera Muhammadiyah','Olahraga & Bela Diri','#e55a00','#fff7ed',
 'Seni bela diri resmi Muhammadiyah yang memadukan teknik fisik tangguh dan penanaman mental spiritual Islami. Rutin menyumbang medali emas di kejuaraan daerah dan nasional.',
 'Selasa & Kamis, 15.30 – 17.00 WIB','Bpk. Suparman, S.Pd (Pendekar Muda)',
 'Juara 1 Kejurda Pelajar Medan 2024, Juara Umum Porsemuh 2023, 14 Medali Emas Antar Perguruan',48,60),
('PASKIBRA Satuan Mapan','Kedisiplinan & Kepemimpinan','#0284c7','#f0f9ff',
 'Pasukan Pengibar Bendera yang melatih kedisiplinan tingkat tinggi, ketahanan mental, baris-berbaris presisi, dan jiwa nasionalisme yang kokoh.',
 'Sabtu, 07.30 – 11.00 WIB','Bpk. Rizky Ananda, S.Pd',
 'Juara 1 LKBB Tingkat Kota Medan 2024, Tim Inti Pengibar Bendera HUT RI Medan Selayang',35,40),
('Klub Multimedia & Sinematografi','Teknologi & Industri Kreatif','#7c3aed','#f5f3ff',
 'Wadah eksplorasi siswa DKV dan TKJ dalam produksi sinematografi, liputan podcast, pembuatan film pendek, desain grafis, dan animasi 3D komersial.',
 'Rabu, 14.30 – 16.30 WIB','Ibu Nuri Andayani, S.Sn',
 'Juara 2 Festival Film Pendek Vokasi Sumut 2024, Best Cinematography Pelajar Medan',32,35),
('Ikatan Pelajar Muhammadiyah & ROHIS','Keagamaan & Sosial','#059669','#ecfdf5',
 'Penguatan karakter dakwah Islam berkemajuan, kajian fiqih kontemporer, tahsin Al-Qur''an, mentoring kepribadian, serta bakti sosial kemasyarakatan.',
 'Jumat, 13.30 – 15.00 WIB','Ust. M. Fauzul Azhim, S.Pd.I',
 'Pelopor Gerakan Shalat Berjamaah Disiplin, Juara 1 Syahril Quran Pelajar Medan 2023',55,70),
('Seni Musik & Akustik Mapan','Seni & Budaya','#db2777','#fdf2f8',
 'Mengembangkan bakat musikalitas siswa melalui aransemen lagu daerah, nasyid modern, musik akustik, hingga ensemble perkusi untuk berbagai event sekolah.',
 'Senin & Kamis, 15.30 – 17.00 WIB','Bpk. Fajar Ramadhan, S.Sn',
 'Pemenang Festival Akustik Pelajar Medan 2023, Pengisi Acara Wisuda Vokasi',20,25),
('Klub Sains & Olimpiade IT','Akademik & Teknologi','#d97706','#fffbeb',
 'Persiapan intensif siswa berprestasi menuju kompetisi LKS Nasional bidang IT Network Systems Administration dan Graphic Design Technology.',
 'Selasa & Sabtu, 14.00 – 16.00 WIB','Bpk. Antoni Siregar, S.Kom, M.Kom',
 'Finalis LKS Nasional Bidang IT Network Cabang Sumut, Medali Perak Olimpiade Sains Terapan',18,20)
on conflict (nama) do nothing;

insert into public.facilities
  (judul, kategori, specs, deskripsi, tags, badge, sort_order)
values
('Laboratorium Desain Komunikasi Visual (DKV)','lab',
 'Lab Komputer Grafis Core-i7, Drawing Tablet Wacom, Green Screen, Soundproof Studio, AC',
 'Ruang praktikum terintegrasi dengan jaringan workstation berkecepatan tinggi dan software industri untuk render 3D animasi, desain vektor, dan audio video editing.',
 '["Adobe Creative Cloud","Blender 3D","Core-i7 Workstation","Green Screen"]','Lab DKV',1),
('Gedung Utama Kampus SMK Muhammadiyah 8 Medan','campus',
 'Gedung Permanen 3 Lantai, Smart Classroom, Ruang Administrasi Terpadu, WiFi Fiber Optic',
 'Lingkungan kampus vokasi yang asri dan modern dengan ruang kelas representatif dan aman untuk menunjang aktivitas belajar mengajar harian.',
 '["Smart Classroom","WiFi Fiber 500Mbps","CCTV 24 Jam","Ruang Kelas Ber-AC"]','Kampus Utama',2),
('Gedung Ruang Teori & Pembelajaran Digital','campus',
 'Proyektor Interaktif di Setiap Kelas, Kursi Ergonomis, Sirkulasi Udara Alami & Asri',
 'Ruang kelas teori yang nyaman dan kondusif berstandar nasional, dilengkapi multimedia projector untuk pemaparan materi pembelajaran kurikulum merdeka.',
 '["Proyektor Digital","Sound System Kelas","Papan Smart Board"]','Ruang Kelas',3),
('Masjid & Pusat Pendidikan Karakter Islami','worship',
 'Kapasitas 500 Jamaah, Karpet Lembut, Sound Akustik Jernih, Tempat Wudhu Terpisah',
 'Pusat pembinaan spiritual dan akhlak mulia seluruh warga sekolah. Digunakan untuk shalat zhuhur berjamaah, tahfiz, dan kajian Al-Islam Kemuhammadiyahan.',
 '["Shalat Berjamaah","Tempat Wudhu Luas","Kajian Rutin","Kapasitas 500 Siswa"]','Pusat Ibadah',4),
('Lapangan Olahraga Multifungsi (Basket, Futsal & Voli)','sports',
 'Lapangan Standar Perbasi, Ring Basket Hidrolik, Garis Lapangan Presisi, Lampu Sorot LED',
 'Fasilitas olahraga outdoor multifungsi untuk kegiatan Penjaskes, latihan ekstrakurikuler Tapak Suci, basket, futsal, serta upacara bendera mingguan.',
 '["Standar Perbasi","Ring Hidrolik","Futsal & Basket","Upacara Bendera"]','Olahraga',5),
('Ruang Praktikum Interaktif & Diskusi Kelompok','campus',
 'Meja Modular Fleksibel, Display Monitor Diskusi, Koneksi LAN High-Speed',
 'Ruang kolaboratif untuk pengerjaan project-based learning (PjBL), simulasi bisnis mini bank, diskusi kelompok, dan presentasi karya inovasi siswa.',
 '["Kolaborasi Tim","Project-Based Learning","Presentasi Karya"]','Ruang Diskusi',6),
('Area Kampus Hijau & Ruang Sosialisasi Siswa','campus',
 'Taman Asri Rindang, Gazebo Literasi, Area Parkir Siswa dan Guru yang Aman',
 'Konsep Green School yang menghadirkan pepohonan rindang dan area santai terbuka untuk interaksi sosial positif siswa di sela jam istirahat.',
 '["Green Campus","Gazebo Literasi","Parkir Aman","Kantin Sehat"]','Eco Campus',7),
('Aula Serbaguna Kegiatan Siswa & MPLS','campus',
 'Kapasitas 400 Kursi, Stage Pertunjukan, Audio Mixer 24-Channel, Layar Lebar',
 'Ruang pertemuan akbar untuk Masa Pengenalan Lingkungan Sekolah (MPLS), seminar industri, wisuda kelulusan, dan pameran karya gelar vokasi tahunan.',
 '["Kapasitas 400+","Panggung Seni","Seminar Industri","Gelar Vokasi"]','Aula Utama',8)
on conflict do nothing;

-- Selesai. Total: 24 tabel.
-- Urutan run: schema → rls → lms → file ini. ✅


-- ============================================================
-- [2/9] SUMBER: supabase_attendance.sql
-- ============================================================

-- ============================================================
-- SUPABASE — PRESENSI (kehadiran siswa)
-- Jalankan SEKALI di SQL Editor Supabase. Bersifat idempotent.
-- ------------------------------------------------------------
-- Yang dilakukan file ini:
--   1. Memastikan tabel public.attendance ada (kalau belum).
--   2. Mengubah aturan unik dari "1 presensi / kelas / hari"
--      menjadi "1 presensi / JADWAL / hari", supaya siswa bisa
--      presensi per mata pelajaran, bukan sekali sehari.
--   3. Menambah policy UPDATE untuk siswa (presensi mandiri hari
--      ini) dan guru (kelas yang diajar) — dibutuhkan oleh upsert.
--   4. Index untuk rekap per tanggal & per kelas.
--
-- Status yang dipakai: hadir | terlambat | izin | sakit | alpa
-- Metode: mandiri (siswa) | guru (input guru)
-- ============================================================

-- ---------- 1. Tabel (kalau belum ada) ----------
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students(id) on delete cascade,
  class_id uuid references public.classes(id) on delete cascade,
  schedule_id uuid references public.schedules(id) on delete set null,
  tanggal date not null default current_date,
  jam_masuk time,
  status text not null default 'hadir'
    check (status in ('hadir','terlambat','izin','sakit','alpa')),
  metode text not null default 'mandiri'
    check (metode in ('mandiri','guru')),
  catatan text,
  created_at timestamptz default now()
);

alter table public.attendance enable row level security;

-- ---------- 2. Ganti aturan unik: per jadwal, bukan per kelas ----------
-- Buang constraint lama (student_id, class_id, tanggal) kalau masih ada.
do $$
declare c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.attendance'::regclass
      and contype = 'u'
      and pg_get_constraintdef(oid) like '%(student_id, class_id, tanggal)%'
  loop
    execute format('alter table public.attendance drop constraint %I', c.conname);
  end loop;
end $$;

-- Satu siswa hanya punya satu baris per jadwal per hari.
create unique index if not exists attendance_unique_session
  on public.attendance (student_id, schedule_id, tanggal);

create index if not exists attendance_tanggal_idx
  on public.attendance (tanggal desc);

create index if not exists attendance_class_tanggal_idx
  on public.attendance (class_id, tanggal desc);

-- ---------- 3. Policy ----------
-- SISWA: presensi mandiri (insert) — hanya untuk kelasnya sendiri
drop policy if exists "siswa presensi mandiri" on public.attendance;
create policy "siswa presensi mandiri"
  on public.attendance for insert to authenticated
  with check (
    student_id in (select id from public.students where profile_id = auth.uid())
    and class_id = public.my_class_id()
  );

-- SISWA: ubah presensinya sendiri, hanya hari ini & hanya yang mandiri
drop policy if exists "siswa ubah presensi sendiri" on public.attendance;
create policy "siswa ubah presensi sendiri"
  on public.attendance for update to authenticated
  using (
    student_id in (select id from public.students where profile_id = auth.uid())
    and tanggal = current_date
    and metode = 'mandiri'
  )
  with check (
    student_id in (select id from public.students where profile_id = auth.uid())
    and tanggal = current_date
    and metode = 'mandiri'
  );

drop policy if exists "siswa baca presensi sendiri" on public.attendance;
create policy "siswa baca presensi sendiri"
  on public.attendance for select to authenticated
  using (
    student_id in (select id from public.students where profile_id = auth.uid())
  );

-- GURU: baca & input & ubah presensi kelas yang diajar
drop policy if exists "guru baca presensi kelasnya" on public.attendance;
create policy "guru baca presensi kelasnya"
  on public.attendance for select to authenticated
  using (
    exists (
      select 1 from public.schedules s
      where s.teacher_id = public.my_teacher_id()
        and s.class_id = attendance.class_id
    )
  );

drop policy if exists "guru input presensi kelasnya" on public.attendance;
create policy "guru input presensi kelasnya"
  on public.attendance for insert to authenticated
  with check (
    exists (
      select 1 from public.schedules s
      where s.teacher_id = public.my_teacher_id()
        and s.class_id = attendance.class_id
    )
  );

drop policy if exists "guru ubah presensi kelasnya" on public.attendance;
create policy "guru ubah presensi kelasnya"
  on public.attendance for update to authenticated
  using (
    exists (
      select 1 from public.schedules s
      where s.teacher_id = public.my_teacher_id()
        and s.class_id = attendance.class_id
    )
  )
  with check (
    exists (
      select 1 from public.schedules s
      where s.teacher_id = public.my_teacher_id()
        and s.class_id = attendance.class_id
    )
  );

-- ADMIN: kelola semua
drop policy if exists "admin kelola presensi" on public.attendance;
create policy "admin kelola presensi"
  on public.attendance for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- 4. VERIFIKASI ----------
select 'tabel attendance' as cek,
       case when to_regclass('public.attendance') is not null
            then 'ADA' else 'TIDAK ADA' end as hasil
union all
select 'unique per jadwal',
       case when exists (
         select 1 from pg_indexes
         where schemaname = 'public'
           and tablename = 'attendance'
           and indexname = 'attendance_unique_session'
       ) then 'ADA' else 'BELUM ADA' end
union all
select 'policy siswa ubah presensi sendiri',
       count(*)::text
from pg_policies
where schemaname = 'public' and tablename = 'attendance'
  and policyname = 'siswa ubah presensi sendiri'
union all
select 'policy guru ubah presensi kelasnya',
       count(*)::text
from pg_policies
where schemaname = 'public' and tablename = 'attendance'
  and policyname = 'guru ubah presensi kelasnya';

-- Setelah menjalankan file ini:
--   1. Siswa : dashboard → tab Presensi → tombol "Presensi Sekarang"
--   2. Guru  : dashboard → tab Presensi → pilih jadwal & tanggal → simpan
--   3. Admin : CMS → menu Presensi → rekap per kelas


-- ============================================================
-- [3/9] SUMBER: supabase_exam_code.sql
-- ============================================================

-- ============================================================
-- SUPABASE — KODE AKSES UJIAN
-- Jalankan di SQL Editor Supabase. Bersifat idempotent.
-- ------------------------------------------------------------
-- Cara kerja:
--   1. Guru membuat kode (6 karakter) untuk ujiannya.
--   2. Kode disimpan di public.exam_codes — tabel ini TIDAK punya
--      policy SELECT untuk siswa, jadi kode tidak bisa dibaca
--      lewat API walaupun siswa membuka devtools.
--   3. Siswa memasukkan kode → fungsi verify_exam_code() mengecek
--      di server. Kalau benar, siswa dicatat di exam_unlocks.
--   4. Policy INSERT pada attempts menolak siswa yang belum
--      membuka kode — jadi tidak bisa diakali dengan request manual.
-- ============================================================

-- ---------- 1. Kolom penanda di exams ----------
alter table public.exams
  add column if not exists butuh_kode boolean not null default false;

-- ---------- 2. Tabel kode ----------
create table if not exists public.exam_codes (
  exam_id uuid primary key references public.exams(id) on delete cascade,
  code text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.exam_codes enable row level security;

-- ---------- 3. Tabel siswa yang sudah membuka kode ----------
create table if not exists public.exam_unlocks (
  student_id uuid not null references public.students(id) on delete cascade,
  exam_id uuid not null references public.exams(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (student_id, exam_id)
);

alter table public.exam_unlocks enable row level security;

-- ---------- 4. Policy ----------
-- KODE: hanya guru pemilik ujian & admin. Siswa TIDAK punya akses.
drop policy if exists "guru kelola kode ujian sendiri" on public.exam_codes;
create policy "guru kelola kode ujian sendiri"
  on public.exam_codes for all to authenticated
  using (
    exists (
      select 1 from public.exams e
      where e.id = exam_codes.exam_id
        and e.teacher_id = public.my_teacher_id()
    )
  )
  with check (
    exists (
      select 1 from public.exams e
      where e.id = exam_codes.exam_id
        and e.teacher_id = public.my_teacher_id()
    )
  );

drop policy if exists "admin kelola kode ujian" on public.exam_codes;
create policy "admin kelola kode ujian"
  on public.exam_codes for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- UNLOCK: siswa hanya boleh melihat miliknya; penulisan lewat fungsi.
drop policy if exists "siswa baca unlock sendiri" on public.exam_unlocks;
create policy "siswa baca unlock sendiri"
  on public.exam_unlocks for select to authenticated
  using (
    student_id in (select id from public.students where profile_id = auth.uid())
  );

drop policy if exists "admin baca unlock" on public.exam_unlocks;
create policy "admin baca unlock"
  on public.exam_unlocks for select to authenticated
  using (public.is_admin());

-- ---------- 5. Fungsi bantu (SECURITY DEFINER → bypass RLS) ----------
create or replace function public.exam_requires_code(p_exam_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce((select butuh_kode from public.exams where id = p_exam_id), false);
$$;

create or replace function public.has_exam_unlock(p_exam_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.exam_unlocks u
    join public.students s on s.id = u.student_id
    where u.exam_id = p_exam_id
      and s.profile_id = auth.uid()
  );
$$;

-- ---------- 6. Guru: buat / ganti kode ----------
create or replace function public.generate_exam_code(p_exam_id uuid, p_length integer default 6)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text := '';
  i integer;
begin
  if not (
    public.is_admin()
    or exists (
      select 1 from public.exams e
      where e.id = p_exam_id and e.teacher_id = public.my_teacher_id()
    )
  ) then
    raise exception 'Anda tidak berhak membuat kode untuk ujian ini.';
  end if;

  for i in 1..greatest(4, least(p_length, 10)) loop
    v_code := v_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;

  insert into public.exam_codes (exam_id, code, is_active)
  values (p_exam_id, v_code, true)
  on conflict (exam_id) do update
    set code = excluded.code,
        is_active = true,
        created_at = now();

  -- Kode baru membatalkan unlock lama: semua siswa wajib input kode terbaru.
  delete from public.exam_unlocks where exam_id = p_exam_id;

  update public.exams set butuh_kode = true where id = p_exam_id;

  return v_code;
end;
$$;

-- ---------- 7. Siswa: verifikasi kode ----------
create or replace function public.verify_exam_code(p_exam_id uuid, p_code text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student uuid;
  v_ok boolean;
begin
  select id into v_student
  from public.students
  where profile_id = auth.uid();

  if v_student is null then
    raise exception 'Hanya siswa yang dapat membuka ujian.';
  end if;

  select exists (
    select 1
    from public.exam_codes c
    join public.exams e on e.id = c.exam_id
    where c.exam_id = p_exam_id
      and c.is_active
      and e.is_active
      and coalesce(e.is_approved, true)
      and upper(trim(c.code)) = upper(trim(coalesce(p_code, '')))
  ) into v_ok;

  if not v_ok then
    return false;
  end if;

  insert into public.exam_unlocks (student_id, exam_id)
  values (v_student, p_exam_id)
  on conflict (student_id, exam_id) do update set unlocked_at = now();

  return true;
end;
$$;

grant execute on function public.exam_requires_code(uuid) to authenticated;
grant execute on function public.has_exam_unlock(uuid) to authenticated;
grant execute on function public.generate_exam_code(uuid, integer) to authenticated;
grant execute on function public.verify_exam_code(uuid, text) to authenticated;

-- ---------- 8. Kunci di policy attempts ----------
-- Siswa hanya boleh membuat attempt kalau ujian tidak butuh kode,
-- atau dia sudah membuka kodenya.
drop policy if exists "siswa mulai attempt sendiri" on public.attempts;
create policy "siswa mulai attempt sendiri"
  on public.attempts for insert to authenticated
  with check (
    student_id in (select id from public.students where profile_id = auth.uid())
    and exists (
      select 1 from public.exams e
      where e.id = attempts.exam_id and e.is_active = true
    )
    and (
      not public.exam_requires_code(attempts.exam_id)
      or public.has_exam_unlock(attempts.exam_id)
    )
  );

-- ---------- 9. VERIFIKASI ----------
select 'kolom exams.butuh_kode' as cek,
       case when exists (
         select 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'exams' and column_name = 'butuh_kode'
       ) then 'ADA' else 'TIDAK ADA' end as hasil
union all
select 'tabel exam_codes',
       case when to_regclass('public.exam_codes') is not null then 'ADA' else 'TIDAK ADA' end
union all
select 'tabel exam_unlocks',
       case when to_regclass('public.exam_unlocks') is not null then 'ADA' else 'TIDAK ADA' end
union all
select 'fungsi verify_exam_code',
       case when exists (
         select 1 from pg_proc p
         join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'verify_exam_code'
       ) then 'ADA' else 'TIDAK ADA' end;

-- Setelah menjalankan file ini:
--   1. Guru: dashboard → tab Ujian → tombol "Kode Akses" → Buat Kode Baru
--   2. Siswa: kartu ujian menampilkan "Masukkan Kode" → isi 6 karakter
--   3. Kode bisa diganti kapan saja; siswa yang sudah membuka tetap bisa masuk.


-- ============================================================
-- [4/9] SUMBER: supabase_exam_attempt.sql
-- ============================================================

-- ============================================================
-- SUPABASE — CBT: siswa mengerjakan ujian & penilaian otomatis
-- Jalankan SEKALI di SQL Editor Supabase. Bersifat idempotent.
-- ------------------------------------------------------------
-- Yang dilakukan file ini:
--   1. Siswa boleh MENGUBAH jawabannya sendiri (upsert answers)
--   2. View questions_safe hanya menampilkan soal dari ujian
--      yang aktif DAN sudah disetujui admin
--   3. Fungsi submit_attempt(): menilai jawaban PG, mengisi
--      nilai_akhir, dan menutup attempt — semua di sisi server
--      supaya kunci jawaban tidak pernah sampai ke browser
-- ============================================================

-- ---------- 1. Policy UPDATE jawaban siswa ----------
drop policy if exists "siswa ubah jawaban sendiri" on public.answers;
create policy "siswa ubah jawaban sendiri"
  on public.answers for update to authenticated
  using (
    attempt_id in (
      select a.id from public.attempts a
      join public.students s on s.id = a.student_id
      where s.profile_id = auth.uid() and a.status = 'berjalan'
    )
  )
  with check (
    attempt_id in (
      select a.id from public.attempts a
      join public.students s on s.id = a.student_id
      where s.profile_id = auth.uid() and a.status = 'berjalan'
    )
  );

-- ---------- 2. questions_safe: hanya ujian aktif + disetujui ----------
-- View dibuat oleh postgres (bypass RLS), jadi filter harus eksplisit.
create or replace view public.questions_safe as
  select q.id, q.exam_id, q.tipe, q.pertanyaan, q.opsi, q.bobot, q.created_at, q.gambar_url
  from public.questions q
  join public.exams e on e.id = q.exam_id
  where e.is_active = true
    and coalesce(e.is_approved, true) = true;

grant select on public.questions_safe to authenticated;

-- ---------- 3. Fungsi penilaian otomatis ----------
create or replace function public.submit_attempt(p_attempt_id uuid)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student      uuid;
  v_exam         uuid;
  v_status       text;
  v_total_bobot  numeric := 0;
  v_total_skor   numeric := 0;
  v_nilai        numeric := 0;
begin
  select student_id, exam_id, status
    into v_student, v_exam, v_status
  from public.attempts
  where id = p_attempt_id;

  if v_student is null then
    raise exception 'Attempt tidak ditemukan.';
  end if;

  -- hanya pemilik attempt yang boleh menilai
  if not exists (
    select 1 from public.students s
    where s.id = v_student and s.profile_id = auth.uid()
  ) then
    raise exception 'Attempt ini bukan milik Anda.';
  end if;

  if v_status <> 'berjalan' then
    -- sudah pernah dikumpulkan → kembalikan nilai yang tersimpan
    select coalesce(nilai_akhir, 0) into v_nilai
    from public.attempts where id = p_attempt_id;
    return v_nilai;
  end if;

  -- nilai tiap jawaban pilihan ganda
  update public.answers a
     set benar = (q.tipe = 'pg'
                  and upper(trim(coalesce(a.jawaban, ''))) = upper(trim(coalesce(q.kunci_jawaban, '')))),
         skor  = case
                   when q.tipe = 'pg'
                    and upper(trim(coalesce(a.jawaban, ''))) = upper(trim(coalesce(q.kunci_jawaban, '')))
                   then q.bobot
                   else 0
                 end
    from public.questions q
   where q.id = a.question_id
     and a.attempt_id = p_attempt_id;

  -- total bobot seluruh soal & total skor yang didapat
  select coalesce(sum(q.bobot), 0),
         coalesce(sum(coalesce(a.skor, 0)), 0)
    into v_total_bobot, v_total_skor
  from public.questions q
  left join public.answers a
         on a.question_id = q.id
        and a.attempt_id = p_attempt_id
  where q.exam_id = v_exam;

  v_nilai := case
               when v_total_bobot > 0
               then round((v_total_skor / v_total_bobot) * 100, 2)
               else 0
             end;

  update public.attempts
     set status          = 'dikumpulkan',
         dikumpulkan_at  = now(),
         nilai_akhir     = v_nilai
   where id = p_attempt_id;

  return v_nilai;
end;
$$;

grant execute on function public.submit_attempt(uuid) to authenticated;

-- ---------- 4. VERIFIKASI ----------
select 'policy answers update' as cek,
       count(*)::text as hasil
from pg_policies
where schemaname = 'public' and tablename = 'answers'
  and policyname = 'siswa ubah jawaban sendiri'
union all
select 'fungsi submit_attempt',
       case when exists (
         select 1 from pg_proc p
         join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'submit_attempt'
       ) then 'ADA' else 'BELUM ADA' end
union all
select 'view questions_safe',
       case when exists (
         select 1 from pg_views where schemaname = 'public' and viewname = 'questions_safe'
       ) then 'ADA' else 'BELUM ADA' end;

-- Setelah menjalankan file ini:
--   1. Admin: nyalakan "Fitur Ujian untuk Siswa" di Dashboard Admin → Pengaturan Ujian
--   2. Admin: klik "Setujui & Tampilkan" pada ujian yang ingin dibuka
--   3. Guru: pastikan ujian berstatus AKTIF dan sudah punya soal
--   4. Siswa: menu Ujian muncul di dashboard, bisa langsung dikerjakan


-- ============================================================
-- [5/9] SUMBER: supabase_exam_lock.sql
-- ============================================================

-- ============================================================
-- SUPABASE — Kunci ujian: satu ujian hanya boleh dikerjakan SEKALI
-- Jalankan di SQL Editor Supabase. Bersifat idempotent (aman diulang).
-- ------------------------------------------------------------
-- Kenapa perlu?
--   Pembatasan di React hanya berlaku di browser. Tanpa aturan di
--   database, attempt kedua masih bisa dibuat lewat request manual.
--   Trigger di bawah menolak INSERT attempt baru bila siswa sudah
--   punya attempt berjalan atau sudah mengumpulkan ujian tersebut.
--
-- Hasilnya:
--   - Siswa selesai ujian → kartu berubah jadi "Sudah dikerjakan"
--     dengan tombol "Lihat Status" (nilai TIDAK ditampilkan ke siswa).
--   - Tidak ada lagi attempt ganda untuk ujian yang sama.
-- ============================================================

-- ---------- 1. Fungsi penjaga ----------
create or replace function public.prevent_exam_retake()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  select a.status
    into v_status
  from public.attempts a
  where a.exam_id = new.exam_id
    and a.student_id = new.student_id
  order by
    case when a.status = 'berjalan' then 0 else 1 end,
    a.dimulai_at desc
  limit 1;

  if v_status is null then
    return new;
  end if;

  if v_status = 'berjalan' then
    raise exception 'Anda masih memiliki ujian ini yang sedang berjalan. Buka kembali dan pilih "Lanjutkan Ujian".'
      using errcode = 'check_violation';
  end if;

  raise exception 'Ujian ini sudah Anda kerjakan dan tidak dapat diulang.'
    using errcode = 'check_violation';
end;
$$;

-- ---------- 2. Pasang trigger ----------
drop trigger if exists trg_prevent_exam_retake on public.attempts;
create trigger trg_prevent_exam_retake
before insert on public.attempts
for each row
execute function public.prevent_exam_retake();

-- ---------- 3. VERIFIKASI ----------
select 'trigger prevent_exam_retake' as cek,
       case when exists (
         select 1 from pg_trigger
         where tgname = 'trg_prevent_exam_retake'
           and not tgisinternal
       ) then 'TERPASANG' else 'BELUM TERPASANG' end as hasil
union all
select 'fungsi prevent_exam_retake',
       case when exists (
         select 1 from pg_proc p
         join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'prevent_exam_retake'
       ) then 'ADA' else 'BELUM ADA' end;

-- ---------- 4. Kalau perlu membuka ujian untuk siswa tertentu ----------
-- Jalankan manual (ganti dua nilai uuid di bawah), misalnya saat siswa
-- terpaksa mengulang karena gangguan teknis:
--
--   delete from public.answers
--    where attempt_id in (
--      select id from public.attempts
--       where exam_id = 'UUID_UJIAN' and student_id = 'UUID_SISWA'
--    );
--   delete from public.attempts
--    where exam_id = 'UUID_UJIAN' and student_id = 'UUID_SISWA';
--
-- Setelah baris di atas dihapus, siswa bisa mengerjakan ujian lagi
-- dan nilai lamanya hilang.


-- ============================================================
-- [6/9] SUMBER: supabase_admin_exam_control.sql
-- ============================================================

-- ============================================================
-- KONTROL UJIAN OLEH ADMIN (fitur CBT on/off + persetujuan ujian)
-- SMK Muhammadiyah 8 Medan — LMS Mapan 4.0
--
-- Jalankan di Supabase → SQL Editor → Run.
-- IDEMPOTENT: aman dijalankan berulang.
--
-- Setelah script ini:
--   • Admin punya menu "Pengaturan Ujian" di dashboard admin.
--   • Ujian BARU dari guru berstatus "menunggu persetujuan" (is_approved = false)
--     sehingga TIDAK muncul di dashboard siswa sampai admin menyetujuinya.
--   • Admin bisa mematikan seluruh fitur CBT lewat satu switch.
-- ============================================================


-- ============================================================
-- 1. KOLOM PERSETUJUAN ADMIN PADA EXAMS
-- ============================================================
alter table public.exams
  add column if not exists is_approved boolean not null default false;

comment on column public.exams.is_approved is
  'Ujian hanya tampil ke siswa jika is_active = true DAN disetujui admin (is_approved = true)';


-- ============================================================
-- 2. ADMIN BOLEH MENGELOLA SEMUA UJIAN (setujui / batalkan)
-- ============================================================
drop policy if exists "admin kelola ujian" on public.exams;
create policy "admin kelola ujian"
  on public.exams for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());


-- ============================================================
-- 3. SISWA HANYA MELIHAT UJIAN YANG AKTIF **DAN** DISETUJUI
-- ============================================================
drop policy if exists "siswa lihat ujian aktif" on public.exams;
create policy "siswa lihat ujian aktif"
  on public.exams for select to authenticated
  using (is_active = true and is_approved = true);


-- ============================================================
-- 4. ADMIN BOLEH MENULIS site_settings (untuk switch global)
-- ============================================================
drop policy if exists "admin kelola settings" on public.site_settings;
create policy "admin kelola settings"
  on public.site_settings for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());


-- ============================================================
-- 5. BARIS SETTING GLOBAL FITUR UJIAN
-- ============================================================
insert into public.site_settings (key, value)
values (
  'ujian',
  '{"fitur_aktif": true, "catatan": "Fitur CBT aktif untuk semester ini"}'::jsonb
)
on conflict (key) do nothing;


-- ============================================================
-- 6. VERIFIKASI
-- ============================================================
select policyname, cmd, permissive
from pg_policies
where schemaname = 'public'
  and tablename in ('exams', 'site_settings')
order by tablename, policyname;

select id, judul, is_active, is_approved
from public.exams
order by created_at desc;


-- ============================================================
-- [7/9] SUMBER: supabase_fix_guru_policies.sql
-- ============================================================

-- ============================================================
-- FIX: Policy guru untuk UJIAN, SOAL, dan baca data SISWA
-- SMK Muhammadiyah 8 Medan — LMS Mapan 4.0
--
-- Jalankan di Supabase → SQL Editor → Run.
-- Script ini IDEMPOTENT (aman dijalankan berulang).
--
-- Kenapa perlu:
--   1. Guru gagal membuat ujian: "new row violates row-level security
--      policy for table exams" → policy insert exams belum ada di DB.
--   2. Guru melihat nama siswa sebagai "Siswa / NISN: -" saat menilai
--      tugas → guru belum punya izin SELECT ke tabel students.
-- ============================================================


-- ============================================================
-- 0. LIHAT POLICY YANG ADA SEKARANG (untuk diagnosis)
-- ============================================================
select tablename, policyname, cmd, permissive
from pg_policies
where schemaname = 'public'
  and tablename in ('exams', 'questions', 'students')
order by tablename, policyname;


-- ============================================================
-- 1. EXAMS — guru kelola ujian miliknya sendiri
-- ============================================================
drop policy if exists "guru kelola ujian sendiri" on public.exams;
create policy "guru kelola ujian sendiri"
  on public.exams for all to authenticated
  using (teacher_id = public.my_teacher_id())
  with check (teacher_id = public.my_teacher_id());

-- siswa hanya boleh melihat ujian yang aktif
drop policy if exists "siswa lihat ujian aktif" on public.exams;
create policy "siswa lihat ujian aktif"
  on public.exams for select to authenticated
  using (is_active = true);


-- ============================================================
-- 2. QUESTIONS — guru kelola soal milik ujiannya sendiri
--    (siswa TIDAK punya akses langsung ke tabel ini)
-- ============================================================
drop policy if exists "guru kelola soal sendiri" on public.questions;
create policy "guru kelola soal sendiri"
  on public.questions for all to authenticated
  using (
    exam_id in (select id from public.exams where teacher_id = public.my_teacher_id())
  )
  with check (
    exam_id in (select id from public.exams where teacher_id = public.my_teacher_id())
  );


-- ============================================================
-- 3. STUDENTS — guru boleh membaca siswa di kelas yang dia ampu
--    (supaya daftar pengumpulan tugas menampilkan nama & NISN)
-- ============================================================
drop policy if exists "guru baca siswa kelas yang diajar" on public.students;
create policy "guru baca siswa kelas yang diajar"
  on public.students for select to authenticated
  using (
    exists (
      select 1
      from public.schedules s
      where s.class_id = public.students.class_id
        and s.teacher_id = public.my_teacher_id()
    )
  );


-- ============================================================
-- 4. VERIFIKASI
-- ============================================================
select tablename, policyname, cmd, permissive
from pg_policies
where schemaname = 'public'
  and tablename in ('exams', 'questions', 'students')
order by tablename, policyname;


-- ============================================================
-- [8/9] SUMBER: supabase_analytics.sql
-- ============================================================

-- ============================================================
-- SUPABASE — ANALYTICS / STATISTIK KUNJUNGAN WEBSITE
-- Jalankan SEKALI di SQL Editor Supabase. Bersifat idempotent.
-- ------------------------------------------------------------
-- Yang dilakukan file ini:
--   1. Tabel public.site_visits  -> 1 baris per page view / rute.
--      Menyimpan role (anon|admin|guru|siswa), user_id, session_id
--      (untuk hitung pengunjung unik), path, dan user_agent.
--   2. Tabel public.login_events -> 1 baris per login berhasil.
--      Menyimpan snapshot role + nama supaya mudah diagregasi.
--   3. RLS: INSERT terbuka (anon boleh mencatat kunjungannya
--      sendiri), SELECT hanya untuk admin (public.is_admin()).
--   4. Index untuk agregasi per tanggal / role / session.
--
-- Catatan: fungsi public.is_admin() sudah dibuat di
-- supabase_all_in_one.sql. File ini mengandalkannya.
-- ============================================================

-- ---------- 1. Tabel site_visits ----------
create table if not exists public.site_visits (
  id uuid primary key default gen_random_uuid(),
  visited_at timestamptz not null default now(),
  path text,
  role text not null default 'anon'
    check (role in ('anon','admin','guru','siswa')),
  user_id uuid references public.profiles(id) on delete set null,
  session_id text,
  user_agent text
);

alter table public.site_visits enable row level security;

create index if not exists site_visits_visited_at_idx
  on public.site_visits (visited_at desc);
create index if not exists site_visits_session_idx
  on public.site_visits (session_id);
create index if not exists site_visits_role_idx
  on public.site_visits (role);

-- ---------- 2. Tabel login_events ----------
create table if not exists public.login_events (
  id uuid primary key default gen_random_uuid(),
  logged_in_at timestamptz not null default now(),
  user_id uuid references public.profiles(id) on delete set null,
  role text not null check (role in ('admin','guru','siswa')),
  nama text
);

alter table public.login_events enable row level security;

create index if not exists login_events_logged_in_at_idx
  on public.login_events (logged_in_at desc);
create index if not exists login_events_role_idx
  on public.login_events (role);
create index if not exists login_events_user_idx
  on public.login_events (user_id);

-- ---------- 3. Row Level Security ----------
-- site_visits: siapa pun (termasuk pengunjung anonim) boleh
-- mencatat kunjungannya sendiri. Hanya admin yang boleh membaca.
drop policy if exists "catat kunjungan publik" on public.site_visits;
create policy "catat kunjungan publik"
  on public.site_visits for insert
  to anon, authenticated
  with check (true);

drop policy if exists "admin baca kunjungan" on public.site_visits;
create policy "admin baca kunjungan"
  on public.site_visits for select
  to authenticated
  using (public.is_admin());

-- login_events: user terautentikasi mencatat login miliknya
-- sendiri. Hanya admin yang boleh membaca.
drop policy if exists "catat login sendiri" on public.login_events;
create policy "catat login sendiri"
  on public.login_events for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "admin baca login" on public.login_events;
create policy "admin baca login"
  on public.login_events for select
  to authenticated
  using (public.is_admin());


-- ============================================================
-- [9/9] SUMBER: supabase_cbt_session_guard.sql
-- ============================================================

-- ============================================================
-- SUPABASE — CBT: SESI UJIAN, ACAK SOAL, & PENGAWASAN TAB
-- SMK Muhammadiyah 8 Medan — LMS Mapan 4.0
--
-- Jalankan di Supabase -> SQL Editor -> Run.
-- IDEMPOTENT: aman dijalankan berulang.
--
-- PENTING: jalankan file ini TERAKHIR. Jika Anda menjalankan ulang
-- md/supabase_all_in_one.sql atau md/supabase_exam_attempt.sql, jalankan
-- lagi file ini karena file lama akan menimpa view questions_safe dan
-- policy insert attempt.
--
-- Yang dilakukan file ini:
--   1. Guru dapat mengatur tanggal & jam sesi ujian
--      (exams.waktu_mulai / exams.waktu_selesai).
--   2. Ujian hanya bisa dimulai saat sesi dibuka.
--   3. Admin dapat membuka ujian di luar jadwal
--      (exams.admin_override).
--   4. Urutan soal diacak per siswa dan disimpan pada attempt
--      (attempts.question_order).
--   5. Jika siswa berpindah tab/aplikasi saat ujian, attempt
--      dihentikan (status 'dibatalkan') dan TIDAK bisa dilanjutkan.
--   6. Admin/guru pemilik ujian dapat mereset attempt agar siswa
--      mengerjakan ulang dari awal.
-- ============================================================


-- ============================================================
-- 1. KOLOM BARU
-- ============================================================
-- Kolom ini biasanya sudah dibuat oleh md/supabase_admin_exam_control.sql.
-- Ditambahkan lagi di sini agar file tetap aman bila script itu belum dijalankan.
alter table public.exams
  add column if not exists is_approved boolean not null default false;

alter table public.exams
  add column if not exists waktu_mulai timestamptz,
  add column if not exists waktu_selesai timestamptz,
  add column if not exists admin_override boolean not null default false,
  add column if not exists acak_soal boolean not null default true;

comment on column public.exams.waktu_mulai is
  'Awal sesi ujian. Siswa hanya bisa mulai setelah waktu ini.';
comment on column public.exams.waktu_selesai is
  'Akhir sesi ujian. Siswa tidak bisa mulai setelah waktu ini.';
comment on column public.exams.admin_override is
  'Jika true, admin membuka ujian di luar jadwal sesi.';
comment on column public.exams.acak_soal is
  'Acak urutan soal untuk setiap siswa (per attempt).';

alter table public.attempts
  add column if not exists question_order jsonb,
  add column if not exists dihentikan_at timestamptz,
  add column if not exists alasan_berhenti text;

comment on column public.attempts.question_order is
  'Urutan id soal yang ditampilkan pada attempt ini (hasil acak).';
comment on column public.attempts.dihentikan_at is
  'Waktu ujian dihentikan karena pelanggaran (mis. pindah tab).';
comment on column public.attempts.alasan_berhenti is
  'Alasan attempt dihentikan.';


-- ============================================================
-- 2. STATUS ATTEMPT: tambah 'dibatalkan'
-- ============================================================
do $$
declare
  c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.attempts'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.attempts drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.attempts
  add constraint attempts_status_check
  check (status in ('berjalan', 'dikumpulkan', 'dinilai', 'dibatalkan'));


-- ============================================================
-- 2b. INDEX PENDUKUNG CBT
-- ============================================================
create index if not exists idx_exams_teacher on public.exams (teacher_id);
create index if not exists idx_questions_exam on public.questions (exam_id);
create index if not exists idx_attempts_exam_student on public.attempts (exam_id, student_id);
create index if not exists idx_attempts_student on public.attempts (student_id);
create index if not exists idx_answers_attempt on public.answers (attempt_id);


-- ============================================================
-- 3. FUNGSI: apakah sesi ujian sedang dibuka?
--    admin_override = true  -> selalu terbuka (di luar jadwal)
--    waktu belum diatur    -> tertutup
-- ============================================================
create or replace function public.exam_session_open(p_exam_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((
    select case
      when e.admin_override then true
      when e.waktu_mulai is not null
       and e.waktu_selesai is not null
       and now() >= e.waktu_mulai
       and now() <= e.waktu_selesai then true
      else false
    end
    from public.exams e
    where e.id = p_exam_id
  ), false);
$$;

grant execute on function public.exam_session_open(uuid) to authenticated;


-- ============================================================
-- 4. VIEW SOAL: hanya terbuka saat sesi berlangsung
-- ============================================================
create or replace view public.questions_safe as
  select q.id, q.exam_id, q.tipe, q.pertanyaan, q.opsi, q.bobot, q.created_at, q.gambar_url
  from public.questions q
  join public.exams e on e.id = q.exam_id
  where e.is_active = true
    and coalesce(e.is_approved, true) = true
    and public.exam_session_open(e.id);

grant select on public.questions_safe to authenticated;

-- Jumlah soal tetap bisa dibaca siswa tanpa membocorkan isi soal.
create or replace view public.exam_question_counts as
  select q.exam_id, count(*)::int as jumlah
  from public.questions q
  join public.exams e on e.id = q.exam_id
  where e.is_active = true
    and coalesce(e.is_approved, true) = true
  group by q.exam_id;

grant select on public.exam_question_counts to authenticated;


-- ============================================================
-- 5. POLICY INSERT ATTEMPT: wajib sesi terbuka + kode (jika ada)
-- ============================================================
do $$
begin
  execute 'drop policy if exists "siswa mulai attempt sendiri" on public.attempts';

  if to_regprocedure('public.exam_requires_code(uuid)') is not null
     and to_regprocedure('public.has_exam_unlock(uuid)') is not null then
    execute $policy$
      create policy "siswa mulai attempt sendiri"
        on public.attempts for insert to authenticated
        with check (
          student_id in (select id from public.students where profile_id = auth.uid())
          and status = 'berjalan'
          and nilai_akhir is null
          and dikumpulkan_at is null
          and exists (
            select 1 from public.exams e
            where e.id = attempts.exam_id
              and e.is_active = true
              and coalesce(e.is_approved, true) = true
          )
          and public.exam_session_open(attempts.exam_id)
          and coalesce((
            select (value ->> 'fitur_aktif')::boolean
            from public.site_settings where key = 'ujian'
          ), true)
          and (
            not public.exam_requires_code(attempts.exam_id)
            or public.has_exam_unlock(attempts.exam_id)
          )
        )
    $policy$;
  else
    execute $policy$
      create policy "siswa mulai attempt sendiri"
        on public.attempts for insert to authenticated
        with check (
          student_id in (select id from public.students where profile_id = auth.uid())
          and status = 'berjalan'
          and nilai_akhir is null
          and dikumpulkan_at is null
          and exists (
            select 1 from public.exams e
            where e.id = attempts.exam_id
              and e.is_active = true
              and coalesce(e.is_approved, true) = true
          )
          and public.exam_session_open(attempts.exam_id)
          and coalesce((
            select (value ->> 'fitur_aktif')::boolean
            from public.site_settings where key = 'ujian'
          ), true)
        )
    $policy$;
  end if;
end $$;


-- ============================================================
-- 6. TRIGGER: cegah mengulang ujian (termasuk setelah dihentikan)
-- ============================================================
create or replace function public.prevent_exam_retake()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  select a.status
    into v_status
  from public.attempts a
  where a.exam_id = new.exam_id
    and a.student_id = new.student_id
  order by
    case when a.status = 'berjalan' then 0 else 1 end,
    a.dimulai_at desc
  limit 1;

  if v_status is null then
    return new;
  end if;

  if v_status = 'berjalan' then
    raise exception 'Anda masih memiliki ujian ini yang sedang berjalan. Buka kembali dan pilih "Lanjutkan Ujian".'
      using errcode = 'check_violation';
  end if;

  if v_status = 'dibatalkan' then
    raise exception 'Ujian ini dihentikan karena pelanggaran. Hubungi admin/guru pengawas untuk mereset ujian.'
      using errcode = 'check_violation';
  end if;

  raise exception 'Ujian ini sudah Anda kerjakan dan tidak dapat diulang.'
    using errcode = 'check_violation';
end;
$$;

drop trigger if exists trg_prevent_exam_retake on public.attempts;
create trigger trg_prevent_exam_retake
before insert on public.attempts
for each row
execute function public.prevent_exam_retake();


-- ============================================================
-- 7. RPC: hentikan attempt (dipanggil siswa saat pindah tab)
-- ============================================================
create or replace function public.terminate_attempt(p_attempt_id uuid, p_alasan text default 'Ganti tab')
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student uuid;
  v_status text;
begin
  select a.student_id, a.status
    into v_student, v_status
  from public.attempts a
  where a.id = p_attempt_id;

  if v_student is null then
    raise exception 'Pengerjaan ujian tidak ditemukan.';
  end if;

  if not exists (
    select 1 from public.students s
    where s.id = v_student and s.profile_id = auth.uid()
  ) then
    raise exception 'Pengerjaan ini bukan milik Anda.';
  end if;

  if v_status <> 'berjalan' then
    return false;
  end if;

  update public.attempts
     set status = 'dibatalkan',
         dihentikan_at = now(),
         alasan_berhenti = coalesce(nullif(trim(p_alasan), ''), 'Ganti tab')
   where id = p_attempt_id;

  return true;
end;
$$;

grant execute on function public.terminate_attempt(uuid, text) to authenticated;


-- ============================================================
-- 8. RPC: reset attempt (admin / guru pemilik ujian)
--    Menghapus attempt + seluruh jawabannya, sehingga siswa
--    mengerjakan dari awal.
-- ============================================================
create or replace function public.reset_exam_attempt(p_attempt_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_exam uuid;
  v_student uuid;
begin
  select a.exam_id, a.student_id into v_exam, v_student
  from public.attempts a
  where a.id = p_attempt_id;

  if v_exam is null then
    raise exception 'Pengerjaan ujian tidak ditemukan.';
  end if;

  if not (
    public.is_admin()
    or exists (
      select 1 from public.exams e
      where e.id = v_exam and e.teacher_id = public.my_teacher_id()
    )
  ) then
    raise exception 'Anda tidak berhak mereset pengerjaan ini.';
  end if;

  -- answers ikut terhapus karena FK on delete cascade
  delete from public.attempts where id = p_attempt_id;

  -- Setelah reset, siswa wajib memasukkan kode lagi bila ujian butuh kode.
  delete from public.exam_unlocks
  where exam_id = v_exam and student_id = v_student;

  return true;
end;
$$;

grant execute on function public.reset_exam_attempt(uuid) to authenticated;


-- ============================================================
-- 9. GUARD: hanya admin yang boleh mengubah is_approved / admin_override
--    (mencegah guru membuka ujian di luar jadwal lewat API langsung)
-- ============================================================
create or replace function public.guard_exam_admin_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- auth.uid() null = SQL Editor / service_role, biarkan lewat.
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      if new.is_approved then
        raise exception 'Hanya admin yang dapat menyetujui ujian.'
          using errcode = 'insufficient_privilege';
      end if;
      if new.admin_override then
        raise exception 'Hanya admin yang dapat membuka ujian di luar jadwal.'
          using errcode = 'insufficient_privilege';
      end if;
    else
      if new.is_approved is distinct from old.is_approved then
        raise exception 'Hanya admin yang dapat menyetujui ujian.'
          using errcode = 'insufficient_privilege';
      end if;
      if new.admin_override is distinct from old.admin_override then
        raise exception 'Hanya admin yang dapat membuka ujian di luar jadwal.'
          using errcode = 'insufficient_privilege';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_exam_admin_fields on public.exams;
create trigger trg_guard_exam_admin_fields
before insert or update on public.exams
for each row execute function public.guard_exam_admin_fields();


-- ============================================================
-- 10. GURU: boleh membaca attempt & jawaban ujiannya sendiri
-- ============================================================
drop policy if exists "guru baca attempt ujian sendiri" on public.attempts;
create policy "guru baca attempt ujian sendiri"
  on public.attempts for select to authenticated
  using (
    exists (
      select 1 from public.exams e
      where e.id = attempts.exam_id
        and e.teacher_id = public.my_teacher_id()
    )
  );

drop policy if exists "guru baca jawaban ujian sendiri" on public.answers;
create policy "guru baca jawaban ujian sendiri"
  on public.answers for select to authenticated
  using (
    attempt_id in (
      select a.id
      from public.attempts a
      join public.exams e on e.id = a.exam_id
      where e.teacher_id = public.my_teacher_id()
    )
  );


-- ============================================================
-- 11. VERIFIKASI
-- ============================================================
select 'kolom exams.waktu_mulai' as cek,
       case when exists (
         select 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'exams' and column_name = 'waktu_mulai'
       ) then 'ADA' else 'TIDAK ADA' end as hasil
union all
select 'kolom exams.admin_override',
       case when exists (
         select 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'exams' and column_name = 'admin_override'
       ) then 'ADA' else 'TIDAK ADA' end
union all
select 'kolom exams.acak_soal',
       case when exists (
         select 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'exams' and column_name = 'acak_soal'
       ) then 'ADA' else 'TIDAK ADA' end
union all
select 'kolom attempts.question_order',
       case when exists (
         select 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'attempts' and column_name = 'question_order'
       ) then 'ADA' else 'TIDAK ADA' end
union all
select 'kolom attempts.dihentikan_at',
       case when exists (
         select 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'attempts' and column_name = 'dihentikan_at'
       ) then 'ADA' else 'TIDAK ADA' end
union all
select 'status dibatalkan',
       case when exists (
         select 1 from pg_constraint
         where conrelid = 'public.attempts'::regclass
           and conname = 'attempts_status_check'
           and pg_get_constraintdef(oid) ilike '%dibatalkan%'
       ) then 'ADA' else 'TIDAK ADA' end
union all
select 'fungsi exam_session_open',
       case when to_regprocedure('public.exam_session_open(uuid)') is not null
         then 'ADA' else 'TIDAK ADA' end
union all
select 'fungsi terminate_attempt',
       case when to_regprocedure('public.terminate_attempt(uuid,text)') is not null
         then 'ADA' else 'TIDAK ADA' end
union all
select 'fungsi reset_exam_attempt',
       case when to_regprocedure('public.reset_exam_attempt(uuid)') is not null
         then 'ADA' else 'TIDAK ADA' end
union all
select 'fungsi guard_exam_admin_fields',
       case when to_regprocedure('public.guard_exam_admin_fields()') is not null
         then 'ADA' else 'TIDAK ADA' end
union all
select 'trigger guard_exam_admin_fields',
       case when exists (
         select 1 from pg_trigger
         where tgname = 'trg_guard_exam_admin_fields' and not tgisinternal
       ) then 'TERPASANG' else 'BELUM TERPASANG' end
union all
select 'view exam_question_counts',
       case when to_regclass('public.exam_question_counts') is not null
          then 'ADA' else 'TIDAK ADA' end;


-- ============================================================
-- CMS MEDIA STORAGE: galeri, fasilitas, eskul, branding
-- Idempotent — aman dijalankan berulang. Tanpa bucket ini
-- tombol "Tambah Foto" di CMS akan gagal "Bucket not found".
-- ============================================================
insert into storage.buckets (id, name, public) values
  ('galeri',    'galeri',    true),
  ('fasilitas', 'fasilitas', true),
  ('eskul',     'eskul',     true),
  ('branding',  'branding',  true)
on conflict (id) do update set public = true;

drop policy if exists "public baca foto cms" on storage.objects;
create policy "public baca foto cms"
  on storage.objects for select to anon, authenticated
  using (bucket_id in ('galeri', 'fasilitas', 'eskul', 'branding'));

drop policy if exists "admin kelola foto cms" on storage.objects;
create policy "admin kelola foto cms"
  on storage.objects for all to authenticated
  using (public.is_admin() and bucket_id in ('galeri', 'fasilitas', 'eskul', 'branding'))
  with check (public.is_admin() and bucket_id in ('galeri', 'fasilitas', 'eskul', 'branding'));


-- ============================================================
-- CATATAN SETELAH MENJALANKAN
-- ============================================================
-- 1. Guru: buka Ujian -> Edit Ujian, isi tanggal & jam sesi.
-- 2. Admin: Pengaturan Ujian -> gunakan "Buka di luar jadwal"
--    bila ujian perlu dibuka sebelum/sesudah sesi.
-- 3. Siswa yang dihentikan karena pindah tab: admin/guru membuka
--    daftar pengerjaan ujian -> "Reset" agar bisa mengulang dari awal.
-- 4. Pastikan file pendukung lain sudah dijalankan:
--    md/supabase_exam_attempt.sql, md/supabase_exam_code.sql,
--    md/supabase_exam_lock.sql, md/supabase_admin_exam_control.sql.

