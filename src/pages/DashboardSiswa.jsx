import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, LogOut, GraduationCap, BookOpen, Layers, Calendar,
  FileText, Video, Link2, ClipboardList, Award,
  ChevronRight, Clock, UserCheck, Paperclip, CheckCircle2,
  Search, Inbox, PlayCircle, MessageSquareQuote, AlertTriangle, Lock,
  CalendarClock, ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import { getExamSession, formatExamSession } from '../lib/examSession';
import { SCHOOL_INFO } from '../data/schoolData';
import { ASSETS } from '../data/assets';
import SubmissionModal from '../components/siswa/SubmissionModal';
import MaterialViewerModal from '../components/siswa/MaterialViewerModal';
import ExamRunner from '../components/siswa/ExamRunner';
import PresensiSiswa from '../components/siswa/PresensiSiswa';
import './DashboardSiswa.css';
import './DashboardGuru.css';
import './DashboardSiswaModular.css';

const HARI_ORDER = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];


const friendlySubmitError = (err) => {
  const msg = String(err?.message || '');
  if (err?.code === '23505' || msg.includes('duplicate key')) {
    return 'Anda sudah mengumpulkan tugas ini. Hubungi guru jika ingin mengumpulkan ulang.';
  }
  if (msg.includes('row-level security')) {
    return 'Tugas ini belum dibuka untuk pengumpulan. Hubungi guru Anda.';
  }
  if (msg.toLowerCase().includes('bucket not found')) {
    return 'Penyimpanan berkas tugas belum disiapkan. Hubungi administrator.';
  }
  if (msg.toLowerCase().includes('too large') || msg.toLowerCase().includes('maximum allowed size')) {
    return 'Berkas terlalu besar. Maksimal 25 MB.';
  }
  return msg || 'Gagal mengumpulkan tugas.';
};

const formatTanggal = (iso) => {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return iso;
  }
};

const formatTanggalPendek = (iso) => {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  } catch {
    return iso;
  }
};

const statusTugas = (sub) => {
  if (!sub) return { key: 'open', label: 'Belum dikumpulkan', tone: 'is-draft' };
  if (sub.status === 'dinilai') return { key: 'graded', label: `Dinilai • ${sub.nilai ?? '-'}`, tone: 'is-live' };
  return { key: 'submitted', label: 'Menunggu dinilai', tone: 'is-draft' };
};

export default function DashboardSiswa() {
  const navigate = useNavigate();
  const { user, profile, loading, signOut } = useAuth();

  const [student, setStudent] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [exams, setExams] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [questionCounts, setQuestionCounts] = useState({});
  const [attendance, setAttendance] = useState([]);
  const [unlockedExams, setUnlockedExams] = useState(new Set());
  const [dataLoading, setDataLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('mapel');
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [examFeatureOn, setExamFeatureOn] = useState(true);
  
  
  const [clockNow, setClockNow] = useState(() => Date.now());

  
  const [qMapel, setQMapel] = useState('');
  const [qTugas, setQTugas] = useState('');
  const [fTugasStatus, setFTugasStatus] = useState('semua');
  const [fTugasMapel, setFTugasMapel] = useState('semua');
  const [qJadwal, setQJadwal] = useState('');
  const [fJadwalHari, setFJadwalHari] = useState('semua');
  const [qUjian, setQUjian] = useState('');

  
  const [materialView, setMaterialView] = useState(null);
  const [submitTarget, setSubmitTarget] = useState(null);
  const [examTarget, setExamTarget] = useState(null);
  const [subBusy, setSubBusy] = useState(false);
  const [subError, setSubError] = useState('');

  
  useEffect(() => {
    if (loading) return;
    if (!user || profile?.role !== 'siswa') navigate('/login/siswa');
  }, [user, profile, loading, navigate]);

  const loadData = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);

    const { data: st } = await supabase
      .from('students')
      .select('id, nisn, nama, class_id, classes(nama, tingkat, majors(nama, kode))')
      .eq('profile_id', user.id)
      .maybeSingle();

    if (!st) {
      setStudent(null);
      setDataLoading(false);
      return;
    }
    setStudent(st);

    const [sch, mats, asg, exm, subs, cfg, atp, qcounts, att, unl] = await Promise.all([
      supabase
        .from('schedules')
        .select('id, hari, jam_mulai, jam_selesai, subject_id, subjects(nama, kode), teachers(nama, gelar)')
        .eq('class_id', st.class_id),
      supabase
        .from('materials')
        .select('id, judul, deskripsi, tipe, file_url, subject_id, created_at')
        .eq('class_id', st.class_id)
        .eq('is_published', true)
        .order('created_at', { ascending: false }),
      supabase
        .from('assignments')
        .select('id, judul, deskripsi, deadline, subject_id, created_at')
        .eq('class_id', st.class_id)
        .eq('is_published', true)
        .order('deadline', { ascending: true }),
      supabase
        .from('exams')
        
        .select('*')
        .eq('is_active', true),
      supabase
        .from('submissions')
        .select('id, assignment_id, nilai, feedback, status, dikumpulkan_at, catatan, file_url')
        .eq('student_id', st.id),
      supabase.from('site_settings').select('value').eq('key', 'ujian').maybeSingle(),
      supabase
        .from('attempts')
        
        .select('id, exam_id, status, dimulai_at, dikumpulkan_at, alasan_berhenti, dihentikan_at')
        .eq('student_id', st.id),
      supabase.from('exam_question_counts').select('exam_id, jumlah'),
      supabase
        .from('attendance')
        .select('id, schedule_id, class_id, tanggal, jam_masuk, status, metode, catatan')
        .eq('student_id', st.id)
        .order('tanggal', { ascending: false })
        .limit(300),
      supabase.from('exam_unlocks').select('exam_id'),
    ]);

    setSchedules(sch.data || []);
    setMaterials(mats.data || []);
    setAssignments(asg.data || []);
    
    const examRows = (exm.data || []).map((x) => ({
      ...x,
      butuh_kode: x.butuh_kode ?? false,
      admin_override: !!x.admin_override,
      acak_soal: x.acak_soal !== false,
    }));
    setExams(examRows);
    setSubmissions(subs.data || []);
    setExamFeatureOn(cfg.data?.value?.fitur_aktif !== false);

    let attemptRows = atp.data || [];
    if (atp.error) {
      const retry = await supabase
        .from('attempts')
        .select('id, exam_id, status, dimulai_at, dikumpulkan_at')
        .eq('student_id', st.id);
      attemptRows = (retry.data || []).map((a) => ({
        ...a,
        alasan_berhenti: null,
        dihentikan_at: null,
      }));
    }
    setAttempts(attemptRows);
    setAttendance(att.data || []);
    setUnlockedExams(new Set((unl.data || []).map((u) => u.exam_id)));

    const counts = {};
    if (!qcounts.error) {
      (qcounts.data || []).forEach((row) => {
        counts[row.exam_id] = row.jumlah || 0;
      });
    } else {
      
      const { data: qsafe } = await supabase.from('questions_safe').select('exam_id');
      (qsafe || []).forEach((q) => {
        counts[q.exam_id] = (counts[q.exam_id] || 0) + 1;
      });
    }
    setQuestionCounts(counts);

    setDataLoading(false);
  }, [user]);

  useEffect(() => {
    if (user && profile?.role === 'siswa') loadData();
  }, [user, profile, loadData]);

  useEffect(() => {
    const tick = () => setClockNow(Date.now());
    const id = setInterval(tick, 30000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const handleLogout = async () => {
    const ok = window.confirm('Keluar dari akun siswa? Anda perlu login kembali untuk masuk ke LMS.');
    if (!ok) return;
    await signOut();
    navigate('/login/siswa');
  };

  
  const subjectMap = useMemo(() => {
    const map = new Map();
    schedules.forEach((s) => {
      if (!s.subject_id) return;
      let e = map.get(s.subject_id);
      if (!e) {
        e = {
          id: s.subject_id,
          nama: s.subjects?.nama || 'Mata Pelajaran',
          kode: s.subjects?.kode || '',
          teachers: [],
          sessions: [],
          materials: [],
          assignments: [],
          exams: [],
        };
        map.set(s.subject_id, e);
      }
      if (s.teachers?.nama && !e.teachers.includes(s.teachers.nama)) e.teachers.push(s.teachers.nama);
      e.sessions.push(s);
    });

    materials.forEach((m) => {
      const e = map.get(m.subject_id);
      if (e) e.materials.push(m);
    });
    assignments.forEach((a) => {
      const e = map.get(a.subject_id);
      if (e) e.assignments.push(a);
    });
    if (examFeatureOn) {
      exams.forEach((x) => {
        const e = map.get(x.subject_id);
        if (e) e.exams.push(x);
      });
    }
    return map;
  }, [schedules, materials, assignments, exams, examFeatureOn]);

  const subjects = useMemo(() => Array.from(subjectMap.values()), [subjectMap]);
  const activeSubject = selectedSubject ? subjectMap.get(selectedSubject) : null;
  const subsByAssignment = useMemo(
    () => new Map(submissions.map((s) => [s.assignment_id, s])),
    [submissions],
  );
  
  
  const attemptByExam = useMemo(() => {
    const m = new Map();
    attempts.forEach((a) => {
      const prev = m.get(a.exam_id);
      if (!prev) { m.set(a.exam_id, a); return; }
      const prevDone = prev.status !== 'berjalan';
      const curDone = a.status !== 'berjalan';
      if (curDone && !prevDone) { m.set(a.exam_id, a); return; }
      if (curDone === prevDone && String(a.dimulai_at) > String(prev.dimulai_at)) m.set(a.exam_id, a);
    });
    return m;
  }, [attempts]);

  const sortedSchedules = useMemo(
    () => [...schedules].sort(
      (a, b) => HARI_ORDER.indexOf(a.hari) - HARI_ORDER.indexOf(b.hari)
        || String(a.jam_mulai).localeCompare(String(b.jam_mulai)),
    ),
    [schedules],
  );

  
  const filteredSubjects = useMemo(() => {
    const q = qMapel.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter((s) => (
      s.nama.toLowerCase().includes(q)
      || s.kode.toLowerCase().includes(q)
      || s.teachers.join(' ').toLowerCase().includes(q)
    ));
  }, [subjects, qMapel]);

  
  const tugasRows = useMemo(
    () => assignments.map((a) => ({
      assignment: a,
      sub: subsByAssignment.get(a.id),
      subject: subjects.find((s) => s.id === a.subject_id),
    })),
    [assignments, subsByAssignment, subjects],
  );

  const filteredTugas = useMemo(() => {
    const q = qTugas.trim().toLowerCase();
    return tugasRows.filter(({ assignment, sub, subject }) => {
      if (fTugasStatus !== 'semua') {
        const st = statusTugas(sub).key;
        if (fTugasStatus !== st) return false;
      }
      if (fTugasMapel !== 'semua' && String(assignment.subject_id) !== String(fTugasMapel)) return false;
      if (!q) return true;
      return assignment.judul.toLowerCase().includes(q)
        || (subject?.nama || '').toLowerCase().includes(q);
    });
  }, [tugasRows, qTugas, fTugasStatus, fTugasMapel]);

  const tugasStats = useMemo(() => {
    let open = 0; let submitted = 0; let graded = 0;
    tugasRows.forEach(({ sub }) => {
      const k = statusTugas(sub).key;
      if (k === 'open') open += 1;
      else if (k === 'submitted') submitted += 1;
      else graded += 1;
    });
    return { open, submitted, graded };
  }, [tugasRows]);

  
  const filteredJadwal = useMemo(() => {
    const q = qJadwal.trim().toLowerCase();
    return sortedSchedules.filter((s) => {
      if (fJadwalHari !== 'semua' && s.hari !== fJadwalHari) return false;
      if (!q) return true;
      return (s.subjects?.nama || '').toLowerCase().includes(q)
        || (s.teachers?.nama || '').toLowerCase().includes(q);
    });
  }, [sortedSchedules, qJadwal, fJadwalHari]);

  const jadwalByDay = useMemo(() => {
    const groups = new Map();
    filteredJadwal.forEach((s) => {
      if (!groups.has(s.hari)) groups.set(s.hari, []);
      groups.get(s.hari).push(s);
    });
    return HARI_ORDER
      .filter((h) => groups.has(h))
      .map((h) => ({ hari: h, items: groups.get(h) }));
  }, [filteredJadwal]);

  
  const examRows = useMemo(() => {
    if (!examFeatureOn) return [];
    const q = qUjian.trim().toLowerCase();
    return exams
      .filter((x) => subjectMap.has(x.subject_id))
      .map((x) => ({
        exam: x,
        subject: subjects.find((s) => s.id === x.subject_id),
        attempt: attemptByExam.get(x.id),
        jumlahSoal: questionCounts[x.id] || 0,
      }))
      .filter(({ exam, subject }) => {
        if (!q) return true;
        return exam.judul.toLowerCase().includes(q)
          || (subject?.nama || '').toLowerCase().includes(q);
      });
  }, [exams, examFeatureOn, subjectMap, subjects, attemptByExam, questionCounts, qUjian]);

  const examOpenCount = useMemo(() => examRows.filter(({ exam, attempt, jumlahSoal }) => {
    if (attempt?.status === 'dibatalkan') return false;
    if (attempt?.status === 'berjalan') return true;
    if (attempt) return false;
    return getExamSession(exam, clockNow).canStart && jumlahSoal > 0;
  }).length, [examRows, clockNow]);

  
  const handleSubmitAssignment = async ({ file, link, note }) => {
    if (!student || !submitTarget) return;
    setSubError('');
    setSubBusy(true);
    try {
      let fileUrl = link;

      if (file) {
        const ext = file.name.includes('.') ? file.name.split('.').pop() : 'bin';
        const path = `${student.nisn}/${submitTarget.assignment.id}-${Date.now()}.${ext}`;
        
        
        
        const { error: upErr } = await supabase.storage
          .from('tugas')
          .upload(path, file, { contentType: file.type || 'application/octet-stream' });
        if (upErr) throw upErr;
        
        fileUrl = `tugas://${path}`;
      }

      const { error } = await supabase.from('submissions').insert({
        assignment_id: submitTarget.assignment.id,
        student_id: student.id,
        file_url: fileUrl || null,
        catatan: note || null,
        status: 'dikumpulkan',
        dikumpulkan_at: new Date().toISOString(),
      });
      if (error) throw error;

      setSubmitTarget(null);
      await loadData();
    } catch (err) {
      setSubError(friendlySubmitError(err));
    } finally {
      setSubBusy(false);
    }
  };

  if (loading || !user || profile?.role !== 'siswa') return null;

  const displayName = student?.nama || profile?.nama || 'Siswa';
  const className = student?.classes?.nama || '-';
  const majorName = student?.classes?.majors?.nama || '-';

  
  const renderTugasCard = (a, sub, subjectName) => {
    const st = statusTugas(sub);
    return (
      <article key={a.id} className="guru-wide-card">
        <div className="guru-wide-head">
          <div className="guru-wide-title">
            <span className="guru-item-icon"><ClipboardList size={18} /></span>
            <div>
              <strong>{a.judul}</strong>
              <span className="guru-item-sub">
                {subjectName || 'Mata pelajaran'} &bull; Deadline {formatTanggal(a.deadline)}
              </span>
            </div>
          </div>
          <div className="guru-wide-side">
            <span className={`guru-status ${st.tone}`}>{st.label}</span>
          </div>
        </div>

        {a.deskripsi && <p className="guru-item-desc">{a.deskripsi}</p>}

        {sub?.feedback && (
          <div className="siswa-feedback-box">
            <MessageSquareQuote size={15} />
            <div>
              <strong>Umpan balik guru</strong>
              <p>{sub.feedback}</p>
            </div>
          </div>
        )}

        <div className="guru-item-foot">
          <span className="siswa-task-foot-meta">
            {sub ? `Dikumpulkan ${formatTanggal(sub.dikumpulkan_at)}` : 'Belum ada berkas terkirim'}
          </span>
          {sub ? (
            <span className={`siswa-task-score ${sub.status === 'dinilai' ? 'is-graded' : ''}`}>
              {sub.status === 'dinilai' ? `Nilai ${sub.nilai ?? '-'}` : 'Menunggu nilai'}
            </span>
          ) : (
            <button
              type="button"
              className="guru-primary-btn"
              onClick={() => {
                setSubError('');
                setSubmitTarget({ assignment: a, subjectName });
              }}
            >
              <Paperclip size={15} /> Kumpulkan Tugas
            </button>
          )}
        </div>
      </article>
    );
  };

  
  const renderExamCard = (x, subjectName) => {
    const attempt = attemptByExam.get(x.id);
    const session = getExamSession(x, clockNow);
    const dibatalkan = attempt?.status === 'dibatalkan';
    const selesai = attempt && attempt.status !== 'berjalan' && !dibatalkan;
    const berjalan = attempt?.status === 'berjalan';
    const jumlahSoal = questionCounts[x.id] || 0;
    const terkunci = !!x.butuh_kode && !unlockedExams.has(x.id);
    const bisaDibuka = dibatalkan || selesai || berjalan || session.canStart;
    const disabled = !bisaDibuka || (!dibatalkan && !selesai && !berjalan && jumlahSoal === 0);
    const statusLabel = dibatalkan
      ? 'Dihentikan'
      : selesai ? 'Sudah dikerjakan'
        : berjalan ? 'Sedang dikerjakan' : 'Belum dikerjakan';
    const statusTone = dibatalkan
      ? 'is-danger'
      : selesai ? 'is-live'
        : berjalan ? 'is-warn' : 'is-draft';

    return (
      <article key={x.id} className="guru-item-card">
        <div className="guru-item-head">
          <span className="guru-item-icon is-purple"><Award size={18} /></span>
          <div className="guru-item-heading">
            <strong>{x.judul}</strong>
            <span className="guru-item-sub">{subjectName || 'Mata pelajaran'}</span>
          </div>
          <span className={`guru-status ${statusTone}`}>{statusLabel}</span>
        </div>

        <div className="guru-item-tags">
          <span className="guru-tag is-soft"><Clock size={12} /> {x.durasi_menit} menit</span>
          <span className="guru-tag is-soft"><ClipboardList size={12} /> {jumlahSoal} soal</span>
          {(x.waktu_mulai || x.waktu_selesai) && (
            <span className="guru-tag is-soft">
              <CalendarClock size={12} /> {formatExamSession(x)}
            </span>
          )}
          {x.admin_override && (
            <span className="guru-tag">
              <ShieldAlert size={12} /> Dibuka admin
            </span>
          )}
          {x.butuh_kode && (
            <span className="guru-tag">
              <Lock size={12} /> Butuh kode
            </span>
          )}
        </div>

        {x.deskripsi && <p className="guru-item-desc">{x.deskripsi}</p>}

        {dibatalkan && (
          <div className="siswa-exam-terminated-note">
            <ShieldAlert size={14} />
            <span>
              Ujian dihentikan karena <strong>{attempt.alasan_berhenti || 'ganti tab'}</strong>.
              Hubungi admin/guru pengawas untuk mereset ujian.
            </span>
          </div>
        )}

        {!dibatalkan && !selesai && !berjalan && !session.canStart && (
          <div className={`siswa-exam-session-note is-${session.state}`}>
            <CalendarClock size={14} />
            <span>{session.label}</span>
          </div>
        )}

        <div className="guru-item-foot">
          <span className="siswa-task-foot-meta">
            {dibatalkan
              ? `Dihentikan ${formatTanggalPendek(attempt.dihentikan_at)}`
              : selesai
                ? `Dikumpulkan ${formatTanggalPendek(attempt.dikumpulkan_at)}`
                : berjalan ? (session.ended ? 'Sesi berakhir — kumpulkan jawaban' : 'Waktu masih berjalan')
                  : terkunci ? 'Kode dari guru diperlukan'
                    : session.canStart ? 'Siap dikerjakan' : session.shortLabel}
          </span>
          <button
            type="button"
            className="guru-primary-btn"
            onClick={() => setExamTarget({ ...x, jumlah_soal: jumlahSoal })}
            disabled={disabled}
            title={
              disabled
                ? (jumlahSoal === 0 ? 'Guru belum menambahkan soal' : session.message)
                : undefined
            }
          >
            {dibatalkan
              ? 'Ujian Dihentikan'
              : selesai ? 'Lihat Status'
                : berjalan ? (session.ended ? 'Kumpulkan Jawaban' : 'Lanjutkan Ujian')
                  : !session.canStart ? session.shortLabel
                    : terkunci ? 'Masukkan Kode' : 'Kerjakan Ujian'}
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="dashboard-siswa-root">
      <header className="siswa-top-navbar">
        <div className="siswa-navbar-container">
          <div className="siswa-brand-group">
            <Link to="/" className="siswa-back-link" title="Kembali ke Beranda Utama">
              <ArrowLeft size={18} />
              <span>Beranda</span>
            </Link>
            <div className="siswa-brand-divider" />
            <div className="siswa-brand-meta">
              <img src={ASSETS.logos.official} alt="Logo SMK Mapan" className="siswa-logo-img" />
              <div>
                <span className="siswa-system-name">LMS MAPAN 4.0</span>
                <span className="siswa-school-name">{SCHOOL_INFO.shortName || 'SMK Muhammadiyah 8 Medan'}</span>
              </div>
            </div>
          </div>

          <div className="siswa-nav-user-actions">
            <div className="siswa-user-pill">
              <div className="siswa-avatar">{displayName.slice(0, 2).toUpperCase()}</div>
              <div className="siswa-meta-texts">
                <span className="siswa-meta-name">{displayName}</span>
                <span className="siswa-meta-class">{className}</span>
              </div>
            </div>
            <button onClick={handleLogout} className="btn-siswa-logout" title="Keluar dari akun LMS">
              <LogOut size={16} />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="siswa-main-container">
        <section className="siswa-hero-banner">
          <div className="siswa-hero-text">
            <div className="siswa-live-tag">
              <span className="pulse-dot" />
              <span>PORTAL SISWA AKTIF &bull; SEMESTER GENAP 2026</span>
            </div>
            <h1 className="siswa-hero-title">
              Assalamu'alaikum, <span className="text-orange">{displayName}</span>
            </h1>
            <p className="siswa-hero-desc">
              Semua materi, tugas, dan ujian dari guru-guru Anda di kelas {className}
              tersedia di sini.
            </p>
          </div>
          <div className="siswa-hero-badge">
            <GraduationCap size={28} className="text-orange" />
            <div>
              <span className="badge-title">{majorName}</span>
              <span className="badge-nisn">NISN: {student?.nisn || '-'}</span>
            </div>
          </div>
        </section>

        <div className="siswa-kpi-grid">
          <button
            type="button"
            className="kpi-card guru-kpi-btn"
            onClick={() => { setActiveTab('mapel'); setSelectedSubject(null); }}
          >
            <div className="kpi-icon-box bg-blue"><BookOpen size={22} /></div>
            <div className="kpi-info">
              <span className="kpi-lbl">Mata Pelajaran</span>
              <strong className="kpi-val">{subjects.length}</strong>
              <span className="kpi-sub text-blue">Di kelas {className}</span>
            </div>
          </button>

          <button
            type="button"
            className="kpi-card guru-kpi-btn"
            onClick={() => { setActiveTab('tugas'); setFTugasStatus('open'); }}
          >
            <div className="kpi-icon-box bg-orange"><ClipboardList size={22} /></div>
            <div className="kpi-info">
              <span className="kpi-lbl">Tugas</span>
              <strong className="kpi-val">{assignments.length}</strong>
              <span className="kpi-sub text-orange">{tugasStats.open} belum dikumpulkan</span>
            </div>
          </button>

          {examFeatureOn && (
            <button
              type="button"
              className="kpi-card guru-kpi-btn"
              onClick={() => setActiveTab('ujian')}
            >
              <div className="kpi-icon-box bg-purple"><Award size={22} /></div>
              <div className="kpi-info">
                <span className="kpi-lbl">Ujian Aktif</span>
                <strong className="kpi-val">{examOpenCount}</strong>
                <span className="kpi-sub text-purple">
                  {examOpenCount > 0 ? 'Siap dikerjakan' : 'Belum ada sesi dibuka'}
                </span>
              </div>
            </button>
          )}

          <button
            type="button"
            className="kpi-card guru-kpi-btn"
            onClick={() => setActiveTab('mapel')}
          >
            <div className="kpi-icon-box bg-emerald"><Layers size={22} /></div>
            <div className="kpi-info">
              <span className="kpi-lbl">Materi Tersedia</span>
              <strong className="kpi-val">{materials.length}</strong>
              <span className="kpi-sub text-emerald">Dari semua guru</span>
            </div>
          </button>
        </div>

        <div className="siswa-content-card">
          <div className="siswa-nav-tabs">
            <button
              className={`siswa-tab-btn ${activeTab === 'mapel' ? 'active' : ''}`}
              onClick={() => { setActiveTab('mapel'); setSelectedSubject(null); }}
            >
              <BookOpen size={17} />
              <span>Mata Pelajaran</span>
            </button>
            <button
              className={`siswa-tab-btn ${activeTab === 'jadwal' ? 'active' : ''}`}
              onClick={() => setActiveTab('jadwal')}
            >
              <Calendar size={17} />
              <span>Jadwal Kelas</span>
            </button>
            <button
              className={`siswa-tab-btn ${activeTab === 'presensi' ? 'active' : ''}`}
              onClick={() => setActiveTab('presensi')}
            >
              <UserCheck size={17} />
              <span>Presensi</span>
            </button>
            <button
              className={`siswa-tab-btn ${activeTab === 'tugas' ? 'active' : ''}`}
              onClick={() => setActiveTab('tugas')}
            >
              <ClipboardList size={17} />
              <span>Tugas Saya</span>
            </button>
            {examFeatureOn && (
              <button
                className={`siswa-tab-btn ${activeTab === 'ujian' ? 'active' : ''}`}
                onClick={() => setActiveTab('ujian')}
              >
                <Award size={17} />
                <span>Ujian / CBT</span>
              </button>
            )}
          </div>

          
          {activeTab === 'mapel' && !activeSubject && (
            <div className="siswa-tab-pane">
              <div className="guru-toolbar">
                <div className="guru-toolbar-left">
                  <label className="guru-search">
                    <Search size={15} />
                    <input
                      placeholder="Cari mata pelajaran atau guru..."
                      value={qMapel}
                      onChange={(e) => setQMapel(e.target.value)}
                    />
                  </label>
                  <span className="guru-count">{filteredSubjects.length} mapel</span>
                </div>
              </div>

              {dataLoading ? (
                <p className="guru-empty-box">Memuat mata pelajaran...</p>
              ) : subjects.length === 0 ? (
                <div className="guru-empty-box">
                  <Inbox size={26} />
                  <strong>Belum ada jadwal</strong>
                  <span>Hubungi administrator sekolah untuk jadwal kelas Anda.</span>
                </div>
              ) : filteredSubjects.length === 0 ? (
                <div className="guru-empty-box">
                  <Search size={26} />
                  <strong>Tidak ada hasil</strong>
                  <span>Coba kata kunci lain.</span>
                </div>
              ) : (
                <div className="siswa-mapel-grid">
                  {filteredSubjects.map((s) => (
                    <button key={s.id} className="siswa-mapel-card" onClick={() => setSelectedSubject(s.id)}>
                      <div className="siswa-mapel-head">
                        <span className="siswa-mapel-code">{s.kode || 'MAPEL'}</span>
                        <ChevronRight size={18} />
                      </div>
                      <strong className="siswa-mapel-name">{s.nama}</strong>
                      <span className="siswa-mapel-teacher">
                        <UserCheck size={14} />
                        {s.teachers.length ? s.teachers.join(', ') : 'Guru pengampu'}
                      </span>
                      <div className="siswa-mapel-stats">
                        <span>{s.materials.length} materi</span>
                        <span>{s.assignments.length} tugas</span>
                        {examFeatureOn && <span>{s.exams.length} ujian</span>}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          
          {activeTab === 'mapel' && activeSubject && (
            <div className="siswa-tab-pane">
              <div className="siswa-detail-head">
                <button className="siswa-back-mapel" onClick={() => setSelectedSubject(null)}>
                  <ArrowLeft size={15} /> Semua Mapel
                </button>
                <div>
                  <h3 className="siswa-detail-title">{activeSubject.nama}</h3>
                  <span className="siswa-detail-sub">
                    Pengampu: {activeSubject.teachers.length ? activeSubject.teachers.join(', ') : '-'}
                  </span>
                </div>
              </div>

              
              <div className="siswa-section-head">
                <h4 className="siswa-section-title"><Layers size={15} /> Materi</h4>
                <span className="siswa-section-count">{activeSubject.materials.length} materi</span>
              </div>
              {activeSubject.materials.length === 0 ? (
                <div className="guru-empty-box">
                  <Inbox size={22} />
                  <span>Belum ada materi untuk mapel ini.</span>
                </div>
              ) : (
                <div className="guru-card-grid">
                  {activeSubject.materials.map((m) => (
                    <article key={m.id} className="guru-item-card">
                      <div className="guru-item-head">
                        <span className="guru-item-icon">
                          {m.tipe === 'video' ? <Video size={18} /> : m.tipe === 'link' ? <Link2 size={18} /> : <FileText size={18} />}
                        </span>
                        <div className="guru-item-heading">
                          <strong>{m.judul}</strong>
                          <span className="guru-item-sub">{formatTanggalPendek(m.created_at)}</span>
                        </div>
                      </div>
                      <div className="guru-item-tags">
                        <span className="guru-tag is-soft">
                          {m.tipe === 'video' ? 'Video' : m.tipe === 'link' ? 'Tautan' : 'Dokumen'}
                        </span>
                      </div>
                      {m.deskripsi && <p className="guru-item-desc">{m.deskripsi}</p>}
                      <div className="guru-item-foot">
                        <span className="siswa-task-foot-meta">{activeSubject.nama}</span>
                        <button
                          type="button"
                          className="guru-link"
                          onClick={() => setMaterialView({ material: m, subjectName: activeSubject.nama, teacherName: activeSubject.teachers.join(', ') })}
                        >
                          <PlayCircle size={13} /> Buka materi
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              
              <div className="siswa-section-head">
                <h4 className="siswa-section-title"><ClipboardList size={15} /> Tugas</h4>
                <span className="siswa-section-count">{activeSubject.assignments.length} tugas</span>
              </div>
              {activeSubject.assignments.length === 0 ? (
                <div className="guru-empty-box">
                  <Inbox size={22} />
                  <span>Belum ada tugas untuk mapel ini.</span>
                </div>
              ) : (
                <div className="guru-stack">
                  {activeSubject.assignments.map((a) => renderTugasCard(a, subsByAssignment.get(a.id), activeSubject.nama))}
                </div>
              )}

              
              {examFeatureOn && (
                <>
                  <div className="siswa-section-head">
                    <h4 className="siswa-section-title"><Award size={15} /> Ujian</h4>
                    <span className="siswa-section-count">{activeSubject.exams.length} ujian</span>
                  </div>
                  {activeSubject.exams.length === 0 ? (
                    <div className="guru-empty-box">
                      <Inbox size={22} />
                      <span>Belum ada ujian untuk mapel ini.</span>
                    </div>
                  ) : (
                    <div className="guru-card-grid">
                      {activeSubject.exams.map((x) => renderExamCard(x, activeSubject.nama))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          
          {activeTab === 'jadwal' && (
            <div className="siswa-tab-pane">
              <div className="guru-toolbar">
                <div className="guru-toolbar-left">
                  <label className="guru-search">
                    <Search size={15} />
                    <input
                      placeholder="Cari mapel atau guru..."
                      value={qJadwal}
                      onChange={(e) => setQJadwal(e.target.value)}
                    />
                  </label>
                  <div className="guru-chips">
                    <button
                      className={`guru-chip-btn ${fJadwalHari === 'semua' ? 'is-active' : ''}`}
                      onClick={() => setFJadwalHari('semua')}
                    >
                      Semua
                    </button>
                    {HARI_ORDER.map((h) => (
                      <button
                        key={h}
                        className={`guru-chip-btn ${fJadwalHari === h ? 'is-active' : ''}`}
                        onClick={() => setFJadwalHari(h)}
                      >
                        {h.charAt(0).toUpperCase() + h.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
                <span className="guru-count">{filteredJadwal.length} sesi</span>
              </div>

              {dataLoading ? (
                <p className="guru-empty-box">Memuat jadwal...</p>
              ) : jadwalByDay.length === 0 ? (
                <div className="guru-empty-box">
                  <Inbox size={26} />
                  <strong>Tidak ada jadwal</strong>
                  <span>Coba ubah filter hari atau kata kunci.</span>
                </div>
              ) : (
                <div className="siswa-day-grid">
                  {jadwalByDay.map(({ hari, items }) => (
                    <section key={hari} className="siswa-day-card">
                      <header className="siswa-day-head">
                        <span className="siswa-day-name">{hari}</span>
                        <span className="siswa-day-count">{items.length} sesi</span>
                      </header>
                      <div className="siswa-day-list">
                        {items.map((s) => (
                          <div key={s.id} className="siswa-day-item">
                            <span className="siswa-day-time">
                              {String(s.jam_mulai).slice(0, 5)}–{String(s.jam_selesai).slice(0, 5)}
                            </span>
                            <div className="siswa-day-body">
                              <strong>{s.subjects?.nama || '-'}</strong>
                              <span>
                                <UserCheck size={12} /> {s.teachers?.nama || '-'} &bull; {className}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              )}
            </div>
          )}

          
          {activeTab === 'presensi' && (
            <PresensiSiswa
              student={student}
              schedules={schedules}
              attendance={attendance}
              onChanged={loadData}
            />
          )}

          {activeTab === 'tugas' && (
            <div className="siswa-tab-pane">
              <div className="guru-toolbar">
                <div className="guru-toolbar-left">
                  <label className="guru-search">
                    <Search size={15} />
                    <input
                      placeholder="Cari tugas..."
                      value={qTugas}
                      onChange={(e) => setQTugas(e.target.value)}
                    />
                  </label>
                  <div className="guru-chips">
                    {[
                      { k: 'semua', l: 'Semua' },
                      { k: 'open', l: `Belum (${tugasStats.open})` },
                      { k: 'submitted', l: `Menunggu (${tugasStats.submitted})` },
                      { k: 'graded', l: `Dinilai (${tugasStats.graded})` },
                    ].map((c) => (
                      <button
                        key={c.k}
                        className={`guru-chip-btn ${fTugasStatus === c.k ? 'is-active' : ''}`}
                        onClick={() => setFTugasStatus(c.k)}
                      >
                        {c.l}
                      </button>
                    ))}
                  </div>
                  <select
                    className="guru-select"
                    value={fTugasMapel}
                    onChange={(e) => setFTugasMapel(e.target.value)}
                  >
                    <option value="semua">Semua mapel</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>{s.nama}</option>
                    ))}
                  </select>
                </div>
                <span className="guru-count">{filteredTugas.length} tugas</span>
              </div>

              {dataLoading ? (
                <p className="guru-empty-box">Memuat tugas...</p>
              ) : assignments.length === 0 ? (
                <div className="guru-empty-box">
                  <Inbox size={26} />
                  <strong>Belum ada tugas</strong>
                  <span>Guru Anda belum mempublikasikan tugas untuk kelas ini.</span>
                </div>
              ) : filteredTugas.length === 0 ? (
                <div className="guru-empty-box">
                  <CheckCircle2 size={26} />
                  <strong>Tidak ada tugas di filter ini</strong>
                  <span>Coba pilih status atau mapel lain.</span>
                </div>
              ) : (
                <div className="guru-stack">
                  {filteredTugas.map(({ assignment, sub, subject }) => renderTugasCard(assignment, sub, subject?.nama))}
                </div>
              )}
            </div>
          )}

          
          {activeTab === 'ujian' && examFeatureOn && (
            <div className="siswa-tab-pane">
              <div className="guru-toolbar">
                <div className="guru-toolbar-left">
                  <label className="guru-search">
                    <Search size={15} />
                    <input
                      placeholder="Cari ujian..."
                      value={qUjian}
                      onChange={(e) => setQUjian(e.target.value)}
                    />
                  </label>
                </div>
                <span className="guru-count">{examRows.length} ujian</span>
              </div>

              {dataLoading ? (
                <p className="guru-empty-box">Memuat ujian...</p>
              ) : examRows.length === 0 ? (
                <div className="guru-empty-box">
                  <Inbox size={26} />
                  <strong>Belum ada ujian</strong>
                  <span>Ujian akan muncul setelah guru dan admin membukanya.</span>
                </div>
              ) : (
                <div className="guru-card-grid">
                  {examRows.map(({ exam, subject }) => renderExamCard(exam, subject?.nama))}
                </div>
              )}

              <div className="siswa-exam-note">
                <AlertTriangle size={15} />
                <span>
                  Ujian hanya bisa dikerjakan <strong>satu kali</strong>. Nilai diumumkan oleh
                  guru, tidak ditampilkan di halaman ini. Pastikan koneksi internet stabil
                  sebelum menekan <strong>Mulai Ujian</strong>.
                </span>
              </div>
            </div>
          )}
        </div>
      </main>

      
      <SubmissionModal
        open={!!submitTarget}
        assignment={submitTarget?.assignment}
        subjectName={submitTarget?.subjectName}
        teacherName={activeSubject?.teachers?.join(', ') || subjects.find((s) => s.id === submitTarget?.assignment?.subject_id)?.teachers?.join(', ')}
        onClose={() => { setSubmitTarget(null); setSubError(''); }}
        onSubmit={handleSubmitAssignment}
        busy={subBusy}
        error={subError}
      />

      <MaterialViewerModal
        open={!!materialView}
        material={materialView?.material}
        subjectName={materialView?.subjectName}
        teacherName={materialView?.teacherName}
        onClose={() => setMaterialView(null)}
      />

      <ExamRunner
        open={!!examTarget}
        exam={examTarget}
        student={student}
        needsCode={!!examTarget?.butuh_kode}
        alreadyUnlocked={examTarget ? unlockedExams.has(examTarget.id) : false}
        onUnlocked={loadData}
        resumeAttempt={
          examTarget && attemptByExam.get(examTarget.id)?.status === 'berjalan'
            ? attemptByExam.get(examTarget.id)
            : null
        }
        completedAttempt={
          examTarget
            && attemptByExam.get(examTarget.id)
            && attemptByExam.get(examTarget.id).status !== 'berjalan'
            ? attemptByExam.get(examTarget.id)
            : null
        }
        onClose={() => { setExamTarget(null); loadData(); }}
        onFinished={loadData}
      />
    </div>
  );
}
