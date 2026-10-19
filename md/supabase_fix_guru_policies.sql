-- ============================================================
-- FIX: Policy guru untuk UJIAN, SOAL, dan baca data SISWA
-- SMK Muhammadiyah 8 Medan — LMS Mapan 4.0
--
-- Jalankan di Supabase → SQL Editor → Run.
-- Script ini IDEMPOTENT (aman dijalankan berulang).
--
-- Kenapa perlu:
--   1. Guru gagal membuat ujian: "new row violates row-level security
--      policy for table exams" → policy insert exams belum ada di DB.
--   2. Guru melihat nama siswa sebagai "Siswa / NISN: -" saat menilai
--      tugas → guru belum punya izin SELECT ke tabel students.
-- ============================================================


-- ============================================================
-- 0. LIHAT POLICY YANG ADA SEKARANG (untuk diagnosis)
-- ============================================================
select tablename, policyname, cmd, permissive
from pg_policies
where schemaname = 'public'
  and tablename in ('exams', 'questions', 'students')
order by tablename, policyname;


-- ============================================================
-- 1. EXAMS — guru kelola ujian miliknya sendiri
-- ============================================================
drop policy if exists "guru kelola ujian sendiri" on public.exams;
create policy "guru kelola ujian sendiri"
  on public.exams for all to authenticated
  using (teacher_id = public.my_teacher_id())
  with check (teacher_id = public.my_teacher_id());

-- siswa hanya boleh melihat ujian yang aktif
drop policy if exists "siswa lihat ujian aktif" on public.exams;
create policy "siswa lihat ujian aktif"
  on public.exams for select to authenticated
  using (is_active = true);


-- ============================================================
-- 2. QUESTIONS — guru kelola soal milik ujiannya sendiri
--    (siswa TIDAK punya akses langsung ke tabel ini)
-- ============================================================
drop policy if exists "guru kelola soal sendiri" on public.questions;
create policy "guru kelola soal sendiri"
  on public.questions for all to authenticated
  using (
    exam_id in (select id from public.exams where teacher_id = public.my_teacher_id())
  )
  with check (
    exam_id in (select id from public.exams where teacher_id = public.my_teacher_id())
  );


-- ============================================================
-- 3. STUDENTS — guru boleh membaca siswa di kelas yang dia ampu
--    (supaya daftar pengumpulan tugas menampilkan nama & NISN)
-- ============================================================
drop policy if exists "guru baca siswa kelas yang diajar" on public.students;
create policy "guru baca siswa kelas yang diajar"
  on public.students for select to authenticated
  using (
    exists (
      select 1
      from public.schedules s
      where s.class_id = public.students.class_id
        and s.teacher_id = public.my_teacher_id()
    )
  );


-- ============================================================
-- 4. VERIFIKASI
-- ============================================================
select tablename, policyname, cmd, permissive
from pg_policies
where schemaname = 'public'
  and tablename in ('exams', 'questions', 'students')
order by tablename, policyname;
