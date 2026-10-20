-- ============================================================
-- SUPABASE — ANALYTICS / STATISTIK KUNJUNGAN WEBSITE
-- Jalankan SEKALI di SQL Editor Supabase. Bersifat idempotent.
-- ------------------------------------------------------------
-- Yang dilakukan file ini:
--   1. Tabel public.site_visits  -> 1 baris per page view / rute.
--      Menyimpan role (anon|admin|guru|siswa), user_id, session_id
--      (untuk hitung pengunjung unik), path, dan user_agent.
--   2. Tabel public.login_events -> 1 baris per login berhasil.
--      Menyimpan snapshot role + nama supaya mudah diagregasi.
--   3. RLS: INSERT terbuka (anon boleh mencatat kunjungannya
--      sendiri), SELECT hanya untuk admin (public.is_admin()).
--   4. Index untuk agregasi per tanggal / role / session.
--
-- Catatan: fungsi public.is_admin() sudah dibuat di
-- supabase_all_in_one.sql. File ini mengandalkannya.
-- ============================================================

-- ---------- 1. Tabel site_visits ----------
create table if not exists public.site_visits (
  id uuid primary key default gen_random_uuid(),
  visited_at timestamptz not null default now(),
  path text,
  role text not null default 'anon'
    check (role in ('anon','admin','guru','siswa')),
  user_id uuid references public.profiles(id) on delete set null,
  session_id text,
  user_agent text
);

alter table public.site_visits enable row level security;

create index if not exists site_visits_visited_at_idx
  on public.site_visits (visited_at desc);
create index if not exists site_visits_session_idx
  on public.site_visits (session_id);
create index if not exists site_visits_role_idx
  on public.site_visits (role);

-- ---------- 2. Tabel login_events ----------
create table if not exists public.login_events (
  id uuid primary key default gen_random_uuid(),
  logged_in_at timestamptz not null default now(),
  user_id uuid references public.profiles(id) on delete set null,
  role text not null check (role in ('admin','guru','siswa')),
  nama text
);

alter table public.login_events enable row level security;

create index if not exists login_events_logged_in_at_idx
  on public.login_events (logged_in_at desc);
create index if not exists login_events_role_idx
  on public.login_events (role);
create index if not exists login_events_user_idx
  on public.login_events (user_id);

-- ---------- 3. Row Level Security ----------
-- site_visits: siapa pun (termasuk pengunjung anonim) boleh
-- mencatat kunjungannya sendiri. Hanya admin yang boleh membaca.
drop policy if exists "catat kunjungan publik" on public.site_visits;
create policy "catat kunjungan publik"
  on public.site_visits for insert
  to anon, authenticated
  with check (true);

drop policy if exists "admin baca kunjungan" on public.site_visits;
create policy "admin baca kunjungan"
  on public.site_visits for select
  to authenticated
  using (public.is_admin());

-- login_events: user terautentikasi mencatat login miliknya
-- sendiri. Hanya admin yang boleh membaca.
drop policy if exists "catat login sendiri" on public.login_events;
create policy "catat login sendiri"
  on public.login_events for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "admin baca login" on public.login_events;
create policy "admin baca login"
  on public.login_events for select
  to authenticated
  using (public.is_admin());
