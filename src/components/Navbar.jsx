import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  Phone, 
  Clock, 
  Award, 
  Menu, 
  X, 
  LogIn, 
  UserPlus, 
  BookOpen, 
  GraduationCap,
  Sparkles,
  ChevronDown,
  Building2,
  BookMarked,
  Users,
  Trophy,
  MapPin,
  ShieldCheck
} from 'lucide-react';
import { SCHOOL_INFO } from '../data/schoolData';
import { ASSETS } from '../data/assets';
import { useContent } from '../context/ContentContext';
import { useAuth } from '../hooks/useAuth';
import './Navbar.css';

export default function Navbar({ onOpenLms, onOpenPpdb, onOpenAdmin }) {
  const { schoolInfo = SCHOOL_INFO } = useContent();
  const { user, profile } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const dropdownTimerRef = useRef(null);

  // Jika sesi login masih aktif, tamu diarahkan langsung ke dashboard-nya
  // tanpa perlu login ulang. Sesi tetap tersimpan walau kembali ke Beranda.
  const dashboardTarget = !user
    ? null
    : profile?.role === 'guru'
      ? { path: '/guru/dashboard', label: 'Dashboard Guru' }
      : profile?.role === 'admin'
        ? { path: '/admin/dashboard', label: 'Dashboard Admin' }
        : profile?.role === 'siswa'
          ? { path: '/lms/dashboard', label: 'Dashboard Siswa' }
          : null;

  useEffect(() => {
    const handleScroll = () => {
      const scrolled = window.scrollY > 30;
      setIsScrolled(scrolled);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const openDropdown = (name) => {
    clearTimeout(dropdownTimerRef.current);
    setActiveDropdown(name);
  };

  const closeDropdown = () => {
    dropdownTimerRef.current = setTimeout(() => setActiveDropdown(null), 150);
  };

  const navLinks = [
    { name: 'Beranda', href: '#beranda' },
    {
      name: 'Profil',
      href: '#profil',
      dropdown: [
        { icon: Building2, label: 'Profil Sekolah', href: '#profil' },
        { icon: BookMarked, label: 'Visi & Misi', href: '#profil' },
        { icon: Users, label: 'Kepala Sekolah', href: '#guru' },
        { icon: Trophy, label: 'Prestasi Sekolah', href: '#showcase' },
      ]
    },
    {
      name: 'Akademik',
      href: '#jurusan',
      dropdown: [
        { icon: GraduationCap, label: 'Program Keahlian', href: '#jurusan' },
        { icon: BookOpen, label: 'Kurikulum & SPP', href: '#jurusan' },
        { icon: Trophy, label: 'Ekstrakurikuler', href: '#eskul' },
        { icon: Users, label: 'Direktori Guru', href: '#guru' },
      ]
    },
    { name: 'LMS Mapan', href: '#lms-ecosystem', badge: '4.0' },
    { name: 'Galeri', href: '#showcase' },
    { name: 'Fasilitas', href: '#fasilitas' },
    { name: 'Kontak', href: '#kontak' },
  ];

  return (
    <header className="global-header-wrapper">
      {/* Top Global Bar */}
      <div className="top-bar">
        <div className="navbar-container top-bar-container">
          <div className="top-bar-left">
            <span className="top-bar-item">
              <Award className="top-bar-icon text-orange" size={14} />
              <strong>Akreditasi:</strong> {SCHOOL_INFO.accreditation}
            </span>
            <span className="top-bar-divider">•</span>
            <span className="top-bar-item">
              <strong>NPSN:</strong> {SCHOOL_INFO.npsn}
            </span>
            <span className="top-bar-divider">•</span>
            <span className="top-bar-item desktop-only">
              <Clock className="top-bar-icon" size={14} />
              {SCHOOL_INFO.operatingHours}
            </span>
          </div>

          <div className="top-bar-right">
            <span className="ppdb-badge">
              <span className="status-dot"></span>
              PPDB 2026/2027 Gelombang I Dibuka
            </span>

            {dashboardTarget ? (
              <Link
                to={dashboardTarget.path}
                className="top-bar-portal-btn admin-btn"
                title="Lanjutkan ke dashboard tanpa login ulang"
              >
                <GraduationCap size={12} />
                <span>{dashboardTarget.label}</span>
              </Link>
            ) : (
              <>
                <Link to="/login/siswa" className="top-bar-portal-btn" title="Login Portal Siswa LMS Mapan">
                  <BookOpen size={12} />
                  <span>Login Siswa</span>
                </Link>
                <Link to="/login/admin" className="top-bar-portal-btn admin-btn" title="Login Admin Portal & CMS">
                  <ShieldCheck size={12} />
                  <span>Admin Portal</span>
                </Link>
              </>
            )}
            <a 
              href={`https://wa.me/${schoolInfo.hotlineRaw || schoolInfo.hotline?.replace(/[^0-9]/g, '')}`} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="hotline-link"
              title="Hubungi WhatsApp Hotline Resmi"
            >
              <Phone size={13} />
              <span>{schoolInfo.hotline}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Sticky Navbar */}
      <nav className={`main-navbar ${isScrolled ? 'scrolled' : ''}`}>
        <div className="navbar-container main-navbar-container">
          {/* Logo & School Identity */}
          <a href="#beranda" className="brand-logo-area" aria-label="SMK Muhammadiyah 8 Medan Home">
            <div className="logo-badge-container">
              <img 
                src={ASSETS.logos.official} 
                alt="Logo SMK Muhammadiyah 8 Medan" 
                className="school-logo-img"
                width="44"
                height="44"
              />
            </div>
            <div className="brand-text-block">
              <div className="brand-title-row">
                <span className="brand-school-name">SMK MUHAMMADIYAH 8</span>
                <span className="brand-city">MEDAN</span>
              </div>
              <div className="brand-subtitle-row">
                <span className="brand-badge-pk">SMK PUSAT KEUNGGULAN</span>
                <span className="brand-tagline">Vokasi Kuat, Menguatkan Indonesia</span>
              </div>
            </div>
          </a>

          {/* Desktop Navigation Links */}
          <ul className="nav-menu desktop-menu">
            {navLinks.map((link) => (
              <li
                key={link.name}
                className={`nav-item ${link.dropdown ? 'has-dropdown' : ''}`}
                onMouseEnter={() => link.dropdown && openDropdown(link.name)}
                onMouseLeave={() => link.dropdown && closeDropdown()}
              >
                <a href={link.href} className="nav-link">
                  {link.name}
                  {link.badge && <span className="nav-badge-pill">{link.badge}</span>}
                  {link.dropdown && <ChevronDown size={13} className="dropdown-chevron" />}
                </a>
                {link.dropdown && activeDropdown === link.name && (
                  <div
                    className="nav-dropdown"
                    onMouseEnter={() => openDropdown(link.name)}
                    onMouseLeave={() => closeDropdown()}
                  >
                    {link.dropdown.map((item) => {
                      const Icon = item.icon;
                      return (
                        <a key={item.label} href={item.href} className="dropdown-item-link" onClick={() => setActiveDropdown(null)}>
                          <div className="dropdown-item-icon">
                            <Icon size={14} />
                          </div>
                          <span>{item.label}</span>
                        </a>
                      );
                    })}
                  </div>
                )}
              </li>
            ))}
          </ul>

          {/* Desktop Right CTA Action Buttons */}
          <div className="navbar-actions desktop-actions">
            <button 
              onClick={onOpenLms}
              className="btn btn-outline btn-sm btn-lms-trigger"
              title="Akses Portal Siswa & E-Learning Mapan"
              id="btn-nav-lms"
            >
              <BookOpen size={16} className="text-orange" />
              <span>Portal LMS</span>
            </button>

            <button 
              onClick={onOpenPpdb}
              className="btn btn-primary btn-sm btn-ppdb-trigger"
              title="Daftar Siswa Baru Secara Online"
              id="btn-nav-ppdb"
            >
              <UserPlus size={16} />
              <span>Daftar PPDB</span>
            </button>
          </div>

          {/* Mobile Menu Toggle Button */}
          <button 
            className="mobile-toggle-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>


        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="mobile-drawer">
            <div className="mobile-info-pill">
              <Sparkles size={14} className="text-orange" />
              <span>SMK Pusat Keunggulan & E-Learning Terpadu</span>
            </div>

            <ul className="mobile-nav-list">
              {navLinks.map((link) => (
                <li key={link.name}>
                  <a 
                    href={link.href} 
                    className="mobile-nav-link"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <span>{link.name}</span>
                    {link.badge && <span className="nav-badge-pill">{link.badge}</span>}
                  </a>
                </li>
              ))}
            </ul>

            <div className="mobile-drawer-cta">
              {dashboardTarget ? (
                <Link
                  to={dashboardTarget.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn btn-outline btn-block text-center"
                >
                  <GraduationCap size={16} className="text-orange" />
                  <span>Buka {dashboardTarget.label}</span>
                </Link>
              ) : (
                <Link
                  to="/login/siswa"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn btn-outline btn-block text-center"
                >
                  <BookOpen size={16} className="text-orange" />
                  <span>Login Siswa (LMS Mapan 4.0)</span>
                </Link>
              )}

              <button 
                onClick={() => { setMobileMenuOpen(false); onOpenPpdb(); }}
                className="btn btn-primary btn-block"
              >
                <UserPlus size={16} />
                <span>Pendaftaran Siswa Baru (PPDB Online)</span>
              </button>

              {!dashboardTarget && (
                <Link 
                  to="/login/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="mobile-admin-link"
                >
                  <ShieldCheck size={14} />
                  <span>Portal Administrasi & CMS</span>
                </Link>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
