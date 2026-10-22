-- ============================================================
-- SUPABASE — CBT: siswa mengerjakan ujian & penilaian otomatis
-- Jalankan SEKALI di SQL Editor Supabase. Bersifat idempotent.
-- ------------------------------------------------------------
-- Yang dilakukan file ini:
--   1. Siswa boleh MENGUBAH jawabannya sendiri (upsert answers)
--   2. View questions_safe hanya menampilkan soal dari ujian
--      yang aktif DAN sudah disetujui admin
--   3. Fungsi submit_attempt(): menilai jawaban PG, mengisi
--      nilai_akhir, dan menutup attempt — semua di sisi server
--      supaya kunci jawaban tidak pernah sampai ke browser
-- ============================================================

-- ---------- 1. Policy UPDATE jawaban siswa ----------
drop policy if exists "siswa ubah jawaban sendiri" on public.answers;
create policy "siswa ubah jawaban sendiri"
  on public.answers for update to authenticated
  using (
    attempt_id in (
      select a.id from public.attempts a
      join public.students s on s.id = a.student_id
      where s.profile_id = auth.uid() and a.status = 'berjalan'
    )
  )
  with check (
    attempt_id in (
      select a.id from public.attempts a
      join public.students s on s.id = a.student_id
      where s.profile_id = auth.uid() and a.status = 'berjalan'
    )
  );

-- ---------- 2. questions_safe: hanya ujian aktif + disetujui ----------
-- View dibuat oleh postgres (bypass RLS), jadi filter harus eksplisit.
create or replace view public.questions_safe as
  select q.id, q.exam_id, q.tipe, q.pertanyaan, q.opsi, q.bobot, q.created_at, q.gambar_url
  from public.questions q
  join public.exams e on e.id = q.exam_id
  where e.is_active = true
    and coalesce(e.is_approved, true) = true;

grant select on public.questions_safe to authenticated;

-- ---------- 3. Fungsi penilaian otomatis ----------
create or replace function public.submit_attempt(p_attempt_id uuid)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student      uuid;
  v_exam         uuid;
  v_status       text;
  v_total_bobot  numeric := 0;
  v_total_skor   numeric := 0;
  v_nilai        numeric := 0;
begin
  select student_id, exam_id, status
    into v_student, v_exam, v_status
  from public.attempts
  where id = p_attempt_id;

  if v_student is null then
    raise exception 'Attempt tidak ditemukan.';
  end if;

  -- hanya pemilik attempt yang boleh menilai
  if not exists (
    select 1 from public.students s
    where s.id = v_student and s.profile_id = auth.uid()
  ) then
    raise exception 'Attempt ini bukan milik Anda.';
  end if;

  if v_status <> 'berjalan' then
    -- sudah pernah dikumpulkan → kembalikan nilai yang tersimpan
    select coalesce(nilai_akhir, 0) into v_nilai
    from public.attempts where id = p_attempt_id;
    return v_nilai;
  end if;

  -- nilai tiap jawaban pilihan ganda
  update public.answers a
     set benar = (q.tipe = 'pg'
                  and upper(trim(coalesce(a.jawaban, ''))) = upper(trim(coalesce(q.kunci_jawaban, '')))),
         skor  = case
                   when q.tipe = 'pg'
                    and upper(trim(coalesce(a.jawaban, ''))) = upper(trim(coalesce(q.kunci_jawaban, '')))
                   then q.bobot
                   else 0
                 end
    from public.questions q
   where q.id = a.question_id
     and a.attempt_id = p_attempt_id;

  -- total bobot seluruh soal & total skor yang didapat
  select coalesce(sum(q.bobot), 0),
         coalesce(sum(coalesce(a.skor, 0)), 0)
    into v_total_bobot, v_total_skor
  from public.questions q
  left join public.answers a
         on a.question_id = q.id
        and a.attempt_id = p_attempt_id
  where q.exam_id = v_exam;

  v_nilai := case
               when v_total_bobot > 0
               then round((v_total_skor / v_total_bobot) * 100, 2)
               else 0
             end;

  update public.attempts
     set status          = 'dikumpulkan',
         dikumpulkan_at  = now(),
         nilai_akhir     = v_nilai
   where id = p_attempt_id;

  return v_nilai;
end;
$$;

grant execute on function public.submit_attempt(uuid) to authenticated;

-- ---------- 4. VERIFIKASI ----------
select 'policy answers update' as cek,
       count(*)::text as hasil
from pg_policies
where schemaname = 'public' and tablename = 'answers'
  and policyname = 'siswa ubah jawaban sendiri'
union all
select 'fungsi submit_attempt',
       case when exists (
         select 1 from pg_proc p
         join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'submit_attempt'
       ) then 'ADA' else 'BELUM ADA' end
union all
select 'view questions_safe',
       case when exists (
         select 1 from pg_views where schemaname = 'public' and viewname = 'questions_safe'
       ) then 'ADA' else 'BELUM ADA' end;

-- Setelah menjalankan file ini:
--   1. Admin: nyalakan "Fitur Ujian untuk Siswa" di Dashboard Admin → Pengaturan Ujian
--   2. Admin: klik "Setujui & Tampilkan" pada ujian yang ingin dibuka
--   3. Guru: pastikan ujian berstatus AKTIF dan sudah punya soal
--   4. Siswa: menu Ujian muncul di dashboard, bisa langsung dikerjakan
