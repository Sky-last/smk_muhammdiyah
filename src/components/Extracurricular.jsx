import React, { useState, useRef, useEffect } from 'react';
import {
  Shield,
  Music,
  Camera,
  Code2,
  BookOpen,
  Trophy,
  Users,
  ChevronLeft,
  ChevronRight,
  Star,
  Zap,
  Clock,
  Calendar
} from 'lucide-react';
import { useContent } from '../context/ContentContext';
import './Extracurricular.css';

// Map eskul ids to their icon components (for safe rendering from context data)
const ESKUL_ICON_MAP = {
  'tapak-suci': Shield,
  'paskibra': Trophy,
  'multimedia': Camera,
  'rohis': BookOpen,
  'musik': Music,
  'band': Music,
  'olimpiade': Code2,
  'default': Trophy,
};

function getEskulIcon(eskul) {
  // If icon is already a React component, use it directly
  if (typeof eskul.icon === 'function') return eskul.icon;
  // Otherwise resolve by id or use default
  return ESKUL_ICON_MAP[eskul.id] || ESKUL_ICON_MAP['default'];
}

const ESKUL_DATA = [
  {
    id: 'tapak-suci',
    name: 'Tapak Suci',
    category: 'Olahraga & Bela Diri',
    icon: Shield,
    color: '#e55a00',
    colorSoft: '#fff7ed',
    description: 'Seni bela diri resmi Muhammadiyah yang memadukan teknik, fisik, dan mental Islami. Rutin mengikuti kejuaraan regional & nasional tingkat pelajar.',
    schedule: 'Selasa & Kamis, 15.30 – 17.00',
    coach: 'Bpk. Suparman, S.Pd (Sabuk Merah Putih)',
    achievements: ['Juara 1 Kota Medan 2024', 'Juara 2 Provsu 2023', '12 Medali Nasional'],
    members: 48,
    maxMembers: 60,
  },
  {
    id: 'paskibra',
    name: 'PASKIBRA',
    category: 'Kedisiplinan & Nasionalisme',
    icon: Trophy,
    color: '#0284c7',
    colorSoft: '#f0f9ff',
    description: 'Pasukan Pengibar Bendera yang melatih kedisiplinan, kekompakan, dan jiwa nasionalisme. Tampil di upacara resmi hari besar nasional & daerah.',
    schedule: 'Sabtu, 07.30 – 11.00',
    coach: 'Bpk. Rizky Ananda, S.Pd',
    achievements: ['Terbaik Upacara Kota 2024', 'Tim Inti HUT RI Medan 2023', 'Pelatihan TNI'],
    members: 35,
    maxMembers: 40,
  },
  {
    id: 'multimedia',
    name: 'Klub Multimedia & Sinematografi',
    category: 'Teknologi & Kreatif',
    icon: Camera,
    color: '#7c3aed',
    colorSoft: '#f5f3ff',
    description: 'Laboratorium kreatif bagi siswa DKV dan TKJ untuk produksi film pendek, fotografi, konten digital, dan desain visual profesional.',
    schedule: 'Rabu, 14.00 – 16.00',
    coach: 'Ibu Nuri Andayani, S.Sn',
    achievements: ['Finalis FLS2N Nasional 2024', 'Video Profil Terbaik Kota', '50+ Proyek Klien Nyata'],
    members: 42,
    maxMembers: 50,
  },
  {
    id: 'rohis',
    name: 'ROHIS – Kerohanian Islam',
    category: 'Spiritual & Karakter',
    icon: BookOpen,
    color: '#059669',
    colorSoft: '#ecfdf5',
    description: 'Organisasi kerohanian yang memperkuat aqidah, akhlak, dan pemahaman Al-Islam Kemuhammadiyahan. Aktif mengadakan kajian, pesantren Ramadhan, dan bakti sosial.',
    schedule: 'Jumat, 12.00 – 13.30',
    coach: 'Ibu Syaifah, S.Ag (Pembina PAI)',
    achievements: ['MTQ Tingkat Kota Juara 1', 'Hafidz Quran 20+ Siswa', 'Bakti Sosial Rutin'],
    members: 65,
    maxMembers: 100,
  },
  {
    id: 'musik',
    name: 'Paduan Suara & Band Sekolah',
    category: 'Seni & Budaya',
    icon: Music,
    color: '#f59e0b',
    colorSoft: '#fffbeb',
    description: 'Wadah pengembangan bakat seni musik siswa — dari paduan suara, alat musik modern, hingga tampil di pentas seni tingkat kota dan nasional.',
    schedule: 'Senin & Kamis, 14.30 – 16.00',
    coach: 'Bpk. Fadli Rahman, S.Pd.Sn',
    achievements: ['Juara Paduan Suara Kota 2023', 'Penampil Utama Milad Muhammadiyah', 'Festival Band Pelajar'],
    members: 30,
    maxMembers: 40,
  },
  {
    id: 'olimpiade',
    name: 'Tim Olimpiade & Kompetisi Akademik',
    category: 'Akademik & Kompetisi',
    icon: Code2,
    color: '#0ea5e9',
    colorSoft: '#f0f9ff',
    description: 'Tim elite akademik untuk persiapan LKS Nasional (TKJ, DKV), OSK, olimpiade komputer, dan kompetisi bisnis plan. Dibimbing instruktur industri bersertifikasi.',
    schedule: 'Senin & Rabu, 15.00 – 17.00',
    coach: 'Tim Instruktur Industri Cisco & Adobe',
    achievements: ['LKS Kota Medan 2024 Juara 1', 'IT Festival Nasional Top 10', 'BusinessPlan Runner Up'],
    members: 25,
    maxMembers: 30,
  },
];

export default function Extracurricular() {
  const { eskul: eskulList = ESKUL_DATA } = useContent();
  const [activeEskul, setActiveEskul] = useState(eskulList[0] || ESKUL_DATA[0]);
  const [hoveredCard, setHoveredCard] = useState(null);
  const [scrollIndex, setScrollIndex] = useState(0);
  const detailRef = useRef(null);

  useEffect(() => {
    if (eskulList && eskulList.length > 0) {
      setActiveEskul(eskulList[0]);
    }
  }, [eskulList]);

  const handleSelect = (esk) => {
    setActiveEskul(esk);
    setTimeout(() => {
      detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 100);
  };

  const visibleCount = 3;
  const maxScroll = Math.max(0, eskulList.length - visibleCount);

  return (
    <section id="eskul" className="eskul-section reveal-on-scroll">
      {/* Decorative bg blobs */}
      <div className="eskul-bg-blob blob-1" />
      <div className="eskul-bg-blob blob-2" />

      <div className="container">
        {/* Section Header */}
        <div className="section-header">
          <div className="section-badge">
            <Zap size={14} />
            <span>Pengembangan Potensi & Karakter Siswa</span>
          </div>
          <h2 className="section-title">
            Ekstrakurikuler <span className="text-orange">Unggulan & Berprestasi</span>
          </h2>
          <p className="section-subtitle">
            10+ organisasi ekstrakurikuler aktif yang mengembangkan bakat, karakter, dan kompetensi siswa 
            di luar jam pelajaran — dari bela diri Tapak Suci hingga kompetisi LKS Nasional.
          </p>
        </div>

        {/* Stats Bar */}
        <div className="eskul-stats-bar">
          <div className="eskul-stat">
            <span className="eskul-stat-val">10+</span>
            <span className="eskul-stat-lbl">Ekstrakurikuler</span>
          </div>
          <div className="eskul-stat-divider" />
          <div className="eskul-stat">
            <span className="eskul-stat-val">245+</span>
            <span className="eskul-stat-lbl">Siswa Aktif</span>
          </div>
          <div className="eskul-stat-divider" />
          <div className="eskul-stat">
            <span className="eskul-stat-val">30+</span>
            <span className="eskul-stat-lbl">Prestasi</span>
          </div>
          <div className="eskul-stat-divider" />
          <div className="eskul-stat">
            <span className="eskul-stat-val">Regional</span>
            <span className="eskul-stat-lbl">s/d Nasional</span>
          </div>
        </div>

        {/* Interactive Main Layout */}
        <div className="eskul-interactive-layout">
          {/* Left: Card Carousel */}
          <div className="eskul-card-col">
            <div className="eskul-scroll-header">
              <span className="eskul-scroll-label">Pilih Ekstrakurikuler</span>
              <div className="eskul-scroll-controls">
                <button
                  className="scroll-ctrl-btn"
                  onClick={() => setScrollIndex(Math.max(0, scrollIndex - 1))}
                  disabled={scrollIndex === 0}
                  aria-label="Sebelumnya"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  className="scroll-ctrl-btn"
                  onClick={() => setScrollIndex(Math.min(maxScroll, scrollIndex + 1))}
                  disabled={scrollIndex >= maxScroll}
                  aria-label="Berikutnya"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div className="eskul-cards-viewport">
              {eskulList.map((eskul, idx) => {
                const Icon = getEskulIcon(eskul);
                const isActive = activeEskul.id === eskul.id;
                return (
                  <button
                    key={eskul.id}
                    className={`eskul-card-item ${isActive ? 'active' : ''}`}
                    style={{
                      '--eskul-color': eskul.color,
                      '--eskul-color-soft': eskul.colorSoft,
                    }}
                    onClick={() => handleSelect(eskul)}
                    onMouseEnter={() => setHoveredCard(eskul.id)}
                    onMouseLeave={() => setHoveredCard(null)}
                  >
                    <div className="eskul-card-icon-box">
                      <Icon size={20} />
                    </div>
                    <div className="eskul-card-text">
                      <span className="eskul-card-name">{eskul.name}</span>
                      <span className="eskul-card-cat">{eskul.category}</span>
                    </div>
                    {isActive && <div className="eskul-active-bar" />}
                    <div className="eskul-member-badge">
                      <Users size={11} />
                      <span>{eskul.members}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Detail Panel */}
          <div className="eskul-detail-panel" ref={detailRef} key={activeEskul.id}>
            {/* Panel Header */}
            <div
              className="eskul-detail-header"
              style={{ '--eskul-color': activeEskul.color, '--eskul-color-soft': activeEskul.colorSoft }}
            >
              <div className="eskul-detail-icon-wrap">
                {React.createElement(getEskulIcon(activeEskul), { size: 32, style: { color: activeEskul.color } })}
              </div>
              <div className="eskul-detail-title-block">
                <span className="eskul-detail-category">{activeEskul.category}</span>
                <h3 className="eskul-detail-name">{activeEskul.name}</h3>
              </div>
              <div className="eskul-capacity-ring">
                <span className="capacity-num" style={{ color: activeEskul.color }}>
                  {activeEskul.members}
                </span>
                <span className="capacity-lbl">anggota</span>
              </div>
            </div>

            {/* Description */}
            <p className="eskul-detail-desc">{activeEskul.description}</p>

            {/* Schedule & Coach */}
            <div className="eskul-meta-grid">
              <div className="eskul-meta-item">
                <Clock size={15} style={{ color: activeEskul.color }} />
                <div>
                  <span className="meta-lbl">Jadwal Latihan</span>
                  <span className="meta-val">{activeEskul.schedule}</span>
                </div>
              </div>
              <div className="eskul-meta-item">
                <Users size={15} style={{ color: activeEskul.color }} />
                <div>
                  <span className="meta-lbl">Pembina / Pelatih</span>
                  <span className="meta-val">{activeEskul.coach}</span>
                </div>
              </div>
            </div>

            {/* Achievements */}
            <div className="eskul-achievements-block">
              <h4 className="eskul-achievements-title">
                <Trophy size={15} style={{ color: activeEskul.color }} />
                Prestasi Membanggakan
              </h4>
              <div className="eskul-achievements-list">
                {(Array.isArray(activeEskul.achievements)
                  ? activeEskul.achievements
                  : (activeEskul.achievements || '').split(',')
                ).map((ach, i) => (
                  <div key={i} className="eskul-ach-item">
                    <Star size={12} style={{ color: activeEskul.color, fill: activeEskul.color }} />
                    <span>{typeof ach === 'string' ? ach.trim() : ach}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Progress Bar */}
            <div className="eskul-capacity-bar-wrap">
              <div className="capacity-bar-header">
                <span>Kapasitas Anggota</span>
                <span style={{ color: activeEskul.color }}>
                  {activeEskul.members}/{activeEskul.maxMembers} siswa
                </span>
              </div>
              <div className="capacity-bar-track">
                <div
                  className="capacity-bar-fill"
                  style={{
                    width: `${(activeEskul.members / activeEskul.maxMembers) * 100}%`,
                    background: activeEskul.color,
                  }}
                />
              </div>
            </div>

            {/* CTA */}
            <a
              href="#kontak"
              className="btn btn-primary btn-sm eskul-cta-btn"
              style={{ background: activeEskul.color, borderColor: activeEskul.color }}
            >
              <Calendar size={15} />
              <span>Daftar & Bergabung ke {activeEskul.name}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
