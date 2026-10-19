-- ============================================================
-- FIX: "Database error querying schema" saat login
--
-- Penyebab: supabase_seed_admin.sql & supabase_seed_student.sql
-- meng-insert langsung ke auth.users TANPA baris pendamping di
-- auth.identities. GoTrue (Supabase Auth) wajib punya identity
-- provider 'email' untuk tiap user — tanpa itu signInWithPassword
-- gagal dengan "Database error querying schema".
--
-- Script ini TIDAK mengubah skema/RLS. Hanya melengkapi data auth
-- yang kurang untuk 2 akun demo. Aman dijalankan ulang.
-- ============================================================

-- 1. Lengkapi auth.identities untuk user seed yang belum punya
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
where u.email in (
  'admin@smkmuh8.sch.id',
  '0068192341@siswa.smkmuh8.sch.id'
)
and not exists (
  select 1 from auth.identities i
  where i.user_id = u.id and i.provider = 'email'
);

-- 2. Verifikasi: harus keluar 2 baris (admin + siswa), masing-masing identities=1
select
  u.email,
  p.nama,
  p.role,
  (select count(*) from auth.identities i where i.user_id = u.id) as identities,
  (u.encrypted_password is not null) as punya_password,
  (u.email_confirmed_at is not null) as email_terkonfirmasi
from auth.users u
left join public.profiles p on p.id = u.id
where u.email in (
  'admin@smkmuh8.sch.id',
  '0068192341@siswa.smkmuh8.sch.id'
);
