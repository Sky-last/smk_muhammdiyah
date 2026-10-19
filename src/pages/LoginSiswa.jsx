import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Monitor, BookOpen, Eye, EyeOff, ArrowLeft,
  ShieldCheck, LogIn, User, Lock, Wifi, Award, Clock
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import './LoginSiswa.css';

export default function LoginSiswa() {
  const navigate = useNavigate();
  const { signInSiswa, user, profile, loading: authLoading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [nisn, setNisn] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  
  useEffect(() => {
    if (authLoading) return;
    if (user && profile?.role === 'siswa') navigate('/lms/dashboard', { replace: true });
  }, [user, profile, authLoading, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!nisn || !password) {
      setError('NISN dan kata sandi wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      await signInSiswa(nisn, password);
      navigate('/lms/dashboard');
    } catch (err) {
      setError(err.message || 'NISN atau kata sandi salah. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const stats = [
    { icon: <Monitor size={18} />, label: '842 Siswa Aktif', color: '#ff6b00' },
    { icon: <BookOpen size={18} />, label: '18 Modul Tersedia', color: '#0ea5e9' },
    { icon: <Award size={18} />, label: 'Sertifikasi BNSP', color: '#10b981' },
    { icon: <Clock size={18} />, label: 'Akses 24/7', color: '#8b5cf6' },
  ];

  return (
    <div className="login-page-root">
      <div className="login-bg-decoration">
        <div className="login-orb login-orb-1" />
        <div className="login-orb login-orb-2" />
        <div className="login-orb login-orb-3" />
        <div className="login-grid-overlay" />
      </div>

      <Link to="/" className="login-back-btn">
        <ArrowLeft size={16} />
        <span>Kembali ke Beranda</span>
      </Link>

      <div className="login-container">
        
        <div className="login-left-panel">
          <div className="login-brand">
            <div className="login-logo-box">
              <Monitor size={28} />
            </div>
            <div className="login-brand-text">
              <span className="login-brand-name">LMS MAPAN 4.0</span>
              <span className="login-brand-school">SMK Muhammadiyah 8 Medan</span>
            </div>
          </div>

          <div className="login-hero-text">
            <h1 className="login-hero-title">
              Portal Belajar<br />
              <span className="login-hero-gradient">Digital Siswa</span>
            </h1>
            <p className="login-hero-desc">
              Akses jadwal, tugas, nilai, dan materi pembelajaran vokasi
              secara real-time kapan pun dan di mana pun.
            </p>
          </div>

          <div className="login-stats-grid">
            {stats.map((s, i) => (
              <div key={i} className="login-stat-item">
                <span className="login-stat-icon" style={{ color: s.color }}>
                  {s.icon}
                </span>
                <span className="login-stat-label">{s.label}</span>
              </div>
            ))}
          </div>

          <div className="login-badge-row">
            <span className="login-badge">
              <Wifi size={13} />
              Server Online
            </span>
            <span className="login-badge">
              <ShieldCheck size={13} />
              Terenkripsi SSL
            </span>
          </div>
        </div>

        
        <div className="login-right-panel">
          <div className="login-form-card">
            <div className="login-form-header">
              <div className="login-form-icon">
                <LogIn size={22} />
              </div>
              <div>
                <h2 className="login-form-title">Masuk ke LMS</h2>
                <p className="login-form-sub">Gunakan NISN dan kata sandi kamu</p>
              </div>
            </div>

            <form onSubmit={handleLogin} className="login-form" noValidate>
              <div className="login-field">
                <label className="login-label" htmlFor="nisn-input">NISN</label>
                <div className="login-input-wrap">
                  <User size={16} className="login-input-icon" />
                  <input
                    id="nisn-input"
                    type="text"
                    className="login-input"
                    placeholder="Masukkan NISN kamu"
                    value={nisn}
                    onChange={(e) => setNisn(e.target.value)}
                    maxLength={20}
                    autoComplete="username"
                  />
                </div>
              </div>

              <div className="login-field">
                <label className="login-label" htmlFor="password-input">Kata Sandi</label>
                <div className="login-input-wrap">
                  <Lock size={16} className="login-input-icon" />
                  <input
                    id="password-input"
                    type={showPassword ? 'text' : 'password'}
                    className="login-input"
                    placeholder="Masukkan kata sandi"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="login-pw-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="login-error-box" role="alert">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="login-submit-btn"
                disabled={loading}
              >
                {loading ? (
                  <span className="login-spinner" />
                ) : (
                  <>
                    <LogIn size={18} />
                    <span>Masuk ke Portal LMS</span>
                  </>
                )}
              </button>
            </form>

            <div className="login-hint-box">
              <p className="login-hint-text">
                <strong>Demo akun:</strong> NISN <code>0068192341</code> &bull; Password <code>mapan2026</code>
              </p>
            </div>

            <p className="login-admin-link">
              Staf / Guru?{' '}
              <Link to="/login/admin" className="login-link">
                Login Admin di sini
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
