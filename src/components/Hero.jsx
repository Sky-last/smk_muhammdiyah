import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  ArrowRight, 
  FileText, 
  CheckCircle2, 
  ShieldCheck, 
  Users, 
  Cpu, 
  Building2, 
  Flame,
  Quote,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Award,
  Briefcase,
  TrendingUp,
  Clock,
  Compass,
  Camera
} from 'lucide-react';
import { SCHOOL_INFO, LMS_DAILY_SCHEDULE } from '../data/schoolData';
import { ASSETS } from '../data/assets';
import { useContent } from '../context/ContentContext';
import './Hero.css';

// Smooth Count-Up Animation Hook (60fps requestAnimationFrame)
function useCountUp(endValue, duration = 2000, decimals = 0) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime = null;
    let animationFrame;

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      // Easing: easeOutExpo
      const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const current = easeProgress * endValue;
      setCount(current);

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      } else {
        setCount(endValue);
      }
    };

    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [endValue, duration]);

  return decimals > 0 ? count.toFixed(decimals) : Math.round(count);
}

export default function Hero({ onOpenLms, onOpenPpdb, onScrollToCurriculum }) {
  const { schoolInfo = SCHOOL_INFO } = useContent();
  // Animated Stats
  const absorptionRate = useCountUp(98.5, 2200, 1);
  const industryPartners = useCountUp(45, 1800, 0);
  const activeMajorsCount = useCountUp(4, 1500, 0);
  const accreditationScore = useCountUp(95, 2000, 0);

  // Carousel Slides definition with authentic assets
  const slides = [
    {
      id: 'campus',
      badge: 'Kampus Terpadu',
      tag: 'Ekosistem Vokasi 4.0',
      title: 'Gedung Utama SMK Muhammadiyah 8 Medan',
      location: `${SCHOOL_INFO.address.split(',')[0]}, Medan`,
      image: ASSETS.facilities.gedungUtama,
      quoteTitle: 'Vokasi Kuat, Menguatkan Indonesia',
      quote: 'Mencetak talenta vokasi kejuruan yang unggul di era Industri 4.0 & AI dengan karakter Islami berakhlak mulia.',
      author: 'SMK Pusat Keunggulan Medan'
    },
    {
      id: 'quote1',
      badge: 'Inspirasi Vokasi #1',
      tag: 'Kekuatan Ilmu & Nalar',
      title: 'Kecerdasan & Pengetahuan Vokasi',
      location: 'Laboratorium Praktikum Industri',
      image: ASSETS.slider[0],
      quoteTitle: 'Kekuatan Pengetahuan',
      quote: 'Kecerdasan mengalahkan kekuatan fisik, dan pengetahuan adalah kuncinya.',
      author: 'Keluarga Besar SMK Muhammadiyah 8 Medan'
    },
    {
      id: 'quote2',
      badge: 'Inspirasi Vokasi #2',
      tag: 'Investasi Masa Depan',
      title: 'Karier Gemilang Melalui Keahlian',
      location: 'Bengkel & Studio Kreatif Digital',
      image: ASSETS.slider[1],
      quoteTitle: 'Investasi Terbaik',
      quote: 'Pendidikan adalah investasi terbaik dalam dirimu sendiri, karena ilmu adalah harta yang tak ternilai.',
      author: 'Keluarga Besar SMK Muhammadiyah 8 Medan'
    },
    {
      id: 'quote3',
      badge: 'Inspirasi Vokasi #3',
      tag: 'Mental Juara & Tangguh',
      title: 'Terus Melangkah Menuju Sukses',
      location: 'Kampus SMK Muhammadiyah 8 Medan',
      image: ASSETS.slider[2],
      quoteTitle: 'Pelajaran Berharga',
      quote: 'Kegagalan adalah pelajaran, bukan akhir dari perjalananmu. Terus maju, dan kamu akan meraih kesuksesan.',
      author: 'Keluarga Besar SMK Muhammadiyah 8 Medan'
    }
  ];

  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const slideDuration = 5000; // 5 seconds per slide
  const timerRef = useRef(null);
  const progressIntervalRef = useRef(null);

  // Auto-slide effect with progress tracking
  useEffect(() => {
    if (!isPlaying) {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      return;
    }

    setProgress(0);
    const intervalTime = 50;
    const step = (intervalTime / slideDuration) * 100;

    progressIntervalRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          setCurrentSlideIndex((oldIndex) => (oldIndex + 1) % slides.length);
          return 0;
        }
        return prev + step;
      });
    }, intervalTime);

    return () => {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    };
  }, [currentSlideIndex, isPlaying, slides.length]);

  const handleNextSlide = () => {
    setProgress(0);
    setCurrentSlideIndex((prev) => (prev + 1) % slides.length);
  };

  const handlePrevSlide = () => {
    setProgress(0);
    setCurrentSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleSelectSlide = (idx) => {
    setProgress(0);
    setCurrentSlideIndex(idx);
  };

  // Authentic Photo Backgrounds for Beranda (Gedung Sekolah & Lab Praktikum)
  const heroBackgrounds = [
    {
      id: 'gedung',
      name: 'Gedung Sekolah',
      subtitle: 'Kampus Utama SMK Muhammadiyah 8 Medan',
      image: '/campus_hero.jpg',
      tag: 'Kampus Vokasi'
    },
    {
      id: 'lab-tkj',
      name: 'Lab Jaringan TKJ',
      subtitle: 'Laboratorium Cisco, Mikrotik & Cloud Computing',
      image: '/lab_tkj.jpg',
      tag: 'Lab Praktikum TKJ'
    },
    {
      id: 'lab-akl',
      name: 'Lab Praktikum AKL',
      subtitle: 'Laboratorium Akuntansi Komputer & Bank Mini Syariah',
      image: '/lab_akl.jpg',
      tag: 'Lab Akuntansi & Bisnis'
    }
  ];

  const [activeBgIndex, setActiveBgIndex] = useState(0);

  // Auto-transition background photos every 6.5s
  useEffect(() => {
    const bgTimer = setInterval(() => {
      setActiveBgIndex((prev) => (prev + 1) % heroBackgrounds.length);
    }, 6500);
    return () => clearInterval(bgTimer);
  }, [heroBackgrounds.length]);

  return (
    <section id="beranda" className="hero-section">
      {/* Authentic Dynamic Photo Background (Sekolah & Lab) */}
      <div className="hero-photo-backdrop" aria-hidden="true">
        {heroBackgrounds.map((bg, idx) => (
          <div
            key={bg.id}
            className={`hero-bg-photo-slide ${idx === activeBgIndex ? 'active' : ''}`}
            style={{ backgroundImage: `url(${bg.image})` }}
          />
        ))}
        {/* Soft frosted glass overlay that protects readability while highlighting the authentic photo */}
        <div className="hero-photo-gradient-overlay" />
      </div>

      {/* Decorative Background Mesh */}
      <div className="hero-bg-glow"></div>
      <div className="hero-grid-pattern"></div>

      <div className="container hero-container">
        {/* Left Content Column */}
        <div className="hero-content">
          {/* Institutional Badge */}
          <div className="hero-badge">
            <span className="hero-badge-icon">
              <Sparkles size={14} />
            </span>
            <span>SMK Pusat Keunggulan Vokasi 2026/2027</span>
          </div>

          {/* Main Title */}
          <h1 className="hero-title">
            Selamat Datang di <br />
            <span className="hero-title-highlight">{schoolInfo.predicate || 'SMK Pusat Keunggulan'}</span> <br />
            {schoolInfo.name || 'SMK Muhammadiyah 08 Medan'}
          </h1>

          {/* Subtitle / Value Proposition */}
          <p className="hero-subtitle">
            Mencetak talenta vokasi kejuruan yang unggul di era Industri 4.0 & AI. 
            Didukung kurikulum tersinkronisasi industri Cisco, Adobe, & BNSP serta 
            diperkuat pembinaan karakter Islami yang berakhlak mulia.
          </p>

          {/* Dual Primary CTA */}
          <div className="hero-cta-group">
            <button 
              onClick={onOpenLms} 
              className="btn btn-primary btn-lg"
              id="hero-cta-lms"
            >
              <Cpu size={20} />
              <span>Jelajahi LMS Mapan 4.0</span>
              <ArrowRight size={18} />
            </button>

            <button 
              onClick={() => onScrollToCurriculum && onScrollToCurriculum('tkj')} 
              className="btn btn-outline btn-lg"
              id="hero-cta-tuition"
            >
              <FileText size={20} className="text-orange" />
              <span>Brosur & Biaya PPDB</span>
            </button>
          </div>

          {/* Interactive Animated Metrics Strip */}
          <div className="hero-metrics-strip">
            <div className="hero-metric-item interactive-metric" title={`Akreditasi A BAN-SM dengan Skor Evaluasi ${accreditationScore}/100`}>
              <div className="metric-icon-wrap bg-orange-soft">
                <ShieldCheck size={20} className="text-orange" />
              </div>
              <div className="metric-text-wrap">
                <span className="metric-value counter-value">
                  Akreditasi A
                </span>
                <span className="metric-sub">Skor {accreditationScore} Unggul</span>
              </div>
            </div>

            <div className="hero-metric-item interactive-metric" title="98.5% lulusan langsung terserap di industri DUDI atau melanjutkan ke PTN">
              <div className="metric-icon-wrap bg-blue-soft">
                <TrendingUp size={20} className="text-blue" />
              </div>
              <div className="metric-text-wrap">
                <span className="metric-value counter-value text-blue">
                  {absorptionRate}%
                </span>
                <span className="metric-sub">Keterserapan DUDI</span>
              </div>
            </div>

            <div className="hero-metric-item interactive-metric" title="45+ Mitra Dunia Usaha & Dunia Industri aktif">
              <div className="metric-icon-wrap bg-purple-soft">
                <Briefcase size={20} className="text-purple" />
              </div>
              <div className="metric-text-wrap">
                <span className="metric-value counter-value text-purple">
                  {industryPartners}+
                </span>
                <span className="metric-sub">Mitra Industri Aktif</span>
              </div>
            </div>

            <div className="hero-metric-item interactive-metric" title="4 Program Keahlian: TKJ, DKV, AKL, dan TBSM">
              <div className="metric-icon-wrap bg-green-soft">
                <CheckCircle2 size={20} className="text-green" />
              </div>
              <div className="metric-text-wrap">
                <span className="metric-value counter-value text-green">
                  {activeMajorsCount} Jurusan
                </span>
                <span className="metric-sub">TKJ, DKV, AKL, TBSM</span>
              </div>
            </div>
          </div>

          {/* Quick Photo Background Switcher */}
          <div className="hero-bg-switcher">
            <span className="hero-bg-switcher-badge">
              <Camera size={13} />
              <span>Latar Foto Beranda:</span>
            </span>
            <div className="hero-bg-switcher-pills">
              {heroBackgrounds.map((bg, idx) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setActiveBgIndex(idx)}
                  className={`hero-bg-pill ${idx === activeBgIndex ? 'active' : ''}`}
                  title={bg.subtitle}
                >
                  <span className="hero-bg-pill-dot" />
                  <span>{bg.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic Quote Card Synchronized with Active Slide */}
          <div className="original-quote-card interactive-quote-card">
            <div className="quote-icon-badge">
              <Quote size={18} />
            </div>
            <div className="quote-body">
              <div className="quote-header-mini">
                <span className="quote-category-tag">{currentSlide.tag}</span>
                <span className="quote-slide-count">{currentSlideIndex + 1} / {slides.length}</span>
              </div>
              <p className="quote-text">
                &ldquo;{currentSlide.quote}&rdquo;
              </p>
              <div className="quote-footer-mini">
                <span className="quote-author">&mdash; {currentSlide.author}</span>
                <button 
                  className="quote-switch-btn" 
                  onClick={handleNextSlide}
                  title="Lihat kutipan dan foto berikutnya"
                >
                  <span>Kutipan Selanjutnya</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Visual Column (Interactive Multi-Slide Carousel) */}
        <div className="hero-visual">
          <div 
            className="campus-image-frame interactive-carousel-frame"
            onMouseEnter={() => setIsPlaying(false)}
            onMouseLeave={() => setIsPlaying(true)}
          >
            {/* Slide Image with Smooth Fade-Scale Effect */}
            <img 
              key={currentSlide.id}
              src={currentSlide.image} 
              alt={currentSlide.title} 
              className="campus-main-photo slide-fade-in"
              loading="eager"
            />
            
            {/* Gradient Overlays */}
            <div className="campus-photo-overlay"></div>

            {/* Top Interactive Banner on Slide */}
            <div className="floating-badge top-right glass-effect">
              <div className="badge-pulse-indicator"></div>
              <div>
                <span className="badge-sub">{currentSlide.badge}</span>
                <p className="badge-main">{currentSlide.location}</p>
              </div>
            </div>

            {/* Linear Progress Bar (Auto-Slide Timer Indicator) */}
            <div className="carousel-progress-track">
              <div 
                className="carousel-progress-bar"
                style={{ width: `${progress}%` }}
              ></div>
            </div>

            {/* Carousel Interactive Arrow Controls */}
            <div className="carousel-nav-arrows">
              <button 
                onClick={handlePrevSlide}
                className="carousel-arrow-btn prev-btn"
                aria-label="Previous Slide"
                title="Foto Sebelumnya"
              >
                <ChevronLeft size={20} />
              </button>
              <button 
                onClick={handleNextSlide}
                className="carousel-arrow-btn next-btn"
                aria-label="Next Slide"
                title="Foto Selanjutnya"
              >
                <ChevronRight size={20} />
              </button>
            </div>

            {/* Play/Pause Toggle Indicator */}
            <button 
              className="carousel-pause-toggle glass-effect"
              onClick={() => setIsPlaying(!isPlaying)}
              title={isPlaying ? "Klik untuk jeda tayangan otomatis" : "Klik untuk putar otomatis"}
              aria-label="Play or Pause Carousel"
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} style={{ marginLeft: '2px' }} />}
              <span>{isPlaying ? 'Auto-Slide Aktif' : 'Dijeda'}</span>
            </button>

            {/* Floating Bottom Badge: Live Synchronized LMS Ticker */}
            <div className="floating-badge bottom-left glass-effect lms-preview-box">
              <div className="lms-box-header">
                <div className="lms-live-tag">
                  <span className="status-dot"></span>
                  <span>JADWAL KELAS LIVE HARI INI</span>
                </div>
                <span className="time-indicator">{LMS_DAILY_SCHEDULE[0].time}</span>
              </div>
              <p className="lms-box-subject">
                {LMS_DAILY_SCHEDULE[0].major} &bull; {LMS_DAILY_SCHEDULE[0].subject}
              </p>
              <div className="lms-box-footer">
                <span className="teacher-name">{LMS_DAILY_SCHEDULE[0].teacher}</span>
                <span className="room-badge">{LMS_DAILY_SCHEDULE[0].room}</span>
              </div>
            </div>
          </div>

          {/* Interactive Slide Switcher Navigation Tabs */}
          <div className="carousel-tabs-strip">
            {slides.map((s, idx) => {
              const isActive = idx === currentSlideIndex;
              return (
                <button
                  key={s.id}
                  onClick={() => handleSelectSlide(idx)}
                  className={`carousel-tab-chip ${isActive ? 'active' : ''}`}
                >
                  <span className="tab-chip-dot"></span>
                  <span className="tab-chip-label">
                    {idx === 0 ? '🏛️ Gedung Kampus' : `💡 ${s.badge.replace('Inspirasi Vokasi ', 'Kutipan ')}`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Interactive Quick Major Selectors (Click to Navigate & Activate) */}
          <div className="hero-majors-ticker">
            <span className="ticker-label">
              <Compass size={14} className="text-orange" />
              <span>Pilih Jurusan:</span>
            </span>
            <div className="ticker-chips">
              <button 
                onClick={() => onScrollToCurriculum && onScrollToCurriculum('tkj')}
                className="chip chip-tkj interactive-chip"
                title="Klik untuk detail Jurusan Teknik Komputer dan Jaringan"
              >
                <img src={ASSETS.majors.tkj} alt="TKJ" className="chip-icon-img" />
                <span>TKJ</span>
              </button>

              <button 
                onClick={() => onScrollToCurriculum && onScrollToCurriculum('dkv')}
                className="chip chip-dkv interactive-chip"
                title="Klik untuk detail Jurusan Desain Komunikasi Visual"
              >
                <img src={ASSETS.majors.dkv} alt="DKV" className="chip-icon-img" />
                <span>DKV</span>
              </button>

              <button 
                onClick={() => onScrollToCurriculum && onScrollToCurriculum('akl')}
                className="chip chip-akl interactive-chip"
                title="Klik untuk detail Jurusan Akuntansi & Keuangan"
              >
                <img src={ASSETS.majors.akl} alt="AKL" className="chip-icon-img" />
                <span>AKL</span>
              </button>

              <button 
                onClick={() => onScrollToCurriculum && onScrollToCurriculum('tsm')}
                className="chip chip-tsm interactive-chip"
                title="Klik untuk detail Jurusan Teknik Sepeda Motor"
              >
                <img src={ASSETS.majors.tsm} alt="TBSM" className="chip-icon-img" />
                <span>TBSM</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
