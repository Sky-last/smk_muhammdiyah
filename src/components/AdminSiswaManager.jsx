import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  GraduationCap, UserPlus, Edit3, Trash2, KeyRound, RefreshCw, AlertCircle, X, UserCheck, School, Search,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import Pagination from './ui/Pagination';
import { TableSkeleton } from './ui/Skeleton';
import './AdminPeopleManager.css';

const PAGE_SIZE = 10;

const emptyForm = {
  nama: '',
  nisn: '',
  class_id: '',
  no_hp: '',
  alamat: '',
  buat_akun: true,
  password: '',
};

const ROMAN_TINGKAT = { 10: 'X', 11: 'XI', 12: 'XII' };

// Tahun ajaran dimulai Juli; sebelum Juli masih tahun ajaran sebelumnya.
const currentAcademicYear = () => {
  const now = new Date();
  const start = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  return `${start}/${start + 1}`;
};

const emptyClassForm = () => ({
  mode: 'add',
  major_id: '',
  tingkat: '10',
  nama: '',
  tahun_ajaran: currentAcademicYear(),
});

export default function AdminSiswaManager({ onNotify }) {
  const [rows, setRows] = useState([]);
  const [classes, setClasses] = useState([]);
  const [majors, setMajors] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPw, setResetPw] = useState('');
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [classForm, setClassForm] = useState(() => emptyClassForm());
  const [classSaving, setClassSaving] = useState(false);
  const [classError, setClassError] = useState('');
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    const [sRes, cRes, mRes, aRes] = await Promise.all([
      supabase
        .from('students')
        .select('id, nisn, nis, nama, no_hp, alamat, profile_id, class_id, classes(nama)')
        .order('nama'),
      supabase
        .from('classes')
        .select('id, nama, tingkat, tahun_ajaran, major_id, majors(kode, nama)')
        .order('tingkat')
        .order('nama'),
      supabase
        .from('majors')
        .select('id, kode, nama')
        .order('kode'),
      supabase.rpc('admin_list_accounts'),
    ]);
    setError('');
    if (sRes.error) setError('Gagal memuat data siswa: ' + sRes.error.message);
    if (cRes.error) setError((prev) => prev || 'Gagal memuat daftar kelas: ' + cRes.error.message);
    if (mRes.error) setError((prev) => prev || 'Gagal memuat daftar jurusan: ' + mRes.error.message);
    setRows(sRes.data || []);
    setClasses(cRes.data || []);
    setMajors(mRes.data || []);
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

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((s) => {
      if (classFilter && s.class_id !== classFilter) return false;
      if (!q) return true;
      return [s.nama, s.nisn, s.nis, s.classes?.nama, s.no_hp]
        .some((v) => (v || '').toLowerCase().includes(q));
    });
  }, [rows, search, classFilter]);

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

  const openClassManager = () => {
    setClassError('');
    setClassForm(emptyClassForm());
    setClassModalOpen(true);
  };

  const editClass = (c) => {
    setClassError('');
    setClassForm({
      mode: 'edit',
      id: c.id,
      major_id: c.major_id || '',
      tingkat: c.tingkat ? String(c.tingkat) : '',
      nama: c.nama || '',
      tahun_ajaran: c.tahun_ajaran || currentAcademicYear(),
    });
  };

  const setClass = (key) => (e) => setClassForm((f) => ({ ...f, [key]: e.target.value }));

  const handleClassSubmit = async (e) => {
    e.preventDefault();
    if (classSaving) return;
    const nama = classForm.nama.trim();
    const tahunAjaran = classForm.tahun_ajaran.trim();
    if (!nama) {
      setClassError('Nama kelas wajib diisi.');
      return;
    }
    if (!tahunAjaran) {
      setClassError('Tahun ajaran wajib diisi.');
      return;
    }
    const duplicate = classes.some((c) =>
      c.id !== classForm.id &&
      (c.nama || '').trim().toLowerCase() === nama.toLowerCase() &&
      (c.tahun_ajaran || '').trim() === tahunAjaran
    );
    if (duplicate) {
      setClassError('Kelas dengan nama dan tahun ajaran yang sama sudah ada.');
      return;
    }

    setClassSaving(true);
    setClassError('');
    const payload = {
      nama,
      tingkat: classForm.tingkat ? Number(classForm.tingkat) : null,
      tahun_ajaran: tahunAjaran,
      major_id: classForm.major_id || null,
    };

    try {
      if (classForm.mode === 'edit') {
        const { error: err } = await supabase.from('classes').update(payload).eq('id', classForm.id);
        if (err) throw err;
        onNotify?.('Data kelas berhasil diperbarui.');
      } else {
        const { data: created, error: err } = await supabase
          .from('classes')
          .insert(payload)
          .select('id')
          .single();
        if (err) throw err;
        if (created?.id) {
          setForm((f) => (f ? { ...f, class_id: created.id } : f));
        }
        onNotify?.('Kelas baru berhasil ditambahkan.');
      }
      await load();
      setClassForm(emptyClassForm());
    } catch (err) {
      setClassError(err.message);
    } finally {
      setClassSaving(false);
    }
  };

  return (
    <div className="cms-panel animate-fade-in">
      <div className="panel-title-strip">
        <div>
          <h3>Data Siswa & Akun LMS</h3>
          <p>Kelola data peserta didik sekaligus akun login LMS ({rows.length} data).</p>
        </div>
        <div className="apm-toolbar">
          <button className="btn btn-outline" onClick={load} title="Muat ulang data">
            <RefreshCw size={15} />
            <span>Refresh</span>
          </button>
          <button className="btn btn-outline" onClick={openClassManager} title="Tambah atau ubah pilihan kelas">
            <School size={15} />
            <span>Kelola Kelas</span>
          </button>
          <button
            className="btn btn-primary"
            onClick={() => {
              setError('');
              setModalError('');
              setForm({ mode: 'add', ...emptyForm });
            }}
          >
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

      {classes.length === 0 && !loading && (
        <div className="apm-hint" style={{ marginTop: 12 }}>
          Belum ada kelas di database. Klik <strong>Kelola Kelas</strong> untuk menambahkan
          pilihan kelas pertama, atau jalankan <code>md/supabase_seed_classes.sql</code> untuk
          membuat kelas X–XII semua jurusan sekaligus.
        </div>
      )}

      <div className="apm-toolbar mt-4">
        <div className="apm-search-wrap">
          <Search size={15} />
          <input
            className="apm-input"
            placeholder="Cari nama / NISN / kelas / no. HP…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            aria-label="Cari siswa"
          />
        </div>
        <select
          className="apm-select"
          style={{ maxWidth: 260 }}
          value={classFilter}
          onChange={(e) => { setClassFilter(e.target.value); setPage(1); }}
          title="Filter berdasarkan kelas"
        >
          <option value="">Semua kelas</option>
          {classGroups.map(([majorLabel, items]) => (
            <optgroup key={majorLabel} label={majorLabel}>
              {items.map((c) => (
                <option key={c.id} value={c.id}>{c.nama}</option>
              ))}
            </optgroup>
          ))}
        </select>
        <span className="apm-muted">{filteredRows.length} dari {rows.length} siswa</span>
      </div>

      {loading ? (
        <div className="mt-4">
          <TableSkeleton rows={7} template="80px 1.4fr 1fr 1fr 1.3fr 170px" withToolbar={false} />
        </div>
      ) : (
        <>
      <div className="cms-table-wrapper mt-4">
        <table className="cms-data-table">
          <thead>
            <tr>
              <th>NISN</th>
              <th>Nama</th>
              <th>Kelas</th>
              <th>No. HP</th>
              <th>Akun LMS</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.length === 0 ? (
              <tr><td colSpan="6" className="text-center py-4">
                {search || classFilter ? 'Tidak ada siswa yang cocok dengan filter.' : 'Belum ada data siswa.'}
              </td></tr>
            ) : (
              pagedRows.map((s) => {
                const acc = s.profile_id ? accByProfile[s.profile_id] : null;
                return (
                  <tr key={s.id}>
                    <td>{s.nisn || s.nis || '-'}</td>
                    <td><strong>{s.nama}</strong></td>
                    <td>{s.classes?.nama || '-'}</td>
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
                    <div className="apm-field-head">
                      <label>Kelas</label>
                      <button type="button" className="apm-inline-link" onClick={openClassManager}>
                        + Kelola Kelas
                      </button>
                    </div>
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
                      Kelas dikelompokkan per jurusan. Tambah atau ubah pilihan lewat Kelola Kelas.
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

      {classModalOpen && createPortal(
        <div className="apm-modal-overlay" onClick={() => setClassModalOpen(false)}>
          <div className="apm-modal apm-modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="apm-modal-head">
              <h4>{classForm.mode === 'edit' ? 'Ubah Data Kelas' : 'Kelola Kelas'}</h4>
              <button className="apm-modal-close" onClick={() => setClassModalOpen(false)} aria-label="Tutup">
                <X size={18} />
              </button>
            </div>

            <form className="apm-modal-form" onSubmit={handleClassSubmit}>
              <div className="apm-modal-body">
                {classError && (
                  <div className="apm-error-box" role="alert" style={{ marginBottom: 16 }}>
                    <AlertCircle size={16} />
                    <span>{classError}</span>
                  </div>
                )}

                <div className="apm-form-grid">
                  <div className="apm-field">
                    <label>Jurusan</label>
                    <select className="apm-select" value={classForm.major_id} onChange={setClass('major_id')}>
                      <option value="">— Tanpa jurusan —</option>
                      {majors.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.kode ? `${m.kode} — ${m.nama}` : m.nama}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="apm-field">
                    <label>Tingkat</label>
                    <select className="apm-select" value={classForm.tingkat} onChange={setClass('tingkat')}>
                      <option value="10">X (Kelas 10)</option>
                      <option value="11">XI (Kelas 11)</option>
                      <option value="12">XII (Kelas 12)</option>
                    </select>
                  </div>
                  <div className="apm-field">
                    <label>Nama kelas *</label>
                    <input
                      className="apm-input"
                      value={classForm.nama}
                      onChange={setClass('nama')}
                      placeholder="Mis. X TKJ 2"
                      required
                    />
                  </div>
                  <div className="apm-field">
                    <label>Tahun ajaran *</label>
                    <input
                      className="apm-input"
                      value={classForm.tahun_ajaran}
                      onChange={setClass('tahun_ajaran')}
                      placeholder="2026/2027"
                      required
                    />
                  </div>
                </div>

                <div className="apm-class-list">
                  <div className="apm-class-list-head">
                    <h5>Daftar Kelas</h5>
                    <span>{classes.length} kelas</span>
                  </div>
                  <div className="apm-class-table-wrap">
                    <table className="apm-class-table">
                      <thead>
                        <tr>
                          <th>Nama Kelas</th>
                          <th>Tingkat</th>
                          <th>Jurusan</th>
                          <th>Tahun Ajaran</th>
                          <th aria-label="Aksi" />
                        </tr>
                      </thead>
                      <tbody>
                        {classes.length === 0 ? (
                          <tr>
                            <td colSpan="5" className="apm-loading-row">
                              Belum ada kelas. Tambahkan lewat form di atas.
                            </td>
                          </tr>
                        ) : (
                          classes.map((c) => (
                            <tr key={c.id}>
                              <td><strong>{c.nama}</strong></td>
                              <td>{ROMAN_TINGKAT[c.tingkat] || '-'}</td>
                              <td>{c.majors?.nama || 'Tanpa jurusan'}</td>
                              <td>{c.tahun_ajaran || '-'}</td>
                              <td>
                                <button
                                  type="button"
                                  className="apm-btn-small"
                                  onClick={() => editClass(c)}
                                >
                                  <Edit3 size={12} />
                                  Edit
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="apm-modal-actions">
                {classForm.mode === 'edit' && (
                  <button type="button" className="apm-btn-ghost" onClick={() => setClassForm(emptyClassForm())}>
                    Batal Edit
                  </button>
                )}
                <button type="button" className="apm-btn-ghost" onClick={() => setClassModalOpen(false)}>
                  Tutup
                </button>
                <button type="submit" className="apm-btn-solid" disabled={classSaving}>
                  <School size={15} />
                  <span>
                    {classSaving ? 'Menyimpan…' : classForm.mode === 'edit' ? 'Simpan Perubahan' : 'Tambah Kelas'}
                  </span>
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
