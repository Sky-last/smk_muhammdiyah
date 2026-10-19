-- ============================================================
-- SEED SISWA DEMO (sesuai kredensial demo di halaman login siswa)
-- NISN: 0068192341 | Password: mapan2026
-- Email alias: 0068192341@siswa.smkmuh8.sch.id
-- Jalankan sekali di SQL Editor. Aman dijalankan ulang.
-- ============================================================

-- 1. User auth (password di-hash bcrypt)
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
  '0068192341@siswa.smkmuh8.sch.id',
  crypt('mapan2026', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}',
  '{"nama":"Rian Pratama","nisn":"0068192341"}',
  now(),
  now()
where not exists (
  select 1 from auth.users where email = '0068192341@siswa.smkmuh8.sch.id'
);

-- 2. Nama di profiles (trigger sudah bikinkan row-nya otomatis)
update public.profiles set nama = 'Rian Pratama'
where id = (select id from auth.users where email = '0068192341@siswa.smkmuh8.sch.id');

-- 3. Kelas demo: XII TKJ 1
insert into public.classes (major_id, tingkat, nama, tahun_ajaran)
select (select id from public.majors where kode = 'TKJ'), 12, 'XII TKJ 1', '2025/2026'
where not exists (select 1 from public.classes where nama = 'XII TKJ 1');

-- 4. Data siswa (hubungkan akun -> kelas)
insert into public.students (nisn, nama, class_id, profile_id)
select
  '0068192341',
  'Rian Pratama',
  (select id from public.classes where nama = 'XII TKJ 1' limit 1),
  (select id from auth.users where email = '0068192341@siswa.smkmuh8.sch.id' limit 1)
on conflict (nisn) do nothing;

-- 5. Verifikasi (harus keluar 1 baris)
select u.email, p.nama, p.role, s.nisn, s.nama as nama_siswa, c.nama as kelas
from auth.users u
join public.profiles p on p.id = u.id
left join public.students s on s.profile_id = u.id
left join public.classes c on c.id = s.class_id
where u.email = '0068192341@siswa.smkmuh8.sch.id';
