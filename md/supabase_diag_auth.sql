-- ============================================================
-- DIAGNOSA + PERBAIKAN LOGIN ADMIN/SISWA
-- Gejala: login akun demo -> HTTP 500 "Database error querying schema"
--
-- Jalankan SELURUH file ini di Supabase SQL Editor, lalu kirim
-- output-nya. Script ini:
--   1. Menampilkan diagnosa (duplikat email, identities, profiles)
--   2. Membersihkan duplikat (menyisakan baris paling awal)
--   3. Melengkapi auth.identities yang hilang
--   4. Menyambungkan ulang students.profile_id
--   5. Verifikasi akhir
--
-- TIDAK mengubah skema/RLS. Hanya merapikan baris data auth.
-- ============================================================

-- ============================================================
-- BAGIAN 1 — DIAGNOSA
-- ============================================================

-- 1a. Apakah ada email ganda?
select '1a. DUPLIKAT EMAIL' as bagian, email, count(*) as jumlah
from auth.users
where email in ('admin@smkmuh8.sch.id', '0068192341@siswa.smkmuh8.sch.id')
group by email;

-- 1b. Detail tiap baris user
select
  '1b. DETAIL USER' as bagian,
  u.email,
  u.id,
  u.created_at,
  u.email_confirmed_at is not null as email_terkonfirmasi,
  u.encrypted_password is not null as punya_password,
  (select count(*) from auth.identities i where i.user_id = u.id) as identities,
  (select count(*) from public.profiles p where p.id = u.id) as profiles
from auth.users u
where u.email in ('admin@smkmuh8.sch.id', '0068192341@siswa.smkmuh8.sch.id')
order by u.email, u.created_at;

-- ============================================================
-- BAGIAN 2 — BERSIHKAN DUPLIKAT (simpan baris paling awal)
-- ============================================================

delete from auth.users u
where u.email in ('admin@smkmuh8.sch.id', '0068192341@siswa.smkmuh8.sch.id')
  and u.id <> (
    select u2.id
    from auth.users u2
    where u2.email = u.email
    order by u2.created_at, u2.id
    limit 1
  );

-- ============================================================
-- BAGIAN 3 — LENGKAPI auth.identities
-- ============================================================

insert into auth.identities (
  id, user_id, identity_data, provider, provider_id,
  last_sign_in_at, created_at, updated_at
)
select
  gen_random_uuid(),
  u.id,
  jsonb_build_object(
    'sub', u.id::text,
    'email', u.email,
    'email_verified', true,
    'phone_verified', false
  ),
  'email',
  u.id::text,
  now(), now(), now()
from auth.users u
where u.email in ('admin@smkmuh8.sch.id', '0068192341@siswa.smkmuh8.sch.id')
and not exists (
  select 1 from auth.identities i
  where i.user_id = u.id and i.provider = 'email'
);

-- ============================================================
-- BAGIAN 4 — SAMBUNGKAN ULANG DATA TERKAIT
-- ============================================================

-- 4a. Pastikan profiles ada + role benar
insert into public.profiles (id, nama, role)
select u.id, coalesce(u.raw_user_meta_data ->> 'nama', 'Pengguna Baru'), 'siswa'
from auth.users u
where u.email = '0068192341@siswa.smkmuh8.sch.id'
on conflict (id) do nothing;

update public.profiles
set role = 'admin', nama = 'Administrator'
where id = (select id from auth.users where email = 'admin@smkmuh8.sch.id');

update public.profiles
set nama = 'Rian Pratama'
where id = (select id from auth.users where email = '0068192341@siswa.smkmuh8.sch.id');

-- 4b. Sambungkan students.profile_id ke user siswa yang tersisa
update public.students s
set profile_id = (select id from auth.users where email = '0068192341@siswa.smkmuh8.sch.id')
where s.nisn = '0068192341';

-- 4c. Pastikan siswa punya kelas (jika kelas XII TKJ 1 ada)
insert into public.classes (major_id, tingkat, nama, tahun_ajaran)
select (select id from public.majors where kode = 'TKJ'), 12, 'XII TKJ 1', '2025/2026'
where not exists (select 1 from public.classes where nama = 'XII TKJ 1');

insert into public.students (nisn, nama, class_id, profile_id)
select
  '0068192341',
  'Rian Pratama',
  (select id from public.classes where nama = 'XII TKJ 1' limit 1),
  (select id from auth.users where email = '0068192341@siswa.smkmuh8.sch.id' limit 1)
on conflict (nisn) do nothing;

update public.students
set class_id = (select id from public.classes where nama = 'XII TKJ 1' limit 1)
where nisn = '0068192341' and class_id is null;

-- ============================================================
-- BAGIAN 5 — VERIFIKASI AKHIR
-- Harus keluar 2 baris, masing-masing: identities=1, profiles=1
-- ============================================================

select
  '5. VERIFIKASI' as bagian,
  u.email,
  p.nama,
  p.role,
  (select count(*) from auth.identities i where i.user_id = u.id) as identities,
  (select count(*) from public.profiles pr where pr.id = u.id) as profiles,
  (u.encrypted_password is not null) as punya_password,
  (u.email_confirmed_at is not null) as email_terkonfirmasi
from auth.users u
left join public.profiles p on p.id = u.id
where u.email in ('admin@smkmuh8.sch.id', '0068192341@siswa.smkmuh8.sch.id')
order by u.email;
