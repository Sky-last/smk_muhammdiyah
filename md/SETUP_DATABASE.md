# Setup Database Supabase — SMK Mapan

Panduan menjalankan migration ke project Supabase. Semua file **idempotent**
(aman dijalankan ulang). Jalankan lewat: **Supabase Dashboard → SQL Editor →
New query → paste → Run.**

> DDL tidak bisa dijalankan lewat anon/publishable key di `.env`. Harus lewat
> SQL Editor (sesi admin yang login) atau service-role key.

## Cara tercepat (Fase 1–3 sekali paste)

Jalankan [`SETUP_FULL.sql`](./SETUP_FULL.sql) — gabungan schema inti + semua
modul fitur + CBT session guard, sudah diurutkan dengan benar. Setelah itu
lanjut **Fase 4** (akun demo) di bawah.

## Urutan manual (per file)

### Fase 1 — Schema inti + konten (wajib pertama)
1. `supabase_all_in_one.sql` — semua tabel dasar, `is_admin()`, trigger auth,
   RLS, storage bucket, seed konten (majors/teachers/site_settings/videos/eskul/facilities)

### Fase 2 — Modul fitur (setelah inti)
2. `supabase_attendance.sql` — presensi siswa
3. `supabase_exam_code.sql` — kode akses ujian
4. `supabase_exam_attempt.sql` — pengerjaan ujian + penilaian otomatis
5. `supabase_exam_lock.sql` — kunci 1 ujian hanya 1×
6. `supabase_admin_exam_control.sql` — kontrol ujian oleh admin
7. `supabase_fix_guru_policies.sql` — policy guru (ujian, soal, baca siswa)
8. `supabase_analytics.sql` — statistik kunjungan website (`site_visits`, `login_events`)

### Fase 3 — CBT session guard (WAJIB terakhir)
9. `supabase_cbt_session_guard.sql`

> **Kenapa terakhir?** File Fase 1–2 (khususnya `all_in_one` & `exam_attempt`)
> menimpa view `questions_safe` dan policy insert attempt. Guard ini
> mengembalikan versi finalnya. Kalau Anda mengulang `all_in_one` /
> `exam_attempt`, jalankan ulang guard ini sesudahnya.

### Fase 4 — Akun demo
10. `supabase_rebuild_demo_users.sql` — admin + siswa (sudah pakai `auth.identities`)
11. `supabase_seed_guru.sql` — guru (sudah pakai `auth.identities`)

> ⚠️ **Jangan** jalankan `supabase_seed_admin.sql` / `supabase_seed_student.sql`.
> Keduanya insert ke `auth.users` tanpa `auth.identities` → memicu error login
> `HTTP 500 "Database error querying schema"`. Sudah digantikan
> `rebuild_demo_users.sql`.

### Fase 5 — Hanya jika login masih error
- `supabase_diag_auth.sql` — diagnosa (duplikat email/identities/profiles)
- `supabase_fix_auth_identities.sql` — perbaikan identities

## Kredensial demo

| Role  | Login            | Password     |
|-------|------------------|--------------|
| Admin | `admin`          | `mapan@admin`|
| Siswa | NISN `0068192341`| `mapan2026`  |
| Guru  | `guru.demo`      | `guru2026`   |

## Verifikasi

Setelah Fase 1, jalankan di SQL Editor:

```sql
select table_name from information_schema.tables
where table_schema = 'public' order by table_name;
```

Harus muncul antara lain: `profiles, majors, teachers, exams, attempts,
answers, site_visits, login_events`.

Cek admin (harus `t` untuk akun admin):

```sql
select public.is_admin();
```

---

## Fase 5 (opsional): Galeri dinamis

Jalankan `md/supabase_gallery.sql` di SQL Editor untuk membuat tabel `gallery`
(publik baca, admin kelola) + seed 5 foto bawaan. Setelah itu bagian Galeri di
beranda dan tab **Galeri** di CMS admin aktif; tanpa tabel ini landing tetap
menampilkan galeri bawaan (hanya ada 404 tenang di console).

## Fase 6: Perbaikan CRUD admin

Jika simpan/hapus **guru, jurusan, eskul, fasilitas, atau galeri** gagal dengan
error `column ... does not exist` atau `violates row-level security`, jalankan
[`supabase_fix_admin_crud.sql`](./supabase_fix_admin_crud.sql). File ini
idempotent: menambah kolom CMS yang belum ada, membuat tabel eskul/fasilitas/
galeri bila hilang, dan menyusun ulang policy admin. Data siswa biasanya tetap
bisa karena create-nya memakai RPC `admin_create_siswa` (security definer).

