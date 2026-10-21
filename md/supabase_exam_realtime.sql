-- ============================================================
-- CBT REALTIME: peringatan anti-curang + notifikasi realtime ke guru
-- Jalankan manual di Supabase SQL Editor. Idempotent, aman diulang.
-- ------------------------------------------------------------
-- Isi:
--   1. Kolom attempts.warning_count (hitungan peringatan)
--   2. Tabel exam_events (log warning / submitted / terminated)
--   3. RLS: siswa hanya lihat miliknya, guru hanya ujiannya, admin semua
--   4. RPC record_exam_warning(attempt_id) -> jumlah peringatan
--   5. Trigger otomatis log submitted / terminated
--   6. Aktifkan tabel di publication supabase_realtime
-- ============================================================


-- ------------------------------------------------------------
-- 1. Hitungan peringatan per attempt
-- ------------------------------------------------------------
alter table public.attempts
  add column if not exists warning_count integer not null default 0;


-- ------------------------------------------------------------
-- 2. Tabel event ujian
-- ------------------------------------------------------------
create table if not exists public.exam_events (
  id          uuid primary key default gen_random_uuid(),
  exam_id     uuid references public.exams(id)    on delete cascade,
  attempt_id  uuid references public.attempts(id) on delete cascade,
  student_id  uuid references public.students(id) on delete cascade,
  teacher_id  uuid references public.teachers(id) on delete cascade,
  type        text not null check (type in ('warning', 'submitted', 'terminated')),
  message     text,
  warning_no  integer,
  created_at  timestamptz not null default now()
);

create index if not exists exam_events_teacher_idx
  on public.exam_events (teacher_id, created_at desc);

create index if not exists exam_events_attempt_idx
  on public.exam_events (attempt_id, created_at desc);


-- ------------------------------------------------------------
-- 3. RLS
-- ------------------------------------------------------------
alter table public.exam_events enable row level security;

drop policy if exists "siswa baca event ujian sendiri" on public.exam_events;
create policy "siswa baca event ujian sendiri"
  on public.exam_events for select to authenticated
  using (
    exists (
      select 1 from public.students s
      where s.id = exam_events.student_id and s.profile_id = auth.uid()
    )
  );

drop policy if exists "guru baca event ujian sendiri" on public.exam_events;
create policy "guru baca event ujian sendiri"
  on public.exam_events for select to authenticated
  using (teacher_id = public.my_teacher_id());

drop policy if exists "admin baca semua event ujian" on public.exam_events;
create policy "admin baca semua event ujian"
  on public.exam_events for select to authenticated
  using (public.is_admin());

-- Insert hanya lewat fungsi SECURITY DEFINER di bawah (trigger & RPC),
-- jadi tidak ada policy INSERT untuk siswa/guru.

grant select on public.exam_events to authenticated;


-- ------------------------------------------------------------
-- 4. RPC: catat peringatan (dipanggil siswa)
--    Return: jumlah peringatan terkini (integer)
-- ------------------------------------------------------------
create or replace function public.record_exam_warning(p_attempt_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_attempt public.attempts%rowtype;
  v_teacher uuid;
  v_count   integer;
begin
  select * into v_attempt
  from public.attempts
  where id = p_attempt_id;

  if v_attempt.id is null then
    raise exception 'Pengerjaan ujian tidak ditemukan.';
  end if;

  if not exists (
    select 1 from public.students s
    where s.id = v_attempt.student_id and s.profile_id = auth.uid()
  ) then
    raise exception 'Pengerjaan ini bukan milik Anda.';
  end if;

  -- ujian sudah selesai / dihentikan -> jangan tambah peringatan
  if v_attempt.status <> 'berjalan' then
    return coalesce(v_attempt.warning_count, 0);
  end if;

  update public.attempts
     set warning_count = coalesce(warning_count, 0) + 1
   where id = p_attempt_id
  returning warning_count into v_count;

  select e.teacher_id into v_teacher
  from public.exams e
  where e.id = v_attempt.exam_id;

  insert into public.exam_events
    (exam_id, attempt_id, student_id, teacher_id, type, message, warning_no)
  values
    (v_attempt.exam_id, p_attempt_id, v_attempt.student_id, v_teacher,
     'warning', 'Berpindah tab/aplikasi saat ujian berlangsung', v_count);

  return v_count;
end;
$$;

grant execute on function public.record_exam_warning(uuid) to authenticated;


-- ------------------------------------------------------------
-- 5. Trigger: log otomatis saat attempt dikumpulkan / dihentikan
-- ------------------------------------------------------------
create or replace function public.log_attempt_status_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_teacher uuid;
  v_type    text;
  v_msg     text;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if new.status = 'dikumpulkan' then
    v_type := 'submitted';
    v_msg  := 'Ujian dikumpulkan';
  elsif new.status = 'dibatalkan' then
    v_type := 'terminated';
    v_msg  := coalesce(nullif(trim(new.alasan_berhenti), ''), 'Ujian dihentikan karena pelanggaran');
  else
    return new;
  end if;

  select e.teacher_id into v_teacher
  from public.exams e
  where e.id = new.exam_id;

  insert into public.exam_events
    (exam_id, attempt_id, student_id, teacher_id, type, message, warning_no)
  values
    (new.exam_id, new.id, new.student_id, v_teacher, v_type, v_msg,
     coalesce(new.warning_count, 0));

  return new;
end;
$$;

drop trigger if exists trg_attempt_status_event on public.attempts;
create trigger trg_attempt_status_event
  after update of status on public.attempts
  for each row
  execute function public.log_attempt_status_event();


-- ------------------------------------------------------------
-- 6. Realtime publication
-- ------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.exam_events;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;


-- ------------------------------------------------------------
-- 7. Verifikasi cepat
-- ------------------------------------------------------------
select 'kolom warning_count' as cek,
       count(*)::text as hasil
from information_schema.columns
where table_schema = 'public'
  and table_name = 'attempts'
  and column_name = 'warning_count'
union all
select 'tabel exam_events',
       count(*)::text
from information_schema.tables
where table_schema = 'public' and table_name = 'exam_events'
union all
select 'fungsi record_exam_warning',
       count(*)::text
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname = 'record_exam_warning'
union all
select 'tabel di publication realtime',
       count(*)::text
from pg_publication_tables
where pubname = 'supabase_realtime'
  and schemaname = 'public'
  and tablename = 'exam_events';
