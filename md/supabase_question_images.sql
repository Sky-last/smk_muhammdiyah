-- ============================================================
-- GAMBAR SOAL UJIAN (CBT)
-- Menambah kolom gambar pada bank soal + bucket storage publik.
-- Jalankan manual di Supabase SQL Editor. Idempotent & aman diulang.
-- ============================================================

-- ---------- 1. Kolom gambar pada tabel questions ----------
alter table public.questions
  add column if not exists gambar_url text;

comment on column public.questions.gambar_url is
  'URL publik gambar soal (bucket storage "soal"). NULL bila soal tanpa gambar.';

-- ---------- 2. Bucket storage untuk gambar soal ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'soal',
  'soal',
  true,
  5242880, -- 5 MB
  array['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];

-- ---------- 3. Policy storage ----------
-- Siapa pun boleh membaca gambar soal (dibutuhkan siswa saat ujian).
drop policy if exists "public baca gambar soal" on storage.objects;
create policy "public baca gambar soal"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'soal');

-- Guru/admin (user login) boleh mengunggah, mengganti, dan menghapus gambar soal.
drop policy if exists "guru kelola gambar soal" on storage.objects;
create policy "guru kelola gambar soal"
  on storage.objects for all to authenticated
  using (bucket_id = 'soal')
  with check (bucket_id = 'soal');

-- ---------- 4. View siswa: sertakan gambar ----------
-- Siswa hanya butuh pertanyaan, opsi, gambar, bobot — bukan kunci jawaban.
-- DROP dulu untuk merapikan urutan kolom view lama; gambar_url sengaja
-- ditambah di UJUNG agar CREATE OR REPLACE VIEW di file SQL lain tetap valid.
drop view if exists public.questions_safe;
create view public.questions_safe as
  select q.id, q.exam_id, q.tipe, q.pertanyaan, q.opsi, q.bobot, q.created_at, q.gambar_url
  from public.questions q
  join public.exams e on e.id = q.exam_id
  where e.is_active = true
    and coalesce(e.is_approved, true) = true
    and public.exam_session_open(e.id);

grant select on public.questions_safe to authenticated;

-- ---------- 5. Verifikasi ----------
select 'kolom questions.gambar_url' as cek,
       case when exists (
         select 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'questions' and column_name = 'gambar_url'
       ) then 'OK' else 'BELUM ADA' end as status
union all
select 'bucket storage soal',
       case when exists (select 1 from storage.buckets where id = 'soal')
            then 'OK' else 'BELUM ADA' end
union all
select 'view questions_safe (gambar_url)',
       case when exists (
         select 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'questions_safe' and column_name = 'gambar_url'
       ) then 'OK' else 'BELUM ADA' end;
