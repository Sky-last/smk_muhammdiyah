import React, { useState } from 'react';
import {
  ListChecks, PlusCircle, Trash2, Loader2, CheckCircle2, AlertTriangle
} from 'lucide-react';
import GuruModal from './GuruModal';
import './ExamQuestionsModal.css';

const emptyQuestion = { pertanyaan: '', a: '', b: '', c: '', d: '', kunci: 'A', bobot: 1 };

export default function ExamQuestionsModal({
  open,
  exam,
  questions,
  loading,
  saving,
  error,
  onClose,
  onAdd,
  onDelete,
}) {
  const [form, setForm] = useState(emptyQuestion);
  const [localError, setLocalError] = useState('');

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const handleAdd = async (e) => {
    e.preventDefault();
    setLocalError('');

    if (!form.pertanyaan.trim()) return setLocalError('Pertanyaan wajib diisi.');
    const opsi = [form.a, form.b, form.c, form.d].map((o) => o.trim());
    if (opsi.some((o) => !o)) return setLocalError('Semua opsi A–D wajib diisi.');

    const ok = await onAdd({
      pertanyaan: form.pertanyaan.trim(),
      opsi,
      kunci: form.kunci,
      bobot: Number(form.bobot) || 1,
    });
    if (ok) setForm(emptyQuestion);
    return undefined;
  };

  return (
    <GuruModal
      open={open}
      size="xl"
      icon={<ListChecks size={19} />}
      title="Kelola Soal Ujian"
      subtitle={exam ? `${exam.judul} • ${questions.length} soal` : ''}
      onClose={onClose}
    >
      <div className="eqm-grid">
        
        <section className="eqm-pane">
          <div className="eqm-pane-head">
            <h4>Daftar Soal</h4>
            <span>{questions.length} soal</span>
          </div>

          {loading ? (
            <p className="eqm-empty"><Loader2 size={15} className="gm-spin" /> Memuat soal...</p>
          ) : questions.length === 0 ? (
            <p className="eqm-empty">Belum ada soal. Tambahkan lewat formulir di samping.</p>
          ) : (
            <div className="eqm-list">
              {questions.map((q, i) => (
                <article key={q.id} className="eqm-item">
                  <header className="eqm-item-head">
                    <span className="eqm-num">{i + 1}</span>
                    <p className="eqm-question">{q.pertanyaan}</p>
                    <button
                      type="button"
                      className="eqm-del"
                      title="Hapus soal"
                      onClick={() => onDelete(q)}
                      disabled={saving === q.id}
                    >
                      {saving === q.id ? <Loader2 size={13} className="gm-spin" /> : <Trash2 size={13} />}
                    </button>
                  </header>

                  <div className="eqm-options">
                    {(q.opsi || []).map((o, idx) => {
                      const letter = String.fromCharCode(65 + idx);
                      const isKey = letter === q.kunci_jawaban;
                      return (
                        <span key={idx} className={`eqm-option ${isKey ? 'is-key' : ''}`}>
                          <b>{letter}</b>
                          {o}
                          {isKey && <CheckCircle2 size={12} />}
                        </span>
                      );
                    })}
                  </div>

                  <footer className="eqm-item-foot">
                    <span>Kunci: <b>{q.kunci_jawaban}</b></span>
                    <span>Bobot: <b>{q.bobot}</b></span>
                    <span className="eqm-type">{q.tipe === 'essay' ? 'Esai' : 'Pilihan Ganda'}</span>
                  </footer>
                </article>
              ))}
            </div>
          )}
        </section>

        
        <section className="eqm-pane is-form">
          <div className="eqm-pane-head">
            <h4>Tambah Soal</h4>
            <span>PG 4 opsi</span>
          </div>

          <form className="eqm-form" onSubmit={handleAdd}>
            <label className="eqm-label" htmlFor="eqm-pertanyaan">Pertanyaan</label>
            <textarea
              id="eqm-pertanyaan"
              rows={3}
              className="eqm-input"
              placeholder="Tulis pertanyaan..."
              value={form.pertanyaan}
              onChange={(e) => set({ pertanyaan: e.target.value })}
            />

            {['a', 'b', 'c', 'd'].map((key) => (
              <div key={key} className="eqm-option-row">
                <span className={`eqm-option-letter ${form.kunci === key.toUpperCase() ? 'is-key' : ''}`}>
                  {key.toUpperCase()}
                </span>
                <input
                  className="eqm-input"
                  placeholder={`Opsi ${key.toUpperCase()}`}
                  value={form[key]}
                  onChange={(e) => set({ [key]: e.target.value })}
                />
              </div>
            ))}

            <div className="eqm-form-row">
              <div className="eqm-field">
                <label className="eqm-label" htmlFor="eqm-kunci">Kunci Jawaban</label>
                <select
                  id="eqm-kunci"
                  className="eqm-input"
                  value={form.kunci}
                  onChange={(e) => set({ kunci: e.target.value })}
                >
                  {['A', 'B', 'C', 'D'].map((k) => <option key={k} value={k}>{k}</option>)}
                </select>
              </div>
              <div className="eqm-field">
                <label className="eqm-label" htmlFor="eqm-bobot">Bobot</label>
                <input
                  id="eqm-bobot"
                  type="number"
                  min="1"
                  className="eqm-input"
                  value={form.bobot}
                  onChange={(e) => set({ bobot: e.target.value })}
                />
              </div>
            </div>

            {(localError || error) && (
              <p className="eqm-error">
                <AlertTriangle size={13} /> {localError || error}
              </p>
            )}

            <button type="submit" className="gm-btn-primary eqm-submit" disabled={saving === 'soal'}>
              {saving === 'soal' ? <Loader2 size={15} className="gm-spin" /> : <PlusCircle size={15} />}
              <span>{saving === 'soal' ? 'Menyimpan...' : 'Tambah Soal'}</span>
            </button>
          </form>
        </section>
      </div>
    </GuruModal>
  );
}
