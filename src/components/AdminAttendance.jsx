import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Users, AlertTriangle, Search,
  CheckCircle2, Download, ChevronLeft, ChevronRight,
  School, ArrowLeft,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { ListSkeleton } from './ui/Skeleton';
import './AdminAttendance.css';

const STATUS = [
  { key: 'hadir', label: 'Hadir', short: 'H' },
  { key: 'terlambat', label: 'Terlambat', short: 'T' },
  { key: 'izin', label: 'Izin', short: 'I' },
  { key: 'sakit', label: 'Sakit', short: 'S' },
  { key: 'alpa', label: 'Alpa', short: 'A' },
];

const ROMAN_TINGKAT = { 10: 'X', 11: 'XI', 12: 'XII' };
const TANPA_KELAS = 'tanpa-kelas';
const ITEMS_PER_PAGE = 10;

const pad = (n) => String(n).padStart(2, '0');
const toDateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const awalBulan = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`;
};

const tingkatLabel = (t) => ROMAN_TINGKAT[t] || (t ? String(t) : '-');

const emptyCounts = () => ({ hadir: 0, terlambat: 0, izin: 0, sakit: 0, alpa: 0, total: 0 });

const sumRekap = (list) => {
  const c = emptyCounts();
  list.forEach((r) => {
    STATUS.forEach((st) => { c[st.key] += r[st.key]; });
    c.total += r.total;
  });
  const masuk = c.hadir + c.terlambat;
  return { ...c, persen: c.total ? Math.round((masuk / c.total) * 100) : 0 };
};

export default function AdminAttendance() {
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedClassId, setSelectedClassId] = useState(null);
  const [dari, setDari] = useState(awalBulan);
  const [sampai, setSampai] = useState(() => toDateKey(new Date()));
  const [cari, setCari] = useState('');
  const [page, setPage] = useState(1);

  const loadData = useCallback(async () => {
    try {
      const [cls, stu, att] = await Promise.all([
        supabase
          .from('classes')
          .select('id, nama, tingkat, tahun_ajaran, major_id, majors(kode, nama)')
          .order('tingkat')
          .order('nama'),
        supabase.from('students').select('id, nama, nisn, class_id').order('nama'),
        supabase
          .from('attendance')
          .select('id, student_id, class_id, schedule_id, tanggal, status, metode')
          .gte('tanggal', dari)
          .lte('tanggal', sampai)
          .order('tanggal', { ascending: false })
          .limit(5000),
      ]);
      setError('');
      if (cls.error) throw cls.error;
      if (stu.error) throw stu.error;
      if (att.error) throw att.error;
      setClasses(cls.data || []);
      setStudents(stu.data || []);
      setAttendance(att.data || []);
    } catch (err) {
      setError(err.message || 'Gagal memuat data presensi.');
    } finally {
      setLoading(false);
    }
  }, [dari, sampai]);

  useEffect(() => { queueMicrotask(loadData); }, [loadData]);

  const namaKelas = useMemo(
    () => new Map(classes.map((c) => [c.id, c.nama])),
    [classes],
  );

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

  const rekapAll = useMemo(() => {
    const byStudent = new Map();
    attendance.forEach((a) => {
      let row = byStudent.get(a.student_id);
      if (!row) {
        row = emptyCounts();
        byStudent.set(a.student_id, row);
      }
      row.total += 1;
      if (row[a.status] != null) row[a.status] += 1;
    });

    return students.map((s) => {
      const r = byStudent.get(s.id) || emptyCounts();
      const masuk = r.hadir + r.terlambat;
      return {
        ...s,
        kelas_nama: namaKelas.get(s.class_id) || '-',
        ...r,
        persen: r.total ? Math.round((masuk / r.total) * 100) : 0,
      };
    }).sort((a, b) => b.persen - a.persen || a.nama.localeCompare(b.nama));
  }, [attendance, students, namaKelas]);

  const rekapByClass = useMemo(() => {
    const map = new Map();
    rekapAll.forEach((r) => {
      const key = r.class_id || TANPA_KELAS;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
    });
    return map;
  }, [rekapAll]);

  const detailClass = selectedClassId === TANPA_KELAS
    ? { id: TANPA_KELAS, nama: 'Tanpa Kelas', tingkat: null, tahun_ajaran: null, majors: null }
    : classes.find((c) => c.id === selectedClassId) || null;
  const inDetail = Boolean(detailClass);

  const openClass = (id) => {
    setSelectedClassId(id);
    setCari('');
    setPage(1);
  };

  const backToOverview = () => {
    setSelectedClassId(null);
    setCari('');
    setPage(1);
  };

  /* ------------------------- Ringkasan kelas (overview) ------------------------- */

  const filteredClassGroups = useMemo(() => {
    const q = cari.trim().toLowerCase();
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
  }, [classGroups, cari]);

  const unassigned = rekapByClass.get(TANPA_KELAS) || [];
  const showUnassignedCard = unassigned.length > 0
    && (!cari.trim() || 'tanpa kelas'.includes(cari.trim().toLowerCase()));
  const overviewMatchCount = filteredClassGroups.reduce((n, [, items]) => n + items.length, 0)
    + (showUnassignedCard ? 1 : 0);

  /* ------------------------- Rekap siswa per kelas (detail) ------------------------- */

  const detailRows = useMemo(
    () => (selectedClassId ? rekapByClass.get(selectedClassId) || [] : []),
    [rekapByClass, selectedClassId],
  );

  const rekap = useMemo(() => {
    const q = cari.trim().toLowerCase();
    if (!q) return detailRows;
    return detailRows.filter((s) => (s.nama || '').toLowerCase().includes(q) || (s.nisn || '').includes(q));
  }, [detailRows, cari]);

  const ringkasan = useMemo(
    () => sumRekap(inDetail ? rekap : rekapAll),
    [inDetail, rekap, rekapAll],
  );

  const exportRows = inDetail ? rekap : rekapAll;

  const exportCsv = () => {
    const header = ['Nama', 'NISN', 'Kelas', 'Hadir', 'Terlambat', 'Izin', 'Sakit', 'Alpa', 'Total', 'Persentase'];
    const lines = [header.join(';')].concat(
      exportRows.map((r) => [
        r.nama, r.nisn || '', r.kelas_nama,
        r.hadir, r.terlambat, r.izin, r.sakit, r.alpa, r.total, `${r.persen}%`,
      ].join(';')),
    );
    const scope = inDetail
      ? detailClass.nama.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
      : 'semua-kelas';
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-presensi-${scope}-${dari}-${sampai}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalPages = Math.max(1, Math.ceil(rekap.length / ITEMS_PER_PAGE));
  const currentPage = Math.min(Math.max(1, page), totalPages);

  const pagedRekap = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return rekap.slice(start, start + ITEMS_PER_PAGE);
  }, [rekap, currentPage]);

  const getPageNumbers = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (currentPage <= 4) {
      return [1, 2, 3, 4, 5, '...', totalPages];
    }
    if (currentPage >= totalPages - 3) {
      return [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
  };

  const renderClassCard = (c) => {
    const list = rekapByClass.get(c.id) || [];
    const st = sumRekap(list);
    return (
      <button
        key={c.id}
        type="button"
        className="adm-att-class-card"
        onClick={() => openClass(c.id)}
        title={`Lihat rekap presensi kelas ${c.nama}`}
      >
        <span className="adm-att-class-top">
          <span className="adm-att-class-icon"><School size={18} /></span>
          <span className="adm-att-class-name">{c.nama}</span>
          <ChevronRight size={16} className="adm-att-class-chevron" />
        </span>
        <span className="adm-att-class-meta">
          Tingkat {tingkatLabel(c.tingkat)}
          {c.tahun_ajaran ? ` · TA ${c.tahun_ajaran}` : ''}
        </span>
        <span className="adm-att-class-persen">
          <strong>{st.persen}%</strong>
          <small>kehadiran</small>
        </span>
        <span className="adm-att-class-bar"><span style={{ width: `${st.persen}%` }} /></span>
        <span className="adm-att-class-chips">
          <span className="adm-att-class-chip"><Users size={12} />{list.length} siswa</span>
          <span className="adm-att-class-chip">{st.total} catatan</span>
        </span>
        <span className="adm-att-class-statusrow">
          {STATUS.map((status) => (
            <span key={status.key} className={`adm-att-class-status is-${status.key}`} title={status.label}>
              {status.short} {st[status.key]}
            </span>
          ))}
        </span>
      </button>
    );
  };

  return (
    <div className="adm-att">
      {inDetail && (
        <div className="adm-att-detail-head">
          <button type="button" className="adm-att-back" onClick={backToOverview}>
            <ArrowLeft size={14} />
            <span>Semua Kelas</span>
          </button>
          <div className="adm-att-detail-title">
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
          <div className="adm-att-detail-stats">
            <span className="adm-att-class-chip"><Users size={12} />{detailRows.length} siswa</span>
            <span className="adm-att-class-chip">{ringkasan.total} catatan</span>
            <span className="adm-att-class-chip is-persen">{ringkasan.persen}% hadir</span>
          </div>
        </div>
      )}

      <div className="adm-att-toolbar">
        <div className="adm-att-field">
          <label htmlFor="adm-dari">Dari</label>
          <input id="adm-dari" type="date" value={dari} onChange={(e) => { setDari(e.target.value); setPage(1); }} />
        </div>
        <div className="adm-att-field">
          <label htmlFor="adm-sampai">Sampai</label>
          <input id="adm-sampai" type="date" value={sampai} onChange={(e) => { setSampai(e.target.value); setPage(1); }} />
        </div>
        <div className="adm-att-field is-search">
          <label htmlFor="adm-cari">{inDetail ? 'Cari siswa' : 'Cari kelas'}</label>
          <div className="adm-att-search">
            <Search size={14} />
            <input
              id="adm-cari"
              type="text"
              placeholder={inDetail ? 'Nama atau NISN...' : 'Nama kelas atau jurusan...'}
              value={cari}
              onChange={(e) => { setCari(e.target.value); setPage(1); }}
            />
          </div>
        </div>
        <button type="button" className="adm-att-export" onClick={exportCsv} disabled={!exportRows.length}>
          <Download size={14} /> Ekspor CSV
        </button>
      </div>

      {error && (
        <div className="adm-att-alert">
          <AlertTriangle size={15} /><span>{error}</span>
        </div>
      )}

      <div className="adm-att-stats">
        <div className="adm-att-stat is-main">
          <span>Kehadiran{inDetail ? '' : ' · semua kelas'}</span>
          <strong>{ringkasan.persen}%</strong>
          <small>{ringkasan.total} catatan</small>
        </div>
        {STATUS.map((st) => (
          <div key={st.key} className={`adm-att-stat is-${st.key}`}>
            <span>{st.label}</span>
            <strong>{ringkasan[st.key]}</strong>
          </div>
        ))}
      </div>

      {loading ? (
        <ListSkeleton rows={6} height={46} className="mt-4" />
      ) : inDetail ? (
        rekap.length === 0 ? (
          <div className="adm-att-empty">
            <Users size={24} />
            <strong>{cari ? 'Tidak ada siswa yang cocok' : 'Belum ada siswa di kelas ini'}</strong>
            <span>
              {cari
                ? 'Coba kata kunci lain untuk pencarian di kelas ini.'
                : 'Tambahkan siswa lewat menu Data Siswa atau Data Kelas terlebih dahulu.'}
            </span>
          </div>
        ) : (
          <>
            <div className="adm-att-table-header-info">
              <span>
                Menampilkan <strong>{rekap.length ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}</strong> - <strong>{Math.min(currentPage * ITEMS_PER_PAGE, rekap.length)}</strong> dari <strong>{rekap.length}</strong> siswa
              </span>
              {totalPages > 1 && (
                <span>Halaman <strong>{currentPage}</strong> dari <strong>{totalPages}</strong></span>
              )}
            </div>

            <div className="adm-att-table-wrap">
              <table className="adm-att-table">
                <thead>
                  <tr>
                    <th style={{ width: '48px', textAlign: 'center' }}>No</th>
                    <th>Siswa</th>
                    {STATUS.map((st) => <th key={st.key} className="is-num">{st.short}</th>)}
                    <th className="is-num">Total</th>
                    <th>Kehadiran</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedRekap.map((r, idx) => (
                    <tr key={r.id}>
                      <td className="adm-att-row-num">
                        {(currentPage - 1) * ITEMS_PER_PAGE + idx + 1}
                      </td>
                      <td>
                        <div className="adm-att-who">
                          <strong>{r.nama}</strong>
                          <span>{r.nisn || '-'}</span>
                        </div>
                      </td>
                      {STATUS.map((st) => (
                        <td key={st.key} className={`is-num is-${st.key}`}>
                          {r[st.key] || '·'}
                        </td>
                      ))}
                      <td className="is-num">{r.total || '·'}</td>
                      <td>
                        <div className="adm-att-bar">
                          <span style={{ width: `${r.persen}%` }} />
                        </div>
                        <span className="adm-att-pct">{r.persen}%</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="cms-pagination-bar adm-att-pagination">
                <button
                  type="button"
                  className="cms-pagination-btn"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  aria-label="Halaman Sebelumnya"
                >
                  <ChevronLeft size={16} />
                  <span>Sebelumnya</span>
                </button>

                <div className="cms-pagination-pills">
                  {getPageNumbers().map((p, idx) =>
                    p === '...' ? (
                      <span key={`dots-${idx}`} className="cms-pagination-dots">
                        ...
                      </span>
                    ) : (
                      <button
                        key={p}
                        type="button"
                        className={`cms-page-pill ${p === currentPage ? 'active' : ''}`}
                        onClick={() => setPage(p)}
                        aria-current={p === currentPage ? 'page' : undefined}
                      >
                        {p}
                      </button>
                    )
                  )}
                </div>

                <button
                  type="button"
                  className="cms-pagination-btn"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  aria-label="Halaman Selanjutnya"
                >
                  <span>Selanjutnya</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </>
        )
      ) : (
        <>
          <p className="adm-att-overview-hint">
            <School size={13} />
            Klik kelas untuk melihat rekap presensi siswanya.
          </p>

          {overviewMatchCount === 0 ? (
            <div className="adm-att-empty">
              <Users size={24} />
              <strong>{cari.trim() ? 'Tidak ada kelas yang cocok' : 'Belum ada data kelas'}</strong>
              <span>
                {cari.trim()
                  ? 'Coba kata kunci lain untuk pencarian kelas.'
                  : 'Tambahkan kelas lewat menu Data Kelas di sidebar terlebih dahulu.'}
              </span>
            </div>
          ) : (
            filteredClassGroups.map(([majorLabel, items]) => (
              <div key={majorLabel} className="adm-att-major-group">
                <div className="adm-att-major-label">
                  <span>{majorLabel}</span>
                  <span className="adm-att-major-count">{items.length} kelas</span>
                </div>
                <div className="adm-att-class-grid">
                  {items.map(renderClassCard)}
                </div>
              </div>
            ))
          )}

          {showUnassignedCard && (
            <div className="adm-att-major-group">
              <div className="adm-att-major-label">
                <span>Belum Ditempatkan</span>
                <span className="adm-att-major-count">{unassigned.length} siswa</span>
              </div>
              <div className="adm-att-class-grid">
                <button
                  type="button"
                  className="adm-att-class-card is-unassigned"
                  onClick={() => openClass(TANPA_KELAS)}
                  title="Lihat rekap presensi siswa tanpa kelas"
                >
                  <span className="adm-att-class-top">
                    <span className="adm-att-class-icon"><Users size={18} /></span>
                    <span className="adm-att-class-name">Tanpa Kelas</span>
                    <ChevronRight size={16} className="adm-att-class-chevron" />
                  </span>
                  <span className="adm-att-class-meta">Siswa yang belum punya rombongan belajar.</span>
                  <span className="adm-att-class-persen">
                    <strong>{sumRekap(unassigned).persen}%</strong>
                    <small>kehadiran</small>
                  </span>
                  <span className="adm-att-class-bar">
                    <span style={{ width: `${sumRekap(unassigned).persen}%` }} />
                  </span>
                  <span className="adm-att-class-chips">
                    <span className="adm-att-class-chip"><Users size={12} />{unassigned.length} siswa</span>
                    <span className="adm-att-class-chip">{sumRekap(unassigned).total} catatan</span>
                  </span>
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <p className="adm-att-foot">
        <CheckCircle2 size={13} />
        Rekap dihitung dari catatan presensi pada rentang tanggal yang dipilih.
      </p>
    </div>
  );
}