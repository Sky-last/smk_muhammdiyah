import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck, Eye, EyeOff, ArrowLeft, LogIn,
  User, Lock, Server, Users, Database, Activity, KeyRound
} from 'lucide-react';
import { useAuth, emailForUsername } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import './LoginAdmin.css';

export default function LoginAdmin() {
  const navigate = useNavigate();
  const { signInEmail, user, profile, loading: authLoading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  
  useEffect(() => {
    if (authLoading) return;
    if (user && profile?.role === 'admin') navigate('/admin/dashboard', { replace: true });
  }, [user, profile, authLoading, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!username || !password) {
      setError('Username dan kata sandi wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      await signInEmail(emailForUsername(username), password);
      const { data: { user } } = await supabase.auth.getUser();
      const { data: prof } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (prof?.role !== 'admin') {
        await supabase.auth.signOut();
        setError('Akun ini tidak memiliki akses admin.');
        return;
      }

      navigate('/admin/dashboard');
    } catch (err) {
      setError('Kredensial tidak valid. Hubungi IT Administrator.');
    } finally {
      setLoading(false);
    }
  };

  const serverStats = [
    { icon: <Users size={18} />, label: '842 Siswa Aktif', color: '#0ea5e9' },
    { icon: <Server size={18} />, label: 'Server Uptime 100%', color: '#10b981' },
    { icon: <Activity size={18} />, label: '128 Pendaftar PPDB', color: '#f59e0b' },
    { icon: <Database size={18} />, label: '3 Node Cluster', color: '#8b5cf6' },
  ];

  return (
    <div className="login-page-root admin-page">
      <div className="login-bg-decoration">
        <div className="login-orb login-orb-admin-1" />
        <div className="login-orb login-orb-admin-2" />
        <div className="login-orb login-orb-3" />
        <div className="login-grid-overlay" />
      </div>

      <Link to="/" className="login-back-btn">
        <ArrowLeft size={16} />
        <span>Kembali ke Beranda</span>
      </Link>

      <div className="login-container">
        
        <div className="login-left-panel admin-variant">
          <div className="login-brand">
            <div className="login-logo-box admin-logo">
              <ShieldCheck size={26} />
            </div>
            <div className="login-brand-text">
              <span className="login-brand-name">Admin Portal</span>
              <span className="login-brand-school">SMK Muhammadiyah 8 Medan</span>
            </div>
          </div>

          <div className="login-hero-text">
            <h1 className="login-hero-title">
              Panel Administrasi<br />
              <span className="login-hero-gradient admin-gradient">& CMS Sekolah</span>
            </h1>
            <p className="login-hero-desc">
              Kelola konten, data siswa, pendaftar PPDB, dan pantau
              seluruh infrastruktur digital sekolah secara terpusat.
            </p>
          </div>

          <div className="login-stats-grid">
            {serverStats.map((s, i) => (
              <div key={i} className="login-stat-item">
                <span className="login-stat-icon" style={{ color: s.color }}>
                  {s.icon}
                </span>
                <span className="login-stat-label">{s.label}</span>
              </div>
            ))}
          </div>

          <div className="login-badge-row">
            <span className="login-badge admin-badge">
              <ShieldCheck size={13} />
              2FA Protected
            </span>
            <span className="login-badge admin-badge">
              <KeyRound size={13} />
              SSO Terintegrasi
            </span>
          </div>

          <div className="admin-security-notice">
            <ShieldCheck size={15} />
            <p>Akses admin diproteksi sistem autentikasi ganda (2FA). Hanya personil berwenang yang dapat masuk.</p>
          </div>
        </div>

        
        <div className="login-right-panel">
          <div className="login-form-card">
            <div className="login-form-header">
              <div className="login-form-icon admin-icon">
                <LogIn size={22} />
              </div>
              <div>
                <h2 className="login-form-title">Login Admin</h2>
                <p className="login-form-sub">Masukkan kredensial NUPTK / NIP Anda</p>
              </div>
            </div>

            <form onSubmit={handleLogin} className="login-form" noValidate>
              <div className="login-field">
                <label className="login-label" htmlFor="admin-username">Username / NUPTK</label>
                <div className="login-input-wrap">
                  <User size={16} className="login-input-icon" />
                  <input
                    id="admin-username"
                    type="text"
                    className="login-input admin-input"
                    placeholder="Masukkan username atau NUPTK"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                  />
                </div>
              </div>

              <div className="login-field">
                <label className="login-label" htmlFor="admin-password">Kata Sandi</label>
                <div className="login-input-wrap">
                  <Lock size={16} className="login-input-icon" />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    className="login-input admin-input"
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
                className="login-submit-btn admin-btn"
                disabled={loading}
              >
                {loading ? (
                  <span className="login-spinner" />
                ) : (
                  <>
                    <LogIn size={18} />
                    <span>Login SSO Admin</span>
                  </>
                )}
              </button>
            </form>

            <div className="login-hint-box">
              <p className="login-hint-text">
                <strong>Demo akun:</strong> Username <code>admin</code> &bull; Password <code>mapan@admin</code>
              </p>
            </div>

            <p className="login-admin-link">
              Siswa?{' '}
              <Link to="/login/siswa" className="login-link admin-link">
                Login LMS Siswa di sini
              </Link>
            </p>

            <p className="login-admin-link">
              Guru?{' '}
              <Link to="/login/guru" className="login-link admin-link">
                Login Portal Guru di sini
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
