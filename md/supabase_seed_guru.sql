-- ============================================================
-- SEED AKUN GURU (contoh: Muhammad Fitra Aldy, A.Md — Guru Produktif TKJ)
-- Username: guru.demo  |  Password: guru2026
-- Email alias: guru.demo@smkmuh8.sch.id
--
-- ⚠️ Kenapa lewat SQL, bukan Dashboard "Add user"?
--    Domain smkmuh8.sch.id tidak punya record DNS/MX, jadi GoTrue
--    menolaknya sebagai "Email address is invalid". Akun dengan domain
--    ini HARUS dibuat lewat SQL (bypass validasi), dengan kolom lengkap.
--
-- 🧩 4 lapis yang wajib dibuat (jangan ada yang terlewat):
--    1. auth.users        -> identitas login (email + password hash)
--    2. auth.identities   -> "provider email" (tanpa ini login error 500)
--    3. public.profiles   -> role 'guru' (dibuat trigger, lalu di-update)
--    4. public.teachers   -> profile_id ditautkan (INI yang dibaca RLS
--                            lewat fungsi my_teacher_id())
--    + opsional: subjects & schedules -> kelas yang diampu (isi dashboard)
--
-- Aman dijalankan ulang (semua pakai guard NOT EXISTS).
-- ============================================================

-- ============================================================
-- 1. auth.users — buat akun login
--    - encrypted_password: bcrypt via crypt()+gen_salt('bf')
--    - email_confirmed_at: now() supaya tidak perlu verifikasi email
--    - token-token diisi '' (bukan NULL) agar GoTrue bisa membacanya
-- ============================================================
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token,
  email_change_confirm_status, is_sso_user, is_anonymous,
  raw_app_meta_data, raw_user_meta_data
)
select
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(), 'authenticated', 'authenticated',
  'guru.demo@smkmuh8.sch.id',
  crypt('guru2026', gen_salt('bf')),
  now(), now(), now(),
  '', '', '', '', '', '', '', '', 0, false, false,
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"nama":"Muhammad Fitra Aldy, A.Md"}'::jsonb
where not exists (
  select 1 from auth.users where email = 'guru.demo@smkmuh8.sch.id'
);

-- ============================================================
-- 2. auth.identities — WAJIB. Tanpa baris ini signInWithPassword
--    gagal dengan HTTP 500 "Database error querying schema".
-- ============================================================
insert into auth.identities (
  id, user_id, identity_data, provider, provider_id,
  last_sign_in_at, created_at, updated_at
)
select
  gen_random_uuid(), u.id,
  jsonb_build_object(
    'sub', u.id::text,
    'email', u.email,
    'email_verified', true,
    'phone_verified', false
  ),
  'email', u.id::text,
  now(), now(), now()
from auth.users u
where u.email = 'guru.demo@smkmuh8.sch.id'
and not exists (
  select 1 from auth.identities i
  where i.user_id = u.id and i.provider = 'email'
);

-- ============================================================
-- 3. profiles — trigger handle_new_user() sudah membuat barisnya
--    dengan role default 'siswa'. Ubah jadi 'guru'.
--    (Role inilah yang dicek route protection di frontend.)
-- ============================================================
update public.profiles
set role = 'guru',
    nama = 'Muhammad Fitra Aldy, A.Md'
where id = (select id from auth.users where email = 'guru.demo@smkmuh8.sch.id');

-- ============================================================
-- 4. teachers — tautkan akun ke baris guru yang SUDAH ADA di direktori.
--    Ini kunci RLS: my_teacher_id() = teachers.id where profile_id = auth.uid()
--    Kalau tidak ditautkan, guru login tapi dashboard kosong & tidak bisa upload.
-- ============================================================
update public.teachers
set profile_id = (select id from auth.users where email = 'guru.demo@smkmuh8.sch.id')
where nama = 'Muhammad Fitra Aldy, A.Md';

-- ============================================================
-- 5. Mapel + jadwal (opsional, supaya dashboard guru ada isinya)
--    Mapel "Administrasi Infrastruktur Jaringan" untuk jurusan TKJ
-- ============================================================
insert into public.subjects (major_id, kode, nama)
select (select id from public.majors where kode = 'TKJ'), 'AIJ', 'Administrasi Infrastruktur Jaringan'
where not exists (select 1 from public.subjects where kode = 'AIJ');

-- Jadwal: Senin 07:30-12:00, kelas XII TKJ 1, mapel AIJ, guru ini
insert into public.schedules (class_id, subject_id, teacher_id, hari, jam_mulai, jam_selesai)
select
  (select id from public.classes where nama = 'XII TKJ 1' limit 1),
  (select id from public.subjects where kode = 'AIJ' limit 1),
  (select id from public.teachers where nama = 'Muhammad Fitra Aldy, A.Md' limit 1),
  'senin', '07:30', '12:00'
where not exists (
  select 1 from public.schedules s
  where s.teacher_id = (select id from public.teachers where nama = 'Muhammad Fitra Aldy, A.Md' limit 1)
    and s.subject_id = (select id from public.subjects where kode = 'AIJ' limit 1)
    and s.class_id  = (select id from public.classes where nama = 'XII TKJ 1' limit 1)
);

-- ============================================================
-- 6. VERIFIKASI — harus keluar 1 baris:
--    role=guru, identities=1, teacher_link=1, jadwal=1
-- ============================================================
select
  u.email,
  p.nama,
  p.role,
  (select count(*) from auth.identities i where i.user_id = u.id) as identities,
  (select count(*) from public.teachers t where t.profile_id = u.id) as teacher_link,
  (select count(*) from public.schedules s
     where s.teacher_id = (select id from public.teachers t2 where t2.profile_id = u.id limit 1)) as jadwal
from auth.users u
left join public.profiles p on p.id = u.id
where u.email = 'guru.demo@smkmuh8.sch.id';
