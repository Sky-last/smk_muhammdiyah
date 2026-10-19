-- ============================================================
-- REBUILD AKUN DEMO (ADMIN + SISWA)
-- Mengatasi: login -> HTTP 500 "Database error querying schema"
--
-- Penyebab: baris di auth.users dibuat lewat SQL mentah, sehingga
-- bisa duplikat / kolom wajibnya kosong. GoTrue gagal membacanya.
--
-- Script ini: hapus total 2 akun demo -> buat ulang dengan kolom
-- LENGKAP -> lengkapi auth.identities -> rapikan profiles/students.
--
-- Jalankan SELURUH file di SQL Editor. Kirim output bagian 0 & 6.
-- ============================================================

-- ============================================================
-- 0. DIAGNOSA SEBELUM (kirim output ini)
-- ============================================================
select
  '0. SEBELUM' as bagian,
  email,
  count(*) as jumlah_baris
from auth.users
where email in ('admin@smkmuh8.sch.id', '0068192341@siswa.smkmuh8.sch.id')
group by email;

-- ============================================================
-- 1. HAPUS TOTAL (semua baris, termasuk duplikat)
-- profiles ikut terhapus (FK cascade), students.profile_id jadi null
-- ============================================================
delete from auth.users
where email in ('admin@smkmuh8.sch.id', '0068192341@siswa.smkmuh8.sch.id');

-- ============================================================
-- 2. BUAT ULANG — kolom lengkap, token diisi string kosong
-- ============================================================
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token,
  email_change_confirm_status, is_sso_user, is_anonymous,
  raw_app_meta_data, raw_user_meta_data
) values (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(), 'authenticated', 'authenticated',
  'admin@smkmuh8.sch.id', crypt('mapan@admin', gen_salt('bf')),
  now(), now(), now(),
  '', '', '', '', '', '', '', '', 0, false, false,
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"nama":"Administrator"}'::jsonb
);

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token,
  email_change_confirm_status, is_sso_user, is_anonymous,
  raw_app_meta_data, raw_user_meta_data
) values (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(), 'authenticated', 'authenticated',
  '0068192341@siswa.smkmuh8.sch.id', crypt('mapan2026', gen_salt('bf')),
  now(), now(), now(),
  '', '', '', '', '', '', '', '', 0, false, false,
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"nama":"Rian Pratama","nisn":"0068192341"}'::jsonb
);

-- ============================================================
-- 3. auth.identities (wajib ada untuk GoTrue)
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
where u.email in ('admin@smkmuh8.sch.id', '0068192341@siswa.smkmuh8.sch.id')
and not exists (
  select 1 from auth.identities i
  where i.user_id = u.id and i.provider = 'email'
);

-- ============================================================
-- 4. profiles (trigger handle_new_user sudah membuat barisnya)
-- ============================================================
insert into public.profiles (id, nama, role)
select u.id, coalesce(u.raw_user_meta_data ->> 'nama', 'Pengguna Baru'), 'siswa'
from auth.users u
where u.email in ('admin@smkmuh8.sch.id', '0068192341@siswa.smkmuh8.sch.id')
on conflict (id) do nothing;

update public.profiles
set role = 'admin', nama = 'Administrator'
where id = (select id from auth.users where email = 'admin@smkmuh8.sch.id');

update public.profiles
set nama = 'Rian Pratama'
where id = (select id from auth.users where email = '0068192341@siswa.smkmuh8.sch.id');

-- ============================================================
-- 5. Sambungkan siswa -> kelas XII TKJ 1
-- ============================================================
insert into public.classes (major_id, tingkat, nama, tahun_ajaran)
select (select id from public.majors where kode = 'TKJ'), 12, 'XII TKJ 1', '2025/2026'
where not exists (select 1 from public.classes where nama = 'XII TKJ 1');

insert into public.students (nisn, nama, class_id, profile_id)
select
  '0068192341', 'Rian Pratama',
  (select id from public.classes where nama = 'XII TKJ 1' limit 1),
  (select id from auth.users where email = '0068192341@siswa.smkmuh8.sch.id' limit 1)
on conflict (nisn) do nothing;

update public.students
set profile_id = (select id from auth.users where email = '0068192341@siswa.smkmuh8.sch.id'),
    class_id = coalesce(class_id, (select id from public.classes where nama = 'XII TKJ 1' limit 1))
where nisn = '0068192341';

-- ============================================================
-- 6. VERIFIKASI AKHIR (kirim output ini)
-- Harus 2 baris, identities=1, profiles=1
-- ============================================================
select
  '6. SESUDAH' as bagian,
  u.email, p.nama, p.role,
  (select count(*) from auth.identities i where i.user_id = u.id) as identities,
  (select count(*) from public.profiles pr where pr.id = u.id) as profiles,
  (u.encrypted_password is not null) as punya_password,
  (u.email_confirmed_at is not null) as email_terkonfirmasi
from auth.users u
left join public.profiles p on p.id = u.id
where u.email in ('admin@smkmuh8.sch.id', '0068192341@siswa.smkmuh8.sch.id')
order by u.email;
