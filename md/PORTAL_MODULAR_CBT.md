# Catatan Perubahan — Portal Modular + CBT Siswa

Ringkasan pekerjaan pada sesi ini. Ditulis supaya Anda bisa lanjut tanpa membaca ulang kode.

---

## 1. Yang perlu Anda jalankan (WAJIB)

Buka **Supabase → SQL Editor**, jalankan:

```
md/supabase_exam_attempt.sql
```

File ini menambahkan:

| Isi | Kenapa perlu |
|---|---|
| Policy `siswa ubah jawaban sendiri` (UPDATE pada `answers`) | Tanpa ini, siswa hanya bisa menyimpan jawaban **pertama**; mengganti pilihan akan ditolak RLS |
| `create or replace view questions_safe` + filter `is_approved` | Sebelumnya soal ujian yang belum disetujui admin masih bisa dibaca siswa lewat view |
| Fungsi `submit_attempt(uuid)` SECURITY DEFINER | Menilai jawaban PG di sisi server, mengisi `answers.benar/skor`, `attempts.nilai_akhir`, `status = 'dikumpulkan'` |
| Blok `VERIFIKASI` | Menampilkan `ADA` / `BELUM ADA` untuk policy, fungsi, dan view |

Tanpa file ini, tombol **Kumpulkan** pada ujian akan menampilkan pesan:
> *Fungsi penilaian belum dipasang di database. Jalankan md/supabase_exam_attempt.sql terlebih dahulu.*

Semua bagian lain (materi, tugas, penilaian tugas) **sudah berfungsi** tanpa SQL ini.

---

## 2. Tampilan jadi modular

### Primitif bersama
Dulu tiap halaman punya gaya sendiri. Sekarang ada satu bahasa desain:

- `src/components/ui/AppModal.jsx` + `AppModal.css` — modal tunggal (ukuran `sm` / `md` / `lg` / `xl`, tutup dengan Escape, scroll body dikunci, klik latar menutup).
  `GuruModal.jsx` sekarang hanya alias ke komponen ini, jadi Portal Guru dan Portal Siswa memakai modal yang sama.
- Kelas `.guru-toolbar`, `.guru-search`, `.guru-chips`, `.guru-card-grid`, `.guru-item-card`, `.guru-wide-card`, `.guru-stack`, `.guru-empty-box` dipakai **kedua** portal (Portal Siswa meng-import `DashboardGuru.css`).

### Portal Guru
Sudah modular sejak sesi sebelumnya. Yang diverifikasi ulang sesi ini:

- Tab **Materi** — grid kartu + toolbar (cari, chip Semua/Terpublikasi/Draft, filter mapel).
- Tab **Tugas & Penilaian** — kartu lebar dengan progress bar, sub-kartu siswa; klik → **modal penilaian** 2 kolom (kiri jawaban siswa, kanan form nilai + tombol skor cepat 60–100).
- Tab **Ujian / CBT** — grid kartu, tombol **Kelola Soal** → modal `xl` dua kolom (daftar soal | form tambah soal).
- Form tambah/ubah materi, tugas, ujian semuanya di dalam modal, bukan menyelip di halaman.

### Portal Siswa (ditulis ulang)
- **Mata Pelajaran** — kartu per mapel dengan jumlah materi/tugas/ujian, ada kolom cari.
- **Detail mapel** — tiga bagian terpisah: Materi (grid kartu), Tugas (kartu lebar), Ujian (grid kartu).
- **Jadwal Kelas** — dikelompokkan **per hari**, ada chip filter hari + pencarian.
- **Tugas Saya** — toolbar lengkap: cari, chip `Semua / Belum (n) / Menunggu (n) / Dinilai (n)`, filter mapel.
- **Ujian / CBT** — hanya muncul kalau admin menyalakan fitur ujian.

KPI di atas juga bisa diklik untuk melompat ke tab terkait.

---

## 3. Modal & alur baru untuk siswa

| Komponen | Fungsi |
|---|---|
| `SubmissionModal.jsx` | Kumpulkan tugas. Kiri: detail tugas + hitung sisa waktu deadline. Kanan: unggah berkas / tautan / catatan. Validasi: minimal satu dari berkas atau tautan. |
| `MaterialViewerModal.jsx` | Baca materi. Video YouTube langsung diputar di dalam modal; tipe PDF/tautan menampilkan kartu + tombol buka tab baru. |
| `ExamRunner.jsx` | Ujian CBT layar penuh (lihat bagian 4). |

---

## 4. Alur CBT siswa

1. **Intro** — judul, deskripsi, durasi, jumlah soal, aturan pengerjaan, tombol **Mulai Ujian**.
2. **Mengerjakan**
   - Bar atas: judul, `x dari y soal terjawab`, timer `mm:ss` (berkedip merah saat ≤ 5 menit), tombol **Kumpulkan**.
   - Kiri: navigasi nomor soal (hijau = terjawab, hitam = sedang aktif).
   - Kanan: kartu soal + opsi A–D. Setiap klik langsung disimpan (`answers` upsert), ada indikator "Tersimpan".
   - Waktu habis → otomatis dikumpulkan.
3. **Hasil** — lingkaran nilai, jumlah benar/total, daftar soal mana yang benar dan mana yang belum, jawaban yang Anda pilih.

**Bisa dilanjutkan.** Kalau siswa menutup tab di tengah ujian, saat dibuka lagi kartu ujian berubah jadi *Sedang dikerjakan* dengan tombol **Lanjutkan Ujian**. Jawaban terakhir dipulihkan, timer dihitung dari `attempts.dimulai_at` (bukan mulai ulang).

Kunci jawaban tidak pernah dikirim ke browser — soal diambil dari view `questions_safe`, penilaian dilakukan fungsi `submit_attempt` di server.

---

## 5. Syarat ujian tampil ke siswa

Tiga lapis, semuanya harus terpenuhi:

1. **Admin** menyalakan *Fitur Ujian untuk Siswa* di Dashboard Admin → **Pengaturan Ujian**.
2. **Admin** menekan **Setujui & Tampilkan** pada ujian tersebut (`is_approved = true`).
3. **Guru** mengaktifkan ujiannya (`is_active = true`) **dan** sudah menambahkan minimal 1 soal.

Kalau soal masih 0, tombol *Kerjakan Ujian* dinonaktifkan dengan tooltip "Guru belum menambahkan soal".

---

## 6. Berkas yang berubah

**Baru**
```
src/components/ui/AppModal.jsx
src/components/ui/AppModal.css
src/components/siswa/SubmissionModal.jsx
src/components/siswa/SubmissionModal.css
src/components/siswa/MaterialViewerModal.jsx
src/components/siswa/MaterialViewerModal.css
src/components/siswa/ExamRunner.jsx
src/components/siswa/ExamRunner.css
src/pages/DashboardSiswaModular.css
md/supabase_exam_attempt.sql
```

**Ditulis ulang / diubah**
```
src/pages/DashboardSiswa.jsx     (ditulis ulang, modular)
src/components/guru/GuruModal.jsx (jadi alias ke AppModal)
md/supabase_exam_attempt.sql
```

**Dihapus**
```
src/components/guru/GuruModal.css   (duplikat, dipindah ke AppModal.css)
test-node.mjs, test-db-check.mjs, check-exam-control.mjs  (skrip diagnostik sementara)
```

---

## 7. Data uji yang ada sekarang

| Jenis | Judul | Catatan |
|---|---|---|
| Materi | Modul VLAN & Trunking (Modul Ajar) | XII TKJ 1, AIJ, video, published |
| Tugas | Kuis Konfigurasi OSPF Area 0 | deadline 20 Des 2026, **belum dikumpulkan** |
| Tugas | Tugas Praktikum Lan Router | sudah dinilai 100 |
| Tugas | Tugas Praktikum VLAN Trunking | sudah dinilai 88 |
| Tugas | Uji Upload Berkas | sudah dinilai 92 |
| Ujian | UTS Administrasi Infrastruktur Jaringan (rev) | aktif + disetujui, 1 soal PG |
| Ujian | Cisco | draft, belum disetujui, 0 soal |

Ada satu attempt uji milik Rian Pratama berstatus `berjalan` — itu sengaja, untuk menguji tombol *Lanjutkan Ujian*. Silakan hapus dari tabel `attempts` kalau tidak diperlukan.

---

## 8. Akun untuk mencoba

| Peran | Login | Sandi |
|---|---|---|
| Siswa | NISN `0068192341` | `mapan2026` |
| Guru | `guru.demo` | `guru2026` |
| Admin | `admin` | `mapan@admin` (PIN CMS: `admin123`) |

---

## 9. Belum dikerjakan

- Siswa belum bisa **mengumpulkan ulang** tugas (butuh policy UPDATE pada `submissions` + penanganan `unique(assignment_id, student_id)`).
- Belum ada policy DELETE pada bucket `tugas`, jadi berkas uji hanya bisa dihapus lewat dashboard Supabase.
- Gate PIN lama di `AdminCMSDashboard` masih ada (sebenarnya sudah redundan karena route dijaga Supabase Auth).
- Ujian tipe **esai** belum dinilai otomatis (baru pilihan ganda).
