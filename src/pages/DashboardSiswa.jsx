import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Monitor, 
  BookOpen, 
  Clock, 
  Award, 
  FileCheck2, 
  Download, 
  CheckCircle2, 
  UploadCloud, 
  Bell, 
  Calendar, 
  UserCheck,
  Check,
  Search,
  ExternalLink,
  ArrowLeft,
  LogOut,
  ShieldCheck,
  FolderDown,
  Sparkles,
  Layers,
  GraduationCap
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { LMS_DAILY_SCHEDULE, SCHOOL_INFO } from '../data/schoolData';
import { ASSETS } from '../data/assets';
import './DashboardSiswa.css';

export default function DashboardSiswa() {
  const navigate = useNavigate();

  // Authentication check
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const isAuth = sessionStorage.getItem('smk_lms_auth') === 'true';
    if (!isAuth) {
      navigate('/login/siswa');
      return;
    }

    try {
      const stored = sessionStorage.getItem('smk_lms_user');
      if (stored) {
        setCurrentUser(JSON.parse(stored));
      } else {
        setCurrentUser({
          name: 'Rian Pratama',
          nisn: '0068192341',
          kelas: 'XII TKJ 1',
          major: 'Teknik Komputer dan Jaringan'
        });
      }
    } catch {
      setCurrentUser({
        name: 'Rian Pratama',
        nisn: '0068192341',
        kelas: 'XII TKJ 1',
        major: 'Teknik Komputer dan Jaringan'
      });
    }
  }, [navigate]);

  const [activeTab, setActiveTab] = useState('jadwal');
  const [attendanceChecked, setAttendanceChecked] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [taskSubmitted, setTaskSubmitted] = useState(false);
  const [notification, setNotification] = useState('');

  const triggerNotice = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 4000);
  };

  const handleLogout = () => {
    sessionStorage.removeItem('smk_lms_auth');
    sessionStorage.removeItem('smk_lms_user');
    navigate('/login/siswa');
  };

  const studentProfile = {
    name: currentUser?.name || 'Rian Pratama',
    nisn: currentUser?.nisn || '0068192341',
    major: currentUser?.major || 'Teknik Komputer dan Jaringan (TKJ)',
    classGrade: currentUser?.kelas || 'Kelas XII TKJ 1',
    attendanceRate: '98.5%',
    completedModules: '18 / 18',
    academicGpa: '94.2 (Predikat A)',
    advisor: 'Rahmat Hidayat, S.Kom'
  };

  const tasksList = [
    {
      id: 't1',
      title: 'Konfigurasi Dynamic Routing OSPF Multi-Area',
      subject: 'Administrasi Infrastruktur Jaringan',
      dueDate: 'Hari Ini, 23:59 WIB',
      status: taskSubmitted ? 'Selesai' : 'Berjalan',
      grade: taskSubmitted ? 'Sedang Dinilai' : '96 / 100',
      teacher: 'Rahmat Hidayat, S.Kom'
    },
    {
      id: 't2',
      title: 'Desain Topologi VLAN & Subnetting CIDR /26',
      subject: 'Teknologi Jaringan Berbasis Luas',
      dueDate: 'Kemarin',
      status: 'Selesai',
      grade: '92 / 100',
      teacher: 'Rahmat Hidayat, S.Kom'
    },
    {
      id: 't3',
      title: 'Technical Writing: IT Network Documentation',
      subject: 'Bahasa Inggris Kejuruan',
      dueDate: 'Besok, 12:00 WIB',
      status: 'Berjalan',
      grade: 'Menunggu Penilaian',
      teacher: 'Agung Didik Sinugroho, S.Pd'
    }
  ];

  const libraryMaterials = [
    {
      id: 'm1',
      title: 'Modul Praktikum MikroTik MTCNA Resmi 2026',
      pages: '148 Halaman (PDF)',
      size: '8.4 MB',
      category: 'TKJ / Networking'
    },
    {
      id: 'm2',
      title: 'Panduan Konfigurasi Cisco Packet Tracer v8.2',
      pages: '96 Halaman (PDF)',
      size: '12.1 MB',
      category: 'TKJ / Simulation'
    },
    {
      id: 'm3',
      title: 'Vocational English for IT Infrastructure Engineers',
      pages: '64 Halaman (PDF)',
      size: '4.8 MB',
      category: 'Bahasa Inggris Kejuruan'
    },
    {
      id: 'm4',
      title: 'Pedoman Standar Uji Kompetensi Keahlian (UKK) 2026',
      pages: '52 Halaman (PDF)',
      size: '3.6 MB',
      category: 'Sertifikasi BNSP'
    }
  ];

  const handleConfirmAttendance = () => {
    setAttendanceChecked(true);
    triggerNotice('Presensi mandiri berhasil dicatat: Hadir pada 07:45 WIB.');
    confetti({ particleCount: 60, spread: 60, origin: { y: 0.6 } });
  };

  const handleSendTask = () => {
    if (!uploadedFile) return;
    setTaskSubmitted(true);
    triggerNotice(`File "${uploadedFile}" berhasil dikumpulkan kepada ${studentProfile.advisor}.`);
    confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 } });
  };

  const handleDownloadMat = (title) => {
    triggerNotice(`Mengunduh dokumen modul: ${title}`);
  };

  const handleDownloadTranscript = () => {
    window.print();
  };

  return (
    <div className="dashboard-siswa-root">
      {/* Top Banner Bar */}
      <header className="siswa-top-navbar">
        <div className="siswa-navbar-container">
          <div className="siswa-brand-group">
            <Link to="/" className="siswa-back-link" title="Kembali ke Beranda Utama">
              <ArrowLeft size={18} />
              <span>Beranda</span>
            </Link>
            <div className="siswa-brand-divider" />
            <div className="siswa-brand-meta">
              <img src={ASSETS.logos.official} alt="Logo SMK Mapan" className="siswa-logo-img" />
              <div>
                <span className="siswa-system-name">LMS MAPAN 4.0</span>
                <span className="siswa-school-name">{SCHOOL_INFO.shortName || 'SMK Muhammadiyah 8 Medan'}</span>
              </div>
            </div>
          </div>

          <div className="siswa-nav-user-actions">
            <div className="siswa-user-pill">
              <div className="siswa-avatar">
                {studentProfile.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="siswa-meta-texts">
                <span className="siswa-meta-name">{studentProfile.name}</span>
                <span className="siswa-meta-class">{studentProfile.classGrade}</span>
              </div>
            </div>

            <button 
              onClick={handleLogout} 
              className="btn-siswa-logout"
              title="Keluar dari akun LMS"
            >
              <LogOut size={16} />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Dashboard Container */}
      <main className="siswa-main-container">
        {notification && (
          <div className="siswa-toast-notice">
            <CheckCircle2 size={18} />
            <span>{notification}</span>
          </div>
        )}

        {/* Hero Welcome Card */}
        <section className="siswa-hero-banner">
          <div className="siswa-hero-text">
            <div className="siswa-live-tag">
              <span className="pulse-dot" />
              <span>PORTAL SISWA AKTIF &bull; SEMESTER GENAP 2026</span>
            </div>
            <h1 className="siswa-hero-title">
              Assalamu'alaikum, <span className="text-orange">{studentProfile.name}</span>
            </h1>
            <p className="siswa-hero-desc">
              Selamat datang di ruang pembelajaran vokasi terpadu. Pantau kehadiran kelas, 
              unduh materi praktikum lab, kumpulkan tugas kejuruan, dan cek capaian kompetensi Anda.
            </p>
          </div>

          <div className="siswa-hero-badge">
            <GraduationCap size={28} className="text-orange" />
            <div>
              <span className="badge-title">{studentProfile.major}</span>
              <span className="badge-nisn">NISN: {studentProfile.nisn}</span>
            </div>
          </div>
        </section>

        {/* Quick KPI Stats Row */}
        <div className="siswa-kpi-grid">
          <div className="kpi-card">
            <div className="kpi-icon-box bg-emerald">
              <UserCheck size={22} />
            </div>
            <div className="kpi-info">
              <span className="kpi-lbl">Presensi Kehadiran</span>
              <strong className="kpi-val">{studentProfile.attendanceRate}</strong>
              <span className="kpi-sub text-emerald">Tepat Waktu & Rajin</span>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-icon-box bg-blue">
              <BookOpen size={22} />
            </div>
            <div className="kpi-info">
              <span className="kpi-lbl">Modul Kejuruan</span>
              <strong className="kpi-val">{studentProfile.completedModules}</strong>
              <span className="kpi-sub text-blue">100% Selesai Dipelajari</span>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-icon-box bg-orange">
              <Award size={22} />
            </div>
            <div className="kpi-info">
              <span className="kpi-lbl">Indeks Prestasi (IPK)</span>
              <strong className="kpi-val">{studentProfile.academicGpa}</strong>
              <span className="kpi-sub text-orange">Predikat Sangat Memuaskan</span>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-icon-box bg-purple">
              <ShieldCheck size={22} />
            </div>
            <div className="kpi-info">
              <span className="kpi-lbl">Instruktur Pembimbing</span>
              <strong className="kpi-val">{studentProfile.advisor}</strong>
              <span className="kpi-sub text-purple">Sertifikasi Cisco & BNSP</span>
            </div>
          </div>
        </div>

        {/* Main Content Card with Navigation Tabs */}
        <div className="siswa-content-card">
          {/* Navigation Tabs Bar */}
          <div className="siswa-nav-tabs">
            <button 
              className={`siswa-tab-btn ${activeTab === 'jadwal' ? 'active' : ''}`}
              onClick={() => setActiveTab('jadwal')}
            >
              <Clock size={17} />
              <span>Jadwal & Presensi</span>
            </button>

            <button 
              className={`siswa-tab-btn ${activeTab === 'tugas' ? 'active' : ''}`}
              onClick={() => setActiveTab('tugas')}
            >
              <FileCheck2 size={17} />
              <span>Tugas & LKS Praktikum</span>
            </button>

            <button 
              className={`siswa-tab-btn ${activeTab === 'nilai' ? 'active' : ''}`}
              onClick={() => setActiveTab('nilai')}
            >
              <Award size={17} />
              <span>Transkrip Nilai & Raport</span>
            </button>

            <button 
              className={`siswa-tab-btn ${activeTab === 'materi' ? 'active' : ''}`}
              onClick={() => setActiveTab('materi')}
            >
              <BookOpen size={17} />
              <span>E-Library & Modul Lab</span>
            </button>
          </div>

          {/* TAB 1: Jadwal & Presensi */}
          {activeTab === 'jadwal' && (
            <div className="siswa-tab-pane">
              <div className="attendance-action-banner">
                <div className="att-banner-left">
                  <div className="att-badge-calendar">
                    <Calendar size={20} />
                    <span>HARI INI</span>
                  </div>
                  <div>
                    <h3 className="att-banner-title">Presensi Kehadiran Belajar Terpadu</h3>
                    <p className="att-banner-sub">
                      Sesi Praktikum Lab Jaringan & Cloud Computing (07:30 - 12:00 WIB)
                    </p>
                  </div>
                </div>

                <div className="att-banner-right">
                  {attendanceChecked ? (
                    <div className="attendance-verified-pill">
                      <CheckCircle2 size={18} />
                      <span>Hadir Terverifikasi (07.45 WIB)</span>
                    </div>
                  ) : (
                    <button 
                      onClick={handleConfirmAttendance}
                      className="btn-confirm-attendance"
                    >
                      <UserCheck size={18} />
                      <span>Konfirmasi Presensi Mandiri</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="schedule-timeline-block">
                <div className="section-title-strip">
                  <h4 className="strip-title">Jadwal Sesi Pembelajaran & Praktikum</h4>
                  <span className="strip-date">Senin &bull; Laboratorium Cisco & Cloud 201</span>
                </div>

                <div className="timeline-cards-list">
                  {LMS_DAILY_SCHEDULE.map((item, idx) => (
                    <div key={idx} className="timeline-item-card">
                      <div className="timeline-time-col">
                        <span className="time-badge">{item.time}</span>
                        <span className="status-pill-badge">{item.status}</span>
                      </div>
                      <div className="timeline-content-col">
                        <div className="item-major-badge" style={{ borderColor: item.color, color: item.color }}>
                          {item.major}
                        </div>
                        <h4 className="item-subject">{item.subject}</h4>
                        <div className="item-meta-row">
                          <span className="meta-teacher">Instruktur: <strong>{item.teacher}</strong></span>
                          <span className="meta-divider">&bull;</span>
                          <span className="meta-room">Ruang: <strong>{item.room}</strong></span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Tugas & LKS */}
          {activeTab === 'tugas' && (
            <div className="siswa-tab-pane">
              <div className="tasks-layout-grid">
                <div className="tasks-list-panel">
                  <div className="section-title-strip">
                    <h4 className="strip-title">Daftar Lembar Kerja Siswa (LKS)</h4>
                    <span className="strip-date">{tasksList.length} Tugas Aktif</span>
                  </div>

                  <div className="tasks-cards-wrapper">
                    {tasksList.map((t) => (
                      <div key={t.id} className="task-row-card">
                        <div className="task-row-top">
                          <span className="task-subject-tag">{t.subject}</span>
                          <span className={`task-status-pill ${t.status === 'Selesai' ? 'pill-done' : 'pill-active'}`}>
                            {t.status}
                          </span>
                        </div>
                        <h4 className="task-title-text">{t.title}</h4>
                        <div className="task-row-bottom">
                          <span className="task-due-info">Batas: <strong>{t.dueDate}</strong></span>
                          <span className="task-grade-info">Nilai: <strong>{t.grade}</strong></span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="tasks-upload-panel">
                  <div className="section-title-strip">
                    <h4 className="strip-title">Unggah Berkas Laporan Praktikum</h4>
                  </div>

                  <div className="dropzone-styled-box">
                    <UploadCloud size={48} className="dropzone-icon" />
                    <h4 className="dropzone-title">Tarik & Lepas File ke Sini</h4>
                    <p className="dropzone-desc">
                      Mendukung berkas praktikum: .pkt (Cisco Packet Tracer), .pdf, .docx, .zip (Maks. 25 MB)
                    </p>

                    {uploadedFile ? (
                      <div className="uploaded-file-tag">
                        <CheckCircle2 size={18} className="text-emerald" />
                        <span className="filename">{uploadedFile}</span>
                      </div>
                    ) : (
                      <button 
                        onClick={() => setUploadedFile('Laporan_Praktikum_OSPF_RianPratama_XII_TKJ.pkt')}
                        className="btn-browse-file"
                      >
                        Pilih File Dari Komputer
                      </button>
                    )}

                    {uploadedFile && (
                      <button 
                        onClick={handleSendTask}
                        className="btn-submit-task"
                      >
                        Kirim Tugas Sekarang
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Transkrip Nilai */}
          {activeTab === 'nilai' && (
            <div className="siswa-tab-pane">
              <div className="transcript-header-banner">
                <div className="banner-left">
                  <span className="banner-lbl">Capaian Indeks Prestasi Kumulatif (IPK)</span>
                  <strong className="banner-val">{studentProfile.academicGpa}</strong>
                </div>
                <div className="banner-right">
                  <div className="bnsp-readiness-pill">
                    <Award size={18} />
                    <span>Rekomendasi: Lulus Uji Kompetensi BNSP</span>
                  </div>
                  <button onClick={handleDownloadTranscript} className="btn-print-transcript">
                    <Download size={16} />
                    <span>Cetak Transkrip</span>
                  </button>
                </div>
              </div>

              <div className="table-responsive-wrapper">
                <table className="siswa-grades-table">
                  <thead>
                    <tr>
                      <th>Mata Pelajaran / Unit Kompetensi</th>
                      <th>Instruktur</th>
                      <th>Teori</th>
                      <th>Praktik Lab</th>
                      <th>Nilai Akhir</th>
                      <th>Status Kompetensi</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><strong>Administrasi Infrastruktur Jaringan</strong></td>
                      <td>Rahmat Hidayat, S.Kom</td>
                      <td>94</td>
                      <td>98</td>
                      <td><strong className="text-emerald">96.0</strong></td>
                      <td><span className="grade-badge-pass">Sangat Kompeten</span></td>
                    </tr>
                    <tr>
                      <td><strong>Teknologi Jaringan Berbasis Luas (WAN)</strong></td>
                      <td>Rahmat Hidayat, S.Kom</td>
                      <td>90</td>
                      <td>94</td>
                      <td><strong className="text-emerald">92.0</strong></td>
                      <td><span className="grade-badge-pass">Sangat Kompeten</span></td>
                    </tr>
                    <tr>
                      <td><strong>Bahasa Inggris Kejuruan Komputer</strong></td>
                      <td>Agung Didik Sinugroho, S.Pd</td>
                      <td>92</td>
                      <td>95</td>
                      <td><strong className="text-emerald">93.5</strong></td>
                      <td><span className="grade-badge-pass">Sangat Kompeten</span></td>
                    </tr>
                    <tr>
                      <td><strong>Pendidikan Karakter & Kemuhammadiyahan</strong></td>
                      <td>Ustadz Drs. H. Ahmad Dahlan</td>
                      <td>95</td>
                      <td>96</td>
                      <td><strong className="text-emerald">95.5</strong></td>
                      <td><span className="grade-badge-pass">Sangat Baik</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: E-Library & Modul */}
          {activeTab === 'materi' && (
            <div className="siswa-tab-pane">
              <div className="section-title-strip">
                <h4 className="strip-title">Repositori Modul & Buku Pegangan Praktikum</h4>
                <span className="strip-date">{libraryMaterials.length} Modul Tersedia</span>
              </div>

              <div className="library-cards-grid">
                {libraryMaterials.map((mat) => (
                  <div key={mat.id} className="lib-material-card">
                    <div className="mat-icon-wrapper">
                      <BookOpen size={26} />
                    </div>
                    <div className="mat-body">
                      <span className="mat-category-tag">{mat.category}</span>
                      <h4 className="mat-title-heading">{mat.title}</h4>
                      <span className="mat-meta-specs">{mat.pages} &bull; {mat.size}</span>
                    </div>
                    <button 
                      onClick={() => handleDownloadMat(mat.title)}
                      className="btn-download-modul"
                      title="Unduh berkas PDF"
                    >
                      <Download size={15} />
                      <span>Unduh Modul</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
