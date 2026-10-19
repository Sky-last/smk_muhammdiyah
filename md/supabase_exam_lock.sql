-- ============================================================
-- SUPABASE — Kunci ujian: satu ujian hanya boleh dikerjakan SEKALI
-- Jalankan di SQL Editor Supabase. Bersifat idempotent (aman diulang).
-- ------------------------------------------------------------
-- Kenapa perlu?
--   Pembatasan di React hanya berlaku di browser. Tanpa aturan di
--   database, attempt kedua masih bisa dibuat lewat request manual.
--   Trigger di bawah menolak INSERT attempt baru bila siswa sudah
--   punya attempt berjalan atau sudah mengumpulkan ujian tersebut.
--
-- Hasilnya:
--   - Siswa selesai ujian → kartu berubah jadi "Sudah dikerjakan"
--     dengan tombol "Lihat Status" (nilai TIDAK ditampilkan ke siswa).
--   - Tidak ada lagi attempt ganda untuk ujian yang sama.
-- ============================================================

-- ---------- 1. Fungsi penjaga ----------
create or replace function public.prevent_exam_retake()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  select a.status
    into v_status
  from public.attempts a
  where a.exam_id = new.exam_id
    and a.student_id = new.student_id
  order by
    case when a.status = 'berjalan' then 0 else 1 end,
    a.dimulai_at desc
  limit 1;

  if v_status is null then
    return new;
  end if;

  if v_status = 'berjalan' then
    raise exception 'Anda masih memiliki ujian ini yang sedang berjalan. Buka kembali dan pilih "Lanjutkan Ujian".'
      using errcode = 'check_violation';
  end if;

  raise exception 'Ujian ini sudah Anda kerjakan dan tidak dapat diulang.'
    using errcode = 'check_violation';
end;
$$;

-- ---------- 2. Pasang trigger ----------
drop trigger if exists trg_prevent_exam_retake on public.attempts;
create trigger trg_prevent_exam_retake
before insert on public.attempts
for each row
execute function public.prevent_exam_retake();

-- ---------- 3. VERIFIKASI ----------
select 'trigger prevent_exam_retake' as cek,
       case when exists (
         select 1 from pg_trigger
         where tgname = 'trg_prevent_exam_retake'
           and not tgisinternal
       ) then 'TERPASANG' else 'BELUM TERPASANG' end as hasil
union all
select 'fungsi prevent_exam_retake',
       case when exists (
         select 1 from pg_proc p
         join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'prevent_exam_retake'
       ) then 'ADA' else 'BELUM ADA' end;

-- ---------- 4. Kalau perlu membuka ujian untuk siswa tertentu ----------
-- Jalankan manual (ganti dua nilai uuid di bawah), misalnya saat siswa
-- terpaksa mengulang karena gangguan teknis:
--
--   delete from public.answers
--    where attempt_id in (
--      select id from public.attempts
--       where exam_id = 'UUID_UJIAN' and student_id = 'UUID_SISWA'
--    );
--   delete from public.attempts
--    where exam_id = 'UUID_UJIAN' and student_id = 'UUID_SISWA';
--
-- Setelah baris di atas dihapus, siswa bisa mengerjakan ujian lagi
-- dan nilai lamanya hilang.
