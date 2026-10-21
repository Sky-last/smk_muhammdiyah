-- ============================================================
-- SESI PENGGUNA: 1 AKUN = 1 PERANGKAT (PERANGKAT LAMA MENANG)
--
-- Aturan:
--  * Sesi aktif di perangkat A  ->  login di perangkat B DITOLAK.
--    Perangkat A TIDAK ikut keluar.
--  * Perangkat A ditinggal (tab ditutup / keluar situs) lebih dari
--    masa tenggang (default 5 menit) -> slotnya bebas, perangkat B
--    boleh masuk. Saat A kembali, A yang dipaksa logout.
--  * Logout sukarela di A langsung membebaskan slot.
--
-- Catatan: sejak patch ini fungsi RPC MELIHAT role. Akun admin
-- (profiles.role = 'admin') tidak pernah punya sesi perangkat, jadi
-- bebas login di banyak perangkat tanpa saling menendang. Pengecualian
-- di sisi klien hanya lapisan kedua; server tetap yang menentukan.
--
-- Perubahan dari versi sebelumnya: claim_user_session tidak lagi
-- mencabut sesi perangkat lain; ia mengembalikan status 'conflict'.
-- Jalankan manual di Supabase SQL Editor. Aman diulang.
-- ============================================================

begin;

-- Akun admin bebas aturan 1 perangkat: hapus sisa sesi admin dari versi lama.
delete from public.user_sessions s
using public.profiles p
where p.id = s.user_id and p.role = 'admin';

-- Signature lama (text, text) harus dibuang dulu: return type-nya beda
-- dan kalau dibiarkan akan jadi overload yang bikin PostgREST ambigu.
drop function if exists public.claim_user_session(text, text);

create or replace function public.claim_user_session(
  p_device_id text,
  p_device_label text default null,
  p_grace_minutes integer default 5
)
returns table (
  status text,              -- 'ok' | 'conflict'
  session_id uuid,          -- terisi hanya saat 'ok'
  other_device_label text,  -- terisi saat 'conflict'
  other_last_seen timestamptz
)
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_uid uuid := auth.uid();
  v_active public.user_sessions%rowtype;
  v_id uuid;
  v_grace integer := greatest(coalesce(p_grace_minutes, 5), 1);
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;
  if p_device_id is null or length(trim(p_device_id)) = 0 then
    raise exception 'device_id wajib diisi';
  end if;

  -- Admin tidak terikat aturan perangkat: tidak pernah membuat sesi.
  if exists (
    select 1 from public.profiles p
     where p.id = v_uid and p.role = 'admin'
  ) then
    return query select 'ok'::text, null::uuid, null::text, null::timestamptz;
    return;
  end if;

  select * into v_active
    from public.user_sessions s
   where s.user_id = v_uid
     and s.revoked_at is null
   order by s.last_seen desc
   limit 1;

  if found then
    -- Perangkat yang sama: cukup segarkan heartbeat.
    if v_active.device_id = p_device_id then
      update public.user_sessions s
         set last_seen = now(),
             device_label = coalesce(nullif(trim(coalesce(p_device_label, '')), ''), s.device_label)
       where s.id = v_active.id;

      return query select 'ok'::text, v_active.id, null::text, null::timestamptz;
      return;
    end if;

    -- Perangkat lain MASIH AKTIF -> tolak perangkat baru.
    -- Sesi lama sengaja TIDAK dicabut.
    if v_active.last_seen > now() - make_interval(mins => v_grace) then
      return query
        select 'conflict'::text, null::uuid, v_active.device_label, v_active.last_seen;
      return;
    end if;

    -- Sudah ditinggal melewati masa tenggang -> anggap logout, slot dibebaskan.
    update public.user_sessions s
       set revoked_at = now(),
           revoked_reason = 'idle_timeout'
     where s.id = v_active.id;
  end if;

  insert into public.user_sessions (user_id, device_id, device_label)
  values (v_uid, p_device_id, nullif(trim(coalesce(p_device_label, '')), ''))
  returning id into v_id;

  return query select 'ok'::text, v_id, null::text, null::timestamptz;

exception
  -- Balapan dua login hampir bersamaan: yang kalah diperlakukan sebagai konflik.
  when unique_violation then
    select * into v_active
      from public.user_sessions s
     where s.user_id = v_uid
       and s.revoked_at is null
     order by s.last_seen desc
     limit 1;

    return query
      select 'conflict'::text, null::uuid, v_active.device_label, v_active.last_seen;
end;
$fn$;

grant execute on function public.claim_user_session(text, text, integer) to authenticated;

-- ---------- RPC pendukung: admin selalu dianggap aktif ----------
create or replace function public.resume_user_session(
  p_device_id text,
  p_grace_minutes integer default 5
)
returns text
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_uid uuid := auth.uid();
  v_row public.user_sessions%rowtype;
begin
  if v_uid is null then
    return 'none';
  end if;

  -- Admin bebas aturan perangkat: anggap selalu aktif.
  if exists (
    select 1 from public.profiles p
     where p.id = v_uid and p.role = 'admin'
  ) then
    return 'ok';
  end if;

  select * into v_row
    from public.user_sessions s
   where s.user_id = v_uid
     and s.device_id = p_device_id
   order by s.created_at desc
   limit 1;

  if not found then
    return 'none';
  end if;

  if v_row.revoked_at is not null then
    return 'revoked';
  end if;

  if v_row.last_seen < now() - make_interval(mins => greatest(coalesce(p_grace_minutes, 5), 1)) then
    update public.user_sessions
       set revoked_at = now(),
           revoked_reason = 'idle_timeout'
     where id = v_row.id;
    return 'expired';
  end if;

  update public.user_sessions
     set last_seen = now()
   where id = v_row.id;

  return 'ok';
end;
$fn$;

grant execute on function public.resume_user_session(text, integer) to authenticated;

create or replace function public.touch_user_session(p_session_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_uid uuid := auth.uid();
  v_ok boolean := false;
begin
  if v_uid is null or p_session_id is null then
    return false;
  end if;

  -- Admin bebas aturan perangkat: heartbeat selalu dianggap aktif.
  if exists (
    select 1 from public.profiles p
     where p.id = v_uid and p.role = 'admin'
  ) then
    return true;
  end if;

  update public.user_sessions
     set last_seen = now()
   where id = p_session_id
     and user_id = v_uid
     and revoked_at is null;

  v_ok := found;
  return v_ok;
end;
$fn$;

grant execute on function public.touch_user_session(uuid) to authenticated;

create or replace function public.release_user_session(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $fn$
begin
  if auth.uid() is null or p_session_id is null then
    return;
  end if;

  -- Admin bebas aturan perangkat: tidak ada sesi server yang perlu dicabut.
  if exists (
    select 1 from public.profiles p
     where p.id = auth.uid() and p.role = 'admin'
  ) then
    return;
  end if;

  update public.user_sessions
     set revoked_at = now(),
         revoked_reason = 'logout'
   where id = p_session_id
     and user_id = auth.uid()
     and revoked_at is null;
end;
$fn$;

grant execute on function public.release_user_session(uuid) to authenticated;

-- ---------- Verifikasi ----------
select 'rpc claim_user_session (3 argumen)' as cek,
       case when exists (
         select 1
           from pg_proc p
           join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public'
            and p.proname = 'claim_user_session'
            and p.pronargs = 3
       ) then 'OK' else 'BELUM ADA' end as status
union all
select 'signature lama (2 argumen) sudah hilang',
       case when exists (
         select 1
           from pg_proc p
           join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public'
            and p.proname = 'claim_user_session'
            and p.pronargs = 2
       ) then 'MASIH ADA (jalankan ulang drop)' else 'OK' end
union all
select 'tabel user_sessions',
       case when to_regclass('public.user_sessions') is not null then 'OK' else 'BELUM ADA' end
union all
select 'tidak ada sesi aktif milik admin',
       case when not exists (
         select 1
           from public.user_sessions s
           join public.profiles p on p.id = s.user_id
          where p.role = 'admin'
            and s.revoked_at is null
       ) then 'OK' else 'MASIH ADA' end;

commit;
