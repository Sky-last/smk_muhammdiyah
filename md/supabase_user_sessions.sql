-- ============================================================
-- SESI PENGGUNA: 1 AKUN = 1 PERANGKAT
-- - Login di perangkat baru otomatis menendang sesi perangkat lama.
-- - Sesi yang ditinggalkan > 5 menit dianggap logout (grace period).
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

-- ---------- 2. RLS: user hanya boleh membaca sesinya sendiri ----------
alter table public.user_sessions enable row level security;

drop policy if exists "user baca sesi sendiri" on public.user_sessions;
create policy "user baca sesi sendiri"
  on public.user_sessions for select to authenticated
  using (user_id = auth.uid());

-- Semua penulisan lewat RPC SECURITY DEFINER di bawah, jadi tidak ada
-- policy insert/update/delete untuk client.

-- ---------- 3. RPC: klaim sesi (login / pindah perangkat) ----------
create or replace function public.claim_user_session(
  p_device_id text,
  p_device_label text default null
)
returns table (session_id uuid, kicked integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_kicked integer := 0;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;
  if p_device_id is null or length(trim(p_device_id)) = 0 then
    raise exception 'device_id wajib diisi';
  end if;

  -- Tendang semua sesi aktif milik perangkat lain.
  with revoked as (
    update public.user_sessions
       set revoked_at = now(),
           revoked_reason = 'login_device_lain'
     where user_id = v_uid
       and revoked_at is null
       and device_id <> p_device_id
    returning 1
  )
  select count(*) into v_kicked from revoked;

  -- Ambil sesi aktif perangkat ini (kalau ada).
  select s.id into v_id
    from public.user_sessions s
   where s.user_id = v_uid
     and s.device_id = p_device_id
     and s.revoked_at is null
   order by s.created_at desc
   limit 1;

  if v_id is null then
    insert into public.user_sessions (user_id, device_id, device_label)
    values (v_uid, p_device_id, nullif(trim(coalesce(p_device_label, '')), ''))
    returning id into v_id;
  else
    update public.user_sessions
       set last_seen = now(),
           device_label = coalesce(nullif(trim(coalesce(p_device_label, '')), ''), device_label)
     where id = v_id;
  end if;

  return query select v_id, v_kicked;
end;
$$;

grant execute on function public.claim_user_session(text, text) to authenticated;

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
