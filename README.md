<<<<<<< HEAD
# 🏆 PROJECT BRIEF & PRODUCT REQUIREMENT DOCUMENT (PRD) v2.0
## Proyek: Redesain Website Institusi & Integrasi Mapan Learning Ecosystem (LMS)
**Institusi:** SMK Pusat Keunggulan - SMK Muhammadiyah 8 Medan (MAPAN)  
**Kategori Proyek:** Kompetisi Desain Web Edukasi / Lomba Karya Vokasi Nasional  
**Status Dokumen:** Approved & Ready for Development / Jury Evaluation  
**Target Form Factor:** Desktop (1440px/1920px) & Responsive Mobile (390px)  

---

## 1. Executive Summary & Problem Statement

### 1.1 Profil Institusi
SMK Muhammadiyah 8 Medan merupakan sekolah kejuruan berpredikat **SMK Pusat Keunggulan** yang berlokasi di Jl. Gedung Arca No. 52, Medan Kota, Sumatera Utara. Memiliki 3 Program Keahlian unggulan:
1. **Teknik Komputer dan Jaringan (TKJ)**
2. **Desain Komunikasi Visual (DKV)**
3. **Akuntansi & Keuangan Lembaga (AKL)**

### 1.2 Latar Belakang & Analisis Permasalahan (Audit Website Awal)
Berdasarkan analisis terhadap tangkapan layar website versi awal:
- **Hierarki Visual Lemah:** Informasi penting seperti keunggulan sekolah, biaya pendidikan, dan formulir masukan belum terstruktur dengan grid modern.
- **Keterbacaan Rendah & Ruang Negatif Kurang:** Latar belakang dan elemen warna kontras belum mengikuti standar rasio kontras WCAG AA.
- **Ketiadaan Fitur Digital Modern:** Sebagai SMK Pusat Keunggulan era Industri 4.0 & AI, website belum mencerminkan digitalisasi pembelajaran daring (LMS / E-Learning) yang dibutuhkan siswa kejuruan.

### 1.3 Solusi Desain Utama
1. **Penerapan Clean Light Mode Berstandar Kompetisi:** Menggunakan background putih bersih (`#FFFFFF`) dengan aksen abu-abu lembut (`#F8FAFC`), dipadukan dengan identitas oranye khas Vokasi & Muhammadiyah (`#FF6B00`) serta deep slate navy (`#0F172A`).
2. **100% Preservasi Konten Orisinal:** Mempertahankan seluruh teks, kutipan inspiratif, rincian biaya pendaftaran & SPP, kurikulum jurusan, profil guru asli (*Agung Didik Sinugroho, S.Pd*), dan informasi kontak resmi.
3. **Inovasi Baru: Mapan Learning Ecosystem (LMS Terpadu):** Mengintegrasikan modul pembelajaran daring di beranda (jadwal sinkron, cloud networking lab simulator, CBT anti-cheat, repositori video showreel).

---

## 2. Target Persona & Matriks Kebutuhan Pengguna

| Persona | Profil & Karakteristik | Kebutuhan Utama | Solusi Antarmuka (UI/UX) |
| :--- | :--- | :--- | :--- |
| **Calon Siswa & Wali Murid (PPDB)** | Ingin mencari sekolah vokasi berkualitas, transparan, dan terakreditasi di Kota Medan. | - Transparansi biaya pendaftaran & SPP<br>- Kejelasan fasilitas lab & sertifikasi<br>- Kontak hotline & peta lokasi | - Kartu Pra-Pendaftaran per jurusan<br>- Highlight Akreditasi "A" BAN-SM<br>- Widget Peta Jl. Gedung Arca No. 52 & Form Saran |
| **Siswa Aktif SMK Mapan** | Siswa gen-Z yang membutuhkan akses materi praktikum dan jadwal pelajaran harian. | - Cek jadwal kejuruan hari ini<br>- Akses modul materi & video kreasi<br>- Latihan praktikum jaringan & akuntansi | - Widget Portal Belajar Siswa Live Synced<br>- Tombol akses CBT & Lab Virtual<br>- Showreel player video animasi siswa |
| **Instruktur & Guru Industri** | Pengajar produktif dengan sertifikasi BNSP/Cisco/Adobe. | - Publikasi kompetensi keahlian<br>- Pengawasan kehadiran & penugasan | - Direktori guru tersertifikasi<br>- Tombol login portal pendidik & Admin |
| **Dewan Juri Kompetisi** | Profesional UI/UX & industri teknologi yang menilai karya lomba. | - Estetika, konsistensi design tokens<br>- Keaslian konten & kesesuaian brief<br>- Inovasi teknologi yang realistis | - Typography scale terukur, whitespace rapi<br>- Micro-interactions interaktif<br>- Arsitektur informasi yang terstruktur |

---

## 3. Brand Identity & Design System Specification

### 3.1 Design System: "SMK Muhammadiyah 8 Medan Excellence Hub"
* **Mode Tampilan:** Clean Light Mode (memaksimalkan keterbacaan data resmi & kesan institusi bergengsi).
* **Color Palette:**
  - `Background Canvas`: `#FFFFFF` & `#F8FAFC`
  - `Primary Brand Accent`: `#FF6B00` & `#FF5500` (Energi vokasi, kreativitas, kehangatan)
  - `Neutral Dark (Heading & Body Text)`: `#0F172A` (Slate 900) & `#334155` (Slate 700)
  - `Secondary Accent (Tech & Network)`: `#0284C7` (Cyan 600) & `#10B981` (Emerald status live)
  - `Border & Surface Low`: `#E2E8F0` & `#F1F5F9`
* **Tipografi:** Plus Jakarta Sans / Inter
  - Display Title: 36px–48px / Bold (700)
  - Section Headings: 24px–30px / Semi-Bold (600)
  - Body Text: 14px–16px / Regular (400)
  - Caption & Badges: 11px–12px / Medium (500)
* **Corner Radius & Shadow:**
  - Card & Container: `rounded-2xl` (16px) & `rounded-xl` (12px)
  - Buttons: `rounded-lg` (8px) hingga `rounded-full`
  - Ambient Shadow: `0 4px 20px -2px rgba(15, 23, 42, 0.05)`

---

## 4. Rincian Arsitektur Informasi & Fitur Halaman

```
[ GLOBAL TOP BAR: NPSN, Akreditasi A, Hotline, PPDB Status, Lokasi ]
                       │
[ GLOBAL HEADER: Logo SMK Mapan, Lencana Vokasi, Navigasi Utama, CTA E-Learning ]
                       │
[ HERO SECTION: Sambutan Resmi, Gedung Kampus, Dual CTA, Slogan Banner ]
                       │
[ INOVASI: MAPAN LEARNING ECOSYSTEM (Live Schedule, Lab Virtual, CBT, Modul) ]
                       │
[ PRA-PENDAFTARAN & BIAYA: Transparansi Biaya Pendaftaran, SPP, Kurikulum Jurusan ]
                       │
[ SHOWCASE KARYA SISWA: Video Player Motion Graphic by Team Creative Mapan ]
                       │
[ DIREKTORI TENAGA PENDIDIK: Guru Profesional & Bersertifikasi Industri ]
                       │
[ LAYANAN & INTERAKTIVITAS: Form Saran/PPDB + Peta Kampus Terintegrasi ]
                       │
[ GLOBAL FOOTER: Alamat, Link Navigasi, Info Institusi, Lencana Nasional, Copyright ]
```

### 4.1 Header & Bar Informasi
- **Top Bar:** Hotline WhatsApp `0813-7080-6663`, NPSN: `10210871`, Akreditasi "A" BAN-SM, Info PPDB Gelombang I, Lokasi Kampus.
- **Header:** Logo Resmi SMK Mapan, Lencana Vokasi Kuat & SMK Bisa-Hebat, Menu (Beranda, Profile Sekolah, Program Pendidikan, Gallery, Fasilitas, Kontak), serta Tombol Pintas Akses LMS Mapan.

### 4.2 Hero Section & Kutipan Edukasi Orisinal
- **Heading:** *"Selamat Datang di SMK Pusat Keunggulan SMK Muhammadiyah 08 Medan"*.
- **Deskripsi:** Komitmen mencetak generasi terampil, siap kerja di dunia industri, dan berkarakter Islami.
- **Visual:** Foto Gedung Utama Kampus Jl. Gedung Arca No. 52 Medan dengan badge fasilitas laboratorium terpadu.
- **Kutipan Inspiratif Orisinal:** *"Kegagalan adalah [pelajaran], bukan [akhir] dari perjalananmu. Terus maju, dan kamu akan meraih [kesuksesan]"*.

### 4.3 Inovasi Digital: Mapan Learning Ecosystem
1. **Portal Siswa Aktif:**
   - Jadwal sinkron harian (08.00 - 10.15 WIB: TKJ - Admin Infrastruktur Jaringan; 10.45 - 12.30 WIB: DKV - Motion Design & Render 3D; 13.30 - 15.00 WIB: AKL - Komputer Akuntansi Keuangan).
   - Indikator kehadiran (98.5%), pengumpulan modul tugas (18/18 Selesai), dan sertifikasi BNSP.
2. **Pilar Ekosistem LMS:**
   - *Cloud Networking Simulator:* Praktikum topologi Cisco Packet Tracer & MikroTik di browser.
   - *CBT Anti-Cheat & Auto-Grade:* Ujian daring berproteksi fullscreen dengan auto-penilaian instan.
   - *Modul Video Interaktif:* Akses video panduan kreasi studio mandiri siswa.

### 4.4 Modul Transparansi Biaya & Kurikulum Kejuruan
- **Teknik Komputer dan Jaringan (TKJ):** Pendaftaran Rp 825.000 | SPP Rp 275.000/bln | Materi: Administrasi Infrastruktur Jaringan, Jaringan Nirkabel/WAN, Layanan Jaringan, Perakitan Komputer, Sistem Operasi.
- **Desain Komunikasi Visual (DKV):** Pendaftaran Rp 825.000 | SPP Rp 300.000/bln | Materi: Digital Marketing, Desain Grafis/Vektor, Videografi, Fotografi, Motion Animator.
- **Akuntansi & Keuangan Lembaga (AKL):** Pendaftaran Rp 825.000 | SPP Rp 275.000/bln | Materi: Bisnis & Administrasi Umum, Akuntansi Dagang & Manufaktur, Akuntansi Lembaga Pemerintah, Komputer Akuntansi (MYOB/Accurate).

### 4.5 Showcase Karya Kreatif Siswa
- **Showreel Player:** Showcase video karya siswa: *"Animasi Motion Graphic by Team Creative Mapan"*.
- **Playlist Episode:**
  - Ep. 01: Animasi Motion Graphic Edukasi (Team Creative Mapan)
  - Ep. 02: Perakitan Server Rack & Konfigurasi Jaringan (Divisi TKJ Industri)
  - Ep. 03: Otomasi Laporan Keuangan MYOB (Laboratorium AKL)
  - Ep. 04: Karya Dokumenter Profil Sekolah MAPAN TV

### 4.6 Direktori Guru & Instruktur Industri
- Menampilkan kartu profil pendidik:
  - *Agung Didik Sinugroho, S.Pd* (Guru B. Inggris & Pengajar Aktif LMS)
  - *Rahmat Hidayat, S.Kom* (Ketua Jurusan TKJ & MikroTik MTCNA / Cisco Academy Instructor)
  - *Siti Nurhaliza, M.Ds* (Ketua Jurusan DKV & Adobe Certified Associate)
  - *Fatimah Azzahra, S.E., M.Si* (Ketua Jurusan AKL & Asesor LSP-P1 BNSP)

### 4.7 Formulir Masukan & Saran Terpadu
- Formulir kontak: Nama, Email, No Handphone, Pesan/Saran, tombol kirim.
- Kolom alamat kampus terintegrasi: Jl. Gedung Arca No. 52 Medan dengan jam pelayanan resmi Senin–Sabtu (07.30 - 16.00 WIB).

### 4.8 Footer
- Rincian alamat, tautan cepat, deskripsi misi, lencana Vokasi Kuat & SMK Bisa-Hebat, serta tautan gerbang *Admin Panel*.

---

## 5. Non-Functional Requirements & Standar Kualitas

1. **Responsiveness:** Tampilan adaptif sempurna pada desktop (1440px), tablet (768px), dan smartphone (390px).
2. **Kesesuaian Standar Kompetisi:** Mengutamakan rasio kontras tinggi, navigasi yang intuitif (zero confusion), dan kecepatan render tanpa lag.
3. **Keamanan & Kesiapan Backend:** Desain modular siap diintegrasikan dengan database MySQL/PostgreSQL, CMS Laravel, atau platform Moodle LMS sekolah.
4. **Prinsip UI/UX:** Memadukan hierarki visual yang jelas, visual breathing room yang cukup, dan konsistensi token warna institusi.

---

## 6. Checklist & Action Plan Presentasi Lomba

- [x] Audit komprehensif konten tangkapan layar website awal (100% data terselamatkan)
- [x] Pembuatan Design System "Clean Light Mode" dengan aksen Vokasi Mapan
- [x] Perancangan Prototipe Web Desktop Beranda + E-Learning Hub (`SCREEN_4`)
- [x] Penerbitan Dokumen Spesifikasi Kebutuhan Produk (PRD v2.0)
- [ ] *Opsional:* Desain Halaman Dashboard Internal Siswa (*Student LMS View*)
- [ ] *Opsional:* Desain Tampilan Versi Mobile Phone (390px)
- [ ] *Opsional:* Alur Pendaftaran PPDB Siswa Baru Online (*Multi-Step Registration Flow*)
=======
# smk_muhammdiyah
>>>>>>> origin/main
