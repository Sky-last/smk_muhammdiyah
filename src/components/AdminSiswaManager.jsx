import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  GraduationCap, UserPlus, Edit3, Trash2, KeyRound, RefreshCw, AlertCircle, X, UserCheck, Search,
  School, Users, ArrowLeft, ChevronRight,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import Pagination from './ui/Pagination';
import Skeleton, { TableSkeleton } from './ui/Skeleton';
import './AdminPeopleManager.css';

const PAGE_SIZE = 10;
const ROMAN_TINGKAT = { 10: 'X', 11: 'XI', 12: 'XII' };
const TANPA_KELAS = 'tanpa-kelas';

const emptyForm = {
  nama: '',
  nisn: '',
  class_id: '',
  no_hp: '',
  alamat: '',
  buat_akun: true,
  password: '',
};

const tingkatLabel = (t) => ROMAN_TINGKAT[t] || (t ? String(t) : '-');

export default function AdminSiswaManager({ onNotify }) {
  const [rows, setRows] = useState([]);
  const [classes, setClasses] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPw, setResetPw] = useState('');
  const [search, setSearch] = useState('');
  const [selectedClassId, setSelectedClassId] = useState(null);
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    const [sRes, cRes, aRes] = await Promise.all([
      supabase
        .from('students')
        .select('id, nisn, nis, nama, no_hp, alamat, profile_id, class_id, classes(nama)')
        .order('nama'),
      supabase
        .from('classes')
        .select('id, nama, tingkat, tahun_ajaran, major_id, majors(kode, nama)')
        .order('tingkat')
        .order('nama'),
      supabase.rpc('admin_list_accounts'),
    ]);
    setError('');
    if (sRes.error) setError('Gagal memuat data siswa: ' + sRes.error.message);
    if (cRes.error) setError((prev) => prev || 'Gagal memuat daftar kelas: ' + cRes.error.message);
    setRows(sRes.data || []);
    setClasses(cRes.data || []);
    setAccounts(aRes.data || []);
    setLoading(false);
  }, []);

  useEffect(() => { queueMicrotask(load); }, [load]);

  const accByProfile = {};
  accounts.forEach((a) => { accByProfile[a.user_id] = a; });

  const classGroups = useMemo(() => {
    const groups = new Map();
    classes.forEach((c) => {
      const label = c.majors
        ? `${c.majors.kode || ''} — ${c.majors.nama || 'Tanpa nama jurusan'}`.trim()
        : 'Tanpa Jurusan';
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(c);
    });
    return [...groups.entries()];
  }, [classes]);

  const studentsByClass = useMemo(() => {
    const map = new Map();
    rows.forEach((s) => {
      const key = s.class_id || TANPA_KELAS;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(s);
    });
    return map;
  }, [rows]);

  const countAccounts = (list) => list.filter((s) => s.profile_id && accByProfile[s.profile_id]).length;

  const detailClass = selectedClassId === TANPA_KELAS
    ? { id: TANPA_KELAS, nama: 'Tanpa Kelas', tingkat: null, tahun_ajaran: null, majors: null }
    : classes.find((c) => c.id === selectedClassId) || null;

  const openClass = (id) => {
    setSelectedClassId(id);
    setSearch('');
    setPage(1);
  };

  const backToOverview = () => {
    setSelectedClassId(null);
    setSearch('');
    setPage(1);
  };

  const openAddForm = () => {
    setError('');
    setModalError('');
    setForm({
      mode: 'add',
      ...emptyForm,
      class_id: detailClass && detailClass.id !== TANPA_KELAS ? detailClass.id : '',
    });
  };

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  /* ------------------------- Tampilan ringkasan kelas ------------------------- */

  const filteredClassGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return classGroups;
    return classGroups
      .map(([label, items]) => [
        label,
        items.filter((c) => [
          c.nama, c.majors?.kode, c.majors?.nama, label,
          tingkatLabel(c.tingkat), String(c.tingkat || ''), c.tahun_ajaran,
        ].some((v) => (v || '').toLowerCase().includes(q))),
      ])
      .filter(([, items]) => items.length > 0);
  }, [classGroups, search]);

  const unassigned = studentsByClass.get(TANPA_KELAS) || [];
  const showUnassignedCard = unassigned.length > 0
    && (!search.trim() || 'tanpa kelas'.includes(search.trim().toLowerCase()));
  const overviewMatchCount = filteredClassGroups.reduce((n, [, items]) => n + items.length, 0)
    + (showUnassignedCard ? 1 : 0);

  /* ------------------------- Tampilan siswa per kelas ------------------------- */

  const detailRows = useMemo(
    () => (selectedClassId ? studentsByClass.get(selectedClassId) || [] : []),
    [studentsByClass, selectedClassId],
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return detailRows;
    return detailRows.filter((s) => [s.nama, s.nisn, s.nis, s.no_hp]
      .some((v) => (v || '').toLowerCase().includes(q)));
  }, [detailRows, search]);

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pagedRows = filteredRows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setModalError('');
    try {
      if (form.mode === 'add') {
        const { error: err } = await supabase.rpc('admin_create_siswa', {
          p_nama: form.nama.trim(),
          p_nisn: form.nisn.trim(),
          p_class_id: form.class_id || null,
          p_no_hp: form.no_hp.trim() || null,
          p_alamat: form.alamat.trim() || null,
          p_password: form.password || null,
          p_buat_akun: form.buat_akun,
        });
        if (err) throw err;
        onNotify?.(form.buat_akun
          ? 'Siswa baru beserta akun LMS-nya berhasil dibuat.'
          : 'Data siswa baru berhasil ditambahkan.');
      } else {
        const { error: err } = await supabase
          .from('students')
          .update({
            nama: form.nama.trim(),
            nisn: form.nisn.trim(),
            class_id: form.class_id || null,
            no_hp: form.no_hp.trim() || null,
            alamat: form.alamat.trim() || null,
          })
          .eq('id', form.id);
        if (err) throw err;
        onNotify?.('Data siswa berhasil diperbarui.');
      }
      setForm(null);
      await load();
    } catch (err) {
      setError(err.message);
      setModalError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    const acc = row.profile_id ? accByProfile[row.profile_id] : null;
    const pesan = acc
      ? `Hapus siswa "${row.nama}" (${row.nisn || row.nis}) SEKALIGUS akun LMS ${acc.email}? Riwayat tugas & nilainya mengikuti kebijakan database.`
      : `Hapus siswa "${row.nama}" (${row.nisn || row.nis}) dari data?`;
    if (!window.confirm(pesan)) return;
    setError('');
    try {
      if (acc) {
        const { error: err } = await supabase.rpc('admin_delete_account', { p_user_id: acc.user_id });
        if (err) throw err;
      }
      const { error: err2 } = await supabase.from('students').delete().eq('id', row.id);
      if (err2) throw err2;
      onNotify?.('Data siswa berhasil dihapus.');
      await load();
    } catch (err) {
      setError(err.message);
    }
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

  const renderClassCard = (c) => {
    const list = studentsByClass.get(c.id) || [];
    const accCount = countAccounts(list);
    return (
      <button
        key={c.id}
        type="button"
        className="asm-class-card"
        onClick={() => openClass(c.id)}
        title={`Lihat siswa kelas ${c.nama}`}
      >
        <span className="asm-class-card-top">
          <span className="asm-class-icon"><School size={18} /></span>
          <span className="asm-class-name">{c.nama}</span>
          <ChevronRight size={16} className="asm-class-chevron" />
        </span>
        <span className="asm-class-meta">
          Tingkat {tingkatLabel(c.tingkat)}
          {c.tahun_ajaran ? ` · TA ${c.tahun_ajaran}` : ''}
        </span>
        <span className="asm-class-stats">
          <span className={`asm-stat ${list.length === 0 ? 'asm-stat-empty' : ''}`}>
            <Users size={12} />
            {list.length} siswa
          </span>
          <span className="asm-stat asm-stat-accounts">
            <UserCheck size={12} />
            {accCount} akun
          </span>
        </span>
      </button>
    );
  };

  return (
    <div className="cms-panel animate-fade-in">
      <div className="panel-title-strip">
        <div>
          <h3>Data Siswa & Akun LMS</h3>
          <p>
            {detailClass
              ? `Siswa kelas ${detailClass.nama} (${detailRows.length} data) — kelola data sekaligus akun login LMS.`
              : `Pilih kelas untuk melihat data siswanya (${rows.length} siswa · ${classes.length} kelas).`}
          </p>
        </div>
        <div className="apm-toolbar">
          <button className="btn btn-outline" onClick={load} title="Muat ulang data">
            <RefreshCw size={15} />
            <span>Refresh</span>
          </button>
          <button className="btn btn-primary" onClick={openAddForm}>
            <UserPlus size={16} />
            <span>Tambah Siswa</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="apm-error-box" role="alert">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {!detailClass && classes.length === 0 && !loading && (
        <div className="apm-hint" style={{ marginTop: 12 }}>
          Belum ada kelas di database. Tambahkan lewat menu <strong>Kelas</strong> di sidebar
          sebelum membagi siswa ke rombongan belajar.
        </div>
      )}

      {loading ? (
        detailClass ? (
          <div className="mt-4">
            <TableSkeleton rows={7} template="80px 1.4fr 1fr 1.3fr 170px" withToolbar={false} />
          </div>
        ) : (
          <div className="asm-class-grid mt-4" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} height={112} borderRadius={14} variant="glass" />
            ))}
          </div>
        )
      ) : detailClass ? (
        <>
          <div className="asm-detail-head">
            <button type="button" className="asm-back-btn" onClick={backToOverview}>
              <ArrowLeft size={14} />
              <span>Semua Kelas</span>
            </button>
            <div className="asm-detail-title">
              <h4>{detailClass.nama}</h4>
              <p>
                {detailClass.id === TANPA_KELAS
                  ? 'Siswa yang belum ditempatkan ke kelas mana pun.'
                  : [
                    detailClass.majors ? `${detailClass.majors.kode || ''} ${detailClass.majors.nama || ''}`.trim() : 'Tanpa jurusan',
                    `Tingkat ${tingkatLabel(detailClass.tingkat)}`,
                    detailClass.tahun_ajaran ? `TA ${detailClass.tahun_ajaran}` : null,
                  ].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="asm-detail-stats">
              <span className="asm-stat">
                <Users size={12} />
                {detailRows.length} siswa
              </span>
              <span className="asm-stat asm-stat-accounts">
                <UserCheck size={12} />
                {countAccounts(detailRows)} akun LMS
              </span>
            </div>
          </div>

          <div className="apm-toolbar mt-4">
            <div className="apm-search-wrap">
              <Search size={15} />
              <input
                className="apm-input"
                placeholder="Cari nama / NISN / no. HP di kelas ini…"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                aria-label="Cari siswa di kelas ini"
              />
            </div>
            <span className="apm-muted">{filteredRows.length} dari {detailRows.length} siswa</span>
          </div>

          <div className="cms-table-wrapper mt-4">
            <table className="cms-data-table">
              <thead>
                <tr>
                  <th>NISN</th>
                  <th>Nama</th>
                  <th>No. HP</th>
                  <th>Akun LMS</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.length === 0 ? (
                  <tr><td colSpan="5" className="text-center py-4">
                    {search
                      ? 'Tidak ada siswa yang cocok dengan pencarian.'
                      : 'Belum ada siswa di kelas ini. Klik "Tambah Siswa" untuk menambahkan.'}
                  </td></tr>
                ) : (
                  pagedRows.map((s) => {
                    const acc = s.profile_id ? accByProfile[s.profile_id] : null;
                    return (
                      <tr key={s.id}>
                        <td>{s.nisn || s.nis || '-'}</td>
                        <td><strong>{s.nama}</strong></td>
                        <td>{s.no_hp || '-'}</td>
                        <td>
                          {acc ? (
                            <span className="apm-badge apm-badge-ok">
                              <UserCheck size={12} />
                              {acc.email}
                            </span>
                          ) : (
                            <span className="apm-badge apm-badge-none">Belum punya akun</span>
                          )}
                        </td>
                        <td>
                          <div className="apm-row-actions">
                            <button
                              className="apm-btn-small"
                              title="Edit data siswa"
                              onClick={() => {
                                setError('');
                                setModalError('');
                                setForm({
                                  mode: 'edit',
                                  id: s.id,
                                  nama: s.nama || '',
                                  nisn: s.nisn || s.nis || '',
                                  class_id: s.class_id || '',
                                  no_hp: s.no_hp || '',
                                  alamat: s.alamat || '',
                                });
                              }}
                            >
                              <Edit3 size={13} />
                              Edit
                            </button>
                            {acc && (
                              <button
                                className="apm-btn-small"
                                title="Reset kata sandi akun"
                                onClick={() => {
                                  setError('');
                                  setModalError('');
                                  setResetPw('');
                                  setResetTarget(acc);
                                }}
                              >
                                <KeyRound size={13} />
                                Reset Sandi
                              </button>
                            )}
                            <button
                              className="btn-icon-delete"
                              title="Hapus siswa"
                              onClick={() => handleDelete(s)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            page={currentPage}
            pageCount={pageCount}
            onChange={setPage}
            total={filteredRows.length}
            pageSize={PAGE_SIZE}
            label="siswa"
          />
        </>
      ) : (
        <>
          <div className="apm-toolbar mt-4">
            <div className="apm-search-wrap">
              <Search size={15} />
              <input
                className="apm-input"
                placeholder="Cari kelas / jurusan…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Cari kelas"
              />
            </div>
            <span className="apm-muted">Klik kelas untuk melihat data siswanya</span>
          </div>

          {overviewMatchCount === 0 ? (
            <div className="apm-hint" style={{ marginTop: 16 }}>
              {search.trim()
                ? 'Tidak ada kelas yang cocok dengan pencarian.'
                : 'Belum ada data kelas untuk ditampilkan.'}
            </div>
          ) : (
            filteredClassGroups.map(([majorLabel, items]) => (
              <div key={majorLabel} className="asm-major-group">
                <div className="asm-major-label">
                  <span>{majorLabel}</span>
                  <span className="asm-major-count">{items.length} kelas</span>
                </div>
                <div className="asm-class-grid">
                  {items.map(renderClassCard)}
                </div>
              </div>
            ))
          )}

          {showUnassignedCard && (
            <div className="asm-major-group">
              <div className="asm-major-label">
                <span>Belum Ditempatkan</span>
                <span className="asm-major-count">{unassigned.length} siswa</span>
              </div>
              <div className="asm-class-grid">
                <button
                  type="button"
                  className="asm-class-card asm-class-card-unassigned"
                  onClick={() => openClass(TANPA_KELAS)}
                  title="Lihat siswa tanpa kelas"
                >
                  <span className="asm-class-card-top">
                    <span className="asm-class-icon"><Users size={18} /></span>
                    <span className="asm-class-name">Tanpa Kelas</span>
                    <ChevronRight size={16} className="asm-class-chevron" />
                  </span>
                  <span className="asm-class-meta">Siswa yang belum punya rombongan belajar.</span>
                  <span className="asm-class-stats">
                    <span className="asm-stat asm-stat-empty">
                      <Users size={12} />
                      {unassigned.length} siswa
                    </span>
                    <span className="asm-stat asm-stat-accounts">
                      <UserCheck size={12} />
                      {countAccounts(unassigned)} akun
                    </span>
                  </span>
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {form && createPortal(
        <div className="apm-modal-overlay" onClick={() => setForm(null)}>
          <div className="apm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="apm-modal-head">
              <h4>{form.mode === 'add' ? 'Tambah Siswa Baru' : 'Edit Data Siswa'}</h4>
              <button className="apm-modal-close" onClick={() => setForm(null)} aria-label="Tutup">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="apm-modal-form">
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
                    <input className="apm-input" value={form.nama} onChange={set('nama')} placeholder="Mis. Rian Pratama" required />
                  </div>
                  <div className="apm-field">
                    <label>NISN *</label>
                    <input
                      className="apm-input"
                      value={form.nisn}
                      onChange={(e) => setForm((f) => ({ ...f, nisn: e.target.value.replace(/[^0-9]/g, '') }))}
                      placeholder="10 digit NISN"
                      required
                    />
                  </div>
                  <div className="apm-field">
                    <label>Kelas</label>
                    <select className="apm-select" value={form.class_id} onChange={set('class_id')}>
                      <option value="">— Tanpa kelas —</option>
                      {classGroups.map(([majorLabel, items]) => (
                        <optgroup key={majorLabel} label={majorLabel}>
                          {items.map((c) => (
                            <option key={c.id} value={c.id}>{c.nama}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    <span className="apm-hint" style={{ marginTop: 6 }}>
                      Daftar kelas dikelola lewat menu <strong>Kelas</strong> di sidebar.
                    </span>
                  </div>
                  <div className="apm-field">
                    <label>No. HP / WhatsApp</label>
                    <input className="apm-input" value={form.no_hp} onChange={set('no_hp')} placeholder="08xxxxxxxxxx" />
                  </div>
                  <div className="apm-field">
                    <label>Alamat</label>
                    <input className="apm-input" value={form.alamat} onChange={set('alamat')} placeholder="Kec., Kota" />
                  </div>

                  {form.mode === 'add' && (
                    <>
                      <label className="apm-checkbox apm-field-full">
                        <input
                          type="checkbox"
                          checked={form.buat_akun}
                          onChange={(e) => setForm((f) => ({ ...f, buat_akun: e.target.checked }))}
                        />
                        Sekalian buatkan akun login LMS siswa
                      </label>
                      {form.buat_akun && (
                        <div className="apm-account-box apm-field-full">
                          <div className="apm-field">
                            <label>Kata sandi awal * (min. 6 karakter)</label>
                            <input className="apm-input" type="text" value={form.password} onChange={set('password')} placeholder="mis. mapan2026" required minLength={6} />
                          </div>
                          <div className="apm-hint" style={{ marginTop: 8 }}>
                            Akun dibuat sebagai <code>{(form.nisn || 'NISN')}@siswa.smkmuh8.sch.id</code> dengan
                            role <code>siswa</code> — format login LMS.
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="apm-modal-actions">
                <button type="button" className="apm-btn-ghost" onClick={() => setForm(null)}>Batal</button>
                <button type="submit" className="apm-btn-solid" disabled={saving}>
                  <GraduationCap size={15} />
                  <span>{saving ? 'Menyimpan…' : form.mode === 'add' ? 'Simpan & Buat' : 'Simpan Perubahan'}</span>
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