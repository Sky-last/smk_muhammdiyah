import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Eye, EyeOff, ArrowLeft, LogIn, User, Lock,
  GraduationCap, BookOpen, Monitor, Wifi, ShieldCheck, Clock
} from 'lucide-react';
import { useAuth, emailForUsername } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import './LoginSiswa.css';

export default function LoginPortal() {
  const navigate = useNavigate();
  const { signInSiswa, signInEmail, user, profile, loading: authLoading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isNisnMode = /^\d+$/.test(identifier.trim());

  useEffect(() => {
    if (authLoading) return;
    if (user && profile?.role === 'guru') navigate('/guru/dashboard', { replace: true });
    if (user && profile?.role === 'siswa') navigate('/lms/dashboard', { replace: true });
  }, [user, profile, authLoading, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    const id = identifier.trim();
    if (!id || !password) {
      setError('NISN / username dan kata sandi wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      if (/^\d+$/.test(id)) {
        await signInSiswa(id, password);
        navigate('/lms/dashboard');
        return;
      }

      await signInEmail(emailForUsername(id), password);
      const { data: { user: authUser } } = await supabase.auth.getUser();
      const { data: prof } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', authUser.id)
        .single();

      if (prof?.role === 'guru') {
        navigate('/guru/dashboard');
      } else if (prof?.role === 'siswa') {
        navigate('/lms/dashboard');
      } else {
        await supabase.auth.signOut();
        setError('Akun admin tidak bisa login di sini. Gunakan form Login Admin.');
      }
    } catch (err) {
      setError(err.message || 'Kredensial salah. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const stats = [
    { icon: <Monitor size={18} />, label: 'LMS Siswa 24/7', color: '#ff6b00' },
    { icon: <BookOpen size={18} />, label: 'Modul Pembelajaran', color: '#0ea5e9' },
    { icon: <GraduationCap size={18} />, label: 'Portal Guru Vokasi', color: '#10b981' },
    { icon: <Clock size={18} />, label: 'Jadwal & Nilai Real-time', color: '#8b5cf6' },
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
              <GraduationCap size={28} />
            </div>
            <div className="login-brand-text">
              <span className="login-brand-name">Portal Guru & Siswa</span>
              <span className="login-brand-school">SMK Muhammadiyah 8 Medan</span>
            </div>
          </div>

          <div className="login-hero-text">
            <h1 className="login-hero-title">
              Satu Pintu Untuk<br />
              <span className="login-hero-gradient">Guru dan Siswa</span>
            </h1>
            <p className="login-hero-desc">
              Siswa masuk dengan NISN, guru masuk dengan username / NUPTK.
              Sistem otomatis mengarahkan Anda ke portal yang sesuai.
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
                <h2 className="login-form-title">Login Guru / Siswa</h2>
                <p className="login-form-sub">
                  {isNisnMode
                    ? 'Mode siswa terdeteksi — masuk dengan NISN'
                    : 'Masukkan NISN (siswa) atau username / NUPTK (guru)'}
                </p>
              </div>
            </div>

            <form onSubmit={handleLogin} className="login-form" noValidate>
              <div className="login-field">
                <label className="login-label" htmlFor="portal-identifier">NISN / Username Guru</label>
                <div className="login-input-wrap">
                  <User size={16} className="login-input-icon" />
                  <input
                    id="portal-identifier"
                    type="text"
                    className="login-input"
                    placeholder="Contoh: 0068192341 atau guru.demo"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    maxLength={40}
                    autoComplete="username"
                  />
                </div>
              </div>

              <div className="login-field">
                <label className="login-label" htmlFor="portal-password">Kata Sandi</label>
                <div className="login-input-wrap">
                  <Lock size={16} className="login-input-icon" />
                  <input
                    id="portal-password"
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
                    <span>Masuk ke Portal</span>
                  </>
                )}
              </button>
            </form>

            <div className="login-hint-box">
              <p className="login-hint-text">
                <strong>Demo siswa:</strong> NISN <code>0068192341</code> &bull; Password <code>mapan2026</code>
              </p>
              <p className="login-hint-text">
                <strong>Demo guru:</strong> Username <code>guru.demo</code> &bull; Password <code>guru2026</code>
              </p>
            </div>

            <p className="login-admin-link">
              Administrator?{' '}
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
