import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';
import { Activity, Eye, Users, LogIn } from 'lucide-react';
import { supabase } from '../lib/supabase';
import './AdminAnalytics.css';

const ROLE_COLOR = { guru: '#9333ea', siswa: '#0284c7', admin: '#ea580c' };
const ROLE_LABEL = { guru: 'Guru', siswa: 'Siswa', admin: 'Admin' };

// Supabase membatasi 1000 baris per select; ambil berhalaman sampai habis.
async function fetchAll(table, cols, sinceCol, since, cap = 30000) {
  const batch = 1000;
  let from = 0;
  const out = [];
  for (;;) {
    const { data, error } = await supabase
      .from(table)
      .select(cols)
      .gte(sinceCol, since)
      .order(sinceCol, { ascending: true })
      .range(from, from + batch - 1);
    if (error) throw error;
    if (!data?.length) break;
    out.push(...data);
    if (data.length < batch || out.length >= cap) break;
    from += batch;
  }
  return out;
}

const dayKey = (iso) => new Date(iso).toLocaleDateString('en-CA'); // YYYY-MM-DD
const shortDay = (key) => {
  const [, m, d] = key.split('-');
  return `${d}/${m}`;
};

export default function AdminAnalytics() {
  const [days, setDays] = useState(30);
  const [visits, setVisits] = useState([]);
  const [logins, setLogins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const since = new Date(Date.now() - days * 86400000).toISOString();
    try {
      const [v, l] = await Promise.all([
        fetchAll('site_visits', 'visited_at, role, session_id, user_id', 'visited_at', since),
        fetchAll('login_events', 'logged_in_at, role, nama, user_id', 'logged_in_at', since),
      ]);
      setVisits(v);
      setLogins(l);
    } catch (e) {
      setError(e?.message || 'Gagal memuat statistik. Pastikan migration supabase_analytics.sql sudah dijalankan dan Anda login sebagai admin.');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => { load(); }, [load]);

  const dailySeries = useMemo(() => {
    const counts = new Map();
    for (let i = days - 1; i >= 0; i--) {
      counts.set(dayKey(new Date(Date.now() - i * 86400000).toISOString()), 0);
    }
    for (const v of visits) {
      const k = dayKey(v.visited_at);
      if (counts.has(k)) counts.set(k, counts.get(k) + 1);
    }
    return [...counts.entries()].map(([key, total]) => ({ day: shortDay(key), total }));
  }, [visits, days]);

  const loginByRole = useMemo(() => {
    const c = { guru: 0, siswa: 0, admin: 0 };
    for (const l of logins) if (c[l.role] != null) c[l.role]++;
    return ['guru', 'siswa', 'admin'].map((role) => ({
      role: ROLE_LABEL[role], key: role, count: c[role], fill: ROLE_COLOR[role],
    }));
  }, [logins]);

  const topUsers = useMemo(() => {
    const map = new Map();
    for (const l of logins) {
      if (!l.user_id) continue;
      const e = map.get(l.user_id) || { nama: l.nama || 'Tanpa nama', role: l.role, count: 0 };
      e.count++;
      e.nama = l.nama || e.nama;
      map.set(l.user_id, e);
    }
    return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 8);
  }, [logins]);

  const uniqueVisitors = useMemo(
    () => new Set(visits.map((v) => v.session_id).filter(Boolean)).size,
    [visits],
  );

  if (loading) return <div className="cms-panel animate-fade-in"><p className="text-muted">Memuat statistik…</p></div>;
  if (error) return <div className="cms-panel animate-fade-in"><div className="analytics-error">{error}</div></div>;

  return (
    <div className="cms-panel animate-fade-in">
      <div className="panel-title-strip">
        <div>
          <h3>Statistik Kunjungan Website</h3>
          <p>Pantau trafik pengunjung serta frekuensi guru &amp; siswa masuk ke website.</p>
        </div>
        <div className="analytics-range">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              className={`range-btn ${days === d ? 'active' : ''}`}
              onClick={() => setDays(d)}
            >
              {d} hari
            </button>
          ))}
        </div>
      </div>

      <div className="cms-stats-grid">
        <div className="cms-stat-box">
          <div className="stat-icon-wrap bg-blue"><Eye size={22} /></div>
          <div className="stat-data">
            <span className="stat-number">{visits.length.toLocaleString('id-ID')}</span>
            <span className="stat-name">Total Page Views</span>
          </div>
        </div>
        <div className="cms-stat-box">
          <div className="stat-icon-wrap bg-green"><Users size={22} /></div>
          <div className="stat-data">
            <span className="stat-number">{uniqueVisitors.toLocaleString('id-ID')}</span>
            <span className="stat-name">Pengunjung Unik</span>
          </div>
        </div>
        <div className="cms-stat-box">
          <div className="stat-icon-wrap bg-purple"><LogIn size={22} /></div>
          <div className="stat-data">
            <span className="stat-number">{logins.length.toLocaleString('id-ID')}</span>
            <span className="stat-name">Total Login</span>
          </div>
        </div>
        <div className="cms-stat-box">
          <div className="stat-icon-wrap bg-orange"><Activity size={22} /></div>
          <div className="stat-data">
            <span className="stat-number">
              {days ? Math.round(visits.length / days).toLocaleString('id-ID') : 0}
            </span>
            <span className="stat-name">Rata-rata / Hari</span>
          </div>
        </div>
      </div>

      <div className="analytics-chart-card mt-4">
        <h4>Kunjungan Harian ({days} hari terakhir)</h4>
        <div className="analytics-chart">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={dailySeries} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="visitFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ea580c" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#ea580c" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} interval="preserveStartEnd" minTickGap={20} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Area type="monotone" dataKey="total" name="Kunjungan" stroke="#ea580c" strokeWidth={2} fill="url(#visitFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="analytics-grid-2 mt-4">
        <div className="analytics-chart-card">
          <h4>Frekuensi Login per Peran</h4>
          <div className="analytics-chart">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={loginByRole} margin={{ top: 10, right: 16, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
                <XAxis dataKey="role" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip cursor={{ fill: '#f8fafc' }} />
                <Bar dataKey="count" name="Login" radius={[6, 6, 0, 0]}>
                  {loginByRole.map((r) => <Cell key={r.key} fill={r.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="analytics-chart-card">
          <h4>Pengguna Paling Aktif</h4>
          {topUsers.length === 0 ? (
            <p className="text-muted analytics-empty">Belum ada data login pada periode ini.</p>
          ) : (
            <ol className="analytics-rank">
              {topUsers.map((u, i) => (
                <li key={i}>
                  <span className="rank-pos">{i + 1}</span>
                  <span className="rank-name">{u.nama}</span>
                  <span className="rank-role" style={{ color: ROLE_COLOR[u.role] || '#64748b' }}>
                    {ROLE_LABEL[u.role] || u.role}
                  </span>
                  <span className="rank-count">{u.count}×</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
