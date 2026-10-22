-- ============================================================
-- SUPABASE — KODE AKSES UJIAN
-- Jalankan di SQL Editor Supabase. Bersifat idempotent.
-- ------------------------------------------------------------
-- Cara kerja:
--   1. Guru membuat kode (6 karakter) untuk ujiannya.
--   2. Kode disimpan di public.exam_codes — tabel ini TIDAK punya
--      policy SELECT untuk siswa, jadi kode tidak bisa dibaca
--      lewat API walaupun siswa membuka devtools.
--   3. Siswa memasukkan kode → fungsi verify_exam_code() mengecek
--      di server. Kalau benar, siswa dicatat di exam_unlocks.
--   4. Policy INSERT pada attempts menolak siswa yang belum
--      membuka kode — jadi tidak bisa diakali dengan request manual.
-- ============================================================

-- ---------- 1. Kolom penanda di exams ----------
alter table public.exams
  add column if not exists butuh_kode boolean not null default false;

-- ---------- 2. Tabel kode ----------
create table if not exists public.exam_codes (
  exam_id uuid primary key references public.exams(id) on delete cascade,
  code text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.exam_codes enable row level security;

-- ---------- 3. Tabel siswa yang sudah membuka kode ----------
create table if not exists public.exam_unlocks (
  student_id uuid not null references public.students(id) on delete cascade,
  exam_id uuid not null references public.exams(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (student_id, exam_id)
);

alter table public.exam_unlocks enable row level security;

-- ---------- 4. Policy ----------
-- KODE: hanya guru pemilik ujian & admin. Siswa TIDAK punya akses.
drop policy if exists "guru kelola kode ujian sendiri" on public.exam_codes;
create policy "guru kelola kode ujian sendiri"
  on public.exam_codes for all to authenticated
  using (
    exists (
      select 1 from public.exams e
      where e.id = exam_codes.exam_id
        and e.teacher_id = public.my_teacher_id()
    )
  )
  with check (
    exists (
      select 1 from public.exams e
      where e.id = exam_codes.exam_id
        and e.teacher_id = public.my_teacher_id()
    )
  );

drop policy if exists "admin kelola kode ujian" on public.exam_codes;
create policy "admin kelola kode ujian"
  on public.exam_codes for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- UNLOCK: siswa hanya boleh melihat miliknya; penulisan lewat fungsi.
drop policy if exists "siswa baca unlock sendiri" on public.exam_unlocks;
create policy "siswa baca unlock sendiri"
  on public.exam_unlocks for select to authenticated
  using (
    student_id in (select id from public.students where profile_id = auth.uid())
  );

drop policy if exists "admin baca unlock" on public.exam_unlocks;
create policy "admin baca unlock"
  on public.exam_unlocks for select to authenticated
  using (public.is_admin());

-- ---------- 5. Fungsi bantu (SECURITY DEFINER → bypass RLS) ----------
create or replace function public.exam_requires_code(p_exam_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce((select butuh_kode from public.exams where id = p_exam_id), false);
$$;

create or replace function public.has_exam_unlock(p_exam_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.exam_unlocks u
    join public.students s on s.id = u.student_id
    where u.exam_id = p_exam_id
      and s.profile_id = auth.uid()
  );
$$;

-- ---------- 6. Guru: buat / ganti kode ----------
create or replace function public.generate_exam_code(p_exam_id uuid, p_length integer default 6)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text := '';
  i integer;
begin
  if not (
    public.is_admin()
    or exists (
      select 1 from public.exams e
      where e.id = p_exam_id and e.teacher_id = public.my_teacher_id()
    )
  ) then
    raise exception 'Anda tidak berhak membuat kode untuk ujian ini.';
  end if;

  for i in 1..greatest(4, least(p_length, 10)) loop
    v_code := v_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;

  insert into public.exam_codes (exam_id, code, is_active)
  values (p_exam_id, v_code, true)
  on conflict (exam_id) do update
    set code = excluded.code,
        is_active = true,
        created_at = now();

  -- Kode baru membatalkan unlock lama: semua siswa wajib input kode terbaru.
  delete from public.exam_unlocks where exam_id = p_exam_id;

  update public.exams set butuh_kode = true where id = p_exam_id;

  return v_code;
end;
$$;

-- ---------- 7. Siswa: verifikasi kode ----------
create or replace function public.verify_exam_code(p_exam_id uuid, p_code text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student uuid;
  v_ok boolean;
begin
  select id into v_student
  from public.students
  where profile_id = auth.uid();

  if v_student is null then
    raise exception 'Hanya siswa yang dapat membuka ujian.';
  end if;

  select exists (
    select 1
    from public.exam_codes c
    join public.exams e on e.id = c.exam_id
    where c.exam_id = p_exam_id
      and c.is_active
      and e.is_active
      and coalesce(e.is_approved, true)
      and upper(trim(c.code)) = upper(trim(coalesce(p_code, '')))
  ) into v_ok;

  if not v_ok then
    return false;
  end if;

  insert into public.exam_unlocks (student_id, exam_id)
  values (v_student, p_exam_id)
  on conflict (student_id, exam_id) do update set unlocked_at = now();

  return true;
end;
$$;

grant execute on function public.exam_requires_code(uuid) to authenticated;
grant execute on function public.has_exam_unlock(uuid) to authenticated;
grant execute on function public.generate_exam_code(uuid, integer) to authenticated;
grant execute on function public.verify_exam_code(uuid, text) to authenticated;

-- ---------- 8. Kunci di policy attempts ----------
-- Siswa hanya boleh membuat attempt kalau ujian tidak butuh kode,
-- atau dia sudah membuka kodenya.
drop policy if exists "siswa mulai attempt sendiri" on public.attempts;
create policy "siswa mulai attempt sendiri"
  on public.attempts for insert to authenticated
  with check (
    student_id in (select id from public.students where profile_id = auth.uid())
    and exists (
      select 1 from public.exams e
      where e.id = attempts.exam_id and e.is_active = true
    )
    and (
      not public.exam_requires_code(attempts.exam_id)
      or public.has_exam_unlock(attempts.exam_id)
    )
  );

-- ---------- 9. VERIFIKASI ----------
select 'kolom exams.butuh_kode' as cek,
       case when exists (
         select 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'exams' and column_name = 'butuh_kode'
       ) then 'ADA' else 'TIDAK ADA' end as hasil
union all
select 'tabel exam_codes',
       case when to_regclass('public.exam_codes') is not null then 'ADA' else 'TIDAK ADA' end
union all
select 'tabel exam_unlocks',
       case when to_regclass('public.exam_unlocks') is not null then 'ADA' else 'TIDAK ADA' end
union all
select 'fungsi verify_exam_code',
       case when exists (
         select 1 from pg_proc p
         join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'verify_exam_code'
       ) then 'ADA' else 'TIDAK ADA' end;

-- Setelah menjalankan file ini:
--   1. Guru: dashboard → tab Ujian → tombol "Kode Akses" → Buat Kode Baru
--   2. Siswa: kartu ujian menampilkan "Masukkan Kode" → isi 6 karakter
--   3. Generate kode baru mencabut unlock lama: siswa wajib input kode terbaru.
