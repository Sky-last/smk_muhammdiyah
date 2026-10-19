-- ============================================================
-- SEED ADMIN (sesuai kredensial demo di halaman login)
-- Username: admin | Password: mapan@admin
--
-- Supabase Auth pakai email, jadi username 'admin' dipetakan ke
-- admin@smkmuh8.sch.id (di frontend: emailForUsername('admin')).
-- Jalankan sekali di SQL Editor. Aman dijalankan ulang.
-- ============================================================

-- 1. Buat user di auth.users (password di-hash bcrypt)
insert into auth.users (
  instance_id, id, aud, role, email,
  encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
)
select
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'admin@smkmuh8.sch.id',
  crypt('mapan@admin', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}',
  '{"nama":"Administrator"}',
  now(),
  now()
where not exists (
  select 1 from auth.users where email = 'admin@smkmuh8.sch.id'
);

-- 2. Trigger otomatis bikin row profiles (default role 'siswa') → ubah jadi admin
update public.profiles
set role = 'admin', nama = 'Administrator'
where id = (select id from auth.users where email = 'admin@smkmuh8.sch.id');

-- 3. Verifikasi (harus keluar 1 baris: admin@smkmuh8.sch.id | Administrator | admin)
select u.email, p.nama, p.role
from auth.users u
join public.profiles p on p.id = u.id
where u.email = 'admin@smkmuh8.sch.id';
