import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Eye, EyeOff, ArrowLeft, LogIn, User, Lock,
  GraduationCap, BookOpen, Users, ClipboardList
} from 'lucide-react';
import { useAuth, emailForUsername } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import './LoginAdmin.css';

export default function LoginGuru() {
  const navigate = useNavigate();
  const { signInEmail, user, profile, loading: authLoading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  
  useEffect(() => {
    if (authLoading) return;
    if (user && profile?.role === 'guru') navigate('/guru/dashboard', { replace: true });
  }, [user, profile, authLoading, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!username || !password) {
      setError('Username / NUPTK dan kata sandi wajib diisi.');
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

      if (prof?.role !== 'guru') {
        await supabase.auth.signOut();
        setError('Akun ini tidak memiliki akses guru.');
        return;
      }

      navigate('/guru/dashboard');
    } catch (err) {
      setError('Kredensial tidak valid. Hubungi administrator sekolah.');
    } finally {
      setLoading(false);
    }
  };

  const serverStats = [
    { icon: <Users size={18} />, label: 'Kelas Sesuai Jadwal', color: '#0ea5e9' },
    { icon: <BookOpen size={18} />, label: 'Modul Pembelajaran', color: '#10b981' },
    { icon: <ClipboardList size={18} />, label: 'Materi Terpublikasi', color: '#f59e0b' },
    { icon: <GraduationCap size={18} />, label: 'Akses Guru Vokasi', color: '#8b5cf6' },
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
              <GraduationCap size={26} />
            </div>
            <div className="login-brand-text">
              <span className="login-brand-name">Portal Guru</span>
              <span className="login-brand-school">SMK Muhammadiyah 8 Medan</span>
            </div>
          </div>

          <div className="login-hero-text">
            <h1 className="login-hero-title">
              Ruang Mengajar<br />
              <span className="login-hero-gradient admin-gradient">Digital Guru</span>
            </h1>
            <p className="login-hero-desc">
              Kelola modul pembelajaran, unggah materi, dan pantau kelas
              yang Anda ampu dalam satu portal terpadu.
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
              <BookOpen size={13} />
              Modul Pembelajaran
            </span>
            <span className="login-badge admin-badge">
              <Lock size={13} />
              Akses Terbatas
            </span>
          </div>
        </div>

        
        <div className="login-right-panel">
          <div className="login-form-card">
            <div className="login-form-header">
              <div className="login-form-icon admin-icon">
                <LogIn size={22} />
              </div>
              <div>
                <h2 className="login-form-title">Login Guru</h2>
                <p className="login-form-sub">Masukkan username atau NUPTK Anda</p>
              </div>
            </div>

            <form onSubmit={handleLogin} className="login-form" noValidate>
              <div className="login-field">
                <label className="login-label" htmlFor="guru-username">Username / NUPTK</label>
                <div className="login-input-wrap">
                  <User size={16} className="login-input-icon" />
                  <input
                    id="guru-username"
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
                <label className="login-label" htmlFor="guru-password">Kata Sandi</label>
                <div className="login-input-wrap">
                  <Lock size={16} className="login-input-icon" />
                  <input
                    id="guru-password"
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
                    <span>Masuk Portal Guru</span>
                  </>
                )}
              </button>
            </form>

            <div className="login-demo-hint" style={{ marginTop: '14px', padding: '10px 14px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '8px', color: '#94a3b8' }}>
              <ShieldCheck size={15} style={{ color: '#0ea5e9', flexShrink: 0 }} />
              <span>
                <strong style={{ color: '#f8fafc' }}>Demo akun:</strong> Username <code>guru.demo</code> &bull; Password <code>guru2026</code>
              </span>
            </div>

            <p className="login-admin-link">
              Administrator?{' '}
              <Link to="/login/admin" className="login-link admin-link">
                Login Admin di sini
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
