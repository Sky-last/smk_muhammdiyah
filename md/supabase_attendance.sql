-- ============================================================
-- SUPABASE — PRESENSI (kehadiran siswa)
-- Jalankan SEKALI di SQL Editor Supabase. Bersifat idempotent.
-- ------------------------------------------------------------
-- Yang dilakukan file ini:
--   1. Memastikan tabel public.attendance ada (kalau belum).
--   2. Mengubah aturan unik dari "1 presensi / kelas / hari"
--      menjadi "1 presensi / JADWAL / hari", supaya siswa bisa
--      presensi per mata pelajaran, bukan sekali sehari.
--   3. Menambah policy UPDATE untuk siswa (presensi mandiri hari
--      ini) dan guru (kelas yang diajar) — dibutuhkan oleh upsert.
--   4. Index untuk rekap per tanggal & per kelas.
--
-- Status yang dipakai: hadir | terlambat | izin | sakit | alpa
-- Metode: mandiri (siswa) | guru (input guru)
-- ============================================================

-- ---------- 1. Tabel (kalau belum ada) ----------
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students(id) on delete cascade,
  class_id uuid references public.classes(id) on delete cascade,
  schedule_id uuid references public.schedules(id) on delete set null,
  tanggal date not null default current_date,
  jam_masuk time,
  status text not null default 'hadir'
    check (status in ('hadir','terlambat','izin','sakit','alpa')),
  metode text not null default 'mandiri'
    check (metode in ('mandiri','guru')),
  catatan text,
  created_at timestamptz default now()
);

alter table public.attendance enable row level security;

-- ---------- 2. Ganti aturan unik: per jadwal, bukan per kelas ----------
-- Buang constraint lama (student_id, class_id, tanggal) kalau masih ada.
do $$
declare c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.attendance'::regclass
      and contype = 'u'
      and pg_get_constraintdef(oid) like '%(student_id, class_id, tanggal)%'
  loop
    execute format('alter table public.attendance drop constraint %I', c.conname);
  end loop;
end $$;

-- Satu siswa hanya punya satu baris per jadwal per hari.
create unique index if not exists attendance_unique_session
  on public.attendance (student_id, schedule_id, tanggal);

create index if not exists attendance_tanggal_idx
  on public.attendance (tanggal desc);

create index if not exists attendance_class_tanggal_idx
  on public.attendance (class_id, tanggal desc);

-- ---------- 3. Policy ----------
-- SISWA: presensi mandiri (insert) — hanya untuk kelasnya sendiri
drop policy if exists "siswa presensi mandiri" on public.attendance;
create policy "siswa presensi mandiri"
  on public.attendance for insert to authenticated
  with check (
    student_id in (select id from public.students where profile_id = auth.uid())
    and class_id = public.my_class_id()
  );

-- SISWA: ubah presensinya sendiri, hanya hari ini & hanya yang mandiri
drop policy if exists "siswa ubah presensi sendiri" on public.attendance;
create policy "siswa ubah presensi sendiri"
  on public.attendance for update to authenticated
  using (
    student_id in (select id from public.students where profile_id = auth.uid())
    and tanggal = current_date
    and metode = 'mandiri'
  )
  with check (
    student_id in (select id from public.students where profile_id = auth.uid())
    and tanggal = current_date
    and metode = 'mandiri'
  );

drop policy if exists "siswa baca presensi sendiri" on public.attendance;
create policy "siswa baca presensi sendiri"
  on public.attendance for select to authenticated
  using (
    student_id in (select id from public.students where profile_id = auth.uid())
  );

-- GURU: baca & input & ubah presensi kelas yang diajar
drop policy if exists "guru baca presensi kelasnya" on public.attendance;
create policy "guru baca presensi kelasnya"
  on public.attendance for select to authenticated
  using (
    exists (
      select 1 from public.schedules s
      where s.teacher_id = public.my_teacher_id()
        and s.class_id = attendance.class_id
    )
  );

drop policy if exists "guru input presensi kelasnya" on public.attendance;
create policy "guru input presensi kelasnya"
  on public.attendance for insert to authenticated
  with check (
    exists (
      select 1 from public.schedules s
      where s.teacher_id = public.my_teacher_id()
        and s.class_id = attendance.class_id
    )
  );

drop policy if exists "guru ubah presensi kelasnya" on public.attendance;
create policy "guru ubah presensi kelasnya"
  on public.attendance for update to authenticated
  using (
    exists (
      select 1 from public.schedules s
      where s.teacher_id = public.my_teacher_id()
        and s.class_id = attendance.class_id
    )
  )
  with check (
    exists (
      select 1 from public.schedules s
      where s.teacher_id = public.my_teacher_id()
        and s.class_id = attendance.class_id
    )
  );

-- ADMIN: kelola semua
drop policy if exists "admin kelola presensi" on public.attendance;
create policy "admin kelola presensi"
  on public.attendance for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- 4. VERIFIKASI ----------
select 'tabel attendance' as cek,
       case when to_regclass('public.attendance') is not null
            then 'ADA' else 'TIDAK ADA' end as hasil
union all
select 'unique per jadwal',
       case when exists (
         select 1 from pg_indexes
         where schemaname = 'public'
           and tablename = 'attendance'
           and indexname = 'attendance_unique_session'
       ) then 'ADA' else 'BELUM ADA' end
union all
select 'policy siswa ubah presensi sendiri',
       count(*)::text
from pg_policies
where schemaname = 'public' and tablename = 'attendance'
  and policyname = 'siswa ubah presensi sendiri'
union all
select 'policy guru ubah presensi kelasnya',
       count(*)::text
from pg_policies
where schemaname = 'public' and tablename = 'attendance'
  and policyname = 'guru ubah presensi kelasnya';

-- Setelah menjalankan file ini:
--   1. Siswa : dashboard → tab Presensi → tombol "Presensi Sekarang"
--   2. Guru  : dashboard → tab Presensi → pilih jadwal & tanggal → simpan
--   3. Admin : CMS → menu Presensi → rekap per kelas
