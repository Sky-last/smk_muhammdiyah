-- ============================================================
-- SESI PENGGUNA: 1 AKUN = 1 PERANGKAT
-- - Sesi aktif di perangkat A -> login di perangkat B DITOLAK.
--   Perangkat A tidak ikut keluar.
-- - Sesi yang ditinggalkan > 5 menit dianggap logout (grace period),
--   jadi perangkat B baru boleh masuk setelah itu.
-- - AKUN ADMIN DIKECUALIKAN: role 'admin' tidak pernah punya sesi
--   perangkat, jadi bisa login di banyak perangkat tanpa bentrok.
-- Jalankan manual di Supabase SQL Editor. Idempotent & aman diulang.
-- ============================================================

-- ---------- 1. Tabel sesi ----------
create table if not exists public.user_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id text not null,
  device_label text,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_reason text
);

comment on table public.user_sessions is
  'Satu baris = satu sesi perangkat. Hanya boleh ada satu baris aktif (revoked_at is null) per user.';

create index if not exists user_sessions_user_idx
  on public.user_sessions (user_id);

-- Kunci utama aturan "1 akun 1 perangkat": maksimal satu sesi aktif per user.
create unique index if not exists user_sessions_one_active_idx
  on public.user_sessions (user_id)
  where revoked_at is null;

-- Akun admin bebas aturan 1 perangkat: hapus sisa baris dari versi lama.
delete from public.user_sessions s
using public.profiles p
where p.id = s.user_id and p.role = 'admin';

-- ---------- 2. RLS: user hanya boleh membaca sesinya sendiri ----------
alter table public.user_sessions enable row level security;

drop policy if exists "user baca sesi sendiri" on public.user_sessions;
create policy "user baca sesi sendiri"
  on public.user_sessions for select to authenticated
  using (user_id = auth.uid());

-- Semua penulisan lewat RPC SECURITY DEFINER di bawah, jadi tidak ada
-- policy insert/update/delete untuk client.

-- ---------- 3. RPC: klaim sesi (PERANGKAT LAMA MENANG) ----------
-- Perangkat lain yang masih aktif TIDAK dicabut; login baru ditolak
-- dengan status 'conflict'. Slot baru bebas setelah perangkat lama
-- ditinggal melewati masa tenggang (default 5 menit).
drop function if exists public.claim_user_session(text, text);

create or replace function public.claim_user_session(
  p_device_id text,
  p_device_label text default null,
  p_grace_minutes integer default 5
)
returns table (
  status text,
  session_id uuid,
  other_device_label text,
  other_last_seen timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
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

    -- Perangkat lain masih aktif -> tolak perangkat baru, sesi lama tetap hidup.
    if v_active.last_seen > now() - make_interval(mins => v_grace) then
      return query
        select 'conflict'::text, null::uuid, v_active.device_label, v_active.last_seen;
      return;
    end if;

    -- Ditinggal melewati masa tenggang -> anggap logout, slot dibebaskan.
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
$$;

grant execute on function public.claim_user_session(text, text, integer) to authenticated;

-- ---------- 4. RPC: cek sesi saat halaman dibuka kembali ----------
-- Hasil: 'ok' | 'expired' | 'revoked' | 'none'
create or replace function public.resume_user_session(
  p_device_id text,
  p_grace_minutes integer default 5
)
returns text
language plpgsql
security definer
set search_path = public
as $$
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

  -- Ditinggal lebih dari grace period -> anggap logout.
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
$$;

grant execute on function public.resume_user_session(text, integer) to authenticated;

-- ---------- 5. RPC: heartbeat & cek masih aktif ----------
create or replace function public.touch_user_session(p_session_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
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
$$;

grant execute on function public.touch_user_session(uuid) to authenticated;

-- ---------- 6. RPC: logout sukarela ----------
create or replace function public.release_user_session(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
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
$$;

grant execute on function public.release_user_session(uuid) to authenticated;

-- ---------- 7. Realtime: perangkat lama langsung tahu ia ditendang ----------
alter table public.user_sessions replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.user_sessions;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

-- ---------- 8. Verifikasi ----------
select 'tabel user_sessions' as cek,
       case when to_regclass('public.user_sessions') is not null then 'OK' else 'BELUM ADA' end as status
union all
select 'unique index 1 sesi aktif',
       case when exists (
         select 1 from pg_indexes
         where schemaname = 'public' and indexname = 'user_sessions_one_active_idx'
       ) then 'OK' else 'BELUM ADA' end
union all
select 'rpc claim_user_session',
       case when exists (
         select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'claim_user_session'
       ) then 'OK' else 'BELUM ADA' end
union all
select 'rpc resume_user_session',
       case when exists (
         select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'resume_user_session'
       ) then 'OK' else 'BELUM ADA' end;
