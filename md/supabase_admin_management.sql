-- ============================================================
-- MANAJEMEN DATA & AKUN (lanjutan backend admin)
--
-- Menyediakan RPC supaya panel admin di website bisa:
--   1. Membuat akun login (admin/guru/siswa) lengkap 4 lapis:
--      auth.users + auth.identities + public.profiles (+ link data)
--   2. Membuat data guru / siswa sekaligus akunnya dalam 1 transaksi
--   3. Reset kata sandi akun
--   4. Ganti role akun
--   5. Hapus akun (beserta proteksi admin-terakhir & hapus-diri)
--   6. Melihat daftar seluruh akun
--
-- Kenapa lewat SQL/RPC dan bukan Dashboard "Add user"?
--   Domain smkmuh8.sch.id tidak punya record DNS/MX, jadi GoTrue
--   menolak email domain ini ("Email address is invalid"). Akun
--   dengan domain ini WAJIB dibuat lewat SQL (lihat catatan di
--   supabase_seed_guru.sql). Fungsi di bawah membungkus pola yang
--   sama supaya tidak perlu lagi buka SQL Editor.
--
-- Keamanan: semua fungsi SECURITY DEFINER tetapi di-guard
-- public.is_admin() — hanya user yang role-nya 'admin' di tabel
-- profiles yang boleh memanggil. Grant hanya ke authenticated.
--
-- Prasyarat: SETUP_FULL.sql sudah dijalankan (tabel + is_admin()).
-- Aman dijalankan ulang (create or replace).
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- 1. BUAT AKUN LOGIN (inti, dipakai fungsi lain di bawah)
--    Meniru pola seed: token diisi '' (bukan NULL) agar GoTrue
--    bisa membaca barisnya; identities WAJIB ada supaya
--    signInWithPassword tidak error 500.
-- ------------------------------------------------------------
create or replace function public.admin_create_account(
  p_email    text,
  p_password text,
  p_nama     text,
  p_role     text default 'siswa'
)
returns uuid
language plpgsql
security definer
set search_path = public, auth, extensions, pg_temp
as $$
declare
  v_email text := lower(trim(p_email));
  v_id    uuid;
begin
  if not public.is_admin() then
    raise exception 'Akses ditolak: hanya admin yang boleh mengelola akun.';
  end if;
  if p_role not in ('admin', 'guru', 'siswa') then
    raise exception 'Role tidak valid: %', p_role;
  end if;
  if coalesce(p_nama, '') = '' then
    raise exception 'Nama wajib diisi.';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Format email tidak valid: %', v_email;
  end if;
  if coalesce(p_password, '') = '' or length(p_password) < 6 then
    raise exception 'Kata sandi minimal 6 karakter.';
  end if;
  if exists (select 1 from auth.users where email = v_email) then
    raise exception 'Email sudah terdaftar: %', v_email;
  end if;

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
    v_email, crypt(p_password, gen_salt('bf')),
    now(), now(), now(),
    '', '', '', '', '', '', '', '',
    0, false, false,
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
    jsonb_build_object('nama', p_nama)
  )
  returning id into v_id;

  insert into auth.identities (
    id, user_id, identity_data, provider, provider_id,
    last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(), v_id,
    jsonb_build_object(
      'sub', v_id::text,
      'email', v_email,
      'email_verified', true,
      'phone_verified', false
    ),
    'email', v_id::text,
    now(), now(), now()
  );

  -- Trigger handle_new_user() biasanya sudah membuat baris profiles
  -- dengan role default 'siswa'; upsert ini memastikan nama & role benar.
  insert into public.profiles (id, nama, role)
  values (v_id, p_nama, p_role)
  on conflict (id) do update
    set nama = excluded.nama,
        role = excluded.role;

  return v_id;
end $$;

-- ------------------------------------------------------------
-- 2. BUAT DATA GURU (+ opsional akun login tertaut)
--    Link teachers.profile_id adalah kunci RLS my_teacher_id():
--    tanpa itu guru bisa login tapi dashboard-nya kosong.
-- ------------------------------------------------------------
create or replace function public.admin_create_guru(
  p_nama       text,
  p_gelar      text default null,
  p_jabatan    text default null,
  p_department text default null,
  p_email      text default null,
  p_jam_kerja  text default null,
  p_username   text default null,   -- tanpa '@...'; akun = username@smkmuh8.sch.id
  p_password   text default null,
  p_buat_akun  boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public, auth, extensions, pg_temp
as $$
declare
  v_teacher uuid;
  v_user    uuid;
begin
  if not public.is_admin() then
    raise exception 'Akses ditolak: hanya admin yang boleh mengelola data guru.';
  end if;
  if coalesce(p_nama, '') = '' then
    raise exception 'Nama guru wajib diisi.';
  end if;

  insert into public.teachers (nama, gelar, jabatan, department, email, jam_kerja)
  values (p_nama, nullif(p_gelar, ''), nullif(p_jabatan, ''),
          nullif(p_department, ''), nullif(p_email, ''), nullif(p_jam_kerja, ''))
  returning id into v_teacher;

  if p_buat_akun then
    if coalesce(p_username, '') = '' or coalesce(p_password, '') = '' then
      raise exception 'Username dan kata sandi wajib diisi untuk membuat akun guru.';
    end if;
    v_user := public.admin_create_account(
      lower(trim(p_username)) || '@smkmuh8.sch.id', p_password, p_nama, 'guru'
    );
    update public.teachers set profile_id = v_user where id = v_teacher;
  end if;

  return v_teacher;
end $$;

-- ------------------------------------------------------------
-- 3. BUAT DATA SISWA (+ opsional akun login tertaut)
--    Akun siswa memakai pola NISN: {nisn}@siswa.smkmuh8.sch.id
--    (sama dengan emailForNisn di frontend).
-- ------------------------------------------------------------
create or replace function public.admin_create_siswa(
  p_nama      text,
  p_nisn      text,
  p_class_id  uuid default null,
  p_no_hp     text default null,
  p_alamat    text default null,
  p_password  text default null,
  p_buat_akun boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public, auth, extensions, pg_temp
as $$
declare
  v_student uuid;
  v_user    uuid;
  v_nisn    text := trim(p_nisn);
begin
  if not public.is_admin() then
    raise exception 'Akses ditolak: hanya admin yang boleh mengelola data siswa.';
  end if;
  if coalesce(p_nama, '') = '' then
    raise exception 'Nama siswa wajib diisi.';
  end if;
  if v_nisn = '' then
    raise exception 'NISN wajib diisi.';
  end if;
  if exists (select 1 from public.students where nisn = v_nisn) then
    raise exception 'NISN sudah terdaftar: %', v_nisn;
  end if;

  insert into public.students (nisn, nama, class_id, no_hp, alamat)
  values (v_nisn, p_nama, p_class_id, nullif(p_no_hp, ''), nullif(p_alamat, ''))
  returning id into v_student;

  if p_buat_akun then
    if coalesce(p_password, '') = '' then
      raise exception 'Kata sandi wajib diisi untuk membuat akun siswa.';
    end if;
    v_user := public.admin_create_account(
      v_nisn || '@siswa.smkmuh8.sch.id', p_password, p_nama, 'siswa'
    );
    update public.students set profile_id = v_user where id = v_student;
  end if;

  return v_student;
end $$;

-- ------------------------------------------------------------
-- 4. RESET KATA SANDI
-- ------------------------------------------------------------
create or replace function public.admin_reset_password(
  p_user_id  uuid,
  p_password text
)
returns void
language plpgsql
security definer
set search_path = public, auth, extensions, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Akses ditolak: hanya admin yang boleh reset kata sandi.';
  end if;
  if coalesce(p_password, '') = '' or length(p_password) < 6 then
    raise exception 'Kata sandi minimal 6 karakter.';
  end if;
  if not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'Akun tidak ditemukan.';
  end if;

  update auth.users
  set encrypted_password = crypt(p_password, gen_salt('bf')),
      updated_at = now()
  where id = p_user_id;
end $$;

-- ------------------------------------------------------------
-- 5. GANTI ROLE AKUN
--    Proteksi: tidak bisa menurunkan diri sendiri & tidak bisa
--    menurunkan admin terakhir (menghindari lockout permanen).
-- ------------------------------------------------------------
create or replace function public.admin_set_role(
  p_user_id uuid,
  p_role    text
)
returns void
language plpgsql
security definer
set search_path = public, auth, extensions, pg_temp
as $$
declare
  v_role_lama text;
  v_jml_admin integer;
begin
  if not public.is_admin() then
    raise exception 'Akses ditolak: hanya admin yang boleh mengganti role.';
  end if;
  if p_role not in ('admin', 'guru', 'siswa') then
    raise exception 'Role tidak valid: %', p_role;
  end if;

  select role into v_role_lama from public.profiles where id = p_user_id;
  if v_role_lama is null then
    raise exception 'Profil akun tidak ditemukan.';
  end if;
  if p_user_id = auth.uid() and p_role <> 'admin' then
    raise exception 'Anda tidak dapat menurunkan role akun sendiri.';
  end if;

  select count(*) into v_jml_admin from public.profiles where role = 'admin';
  if v_role_lama = 'admin' and p_role <> 'admin' and v_jml_admin <= 1 then
    raise exception 'Admin terakhir tidak dapat diturunkan role-nya.';
  end if;

  update public.profiles set role = p_role where id = p_user_id;
end $$;

-- ------------------------------------------------------------
-- 6. HAPUS AKUN
--    Delete auth.users merembet (cascade) ke profiles, identities,
--    sessions; teachers.profile_id & students.profile_id otomatis
--    jadi NULL (on delete set null) sehingga data tidak ikut hilang.
-- ------------------------------------------------------------
create or replace function public.admin_delete_account(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth, extensions, pg_temp
as $$
declare
  v_role      text;
  v_jml_admin integer;
begin
  if not public.is_admin() then
    raise exception 'Akses ditolak: hanya admin yang boleh menghapus akun.';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'Anda tidak dapat menghapus akun yang sedang dipakai.';
  end if;

  select role into v_role from public.profiles where id = p_user_id;
  select count(*) into v_jml_admin from public.profiles where role = 'admin';
  if v_role = 'admin' and v_jml_admin <= 1 then
    raise exception 'Admin terakhir tidak dapat dihapus.';
  end if;

  delete from auth.users where id = p_user_id;
end $$;

-- ------------------------------------------------------------
-- 7. DAFTAR SELURUH AKUN (untuk tab Kelola Akun)
-- ------------------------------------------------------------
create or replace function public.admin_list_accounts()
returns table (
  user_id        uuid,
  email          text,
  nama           text,
  role           text,
  dibuat_pada    timestamptz,
  login_terakhir timestamptz
)
language plpgsql
security definer
set search_path = public, auth, extensions, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Akses ditolak: hanya admin yang boleh melihat daftar akun.';
  end if;

  return query
  select
    u.id,
    -- auth.users.email bertipe varchar(255) di sebagian besar project;
    -- wajib di-cast eksplisit ke text agar cocok dengan deklarasi RETURNS TABLE
    u.email::text,
    coalesce(p.nama, u.raw_user_meta_data ->> 'nama', '(tanpa nama)')::text,
    coalesce(p.role, '-')::text,
    u.created_at,
    u.last_sign_in_at
  from auth.users u
  left join public.profiles p on p.id = u.id
  order by p.role nulls last, u.created_at;
end $$;

-- ------------------------------------------------------------
-- 8. HAK AKSES FUNGSI: hanya sesi login (authenticated/service_role)
-- ------------------------------------------------------------
revoke execute on function public.admin_create_account(text, text, text, text) from public, anon;
revoke execute on function public.admin_create_guru(text, text, text, text, text, text, text, text, boolean) from public, anon;
revoke execute on function public.admin_create_siswa(text, text, uuid, text, text, text, boolean) from public, anon;
revoke execute on function public.admin_reset_password(uuid, text) from public, anon;
revoke execute on function public.admin_set_role(uuid, text) from public, anon;
revoke execute on function public.admin_delete_account(uuid) from public, anon;
revoke execute on function public.admin_list_accounts() from public, anon;

grant execute on function public.admin_create_account(text, text, text, text) to authenticated, service_role;
grant execute on function public.admin_create_guru(text, text, text, text, text, text, text, text, boolean) to authenticated, service_role;
grant execute on function public.admin_create_siswa(text, text, uuid, text, text, text, boolean) to authenticated, service_role;
grant execute on function public.admin_reset_password(uuid, text) to authenticated, service_role;
grant execute on function public.admin_set_role(uuid, text) to authenticated, service_role;
grant execute on function public.admin_delete_account(uuid) to authenticated, service_role;
grant execute on function public.admin_list_accounts() to authenticated, service_role;

-- ------------------------------------------------------------
-- 9. POLICY DELETE untuk PPDB & PESAN MASUK
--    Loop "admin full akses" di SETUP_FULL.sql TIDAK mencakup
--    suggestions & ppdb_registrations — keduanya cuma punya
--    policy select+update untuk admin, sehingga tombol hapus di
--    panel admin dulu gagal diam-diam (0 row terpengaruh).
-- ------------------------------------------------------------
drop policy if exists "admin hapus saran" on public.suggestions;
create policy "admin hapus saran"
  on public.suggestions for delete to authenticated
  using (public.is_admin());

drop policy if exists "admin hapus ppdb" on public.ppdb_registrations;
create policy "admin hapus ppdb"
  on public.ppdb_registrations for delete to authenticated
  using (public.is_admin());

-- ============================================================
-- VERIFIKASI: login sebagai admin lalu panggil
--   select * from public.admin_list_accounts();
-- Harus keluar minimal 1 baris (akun admin Anda sendiri).
-- ============================================================
