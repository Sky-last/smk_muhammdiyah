import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ShieldCheck, UserPlus, Trash2, KeyRound, RefreshCw, AlertCircle, X, Search,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import Pagination from './ui/Pagination';
import { TableSkeleton } from './ui/Skeleton';
import './AdminPeopleManager.css';

const ROLES = ['admin', 'guru', 'siswa'];
const PAGE_SIZE = 10;

const emptyForm = { nama: '', email: '', role: 'guru', password: '' };

const fmtTanggal = (iso) => (iso
  ? new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
  : '—');

export default function AdminAccountManager({ onNotify }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPw, setResetPw] = useState('');

  const load = useCallback(async () => {
    const { data, error: err } = await supabase.rpc('admin_list_accounts');
    setError('');
    if (err) setError(err.message);
    setRows(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { queueMicrotask(load); }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (roleFilter && (r.role || '') !== roleFilter) return false;
      if (!q) return true;
      return [r.email, r.nama, r.role].some((v) => (v || '').toLowerCase().includes(q));
    });
  }, [rows, search, roleFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pagedRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setModalError('');
    try {
      const { error: err } = await supabase.rpc('admin_create_account', {
        p_email: form.email.trim(),
        p_password: form.password,
        p_nama: form.nama.trim(),
        p_role: form.role,
      });
      if (err) throw err;
      onNotify?.(`Akun ${form.email.trim().toLowerCase()} berhasil dibuat.`);
      setForm(null);
      await load();
    } catch (err) {
      setError(err.message);
      setModalError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRole = async (row, role) => {
    if (role === row.role) return;
    setError('');
    const { error: err } = await supabase.rpc('admin_set_role', {
      p_user_id: row.user_id,
      p_role: role,
    });
    if (err) {
      setError(err.message);
      return;
    }
    onNotify?.(`Role ${row.email} diubah menjadi ${role}.`);
    await load();
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Hapus akun ${row.email} (role: ${row.role})? Data guru/siswa yang tertaut tidak ikut terhapus, hanya tautan akunnya yang dilepas.`)) return;
    setError('');
    const { error: err } = await supabase.rpc('admin_delete_account', { p_user_id: row.user_id });
    if (err) {
      setError(err.message);
      return;
    }
    onNotify?.(`Akun ${row.email} berhasil dihapus.`);
    await load();
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setModalError('');
    try {
      const { error: err } = await supabase.rpc('admin_reset_password', {
        p_user_id: resetTarget.user_id,
        p_password: resetPw,
      });
      if (err) throw err;
      onNotify?.(`Kata sandi ${resetTarget.email} berhasil direset.`);
      setResetTarget(null);
      setResetPw('');
    } catch (err) {
      setError(err.message);
      setModalError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="cms-panel animate-fade-in">
      <div className="panel-title-strip">
        <div>
          <h3>Kelola Akun Pengguna</h3>
          <p>Seluruh akun login (admin, guru, siswa): ganti role, reset sandi, atau hapus akun.</p>
        </div>
        <div className="apm-toolbar">
          <button className="btn btn-outline" onClick={load} title="Muat ulang data">
            <RefreshCw size={15} />
            <span>Refresh</span>
          </button>
          <button
            className="btn btn-primary"
            onClick={() => {
              setError('');
              setModalError('');
              setForm({ ...emptyForm });
            }}
          >
            <UserPlus size={16} />
            <span>Buat Akun</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="apm-error-box" role="alert">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="apm-toolbar mt-4">
        <div className="apm-search-wrap">
          <Search size={15} />
          <input
            className="apm-input"
            placeholder="Cari email / nama / role…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            aria-label="Cari akun"
          />
        </div>
        <select
          className="apm-select"
          style={{ maxWidth: 180 }}
          value={roleFilter}
          onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
          title="Filter berdasarkan role"
        >
          <option value="">Semua role</option>
          {ROLES.map((role) => (
            <option key={role} value={role}>{role}</option>
          ))}
        </select>
        <span className="apm-muted">{filtered.length} dari {rows.length} akun</span>
      </div>

      {loading ? (
        <div className="mt-4">
          <TableSkeleton rows={7} template="1.5fr 1.1fr 120px 150px 190px" withToolbar={false} />
        </div>
      ) : (
        <>
      <div className="cms-table-wrapper mt-4">
        <table className="cms-data-table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Nama</th>
              <th>Role</th>
              <th>Login Terakhir</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan="5" className="text-center py-4">Tidak ada akun yang cocok.</td></tr>
            ) : (
              pagedRows.map((r) => (
                <tr key={r.user_id}>
                  <td><strong>{r.email}</strong></td>
                  <td>{r.nama}</td>
                  <td>
                    <select
                      className="apm-select"
                      style={{ width: 110, padding: '5px 8px' }}
                      value={r.role}
                      onChange={(e) => handleRole(r, e.target.value)}
                      title="Ganti role akun"
                    >
                      {ROLES.map((role) => (
                        <option key={role} value={role} disabled={r.role === '-'}>
                          {role}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="text-muted text-xs">{fmtTanggal(r.login_terakhir)}</td>
                  <td>
                    <div className="apm-row-actions">
                      <button
                        className="apm-btn-small"
                        title="Reset kata sandi"
                        onClick={() => {
                          setError('');
                          setModalError('');
                          setResetPw('');
                          setResetTarget(r);
                        }}
                      >
                        <KeyRound size={13} />
                        Reset Sandi
                      </button>
                      <button
                        className="btn-icon-delete"
                        title="Hapus akun"
                        onClick={() => handleDelete(r)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        page={currentPage}
        pageCount={pageCount}
        onChange={setPage}
        total={filtered.length}
        pageSize={PAGE_SIZE}
        label="akun"
      />
        </>
      )}

      <div className="apm-hint" style={{ marginTop: 14 }}>
        Proteksi bawaan: admin tidak dapat menghapus/menurunkan role akunnya sendiri,
        dan admin terakhir tidak bisa dihapus atau diturunkan — supaya panel
        tidak terkunci permanen.
      </div>

      {form && createPortal(
        <div className="apm-modal-overlay" onClick={() => setForm(null)}>
          <div className="apm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="apm-modal-head">
              <h4>Buat Akun Baru</h4>
              <button className="apm-modal-close" onClick={() => setForm(null)} aria-label="Tutup">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="apm-modal-form">
              <div className="apm-modal-body">
                {modalError && (
                  <div className="apm-error-box" role="alert" style={{ marginBottom: 16 }}>
                    <AlertCircle size={16} />
                    <span>{modalError}</span>
                  </div>
                )}

                <div className="apm-form-grid">
                  <div className="apm-field apm-field-full">
                    <label>Nama lengkap *</label>
                    <input className="apm-input" value={form.nama} onChange={set('nama')} placeholder="Mis. Administrator Baru" required />
                  </div>
                  <div className="apm-field apm-field-full">
                    <label>Email login *</label>
                    <input
                      className="apm-input"
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm((f) => ({ ...f, email: e.target.value.toLowerCase() }))}
                      placeholder="username@smkmuh8.sch.id / NISN@siswa.smkmuh8.sch.id"
                      required
                    />
                  </div>
                  <div className="apm-field">
                    <label>Role *</label>
                    <select className="apm-select" value={form.role} onChange={set('role')}>
                      {ROLES.map((role) => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>
                  </div>
                  <div className="apm-field">
                    <label>Kata sandi awal * (min. 6 karakter)</label>
                    <input className="apm-input" type="text" value={form.password} onChange={set('password')} required minLength={6} />
                  </div>
                  <div className="apm-hint apm-field-full">
                    Supaya sesuai alur login website: guru/admin memakai
                    <code> username@smkmuh8.sch.id</code>, siswa memakai
                    <code> NISN@siswa.smkmuh8.sch.id</code>.
                  </div>
                </div>
              </div>

              <div className="apm-modal-actions">
                <button type="button" className="apm-btn-ghost" onClick={() => setForm(null)}>Batal</button>
                <button type="submit" className="apm-btn-solid" disabled={saving}>
                  <ShieldCheck size={15} />
                  <span>{saving ? 'Membuat…' : 'Buat Akun'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {resetTarget && createPortal(
        <div className="apm-modal-overlay" onClick={() => setResetTarget(null)}>
          <div className="apm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="apm-modal-head">
              <h4>Reset Kata Sandi</h4>
              <button className="apm-modal-close" onClick={() => setResetTarget(null)} aria-label="Tutup">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleReset} className="apm-modal-form">
              <div className="apm-modal-body">
                {modalError && (
                  <div className="apm-error-box" role="alert" style={{ marginBottom: 16 }}>
                    <AlertCircle size={16} />
                    <span>{modalError}</span>
                  </div>
                )}
                <div className="apm-hint" style={{ marginBottom: 14 }}>
                  Akun: <code>{resetTarget.email}</code> ({resetTarget.nama})
                </div>
                <div className="apm-field apm-field-full">
                  <label>Kata sandi baru * (min. 6 karakter)</label>
                  <input
                    className="apm-input"
                    type="text"
                    value={resetPw}
                    onChange={(e) => setResetPw(e.target.value)}
                    placeholder="Kata sandi baru"
                    required
                    minLength={6}
                    autoFocus
                  />
                </div>
              </div>
              <div className="apm-modal-actions">
                <button type="button" className="apm-btn-ghost" onClick={() => setResetTarget(null)}>Batal</button>
                <button type="submit" className="apm-btn-solid" disabled={saving}>
                  <KeyRound size={15} />
                  <span>{saving ? 'Memproses…' : 'Reset Sandi'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
