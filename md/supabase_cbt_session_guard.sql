-- ============================================================
-- SUPABASE — CBT: SESI UJIAN, ACAK SOAL, & PENGAWASAN TAB
-- SMK Muhammadiyah 8 Medan — LMS Mapan 4.0
--
-- Jalankan di Supabase -> SQL Editor -> Run.
-- IDEMPOTENT: aman dijalankan berulang.
--
-- PENTING: jalankan file ini TERAKHIR. Jika Anda menjalankan ulang
-- md/supabase_all_in_one.sql atau md/supabase_exam_attempt.sql, jalankan
-- lagi file ini karena file lama akan menimpa view questions_safe dan
-- policy insert attempt.
--
-- Yang dilakukan file ini:
--   1. Guru dapat mengatur tanggal & jam sesi ujian
--      (exams.waktu_mulai / exams.waktu_selesai).
--   2. Ujian hanya bisa dimulai saat sesi dibuka.
--   3. Admin dapat membuka ujian di luar jadwal
--      (exams.admin_override).
--   4. Urutan soal diacak per siswa dan disimpan pada attempt
--      (attempts.question_order).
--   5. Jika siswa berpindah tab/aplikasi saat ujian, attempt
--      dihentikan (status 'dibatalkan') dan TIDAK bisa dilanjutkan.
--   6. Admin/guru pemilik ujian dapat mereset attempt agar siswa
--      mengerjakan ulang dari awal.
-- ============================================================


-- ============================================================
-- 1. KOLOM BARU
-- ============================================================
-- Kolom ini biasanya sudah dibuat oleh md/supabase_admin_exam_control.sql.
-- Ditambahkan lagi di sini agar file tetap aman bila script itu belum dijalankan.
alter table public.exams
  add column if not exists is_approved boolean not null default false;

alter table public.exams
  add column if not exists waktu_mulai timestamptz,
  add column if not exists waktu_selesai timestamptz,
  add column if not exists admin_override boolean not null default false,
  add column if not exists acak_soal boolean not null default true;

comment on column public.exams.waktu_mulai is
  'Awal sesi ujian. Siswa hanya bisa mulai setelah waktu ini.';
comment on column public.exams.waktu_selesai is
  'Akhir sesi ujian. Siswa tidak bisa mulai setelah waktu ini.';
comment on column public.exams.admin_override is
  'Jika true, admin membuka ujian di luar jadwal sesi.';
comment on column public.exams.acak_soal is
  'Acak urutan soal untuk setiap siswa (per attempt).';

alter table public.attempts
  add column if not exists question_order jsonb,
  add column if not exists dihentikan_at timestamptz,
  add column if not exists alasan_berhenti text;

comment on column public.attempts.question_order is
  'Urutan id soal yang ditampilkan pada attempt ini (hasil acak).';
comment on column public.attempts.dihentikan_at is
  'Waktu ujian dihentikan karena pelanggaran (mis. pindah tab).';
comment on column public.attempts.alasan_berhenti is
  'Alasan attempt dihentikan.';


-- ============================================================
-- 2. STATUS ATTEMPT: tambah 'dibatalkan'
-- ============================================================
do $$
declare
  c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.attempts'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.attempts drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.attempts
  add constraint attempts_status_check
  check (status in ('berjalan', 'dikumpulkan', 'dinilai', 'dibatalkan'));


-- ============================================================
-- 2b. INDEX PENDUKUNG CBT
-- ============================================================
create index if not exists idx_exams_teacher on public.exams (teacher_id);
create index if not exists idx_questions_exam on public.questions (exam_id);
create index if not exists idx_attempts_exam_student on public.attempts (exam_id, student_id);
create index if not exists idx_attempts_student on public.attempts (student_id);
create index if not exists idx_answers_attempt on public.answers (attempt_id);


-- ============================================================
-- 3. FUNGSI: apakah sesi ujian sedang dibuka?
--    admin_override = true  -> selalu terbuka (di luar jadwal)
--    waktu belum diatur    -> tertutup
-- ============================================================
create or replace function public.exam_session_open(p_exam_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((
    select case
      when e.admin_override then true
      when e.waktu_mulai is not null
       and e.waktu_selesai is not null
       and now() >= e.waktu_mulai
       and now() <= e.waktu_selesai then true
      else false
    end
    from public.exams e
    where e.id = p_exam_id
  ), false);
$$;

grant execute on function public.exam_session_open(uuid) to authenticated;


-- ============================================================
-- 4. VIEW SOAL: hanya terbuka saat sesi berlangsung
-- ============================================================
create or replace view public.questions_safe as
  select q.id, q.exam_id, q.tipe, q.pertanyaan, q.opsi, q.bobot, q.created_at, q.gambar_url
  from public.questions q
  join public.exams e on e.id = q.exam_id
  where e.is_active = true
    and coalesce(e.is_approved, true) = true
    and public.exam_session_open(e.id);

grant select on public.questions_safe to authenticated;

-- Jumlah soal tetap bisa dibaca siswa tanpa membocorkan isi soal.
create or replace view public.exam_question_counts as
  select q.exam_id, count(*)::int as jumlah
  from public.questions q
  join public.exams e on e.id = q.exam_id
  where e.is_active = true
    and coalesce(e.is_approved, true) = true
  group by q.exam_id;

grant select on public.exam_question_counts to authenticated;


-- ============================================================
-- 5. POLICY INSERT ATTEMPT: wajib sesi terbuka + kode (jika ada)
-- ============================================================
do $$
begin
  execute 'drop policy if exists "siswa mulai attempt sendiri" on public.attempts';

  if to_regprocedure('public.exam_requires_code(uuid)') is not null
     and to_regprocedure('public.has_exam_unlock(uuid)') is not null then
    execute $policy$
      create policy "siswa mulai attempt sendiri"
        on public.attempts for insert to authenticated
        with check (
          student_id in (select id from public.students where profile_id = auth.uid())
          and status = 'berjalan'
          and nilai_akhir is null
          and dikumpulkan_at is null
          and exists (
            select 1 from public.exams e
            where e.id = attempts.exam_id
              and e.is_active = true
              and coalesce(e.is_approved, true) = true
          )
          and public.exam_session_open(attempts.exam_id)
          and coalesce((
            select (value ->> 'fitur_aktif')::boolean
            from public.site_settings where key = 'ujian'
          ), true)
          and (
            not public.exam_requires_code(attempts.exam_id)
            or public.has_exam_unlock(attempts.exam_id)
          )
        )
    $policy$;
  else
    execute $policy$
      create policy "siswa mulai attempt sendiri"
        on public.attempts for insert to authenticated
        with check (
          student_id in (select id from public.students where profile_id = auth.uid())
          and status = 'berjalan'
          and nilai_akhir is null
          and dikumpulkan_at is null
          and exists (
            select 1 from public.exams e
            where e.id = attempts.exam_id
              and e.is_active = true
              and coalesce(e.is_approved, true) = true
          )
          and public.exam_session_open(attempts.exam_id)
          and coalesce((
            select (value ->> 'fitur_aktif')::boolean
            from public.site_settings where key = 'ujian'
          ), true)
        )
    $policy$;
  end if;
end $$;


-- ============================================================
-- 6. TRIGGER: cegah mengulang ujian (termasuk setelah dihentikan)
-- ============================================================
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

  if v_status = 'dibatalkan' then
    raise exception 'Ujian ini dihentikan karena pelanggaran. Hubungi admin/guru pengawas untuk mereset ujian.'
      using errcode = 'check_violation';
  end if;

  raise exception 'Ujian ini sudah Anda kerjakan dan tidak dapat diulang.'
    using errcode = 'check_violation';
end;
$$;

drop trigger if exists trg_prevent_exam_retake on public.attempts;
create trigger trg_prevent_exam_retake
before insert on public.attempts
for each row
execute function public.prevent_exam_retake();


-- ============================================================
-- 7. RPC: hentikan attempt (dipanggil siswa saat pindah tab)
-- ============================================================
create or replace function public.terminate_attempt(p_attempt_id uuid, p_alasan text default 'Ganti tab')
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student uuid;
  v_status text;
begin
  select a.student_id, a.status
    into v_student, v_status
  from public.attempts a
  where a.id = p_attempt_id;

  if v_student is null then
    raise exception 'Pengerjaan ujian tidak ditemukan.';
  end if;

  if not exists (
    select 1 from public.students s
    where s.id = v_student and s.profile_id = auth.uid()
  ) then
    raise exception 'Pengerjaan ini bukan milik Anda.';
  end if;

  if v_status <> 'berjalan' then
    return false;
  end if;

  update public.attempts
     set status = 'dibatalkan',
         dihentikan_at = now(),
         alasan_berhenti = coalesce(nullif(trim(p_alasan), ''), 'Ganti tab')
   where id = p_attempt_id;

  return true;
end;
$$;

grant execute on function public.terminate_attempt(uuid, text) to authenticated;


-- ============================================================
-- 8. RPC: reset attempt (admin / guru pemilik ujian)
--    Menghapus attempt + seluruh jawabannya, sehingga siswa
--    mengerjakan dari awal.
-- ============================================================
create or replace function public.reset_exam_attempt(p_attempt_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_exam uuid;
  v_student uuid;
begin
  select a.exam_id, a.student_id into v_exam, v_student
  from public.attempts a
  where a.id = p_attempt_id;

  if v_exam is null then
    raise exception 'Pengerjaan ujian tidak ditemukan.';
  end if;

  if not (
    public.is_admin()
    or exists (
      select 1 from public.exams e
      where e.id = v_exam and e.teacher_id = public.my_teacher_id()
    )
  ) then
    raise exception 'Anda tidak berhak mereset pengerjaan ini.';
  end if;

  -- answers ikut terhapus karena FK on delete cascade
  delete from public.attempts where id = p_attempt_id;

  -- Setelah reset, siswa wajib memasukkan kode lagi bila ujian butuh kode.
  delete from public.exam_unlocks
  where exam_id = v_exam and student_id = v_student;

  return true;
end;
$$;

grant execute on function public.reset_exam_attempt(uuid) to authenticated;


-- ============================================================
-- 9. GUARD: hanya admin yang boleh mengubah is_approved / admin_override
--    (mencegah guru membuka ujian di luar jadwal lewat API langsung)
-- ============================================================
create or replace function public.guard_exam_admin_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- auth.uid() null = SQL Editor / service_role, biarkan lewat.
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      if new.is_approved then
        raise exception 'Hanya admin yang dapat menyetujui ujian.'
          using errcode = 'insufficient_privilege';
      end if;
      if new.admin_override then
        raise exception 'Hanya admin yang dapat membuka ujian di luar jadwal.'
          using errcode = 'insufficient_privilege';
      end if;
    else
      if new.is_approved is distinct from old.is_approved then
        raise exception 'Hanya admin yang dapat menyetujui ujian.'
          using errcode = 'insufficient_privilege';
      end if;
      if new.admin_override is distinct from old.admin_override then
        raise exception 'Hanya admin yang dapat membuka ujian di luar jadwal.'
          using errcode = 'insufficient_privilege';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_exam_admin_fields on public.exams;
create trigger trg_guard_exam_admin_fields
before insert or update on public.exams
for each row execute function public.guard_exam_admin_fields();


-- ============================================================
-- 10. GURU: boleh membaca attempt & jawaban ujiannya sendiri
-- ============================================================
drop policy if exists "guru baca attempt ujian sendiri" on public.attempts;
create policy "guru baca attempt ujian sendiri"
  on public.attempts for select to authenticated
  using (
    exists (
      select 1 from public.exams e
      where e.id = attempts.exam_id
        and e.teacher_id = public.my_teacher_id()
    )
  );

drop policy if exists "guru baca jawaban ujian sendiri" on public.answers;
create policy "guru baca jawaban ujian sendiri"
  on public.answers for select to authenticated
  using (
    attempt_id in (
      select a.id
      from public.attempts a
      join public.exams e on e.id = a.exam_id
      where e.teacher_id = public.my_teacher_id()
    )
  );


-- ============================================================
-- 11. VERIFIKASI
-- ============================================================
select 'kolom exams.waktu_mulai' as cek,
       case when exists (
         select 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'exams' and column_name = 'waktu_mulai'
       ) then 'ADA' else 'TIDAK ADA' end as hasil
union all
select 'kolom exams.admin_override',
       case when exists (
         select 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'exams' and column_name = 'admin_override'
       ) then 'ADA' else 'TIDAK ADA' end
union all
select 'kolom exams.acak_soal',
       case when exists (
         select 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'exams' and column_name = 'acak_soal'
       ) then 'ADA' else 'TIDAK ADA' end
union all
select 'kolom attempts.question_order',
       case when exists (
         select 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'attempts' and column_name = 'question_order'
       ) then 'ADA' else 'TIDAK ADA' end
union all
select 'kolom attempts.dihentikan_at',
       case when exists (
         select 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'attempts' and column_name = 'dihentikan_at'
       ) then 'ADA' else 'TIDAK ADA' end
union all
select 'status dibatalkan',
       case when exists (
         select 1 from pg_constraint
         where conrelid = 'public.attempts'::regclass
           and conname = 'attempts_status_check'
           and pg_get_constraintdef(oid) ilike '%dibatalkan%'
       ) then 'ADA' else 'TIDAK ADA' end
union all
select 'fungsi exam_session_open',
       case when to_regprocedure('public.exam_session_open(uuid)') is not null
         then 'ADA' else 'TIDAK ADA' end
union all
select 'fungsi terminate_attempt',
       case when to_regprocedure('public.terminate_attempt(uuid,text)') is not null
         then 'ADA' else 'TIDAK ADA' end
union all
select 'fungsi reset_exam_attempt',
       case when to_regprocedure('public.reset_exam_attempt(uuid)') is not null
         then 'ADA' else 'TIDAK ADA' end
union all
select 'fungsi guard_exam_admin_fields',
       case when to_regprocedure('public.guard_exam_admin_fields()') is not null
         then 'ADA' else 'TIDAK ADA' end
union all
select 'trigger guard_exam_admin_fields',
       case when exists (
         select 1 from pg_trigger
         where tgname = 'trg_guard_exam_admin_fields' and not tgisinternal
       ) then 'TERPASANG' else 'BELUM TERPASANG' end
union all
select 'view exam_question_counts',
       case when to_regclass('public.exam_question_counts') is not null
         then 'ADA' else 'TIDAK ADA' end;


-- ============================================================
-- CATATAN SETELAH MENJALANKAN
-- ============================================================
-- 1. Guru: buka Ujian -> Edit Ujian, isi tanggal & jam sesi.
-- 2. Admin: Pengaturan Ujian -> gunakan "Buka di luar jadwal"
--    bila ujian perlu dibuka sebelum/sesudah sesi.
-- 3. Siswa yang dihentikan karena pindah tab: admin/guru membuka
--    daftar pengerjaan ujian -> "Reset" agar bisa mengulang dari awal.
-- 4. Pastikan file pendukung lain sudah dijalankan:
--    md/supabase_exam_attempt.sql, md/supabase_exam_code.sql,
--    md/supabase_exam_lock.sql, md/supabase_admin_exam_control.sql.
