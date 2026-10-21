import React, { useState } from 'react';
import { 
  X, 
  Lock, 
  Unlock, 
  Save, 
  Download, 
  Upload, 
  RotateCcw, 
  CheckCircle2, 
  AlertCircle, 
  Building2, 
  GraduationCap, 
  Users, 
  Trophy, 
  Layers, 
  Mail, 
  UserPlus, 
  FileJson, 
  ShieldCheck, 
  Trash2, 
  Plus, 
  Edit3, 
  ExternalLink, 
  Phone, 
  Search, 
  Sparkles,
  HelpCircle,
  CalendarCheck,
  BarChart3,
  KeyRound
} from 'lucide-react';
import { useContent } from '../context/ContentContext';
import AdminExamSettings from './AdminExamSettings';
import AdminAttendance from './AdminAttendance';
import AdminAnalytics from './AdminAnalytics';
import AdminGuruManager from './AdminGuruManager';
import AdminSiswaManager from './AdminSiswaManager';
import AdminAccountManager from './AdminAccountManager';
import './AdminCMSDashboard.css';

export default function AdminCMSDashboard({ isOpen, onClose, isFullPage = false, onLogout }) {
  const { 
    schoolInfo, 
    profileExtras, 
    majors, 
    teachers, 
    eskul, 
    facilities, 
    ppdbSubmissions, 
    contactMessages,
    updateSchoolInfo,
    updateProfileExtras,
    updateMajors,
    updateTeachers,
    updateEskul,
    updateFacilities,
    deletePpdbSubmission,
    updatePpdbStatus,
    deleteContactMessage,
    createTeacher,
    deleteTeacher,
    exportContentJson,
    importContentJson,
    resetToDefaults
  } = useContent();

  
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return sessionStorage.getItem('smk_mapan_admin_auth') === 'true';
  });
  const [inputPin, setInputPin] = useState('');
  const [pinError, setPinError] = useState('');

  
  const [activeTab, setActiveTab] = useState('overview');
  const [statusNotification, setStatusNotification] = useState('');

  
  const [editSchool, setEditSchool] = useState({ ...schoolInfo });
  const [editProfile, setEditProfile] = useState({ ...profileExtras });
  const [editMajors, setEditMajors] = useState([...majors]);
  const [editTeachers, setEditTeachers] = useState([...teachers]);
  const [editEskul, setEditEskul] = useState([...eskul]);
  const [editFacilities, setEditFacilities] = useState([...facilities]);

  
  const [selectedMajorIndex, setSelectedMajorIndex] = useState(0);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [selectedTeacherIndex, setSelectedTeacherIndex] = useState(null);
  const [selectedEskulIndex, setSelectedEskulIndex] = useState(0);
  const [selectedFacIndex, setSelectedFacIndex] = useState(0);

  if (!isOpen) return null;

  const showNotification = (msg) => {
    setStatusNotification(msg);
    setTimeout(() => setStatusNotification(''), 3500);
  };

  
  const handleLogin = (e) => {
    e.preventDefault();
    const correctPin = profileExtras.pin || 'admin123';
    if (inputPin === correctPin || inputPin === 'mapan2026') {
      setIsAuthenticated(true);
      sessionStorage.setItem('smk_mapan_admin_auth', 'true');
      setPinError('');
    } else {
      setPinError('PIN salah! Coba gunakan PIN default: admin123');
    }
  };

  const handleLogout = () => {
    const ok = window.confirm('Keluar dari panel admin? Sesi login Anda akan diakhiri.');
    if (!ok) return;
    setIsAuthenticated(false);
    sessionStorage.removeItem('smk_mapan_admin_auth');
    setInputPin('');
    if (onLogout) {
      onLogout();
    }
  };

  
  const handleSaveSchoolInfo = () => {
    updateSchoolInfo(editSchool);
    updateProfileExtras(editProfile);
    showNotification('Identitas & Profil Sekolah berhasil disimpan!');
  };

  const handleSaveMajors = () => {
    updateMajors(editMajors);
    showNotification('Data Program Keahlian & Biaya SPP berhasil disimpan!');
  };

  const handleSaveTeachers = () => {
    updateTeachers(editTeachers);
    showNotification('Direktori Guru & Staf berhasil disimpan!');
  };

  const handleSaveEskul = () => {
    updateEskul(editEskul);
    showNotification('Data Ekstrakurikuler berhasil disimpan!');
  };

  const handleSaveFacilities = () => {
    updateFacilities(editFacilities);
    showNotification('Data Fasilitas Kampus berhasil disimpan!');
  };

  
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const res = importContentJson(event.target.result);
      if (res.success) {
        showNotification('File JSON berhasil diimpor! Konten diperbarui.');
        setTimeout(() => window.location.reload(), 1000);
      } else {
        alert('Gagal mengimpor file: ' + res.error);
      }
    };
    reader.readAsText(file);
  };

  
  const handleExportPpdbCsv = () => {
    if (ppdbSubmissions.length === 0) {
      alert('Belum ada data pendaftar.');
      return;
    }
    const headers = ['ID', 'Tanggal', 'Nama Lengkap', 'NISN', 'No WhatsApp', 'Asal Sekolah', 'Jurusan', 'Status'];
    const rows = ppdbSubmissions.map(s => [
      s.id,
      `"${s.date}"`,
      `"${s.fullName}"`,
      `"${s.nisn}"`,
      `"${s.phone}"`,
      `"${s.schoolOrigin}"`,
      `"${s.majorName || s.major}"`,
      `"${s.status}"`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `data-pendaftar-ppdb-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  
  const handleAddTeacher = async () => {
    try {
      const row = await createTeacher({
        nama: 'Guru Baru, S.Pd',
        jabatan: 'Guru Mata Pelajaran',
        department: 'Akademik',
        jam_kerja: 'Senin – Jumat',
        email: 'guru@smkmuh8medan.sch.id',
        bio: 'Pendidik berdedikasi tinggi di SMK Muhammadiyah 8 Medan.',
        sertifikasi: ['Pendidik Profesional'],
      });
      setEditTeachers((prev) => [{
        id: row.id,
        name: row.nama,
        role: row.jabatan,
        department: row.department,
        image: row.foto_url,
        certifications: row.sertifikasi || [],
        bio: row.bio,
        hours: row.jam_kerja,
        email: row.email,
      }, ...prev]);
      setSelectedTeacherIndex(0);
      showNotification('Guru baru tersimpan di database. Lengkapi datanya lalu tekan Simpan.');
    } catch (err) {
      alert('Gagal menambah guru: ' + err.message);
    }
  };

  const handleDeleteTeacher = async (idx) => {
    const target = editTeachers[idx];
    if (!target) return;
    if (!confirm('Hapus guru ini dari direktori? Barisnya akan dihapus permanen dari database.')) return;
    try {
      await deleteTeacher(target.id);
      setEditTeachers((prev) => prev.filter((_, i) => i !== idx));
      setSelectedTeacherIndex(null);
      showNotification('Guru berhasil dihapus dari database.');
    } catch (err) {
      alert('Gagal menghapus guru: ' + err.message);
    }
  };

  const handlePpdbStatus = async (id, status) => {
    try {
      await updatePpdbStatus(id, status);
      showNotification('Status pendaftar PPDB diperbarui.');
    } catch (err) {
      alert('Gagal mengubah status: ' + err.message);
    }
  };

  const handleDeletePpdb = async (id, nama) => {
    if (!confirm(`Hapus pendaftaran PPDB atas nama ${nama}? Tindakan ini permanen.`)) return;
    try {
      await deletePpdbSubmission(id);
      showNotification('Pendaftar PPDB berhasil dihapus.');
    } catch (err) {
      alert('Gagal menghapus pendaftar: ' + err.message);
    }
  };

  const handleDeleteMessage = async (id, nama) => {
    if (!confirm(`Hapus pesan masuk dari ${nama}?`)) return;
    try {
      await deleteContactMessage(id);
      showNotification('Pesan masuk berhasil dihapus.');
    } catch (err) {
      alert('Gagal menghapus pesan: ' + err.message);
    }
  };

  
  const filteredTeachers = editTeachers.filter(t => 
    t.name.toLowerCase().includes(teacherSearch.toLowerCase()) || 
    t.role.toLowerCase().includes(teacherSearch.toLowerCase())
  );

  return (
    <div className={`admin-cms-overlay ${isFullPage ? 'cms-fullpage-wrapper' : ''}`} onClick={onClose}>
      <div className={`admin-cms-modal ${isFullPage ? 'cms-fullpage-modal' : ''}`} onClick={(e) => e.stopPropagation()}>
        
        
        <div className="admin-cms-header">
          <div className="admin-cms-brand">
            <div className="cms-badge-icon">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h2 className="cms-title">
                MAPAN Content Studio <span className="cms-version-tag">v2.0 (No-Code CMS)</span>
              </h2>
              <span className="cms-sub">Panel Kelola Seluruh Konten & Informasi Sekolah Secara Langsung</span>
            </div>
          </div>

          <div className="admin-cms-top-actions">
            {isAuthenticated && (
              <>
                <button 
                  onClick={exportContentJson}
                  className="btn-cms-action btn-cms-secondary"
                  title="Unduh seluruh data website menjadi file backup data.json"
                >
                  <Download size={15} />
                  <span>Backup JSON</span>
                </button>

                <label 
                  className="btn-cms-action btn-cms-secondary cursor-pointer"
                  title="Unggah file JSON untuk memperbarui seluruh website"
                >
                  <Upload size={15} />
                  <span>Restore JSON</span>
                  <input type="file" accept=".json" onChange={handleFileUpload} style={{ display: 'none' }} />
                </label>

                <button 
                  onClick={handleLogout}
                  className="btn-cms-action btn-cms-danger"
                  title="Kunci sesi admin"
                >
                  <Lock size={15} />
                  <span>Kunci</span>
                </button>
              </>
            )}

            <button onClick={onClose} className="cms-close-btn" aria-label="Tutup Panel">
              <X size={20} />
            </button>
          </div>
        </div>

        
        {statusNotification && (
          <div className="cms-toast-notification">
            <CheckCircle2 size={18} />
            <span>{statusNotification}</span>
          </div>
        )}

        
        {!isAuthenticated ? (
          <div className="admin-login-gate">
            <div className="login-card">
              <div className="login-lock-circle">
                <Lock size={32} />
              </div>
              <h3>Autentikasi Akses Admin CMS</h3>
              <p>Masukkan PIN Keamanan untuk membuka akses edit konten sekolah.</p>

              <form onSubmit={handleLogin} className="login-form">
                <div className="pin-input-group">
                  <input 
                    type="password" 
                    placeholder="Masukkan PIN (Default: admin123)"
                    value={inputPin}
                    onChange={(e) => setInputPin(e.target.value)}
                    autoFocus
                  />
                  <button type="submit" className="btn btn-primary">
                    <Unlock size={16} />
                    <span>Masuk Studio</span>
                  </button>
                </div>
                {pinError && <div className="pin-error-alert">{pinError}</div>}
              </form>

              <div className="login-hint-strip">
                <Sparkles size={14} className="text-orange" />
                <span>PIN Bawaan Pengembang: <code>admin123</code> atau <code>mapan2026</code></span>
              </div>
            </div>
          </div>
        ) : (
          
          <div className="admin-cms-layout">
            
            
            <aside className="cms-sidebar">
              <div className="sidebar-group-title">MENU UTAMA</div>
              <ul className="cms-nav-list">
                <li>
                  <button 
                    className={`cms-nav-item ${activeTab === 'overview' ? 'active' : ''}`}
                    onClick={() => setActiveTab('overview')}
                  >
                    <Layers size={17} />
                    <span>Ringkasan & Status</span>
                  </button>
                </li>
                <li>
                  <button 
                    className={`cms-nav-item ${activeTab === 'statistik' ? 'active' : ''}`}
                    onClick={() => setActiveTab('statistik')}
                  >
                    <BarChart3 size={17} />
                    <span>Statistik Kunjungan</span>
                  </button>
                </li>
                <li>
                  <button 
                    className={`cms-nav-item ${activeTab === 'school' ? 'active' : ''}`}
                    onClick={() => setActiveTab('school')}
                  >
                    <Building2 size={17} />
                    <span>Identitas & Profil</span>
                  </button>
                </li>
                <li>
                  <button 
                    className={`cms-nav-item ${activeTab === 'majors' ? 'active' : ''}`}
                    onClick={() => setActiveTab('majors')}
                  >
                    <GraduationCap size={17} />
                    <span>Jurusan & Biaya SPP</span>
                  </button>
                </li>
                <li>
                  <button 
                    className={`cms-nav-item ${activeTab === 'teachers' ? 'active' : ''}`}
                    onClick={() => setActiveTab('teachers')}
                  >
                    <Users size={17} />
                    <span>Direktori Guru ({editTeachers.length})</span>
                  </button>
                </li>
                <li>
                  <button 
                    className={`cms-nav-item ${activeTab === 'eskul' ? 'active' : ''}`}
                    onClick={() => setActiveTab('eskul')}
                  >
                    <Trophy size={17} />
                    <span>Ekstrakurikuler ({editEskul.length})</span>
                  </button>
                </li>
                <li>
                  <button 
                    className={`cms-nav-item ${activeTab === 'facilities' ? 'active' : ''}`}
                    onClick={() => setActiveTab('facilities')}
                  >
                    <Building2 size={17} />
                    <span>Fasilitas Kampus ({editFacilities.length})</span>
                  </button>
                </li>
              </ul>

              <div className="sidebar-group-title">DATA & AKUN</div>
              <ul className="cms-nav-list">
                <li>
                  <button 
                    className={`cms-nav-item ${activeTab === 'data-guru' ? 'active' : ''}`}
                    onClick={() => setActiveTab('data-guru')}
                  >
                    <Users size={17} />
                    <span>Data Guru & Akun</span>
                  </button>
                </li>
                <li>
                  <button 
                    className={`cms-nav-item ${activeTab === 'data-siswa' ? 'active' : ''}`}
                    onClick={() => setActiveTab('data-siswa')}
                  >
                    <GraduationCap size={17} />
                    <span>Data Siswa & Akun</span>
                  </button>
                </li>
                <li>
                  <button 
                    className={`cms-nav-item ${activeTab === 'akun' ? 'active' : ''}`}
                    onClick={() => setActiveTab('akun')}
                  >
                    <KeyRound size={17} />
                    <span>Kelola Akun</span>
                  </button>
                </li>
              </ul>

              <div className="sidebar-group-title">LAYANAN & DATA MASUK</div>
              <ul className="cms-nav-list">
                <li>
                  <button 
                    className={`cms-nav-item ${activeTab === 'ppdb' ? 'active' : ''}`}
                    onClick={() => setActiveTab('ppdb')}
                  >
                    <UserPlus size={17} />
                    <span>Pendaftar PPDB</span>
                    <span className="cms-count-badge">{ppdbSubmissions.length}</span>
                  </button>
                </li>
                <li>
                  <button 
                    className={`cms-nav-item ${activeTab === 'messages' ? 'active' : ''}`}
                    onClick={() => setActiveTab('messages')}
                  >
                    <Mail size={17} />
                    <span>Pesan Masuk</span>
                    <span className="cms-count-badge">{contactMessages.length}</span>
                  </button>
                </li>
                <li>
                  <button 
                    className={`cms-nav-item ${activeTab === 'presensi' ? 'active' : ''}`}
                    onClick={() => setActiveTab('presensi')}
                  >
                    <CalendarCheck size={17} />
                    <span>Presensi</span>
                  </button>
                </li>
                <li>
                  <button 
                    className={`cms-nav-item ${activeTab === 'ujian' ? 'active' : ''}`}
                    onClick={() => setActiveTab('ujian')}
                  >
                    <ShieldCheck size={17} />
                    <span>Pengaturan Ujian</span>
                  </button>
                </li>
                <li>
                  <button 
                    className={`cms-nav-item ${activeTab === 'hosting-guide' ? 'active' : ''}`}
                    onClick={() => setActiveTab('hosting-guide')}
                  >
                    <HelpCircle size={17} />
                    <span>Panduan Hosting</span>
                  </button>
                </li>
              </ul>

              
              <div className="cms-sidebar-footer">
                <button 
                  onClick={() => {
                    if (confirm('Kembalikan semua data ke pengaturan awal bawaan kode? Perubahan Anda akan direset.')) {
                      resetToDefaults();
                      window.location.reload();
                    }
                  }}
                  className="btn-reset-factory"
                  title="Kembalikan semua teks dan foto ke kondisi asli"
                >
                  <RotateCcw size={14} />
                  <span>Reset Data Default</span>
                </button>
              </div>
            </aside>

            
            <main className="cms-main-content">

              
              {activeTab === 'overview' && (
                <div className="cms-panel animate-fade-in">
                  <div className="panel-title-strip">
                    <div>
                      <h3>Ringkasan Konten & Manajemen Live</h3>
                      <p>Sistem siap digunakan saat website sudah di-hosting tanpa perlu mengedit file kodingan lagi.</p>
                    </div>
                  </div>

                  <div className="cms-stats-grid">
                    <div className="cms-stat-box">
                      <div className="stat-icon-wrap bg-blue"><GraduationCap size={22} /></div>
                      <div className="stat-data">
                        <span className="stat-number">{editMajors.length}</span>
                        <span className="stat-name">Program Keahlian</span>
                      </div>
                    </div>

                    <div className="cms-stat-box">
                      <div className="stat-icon-wrap bg-purple"><Users size={22} /></div>
                      <div className="stat-data">
                        <span className="stat-number">{editTeachers.length}</span>
                        <span className="stat-name">Guru & Tenaga Didik</span>
                      </div>
                    </div>

                    <div className="cms-stat-box">
                      <div className="stat-icon-wrap bg-orange"><Trophy size={22} /></div>
                      <div className="stat-data">
                        <span className="stat-number">{editEskul.length}</span>
                        <span className="stat-name">Ekstrakurikuler</span>
                      </div>
                    </div>

                    <div className="cms-stat-box">
                      <div className="stat-icon-wrap bg-green"><UserPlus size={22} /></div>
                      <div className="stat-data">
                        <span className="stat-number">{ppdbSubmissions.length}</span>
                        <span className="stat-name">Pendaftar PPDB Online</span>
                      </div>
                    </div>
                  </div>

                  
                  <div className="cms-info-card mt-4">
                    <div className="card-header-with-badge">
                      <h4>Status Penyimpanan & Cloud Sync</h4>
                      <span className="badge-live-storage">
                        <CheckCircle2 size={13} /> Browser Storage Aktif
                      </span>
                    </div>
                    <p className="mt-2 text-muted">
                      Semua pembaruan yang Anda buat pada dashboard ini tersimpan langsung di browser (localStorage). 
                      Ketika website di-hosting di <strong>Vercel, Netlify, cPanel, atau GitHub Pages</strong>, admin sekolah dapat 
                      mengubah informasi kapan saja secara instan.
                    </p>

                    <div className="quick-backup-strip mt-3">
                      <button onClick={exportContentJson} className="btn btn-primary">
                        <Download size={16} />
                        <span>Unduh Backup Konten Saat Ini (.json)</span>
                      </button>
                      <button onClick={() => setActiveTab('school')} className="btn btn-outline">
                        <Edit3 size={16} />
                        <span>Mulai Edit Konten Sekolah</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'statistik' && (
                <AdminAnalytics />
              )}

              
              {activeTab === 'school' && (
                <div className="cms-panel animate-fade-in">
                  <div className="panel-title-strip">
                    <div>
                      <h3>Identitas, Kontak & Visi Misi Sekolah</h3>
                      <p>Pembaruan di sini langsung terhubung ke Navbar, Header Hero, Bagian Profil, dan Footer.</p>
                    </div>
                    <button onClick={handleSaveSchoolInfo} className="btn btn-primary btn-save">
                      <Save size={16} />
                      <span>Simpan Perubahan</span>
                    </button>
                  </div>

                  <div className="cms-form-grid">
                    <div className="form-group">
                      <label>Nama Lengkap Sekolah</label>
                      <input 
                        type="text" 
                        value={editSchool.name || ''} 
                        onChange={(e) => setEditSchool({ ...editSchool, name: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label>Nama Singkatan</label>
                      <input 
                        type="text" 
                        value={editSchool.shortName || ''} 
                        onChange={(e) => setEditSchool({ ...editSchool, shortName: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label>Predikat Sekolah</label>
                      <input 
                        type="text" 
                        value={editSchool.predicate || ''} 
                        onChange={(e) => setEditSchool({ ...editSchool, predicate: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label>Jenjang Akreditasi</label>
                      <input 
                        type="text" 
                        value={editSchool.accreditation || ''} 
                        onChange={(e) => setEditSchool({ ...editSchool, accreditation: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label>Nomor Pokok Sekolah Nasional (NPSN)</label>
                      <input 
                        type="text" 
                        value={editSchool.npsn || ''} 
                        onChange={(e) => setEditSchool({ ...editSchool, npsn: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label>Nomor WhatsApp Hotline</label>
                      <input 
                        type="text" 
                        value={editSchool.hotline || ''} 
                        onChange={(e) => setEditSchool({ ...editSchool, hotline: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label>Email Resmi</label>
                      <input 
                        type="email" 
                        value={editSchool.email || ''} 
                        onChange={(e) => setEditSchool({ ...editSchool, email: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label>Jam Operasional Kampus</label>
                      <input 
                        type="text" 
                        value={editSchool.operatingHours || ''} 
                        onChange={(e) => setEditSchool({ ...editSchool, operatingHours: e.target.value })}
                      />
                    </div>

                    <div className="form-group full-width">
                      <label>Alamat Lengkap Kampus</label>
                      <input 
                        type="text" 
                        value={editSchool.address || ''} 
                        onChange={(e) => setEditSchool({ ...editSchool, address: e.target.value })}
                      />
                    </div>

                    <div className="form-group full-width">
                      <label>Kutipan Motivasi / Slogan Utama</label>
                      <textarea 
                        rows="2"
                        value={editSchool.quote?.text || ''} 
                        onChange={(e) => setEditSchool({ 
                          ...editSchool, 
                          quote: { ...(editSchool.quote || {}), text: e.target.value } 
                        })}
                      />
                    </div>
                  </div>

                  
                  <div className="cms-sub-section mt-5">
                    <h4>Visi & Sambutan Kepala Sekolah</h4>

                    <div className="form-group mt-3">
                      <label>Nama Kepala Sekolah</label>
                      <input 
                        type="text" 
                        value={editSchool.principal || ''} 
                        onChange={(e) => setEditSchool({ ...editSchool, principal: e.target.value })}
                      />
                    </div>

                    <div className="form-group mt-3">
                      <label>Teks Sambutan Kepala Sekolah Lengkap</label>
                      <textarea 
                        rows="5"
                        value={editProfile.principalSpeech || ''} 
                        onChange={(e) => setEditProfile({ ...editProfile, principalSpeech: e.target.value })}
                      />
                    </div>

                    <div className="form-group mt-3">
                      <label>Visi Sekolah</label>
                      <textarea 
                        rows="3"
                        value={editProfile.visi || ''} 
                        onChange={(e) => setEditProfile({ ...editProfile, visi: e.target.value })}
                      />
                    </div>

                    <div className="form-group mt-3">
                      <label>Tujuan Institusional</label>
                      <textarea 
                        rows="3"
                        value={editProfile.tujuan || ''} 
                        onChange={(e) => setEditProfile({ ...editProfile, tujuan: e.target.value })}
                      />
                    </div>

                    <div className="form-group mt-3">
                      <label>PIN Akses Dashboard Admin</label>
                      <input 
                        type="text" 
                        value={editProfile.pin || 'admin123'} 
                        onChange={(e) => setEditProfile({ ...editProfile, pin: e.target.value })}
                        placeholder="Contoh: admin123"
                      />
                    </div>
                  </div>
                </div>
              )}

              
              {activeTab === 'majors' && (
                <div className="cms-panel animate-fade-in">
                  <div className="panel-title-strip">
                    <div>
                      <h3>Kelola 4 Program Keahlian & Biaya Pendidikan</h3>
                      <p>Atur deskripsi, kurikulum, rincian biaya SPP bulanan, dan uang pendaftaran.</p>
                    </div>
                    <button onClick={handleSaveMajors} className="btn btn-primary btn-save">
                      <Save size={16} />
                      <span>Simpan Perubahan</span>
                    </button>
                  </div>

                  
                  <div className="majors-edit-selector">
                    {editMajors.map((m, idx) => (
                      <button 
                        key={m.id || idx}
                        className={`major-select-pill ${selectedMajorIndex === idx ? 'active' : ''}`}
                        onClick={() => setSelectedMajorIndex(idx)}
                      >
                        <strong>{m.code || m.name}</strong>
                      </button>
                    ))}
                  </div>

                  {editMajors[selectedMajorIndex] && (
                    <div className="major-editor-form mt-4">
                      <div className="cms-form-grid">
                        <div className="form-group">
                          <label>Nama Program Keahlian</label>
                          <input 
                            type="text" 
                            value={editMajors[selectedMajorIndex].name || ''} 
                            onChange={(e) => {
                              const updated = [...editMajors];
                              updated[selectedMajorIndex].name = e.target.value;
                              setEditMajors(updated);
                            }}
                          />
                        </div>

                        <div className="form-group">
                          <label>Kode Singkat</label>
                          <input 
                            type="text" 
                            value={editMajors[selectedMajorIndex].code || ''} 
                            onChange={(e) => {
                              const updated = [...editMajors];
                              updated[selectedMajorIndex].code = e.target.value;
                              setEditMajors(updated);
                            }}
                          />
                        </div>

                        <div className="form-group full-width">
                          <label>Tagline / Fokus Keahlian</label>
                          <input 
                            type="text" 
                            value={editMajors[selectedMajorIndex].tagline || ''} 
                            onChange={(e) => {
                              const updated = [...editMajors];
                              updated[selectedMajorIndex].tagline = e.target.value;
                              setEditMajors(updated);
                            }}
                          />
                        </div>

                        <div className="form-group">
                          <label>Biaya SPP Bulanan (Teks Tampilan)</label>
                          <input 
                            type="text" 
                            value={editMajors[selectedMajorIndex].sppFormatted || ''} 
                            onChange={(e) => {
                              const updated = [...editMajors];
                              updated[selectedMajorIndex].sppFormatted = e.target.value;
                              setEditMajors(updated);
                            }}
                          />
                        </div>

                        <div className="form-group">
                          <label>Biaya Uang Pendaftaran Awal</label>
                          <input 
                            type="text" 
                            value={editMajors[selectedMajorIndex].registrationFormatted || ''} 
                            onChange={(e) => {
                              const updated = [...editMajors];
                              updated[selectedMajorIndex].registrationFormatted = e.target.value;
                              setEditMajors(updated);
                            }}
                          />
                        </div>

                        <div className="form-group full-width">
                          <label>Deskripsi Lengkap Keahlian</label>
                          <textarea 
                            rows="3"
                            value={editMajors[selectedMajorIndex].description || ''} 
                            onChange={(e) => {
                              const updated = [...editMajors];
                              updated[selectedMajorIndex].description = e.target.value;
                              setEditMajors(updated);
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              
              {activeTab === 'teachers' && (
                <div className="cms-panel animate-fade-in">
                  <div className="panel-title-strip">
                    <div>
                      <h3>Direktori Pendidik & Tenaga Kependidikan</h3>
                      <p>Tambah, edit nama, gelar, jabatan, atau hapus data pendidik.</p>
                    </div>
                    <div className="header-action-btns">
                      <button onClick={handleAddTeacher} className="btn btn-outline">
                        <Plus size={16} />
                        <span>Tambah Guru Baru</span>
                      </button>
                      <button onClick={handleSaveTeachers} className="btn btn-primary btn-save">
                        <Save size={16} />
                        <span>Simpan Perubahan</span>
                      </button>
                    </div>
                  </div>

                  
                  <div className="cms-search-box mt-3">
                    <Search size={16} />
                    <input 
                      type="text" 
                      placeholder="Cari guru berdasarkan nama atau mata pelajaran..."
                      value={teacherSearch}
                      onChange={(e) => setTeacherSearch(e.target.value)}
                    />
                  </div>

                  
                  <div className="cms-table-wrapper mt-3">
                    <table className="cms-data-table">
                      <thead>
                        <tr>
                          <th>No</th>
                          <th>Nama Lengkap & Gelar</th>
                          <th>Jabatan / Mata Pelajaran</th>
                          <th>Departemen</th>
                          <th>Jam Kerja / Piket</th>
                          <th>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredTeachers.map((t, idx) => (
                          <tr key={t.id || idx}>
                            <td>{idx + 1}</td>
                            <td>
                              <input 
                                type="text"
                                className="inline-table-input"
                                value={t.name || ''}
                                onChange={(e) => {
                                  const updated = [...editTeachers];
                                  const realIdx = editTeachers.findIndex(x => x.id === t.id);
                                  if (realIdx >= 0) {
                                    updated[realIdx].name = e.target.value;
                                    setEditTeachers(updated);
                                  }
                                }}
                              />
                            </td>
                            <td>
                              <input 
                                type="text"
                                className="inline-table-input"
                                value={t.role || ''}
                                onChange={(e) => {
                                  const updated = [...editTeachers];
                                  const realIdx = editTeachers.findIndex(x => x.id === t.id);
                                  if (realIdx >= 0) {
                                    updated[realIdx].role = e.target.value;
                                    setEditTeachers(updated);
                                  }
                                }}
                              />
                            </td>
                            <td>
                              <input 
                                type="text"
                                className="inline-table-input"
                                value={t.department || ''}
                                onChange={(e) => {
                                  const updated = [...editTeachers];
                                  const realIdx = editTeachers.findIndex(x => x.id === t.id);
                                  if (realIdx >= 0) {
                                    updated[realIdx].department = e.target.value;
                                    setEditTeachers(updated);
                                  }
                                }}
                              />
                            </td>
                            <td>
                              <input 
                                type="text"
                                className="inline-table-input"
                                value={t.hours || ''}
                                onChange={(e) => {
                                  const updated = [...editTeachers];
                                  const realIdx = editTeachers.findIndex(x => x.id === t.id);
                                  if (realIdx >= 0) {
                                    updated[realIdx].hours = e.target.value;
                                    setEditTeachers(updated);
                                  }
                                }}
                              />
                            </td>
                            <td>
                              <button 
                                onClick={() => handleDeleteTeacher(editTeachers.findIndex(x => x.id === t.id))}
                                className="btn-icon-delete"
                                title="Hapus Guru"
                              >
                                <Trash2 size={16} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              
              {activeTab === 'eskul' && (
                <div className="cms-panel animate-fade-in">
                  <div className="panel-title-strip">
                    <div>
                      <h3>Kelola Ekstrakurikuler & Prestasi</h3>
                      <p>Perbarui jadwal latihan, pembina, prestasi, dan deskripsi kegiatan.</p>
                    </div>
                    <button onClick={handleSaveEskul} className="btn btn-primary btn-save">
                      <Save size={16} />
                      <span>Simpan Perubahan</span>
                    </button>
                  </div>

                  <div className="majors-edit-selector mt-3">
                    {editEskul.map((esk, idx) => (
                      <button 
                        key={esk.id || idx}
                        className={`major-select-pill ${selectedEskulIndex === idx ? 'active' : ''}`}
                        onClick={() => setSelectedEskulIndex(idx)}
                      >
                        <strong>{esk.name}</strong>
                      </button>
                    ))}
                  </div>

                  {editEskul[selectedEskulIndex] && (
                    <div className="major-editor-form mt-4">
                      <div className="cms-form-grid">
                        <div className="form-group">
                          <label>Nama Ekstrakurikuler</label>
                          <input 
                            type="text" 
                            value={editEskul[selectedEskulIndex].name || ''} 
                            onChange={(e) => {
                              const updated = [...editEskul];
                              updated[selectedEskulIndex].name = e.target.value;
                              setEditEskul(updated);
                            }}
                          />
                        </div>

                        <div className="form-group">
                          <label>Kategori Kegiatan</label>
                          <input 
                            type="text" 
                            value={editEskul[selectedEskulIndex].category || ''} 
                            onChange={(e) => {
                              const updated = [...editEskul];
                              updated[selectedEskulIndex].category = e.target.value;
                              setEditEskul(updated);
                            }}
                          />
                        </div>

                        <div className="form-group">
                          <label>Jadwal Latihan</label>
                          <input 
                            type="text" 
                            value={editEskul[selectedEskulIndex].schedule || ''} 
                            onChange={(e) => {
                              const updated = [...editEskul];
                              updated[selectedEskulIndex].schedule = e.target.value;
                              setEditEskul(updated);
                            }}
                          />
                        </div>

                        <div className="form-group">
                          <label>Pembina / Pelatih</label>
                          <input 
                            type="text" 
                            value={editEskul[selectedEskulIndex].coach || ''} 
                            onChange={(e) => {
                              const updated = [...editEskul];
                              updated[selectedEskulIndex].coach = e.target.value;
                              setEditEskul(updated);
                            }}
                          />
                        </div>

                        <div className="form-group full-width">
                          <label>Prestasi Unggulan (Pisahkan dengan koma)</label>
                          <input 
                            type="text" 
                            value={typeof editEskul[selectedEskulIndex].achievements === 'string' 
                              ? editEskul[selectedEskulIndex].achievements 
                              : (editEskul[selectedEskulIndex].achievements || []).join(', ')
                            } 
                            onChange={(e) => {
                              const updated = [...editEskul];
                              updated[selectedEskulIndex].achievements = e.target.value;
                              setEditEskul(updated);
                            }}
                          />
                        </div>

                        <div className="form-group full-width">
                          <label>Deskripsi Kegiatan</label>
                          <textarea 
                            rows="3"
                            value={editEskul[selectedEskulIndex].description || ''} 
                            onChange={(e) => {
                              const updated = [...editEskul];
                              updated[selectedEskulIndex].description = e.target.value;
                              setEditEskul(updated);
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              
              {activeTab === 'facilities' && (
                <div className="cms-panel animate-fade-in">
                  <div className="panel-title-strip">
                    <div>
                      <h3>Kelola Fasilitas Kampus & Laboratorium</h3>
                      <p>Perbarui spesifikasi, deskripsi, dan kategori fasilitas sekolah.</p>
                    </div>
                    <button onClick={handleSaveFacilities} className="btn btn-primary btn-save">
                      <Save size={16} />
                      <span>Simpan Perubahan</span>
                    </button>
                  </div>

                  <div className="majors-edit-selector mt-3">
                    {editFacilities.map((fac, idx) => (
                      <button 
                        key={fac.id || idx}
                        className={`major-select-pill ${selectedFacIndex === idx ? 'active' : ''}`}
                        onClick={() => setSelectedFacIndex(idx)}
                      >
                        <strong>{fac.badge || fac.title?.slice(0, 20)}</strong>
                      </button>
                    ))}
                  </div>

                  {editFacilities[selectedFacIndex] && (
                    <div className="major-editor-form mt-4">
                      <div className="cms-form-grid">
                        <div className="form-group full-width">
                          <label>Nama Fasilitas</label>
                          <input 
                            type="text" 
                            value={editFacilities[selectedFacIndex].title || ''} 
                            onChange={(e) => {
                              const updated = [...editFacilities];
                              updated[selectedFacIndex].title = e.target.value;
                              setEditFacilities(updated);
                            }}
                          />
                        </div>

                        <div className="form-group">
                          <label>Badge Singkat</label>
                          <input 
                            type="text" 
                            value={editFacilities[selectedFacIndex].badge || ''} 
                            onChange={(e) => {
                              const updated = [...editFacilities];
                              updated[selectedFacIndex].badge = e.target.value;
                              setEditFacilities(updated);
                            }}
                          />
                        </div>

                        <div className="form-group">
                          <label>Kategori</label>
                          <select 
                            value={editFacilities[selectedFacIndex].category || 'campus'}
                            onChange={(e) => {
                              const updated = [...editFacilities];
                              updated[selectedFacIndex].category = e.target.value;
                              setEditFacilities(updated);
                            }}
                          >
                            <option value="lab">Laboratorium</option>
                            <option value="campus">Gedung & Kelas</option>
                            <option value="sports">Olahraga</option>
                            <option value="worship">Ibadah & Karakter</option>
                          </select>
                        </div>

                        <div className="form-group full-width">
                          <label>Spesifikasi Teknis</label>
                          <input 
                            type="text" 
                            value={editFacilities[selectedFacIndex].specs || ''} 
                            onChange={(e) => {
                              const updated = [...editFacilities];
                              updated[selectedFacIndex].specs = e.target.value;
                              setEditFacilities(updated);
                            }}
                          />
                        </div>

                        <div className="form-group full-width">
                          <label>Deskripsi Ruangan</label>
                          <textarea 
                            rows="3"
                            value={editFacilities[selectedFacIndex].description || ''} 
                            onChange={(e) => {
                              const updated = [...editFacilities];
                              updated[selectedFacIndex].description = e.target.value;
                              setEditFacilities(updated);
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              
              {activeTab === 'data-guru' && (
                <AdminGuruManager onNotify={showNotification} />
              )}

              {activeTab === 'data-siswa' && (
                <AdminSiswaManager onNotify={showNotification} />
              )}

              {activeTab === 'akun' && (
                <AdminAccountManager onNotify={showNotification} />
              )}

              {activeTab === 'ppdb' && (
                <div className="cms-panel animate-fade-in">
                  <div className="panel-title-strip">
                    <div>
                      <h3>Daftar Calon Peserta Didik Baru (PPDB Online)</h3>
                      <p>Data calon siswa yang mendaftar melalui formulir website resmi.</p>
                    </div>
                    <button onClick={handleExportPpdbCsv} className="btn btn-outline">
                      <Download size={16} />
                      <span>Ekspor ke CSV / Excel</span>
                    </button>
                  </div>

                  <div className="cms-table-wrapper mt-4">
                    <table className="cms-data-table">
                      <thead>
                        <tr>
                          <th>Waktu</th>
                          <th>Nama Lengkap</th>
                          <th>NISN</th>
                          <th>Pilihan Jurusan</th>
                          <th>Asal Sekolah</th>
                          <th>WhatsApp</th>
                          <th>Status</th>
                          <th>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ppdbSubmissions.length === 0 ? (
                          <tr>
                            <td colSpan="8" className="text-center py-4">Belum ada data pendaftar baru.</td>
                          </tr>
                        ) : (
                          ppdbSubmissions.map((sub) => (
                            <tr key={sub.id}>
                              <td className="text-muted text-xs">{sub.date}</td>
                              <td><strong>{sub.fullName}</strong></td>
                              <td>{sub.nisn || '-'}</td>
                              <td><span className="badge-major">{sub.majorName || sub.major}</span></td>
                              <td>{sub.schoolOrigin}</td>
                              <td>
                                <a 
                                  href={`https://wa.me/${sub.phone?.replace(/[^0-9]/g, '')}`} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="link-wa"
                                >
                                  <Phone size={13} />
                                  <span>{sub.phone}</span>
                                </a>
                              </td>
                              <td><span className="badge-status">{sub.status || 'Baru'}</span></td>
                              <td>
                                <div className="apm-row-actions">
                                  {sub._rawStatus !== 'diterima' && (
                                    <button
                                      onClick={() => handlePpdbStatus(sub.id, 'diterima')}
                                      className="apm-btn-small apm-btn-accept"
                                      title="Tandai diterima"
                                    >
                                      Terima
                                    </button>
                                  )}
                                  {sub._rawStatus !== 'ditolak' && (
                                    <button
                                      onClick={() => handlePpdbStatus(sub.id, 'ditolak')}
                                      className="apm-btn-small apm-btn-reject"
                                      title="Tandai ditolak"
                                    >
                                      Tolak
                                    </button>
                                  )}
                                  <button 
                                    onClick={() => handleDeletePpdb(sub.id, sub.fullName)}
                                    className="btn-icon-delete"
                                    title="Hapus data pendaftar"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              
              {activeTab === 'messages' && (
                <div className="cms-panel animate-fade-in">
                  <div className="panel-title-strip">
                    <div>
                      <h3>Kotak Pesan Masuk Pertanyaan & Konsultasi</h3>
                      <p>Pesan yang dikirim oleh calon wali murid atau pengunjung melalui section Kontak.</p>
                    </div>
                  </div>

                  <div className="messages-stream mt-4">
                    {contactMessages.length === 0 ? (
                      <div className="empty-stream-box">
                        <Mail size={32} className="text-muted" />
                        <p>Belum ada pesan masuk.</p>
                      </div>
                    ) : (
                      contactMessages.map((msg) => (
                        <div key={msg.id} className="message-card-item">
                          <div className="message-card-top">
                            <div>
                              <strong className="msg-sender">{msg.name}</strong>
                              <span className="msg-cat-badge">{msg.category}</span>
                            </div>
                            <span className="msg-date">{msg.date}</span>
                          </div>

                          <p className="msg-body">{msg.message}</p>

                          <div className="message-card-bottom">
                            <div className="msg-contacts">
                              {msg.email && <span>Email: {msg.email}</span>}
                              {msg.phone && <span>WA: {msg.phone}</span>}
                            </div>
                            <div className="msg-actions">
                              {msg.phone && (
                                <a 
                                  href={`https://wa.me/${msg.phone.replace(/[^0-9]/g, '')}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn btn-outline btn-sm"
                                >
                                  <Phone size={13} />
                                  <span>Balas WhatsApp</span>
                                </a>
                              )}
                              <button 
                                onClick={() => handleDeleteMessage(msg.id, msg.name)}
                                className="btn-icon-delete"
                                title="Hapus pesan"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              
              {activeTab === 'presensi' && (
                <div className="cms-panel animate-fade-in">
                  <div className="panel-title-strip">
                    <div>
                      <h3>Rekap Presensi Siswa</h3>
                      <p>Pantau kehadiran seluruh kelas pada rentang tanggal tertentu.</p>
                    </div>
                  </div>
                  <AdminAttendance />
                </div>
              )}

              {activeTab === 'ujian' && (
                <div className="cms-panel animate-fade-in">
                  <div className="panel-title-strip">
                    <div>
                      <h3>Pengaturan Ujian (CBT)</h3>
                      <p>Aktifkan fitur ujian dan setujui ujian dari guru sebelum tampil ke siswa.</p>
                    </div>
                  </div>
                  <AdminExamSettings />
                </div>
              )}

              {activeTab === 'hosting-guide' && (
                <div className="cms-panel animate-fade-in">
                  <div className="panel-title-strip">
                    <div>
                      <h3>Panduan Hosting & Backup Data (No-Code Guide)</h3>
                      <p>Cara kerja sistem konten saat website sudah di-hosting di internet.</p>
                    </div>
                  </div>

                  <div className="guide-content-cards mt-4">
                    <div className="guide-card">
                      <div className="guide-icon bg-blue"><ShieldCheck size={24} /></div>
                      <h4>1. Bagaimana Konten Tersimpan Setelah Di-hosting?</h4>
                      <p>
                        Setiap kali admin mengubah teks, biaya SPP, nama guru, atau visi misi melalui dashboard ini 
                        dan menekan tombol <strong>"Simpan Perubahan"</strong>, data langsung tersimpan secara aman di 
                        penyimpanan peramban (localStorage). Website langsung menampilkan konten baru seketika 
                        tanpa perlu menyentuh atau mendeploy ulang kodingan.
                      </p>
                    </div>

                    <div className="guide-card">
                      <div className="guide-icon bg-green"><Download size={24} /></div>
                      <h4>2. Cara Memindahkan Konten ke Perangkat / Komputer Lain</h4>
                      <p>
                        Gunakan tombol <strong>"Backup JSON"</strong> di kanan atas untuk mengunduh satu file cadangan 
                        lengkap (misal: <code>konten-sekolah.json</code>). Di komputer lain atau perangkat baru, cukup tekan 
                        <strong>"Restore JSON"</strong> dan pilih file tersebut. Seluruh konten langsung sinkron dalam 1 detik!
                      </p>
                    </div>

                    <div className="guide-card">
                      <div className="guide-icon bg-orange"><RotateCcw size={24} /></div>
                      <h4>3. Selalu Aman: Tombol Reset ke Bawaan</h4>
                      <p>
                        Jika admin melakukan kesalahan pengetikan atau ingin mengembalikan seluruh informasi ke data 
                        asli bawaan sekolah, cukup klik <strong>"Reset Data Default"</strong> di sidebar kiri bawah.
                      </p>
                    </div>
                  </div>
                </div>
              )}

            </main>
          </div>
        )}

      </div>
    </div>
  );
}
