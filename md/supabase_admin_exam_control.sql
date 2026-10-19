-- ============================================================
-- KONTROL UJIAN OLEH ADMIN (fitur CBT on/off + persetujuan ujian)
-- SMK Muhammadiyah 8 Medan — LMS Mapan 4.0
--
-- Jalankan di Supabase → SQL Editor → Run.
-- IDEMPOTENT: aman dijalankan berulang.
--
-- Setelah script ini:
--   • Admin punya menu "Pengaturan Ujian" di dashboard admin.
--   • Ujian BARU dari guru berstatus "menunggu persetujuan" (is_approved = false)
--     sehingga TIDAK muncul di dashboard siswa sampai admin menyetujuinya.
--   • Admin bisa mematikan seluruh fitur CBT lewat satu switch.
-- ============================================================


-- ============================================================
-- 1. KOLOM PERSETUJUAN ADMIN PADA EXAMS
-- ============================================================
alter table public.exams
  add column if not exists is_approved boolean not null default false;

comment on column public.exams.is_approved is
  'Ujian hanya tampil ke siswa jika is_active = true DAN disetujui admin (is_approved = true)';


-- ============================================================
-- 2. ADMIN BOLEH MENGELOLA SEMUA UJIAN (setujui / batalkan)
-- ============================================================
drop policy if exists "admin kelola ujian" on public.exams;
create policy "admin kelola ujian"
  on public.exams for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());


-- ============================================================
-- 3. SISWA HANYA MELIHAT UJIAN YANG AKTIF **DAN** DISETUJUI
-- ============================================================
drop policy if exists "siswa lihat ujian aktif" on public.exams;
create policy "siswa lihat ujian aktif"
  on public.exams for select to authenticated
  using (is_active = true and is_approved = true);


-- ============================================================
-- 4. ADMIN BOLEH MENULIS site_settings (untuk switch global)
-- ============================================================
drop policy if exists "admin kelola settings" on public.site_settings;
create policy "admin kelola settings"
  on public.site_settings for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());


-- ============================================================
-- 5. BARIS SETTING GLOBAL FITUR UJIAN
-- ============================================================
insert into public.site_settings (key, value)
values (
  'ujian',
  '{"fitur_aktif": true, "catatan": "Fitur CBT aktif untuk semester ini"}'::jsonb
)
on conflict (key) do nothing;


-- ============================================================
-- 6. VERIFIKASI
-- ============================================================
select policyname, cmd, permissive
from pg_policies
where schemaname = 'public'
  and tablename in ('exams', 'site_settings')
order by tablename, policyname;

select id, judul, is_active, is_approved
from public.exams
order by created_at desc;
