-- ============================================================
-- SEED KELAS SEMUA JURUSAN (X, XI, XII)
-- Jalankan sekali di Supabase SQL Editor. Aman dijalankan ulang.
--
-- Kelas dibuat otomatis dari daftar jurusan aktif di tabel
-- public.majors, satu rombel per tingkat. Ubah tahun_ajaran di
-- bawah bila perlu (default: 2026/2027).
--
-- Butuh rombel paralel (mis. "X TKJ 2")? Duplikat insert di bawah
-- dan ganti akhiran "1" menjadi "2".
-- ============================================================

insert into public.classes (major_id, tingkat, nama, tahun_ajaran)
select
  m.id,
  v.tingkat,
  v.label || ' ' || upper(m.kode) || ' 1',
  '2026/2027'
from public.majors m
cross join (values
  (10, 'X'),
  (11, 'XI'),
  (12, 'XII')
) as v(tingkat, label)
where coalesce(m.is_active, true) = true
  and not exists (
    select 1
    from public.classes c
    where c.nama = v.label || ' ' || upper(m.kode) || ' 1'
  );

-- Verifikasi: satu baris per kelas untuk setiap jurusan aktif.
select
  c.nama as kelas,
  c.tingkat,
  c.tahun_ajaran,
  m.kode as jurusan
from public.classes c
left join public.majors m on m.id = c.major_id
order by m.kode nulls last, c.tingkat, c.nama;
