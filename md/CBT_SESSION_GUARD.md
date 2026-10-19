# CBT: Sesi Ujian, Acak Soal, dan Pengawasan Tab

Dokumen ini merangkum fitur CBT yang ditambahkan pada sesi ini.

## 1. Wajib dijalankan di Supabase

Buka **Supabase → SQL Editor**, lalu jalankan:

```
md/supabase_cbt_session_guard.sql
```

File ini bersifat idempotent (aman diulang) dan menambahkan:

| Bagian | Fungsi |
|---|---|
| `exams.waktu_mulai` / `waktu_selesai` | Tanggal & jam sesi ujian dari guru |
| `exams.acak_soal` | Acak urutan soal per siswa (default aktif) |
| `exams.admin_override` | Admin membuka ujian di luar jadwal sesi |
| `attempts.question_order` | Menyimpan urutan soal hasil acak per attempt |
| `attempts.dihentikan_at` / `alasan_berhenti` | Jejak penghentian ujian |
| status `dibatalkan` | Attempt yang dihentikan karena pindah tab |
| `exam_session_open()` | Cek sesi buka/tutup di server |
| `terminate_attempt()` | RPC menghentikan attempt siswa |
| `reset_exam_attempt()` | RPC reset attempt oleh admin/guru |
| `guard_exam_admin_fields` | Trigger: hanya admin yang boleh mengubah `is_approved` / `admin_override` |
| Policy guru | Guru dapat melihat attempt & jawaban ujiannya |
| `exam_question_counts` | Jumlah soal tetap terlihat tanpa membocorkan isi soal |

> File ini juga menambahkan kolom `exams.is_approved` bila belum ada, jadi aman
> dijalankan setelah `md/supabase_admin_exam_control.sql`.
> Pastikan file CBT lama sudah dijalankan: `supabase_exam_attempt.sql`,
> `supabase_exam_code.sql`, `supabase_exam_lock.sql`, `supabase_admin_exam_control.sql`.
>
> **Penting:** jalankan `supabase_cbt_session_guard.sql` **terakhir**. Jika Anda
> menjalankan ulang `supabase_all_in_one.sql` atau `supabase_exam_attempt.sql`,
> jalankan lagi file sesi ini karena file lama akan menimpa view `questions_safe`
> dan policy insert attempt.

## 2. Alur guru

1. Buka **Ujian / CBT → Buat Ujian** (atau Edit Ujian).
2. Isi **Tanggal & Jam Mulai Sesi** dan **Tanggal & Jam Selesai Sesi**
   (wajib, memakai WIB — semua field terpisah agar jam jelas).
3. Centang **Acak urutan soal untuk setiap siswa** bila diinginkan.
4. Aktifkan ujian. Ujian juga harus disetujui admin agar tampil ke siswa.
5. Kartu ujian menampilkan jadwal sesi dan status:
   - `Belum dibuka` — sebelum `waktu_mulai`
   - `Sesi berlangsung` — di dalam rentang sesi
   - `Sesi berakhir` — setelah `waktu_selesai`
   - `Dibuka admin` — admin mengaktifkan override
6. Tombol **Pengerjaan (n)** membuka daftar attempt siswa. Guru dapat
   **Reset** attempt agar siswa mengerjakan dari awal.

## 3. Alur siswa

- Ujian hanya bisa dimulai jika:
  1. fitur CBT aktif,
  2. ujian aktif + disetujui admin,
  3. siswa berada di dalam rentang sesi (atau admin override),
  4. kode akses (jika diaktifkan) sudah dimasukkan.
- Di luar sesi, tombol ujian dinonaktifkan dan alasan ditampilkan.
- Jika siswa sudah pernah mulai, tombol berubah menjadi **Lanjutkan Ujian**.
- Jika sesi berakhir saat attempt masih berjalan, jawaban dikumpulkan otomatis
  oleh timer, atau saat siswa membuka kembali ujian.
- **Pindah tab/aplikasi** saat ujian berjalan:
  - attempt langsung dihentikan (`status = dibatalkan`),
  - jawaban yang sudah tersimpan tetap ada di server,
  - siswa melihat layar peringatan: *“Ujian dihentikan — hubungi admin/guru
    pengawas untuk membuka kembali”*,
  - ujian **tidak bisa dilanjutkan** sampai admin/guru melakukan reset.
- Setelah reset, seluruh jawaban lama dihapus dan siswa mulai dari awal dengan
  urutan soal yang baru.

## 4. Alur admin

Buka **CMS Admin → Pengaturan Ujian**.

- **Setujui & Tampilkan** — ujian tampil ke siswa (tetap menunggu sesi).
- **Buka di Luar Jadwal** — mengisi `admin_override = true`. Siswa dapat mulai
  kapan saja, termasuk sebelum/sesudah tanggal sesi.
  Klik **Kembalikan ke Jadwal** untuk mematikan override.
- **Pengerjaan (n)** — melihat attempt siswa dan melakukan **Reset**.
- Statistik **Pengerjaan Dihentikan** menunjukkan jumlah attempt yang terkena
  pengawasan tab.

> Admin tidak perlu mengubah tanggal sesi untuk membuka ujian di luar jadwal;
> cukup gunakan override. Ujian tetap harus aktif dari guru dan disetujui admin.

## 5. Catatan teknis

- Satu ujian = satu sesi (`waktu_mulai` s.d. `waktu_selesai`). Untuk beberapa
  sesi/kelas berbeda, buat ujian terpisah.
- Timer siswa memakai `min(durasi ujian, sisa waktu sesi)`.
- `questions_safe` hanya mengembalikan soal saat sesi terbuka (atau override).
  Jumlah soal dibaca dari `exam_question_counts`.
- Deteksi pindah tab memakai `visibilitychange` dan `blur`. Karena `blur` juga
  terpicu saat jendela browser kehilangan fokus, ujian akan dihentikan bila
  siswa berpindah aplikasi/jendela.
- Menutup tab, memuat ulang halaman, meninggalkan halaman ujian, atau navigasi
  SPA saat fase mengerjakan juga dianggap pelanggaran (`pagehide` + cleanup
  komponen) dan akan dihentikan.
- Browser juga menyimpan penanda penghentian lokal per attempt. Jika RPC ke
  server gagal karena jaringan/tab dibekukan, attempt yang sama tetap tidak
  bisa dilanjutkan di perangkat tersebut; reset dari guru/admin tetap diperlukan.
- Jika RPC penghentian gagal karena jaringan, layar siswa tetap terkunci. Status
  di server mungkin masih `berjalan`; admin/guru dapat mereset dari daftar
  pengerjaan.
- Reset bersifat per attempt (per siswa), bukan per ujian.
- Input sesi guru dipisah menjadi **Tanggal** + **Jam** (bukan satu kolom
  `datetime-local`) dan semuanya dihitung sebagai **WIB (UTC+7)**, jadi jadwal
  tidak bergeser walau zona waktu perangkat berbeda.

## 6. Checklist verifikasi setelah SQL dijalankan

1. Guru mengisi jadwal sesi pada ujian → kartu menampilkan jadwal.
2. Sebelum `waktu_mulai`: siswa melihat **Belum dibuka** dan tombol nonaktif.
3. Di dalam sesi: siswa bisa mulai; soal tampil dengan urutan acak.
4. Pindah tab/aplikasi, menutup tab, atau memuat ulang halaman saat ujian
   berjalan: muncul layar **Ujian dihentikan**.
5. Buka lagi ujian: tetap tidak bisa; status **Dihentikan**.
6. Admin/guru reset attempt: siswa bisa mulai lagi dari awal dengan urutan baru.
7. Admin menekan **Buka di Luar Jadwal** → siswa bisa mulai di luar sesi.
8. Setelah `waktu_selesai`: siswa tidak bisa memulai ujian baru.

## 7. Rekapan ujian & ekspor

- Guru membuka **Ujian / CBT**, admin membuka **CMS → Pengaturan Ujian**.
- Di bawah daftar ujian ada card **Rekapan Ujian Siswa** berisi tabel semua
  pengerjaan siswa (nama, NISN, kelas, mapel, ujian, status, nilai, waktu, catatan).
- Filter klasifikasi: **kelas, mapel, ujian, status**, plus pencarian nama/NISN.
- Data yang tampil bisa diekspor ke **CSV**, **Excel (.xlsx)**, dan **PDF**.
- Kolom tambahan **Guru** hanya muncul di tampilan admin.
