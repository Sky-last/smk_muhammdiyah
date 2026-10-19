# BRIEF UNTUK AI CODING AGENT — Proyek SMK MAPAN

> Paste seluruh isi file ini sebagai pesan pertama ke AI sebelum mulai kerja.
> Bahasa kerja: Indonesia.

## 1. Gambaran Proyek

Website + LMS "Mapan Learning Ecosystem" untuk **SMK Muhammadiyah 8 Medan**.
Proyek berbayar, juga dipakai untuk **Lomba Karya Vokasi Nasional** — semua modul
backend harus fungsional beneran, bukan mockup.

- **Frontend:** React 19 + Vite 8 + react-router-dom 7 (SPA), deploy ke Vercel.
- **Backend:** 100% Supabase (Postgres + Auth + Storage + Realtime). **Tidak ada
  Laravel, tidak ada backend custom.** Semua "logika" backend adanya di SQL:
  RLS policies, auth trigger, Postgres functions/views.

## 2. Status Backend — SUDAH SELESAI ✅

- File `supabase_all_in_one.sql` **sudah dijalankan dan terverifikasi** di Supabase
  SQL Editor: 24 tabel, 60 RLS policies, auth trigger `handle_new_user()`
  (otomatis bikin baris `profiles` tiap user Auth baru), helper `is_admin()`,
  storage buckets.
- Seed data: **4 jurusan** (TKJ, DKV, AKL, **TBSM** — Teknik Sepeda Motor),
  24 guru asli (kepala sekolah: Luliadi, M.Pd), 4 video showcase, 6 eskul,
  8 fasilitas, site settings.
- Akun demo: **admin sudah di-seed**. Akun siswa demo — verifikasi dulu apakah
  `supabase_seed_student.sql` sudah dijalankan (cek 1 baris: Rian Pratama /
  NISN 0068192341 / kelas XII TKJ 1).
- RLS default deny di semua tabel. Anon boleh: baca data publik (jurusan aktif,
  guru aktif, settings, video published, eskul, fasilitas) + insert ke
  `ppdb_registrations` dan `suggestions`. Siswa hanya baca data miliknya.
  Admin full access.
- ⛔ **JANGAN UBAH SKEMA / RLS TANPA KONFIRMASI.** Khususnya: kolom
  `questions.kunci_jawaban` (kunci jawaban) **tidak boleh bisa dibaca role
  siswa** — akses soal untuk siswa hanya lewat view `questions_safe`.

## 3. Status Frontend — SEDANG DIKERJAKAN 🔧

- Sudah terinstall: `@supabase/supabase-js`.
- Sudah ada file `.env` di root frontend berisi `VITE_SUPABASE_URL` dan
  `VITE_SUPABASE_ANON_KEY` (pakai **publishable key** format baru
  `sb_publishable_...` — valid untuk supabase-js v2).
- Sudah dicopy: `src/lib/supabase.js`, `src/hooks/useAuth.jsx`,
  `src/context/ContentContext.jsx` (pengganti versi localStorage, API-nya
  **sama persis** jadi komponen tidak perlu diubah).
- **Pola login (wajib diikuti):** Supabase Auth butuh email, tapi user login
  pakai NISN/username. Pemetaannya:
  - Siswa: NISN `0068192341` → email `0068192341@siswa.smkmuh8.sch.id`
    (fungsi `signInSiswa(nisn, password)` + `emailForNisn()` di useAuth.jsx)
  - Admin: username `admin` → email `admin@smkmuh8.sch.id`
    (fungsi `signInEmail(emailForUsername(username), password)`)
  - Role dibaca dari tabel `profiles` (kolom `role`: admin/guru/siswa).
- `importContentJson` dan `resetToDefaults` di ContentContext **bersifat async**.
  `deletePpdbSubmission` / `deleteContactMessage` hanya stub berisi peringatan
  (hapus data lewat dashboard Supabase).
- `AdminCMSDashboard.jsx`: fungsi `handleFileUpload` harus memanggil
  `await importContentJson(...)` (sudah diperbaiki).

## 4. Yang Harus Dikerjakan Selanjutnya

1. Migrasi `LoginSiswa.jsx` → pakai `signInSiswa`; `LoginAdmin.jsx` → pakai
   `signInEmail(emailForUsername(username))`. (Snippet sudah disiapkan.)
2. `DashboardSiswa.jsx`: hapus/ganti pengecekan `sessionStorage`
   (`smk_lms_auth` / `smk_lms_user`) → pakai `useAuth()` (user, profile, loading).
3. Testing checklist: homepage kebuka tanpa login → form PPDB kekirim dan masuk
   tabel `ppdb_registrations` → form saran masuk `suggestions` → login siswa
   (NISN 0068192341 / mapan2026) → login admin (admin / mapan@admin).
4. Proteksi route: `/lms/dashboard` hanya untuk user login role siswa,
   `/admin/dashboard` hanya untuk role admin.
5. Login & dashboard guru: frontend belum punya halaman login guru maupun
   dashboard guru. Guru login pakai username → email alias via
   `emailForUsername()` (pola sama seperti admin). Siapkan route baru
   (mis. `/guru/dashboard`) dengan proteksi hanya untuk role `guru`.
   Isi dashboard mengikuti spec di section 7 (hanya kelas & materi yang
   diampunya). Halaman login terpisah di `/login/guru` (sudah diputuskan,
   tidak gabung dengan login admin).

## 5. Aturan Main

- Jangan commit file `.env` ke repo.
- Jangan ubah skema Supabase / RLS / storage buckets tanpa konfirmasi.
- Jangan ubah tampilan/UI komponen kecuali diminta — fokus ke logika integrasi.
- Satu langkah dalam satu waktu. Kalau error, diagnosa satu per satu,
  jangan menebak-nebak atau mengubah banyak file sekaligus.
- Kalau butuh info yang tidak ada di brief ini, **tanya dulu** sebelum asumsi.

## 6. Kredensial Demo

- Siswa: NISN `0068192341` / password `mapan2026`
- Admin: username `admin` / password `mapan@admin`

## 7. Rencana Dashboard Guru & Siswa (TAHAP BERIKUTNYA — JANGAN DIKERJAKAN DULU)

> Ini spesifikasi yang sudah disepakati tim untuk tahap setelah integrasi
> beres. Dicatat di sini supaya AI tidak membangun pola yang bertentangan
> dengannya. JANGAN mulai membangun dashboard ini sebelum user memerintah.

**Dashboard Guru — hanya materi & kelas yang diampunya:**

> **Arahan project lead (2026-10-19):** peran dipisah tegas — **admin**
> mengubah semua konten website (CMS: info sekolah, jurusan, direktori guru,
> eskul, fasilitas, video, dsb — setelah hosting); **guru** hanya bisa
> menginput modul pembelajaran.
> Open: klarifikasi ke lead apakah "modul pembelajaran" mencakup pembuatan
> tugas/ujian dan penilaian submission, atau benar-benar hanya materi —
> spec sebelumnya memberi guru ketiga-tiganya (upload materi, buat
> tugas/ujian, nilai submission).
- Guru login → hanya melihat daftar kelas yang diajarnya (contoh: Pak Budi /
  Pemrograman Web hanya lihat kelas yang dia ampu).
- Bisa: upload materi, membuat tugas/ujian, melihat & menilai submission
  tugas siswa — semuanya terbatas pada mapel & kelasnya sendiri.
- Tidak bisa melihat atau mengedit materi/tugas milik guru lain.
- Didukung penuh oleh RLS yang sudah ada (policies "guru kelola ... sendiri"
  untuk materials, assignments, exams, questions, grades).

**Dashboard Siswa — semua mapel di kelasnya:**
- Siswa login → melihat daftar semua mata pelajaran di kelasnya, tiap mapel
  menampilkan nama guru pengampu (contoh: kotak "Pemrograman Web (Pak Budi)",
  "Matematika (Bu Siti)", dst).
- Klik tiap mapel → materi, tugas, dan ujian dari guru tersebut.

**Alur data:** Admin mengatur kelas (anggota siswa + guru pengampu per mapel
di `schedules`) → guru upload materi ke kelasnya → siswa yang terdaftar di
kelas itu otomatis bisa mengakses materi dari semua gurunya.

**Catatan:**
- Contoh nama kelas "X RPL 1" di spec belum tentu final (jurusan asli sekolah:
  TKJ/DKV/AKL/TBSM) — selalu pakai data kelas dari DB, jangan hardcode.
- Tabel yang dipakai: `materials`, `assignments`, `submissions`,
  `exams`/`questions`/`attempts` (CBT), `schedules`, `classes`, `subjects`.
- Tugas (`assignments`/`submissions`, dinilai manual) dan ujian CBT
  (`exams`/`questions`/`attempts`, dinilai otomatis) adalah dua modul
  terpisah — jangan digabung.
- Open questions (belum dijawab lead): format materi (upload file / link video /
  teks?), siapa yang mendaftarkan akun guru & mengatur jadwal mengajar.

## 8. Scope Materi LMS (sudah diputuskan)

- Materi guru: **embed video + embed PDF + text description**.
- Video: **YouTube embed saja** untuk sementara — jangan upload file mp4
  langsung ke Storage (hemat bandwidth). Frontend perlu konversi link
  `watch?v=...` menjadi format `/embed/...`.
- PDF: upload ke Storage bucket `materi`, tampilkan pakai iframe/embed.
- Teks: pakai kolom `deskripsi`.
- Skema `materials` yang ada (`tipe`: file/link/teks/video, `file_url`,
  `deskripsi`, `is_published`) sudah cukup — tidak perlu ubah SQL.

## 9. File Referensi (minta user upload/lampirkan jika AI butuh baca)

- `supabase_all_in_one.sql` — skema final, sumber kebenaran struktur DB
- `fe-integration/FE_INTEGRATION.md` — panduan integrasi lengkap
- `schema-erd.mmd` — ER diagram (buka di mermaid.live)
- Folder `src/` frontend — kode yang sedang dimigrasi
