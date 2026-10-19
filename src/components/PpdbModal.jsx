import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { 
  X, 
  UserCheck, 
  CheckCircle2,
  FileCheck2,
  ArrowRight, 
  ArrowLeft, 
  Download, 
  ShieldCheck, 
  Building, 
  Award,
  Sparkles,
  Printer
} from 'lucide-react';
import { MAJORS_DATA, SCHOOL_INFO } from '../data/schoolData';
import { ASSETS } from '../data/assets';
import { useContent } from '../context/ContentContext';
import './PpdbModal.css';

export default function PpdbModal({ isOpen, onClose, preselectedMajorId }) {
  const { majors = MAJORS_DATA, addPpdbSubmission } = useContent();

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    fullName: '',
    nisn: '',
    juniorHigh: '',
    studentPhone: '',
    parentPhone: '',
    address: '',
    majorId: preselectedMajorId || 'tkj',
    admissionTrack: 'Prestasi Rapor (Bebas Tes Tulis)',
    uploadedRapor: 'Rapor_Semester_1-5_Terverifikasi.pdf'
  });
  const [registrationCode, setRegistrationCode] = useState('');

  if (!isOpen) return null;

  const selectedMajor = majors.find((m) => m.id === formData.majorId) || majors[0] || MAJORS_DATA[0];

  const handleNext = () => {
    if (step === 1) {
      if (!formData.fullName || !formData.nisn || !formData.studentPhone) {
        alert('Mohon lengkapi Nama, NISN, dan Nomor WhatsApp Anda.');
        return;
      }
    }
    if (step === 3) {
      const code = 'MAPAN-' + Math.floor(100000 + Math.random() * 900000);
      setRegistrationCode(code);
      if (addPpdbSubmission) {
        addPpdbSubmission({
          fullName: formData.fullName,
          nisn: formData.nisn,
          phone: formData.studentPhone,
          schoolOrigin: formData.juniorHigh || 'SMP / MTs',
          major: formData.majorId,
          majorName: selectedMajor.name,
          registrationCode: code
        });
      }
      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.55 }
      });
    }
    setStep((prev) => prev + 1);
  };

  const handlePrev = () => {
    setStep((prev) => prev - 1);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-dialog ppdb-modal-dialog" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Tutup Pendaftaran">
          <X size={20} />
        </button>

        {/* Wizard Stepper Header */}
        <div className="ppdb-wizard-header">
          <div className="wizard-title-group">
            <span className="wizard-tag">PENERIMAAN PESERTA DIDIK BARU (PPDB) 2026/2027</span>
            <h2 className="wizard-main-title">Pendaftaran Online SMK Mapan</h2>
          </div>

          <div className="steps-indicator-bar">
            <div className={`step-circle-item ${step >= 1 ? 'active' : ''}`}>
              <div className="step-num">{step > 1 ? '✓' : '1'}</div>
              <span className="step-lbl">Data Diri</span>
            </div>
            <div className={`step-connector ${step >= 2 ? 'active' : ''}`} />

            <div className={`step-circle-item ${step >= 2 ? 'active' : ''}`}>
              <div className="step-num">{step > 2 ? '✓' : '2'}</div>
              <span className="step-lbl">Pilih Jurusan</span>
            </div>
            <div className={`step-connector ${step >= 3 ? 'active' : ''}`} />

            <div className={`step-circle-item ${step >= 3 ? 'active' : ''}`}>
              <div className="step-num">{step > 3 ? '✓' : '3'}</div>
              <span className="step-lbl">Jalur & Berkas</span>
            </div>
            <div className={`step-connector ${step >= 4 ? 'active' : ''}`} />

            <div className={`step-circle-item ${step >= 4 ? 'active' : ''}`}>
              <div className="step-num">4</div>
              <span className="step-lbl">Bukti Registrasi</span>
            </div>
          </div>
        </div>

        {/* Step 1: Data Diri */}
        {step === 1 && (
          <div className="ppdb-step-body">
            <h3 className="step-form-heading">Langkah 1: Identitas Calon Siswa Baru</h3>
            <p className="step-form-sub">Masukkan data sesuai kartu keluarga dan ijazah/rapor SMP/MTs.</p>

            <div className="form-group">
              <label className="form-label">Nama Lengkap Siswa *</label>
              <input 
                type="text" 
                required 
                placeholder="Contoh: Muhammad Farhan" 
                className="form-control"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              />
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">NISN (10 Digit) *</label>
                <input 
                  type="text" 
                  maxLength={10} 
                  required 
                  placeholder="0078129381" 
                  className="form-control"
                  value={formData.nisn}
                  onChange={(e) => setFormData({ ...formData, nisn: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Asal Sekolah SMP / MTs *</label>
                <input 
                  type="text" 
                  required 
                  placeholder="Contoh: SMP Negeri 3 Medan" 
                  className="form-control"
                  value={formData.juniorHigh}
                  onChange={(e) => setFormData({ ...formData, juniorHigh: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">No. WhatsApp Siswa (Aktif) *</label>
                <input 
                  type="tel" 
                  required 
                  placeholder="0813-xxxx-xxxx" 
                  className="form-control"
                  value={formData.studentPhone}
                  onChange={(e) => setFormData({ ...formData, studentPhone: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">No. WhatsApp Orang Tua / Wali *</label>
                <input 
                  type="tel" 
                  required 
                  placeholder="0812-xxxx-xxxx" 
                  className="form-control"
                  value={formData.parentPhone}
                  onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Alamat Tempat Tinggal Saat Ini</label>
              <textarea 
                rows="2" 
                placeholder="Jl. / Gang, Kelurahan, Kecamatan, Kota" 
                className="form-control"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              ></textarea>
            </div>
          </div>
        )}

        {/* Step 2: Pilih Jurusan */}
        {step === 2 && (
          <div className="ppdb-step-body">
            <h3 className="step-form-heading">Langkah 2: Pemilihan Program Keahlian</h3>
            <p className="step-form-sub">Tentukan peminatan kompetensi vokasi kejuruan yang Anda minati.</p>

            <div className="majors-select-grid">
              {MAJORS_DATA.map((major) => {
                const isSelected = formData.majorId === major.id;
                return (
                  <div 
                    key={major.id}
                    className={`major-option-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => setFormData({ ...formData, majorId: major.id })}
                  >
                    <div className="major-card-radio">
                      <span className={`custom-radio ${isSelected ? 'checked' : ''}`}></span>
                      <strong>{major.name} ({major.code})</strong>
                    </div>
                    <p className="major-opt-desc">{major.tagline}</p>

                    <div className="major-opt-fees">
                      <span>Pendaftaran: <strong>{major.registrationFormatted}</strong></span>
                      <span>SPP: <strong>{major.sppFormatted}</strong></span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Jalur & Berkas */}
        {step === 3 && (
          <div className="ppdb-step-body">
            <h3 className="step-form-heading">Langkah 3: Jalur Pendaftaran & Unggah Berkas</h3>
            <p className="step-form-sub">Pilih jalur masuk dan verifikasi kelengkapan dokumen pendukung.</p>

            <div className="form-group">
              <label className="form-label">Pilihan Jalur Masuk PPDB</label>
              <select 
                className="form-control"
                value={formData.admissionTrack}
                onChange={(e) => setFormData({ ...formData, admissionTrack: e.target.value })}
              >
                <option value="Prestasi Rapor (Bebas Tes Tulis)">Jalur Prestasi Nilai Rapor (Bebas Tes Tulis)</option>
                <option value="Jalur Prestasi Olahraga / Seni / Tahfidz">Jalur Prestasi Minat, Seni & Tahfidz Quran</option>
                <option value="Jalur Reguler Gelombang I">Jalur Reguler Gelombang I (Tes Minat Bakat)</option>
                <option value="Jalur Afirmasi KIP / PKH">Jalur Afirmasi Keluarga Berpenghasilan Rendah (KIP)</option>
              </select>
            </div>

            <div className="upload-box-preview">
              <div className="file-icon-box">
                <FileCheck2 size={24} className="text-green" />
              </div>
              <div className="file-info-text">
                <strong>{formData.uploadedRapor}</strong>
                <span>Dokumen Rapor & KK Terlampir (Siap Diverifikasi Sistem)</span>
              </div>
              <span className="file-verified-pill">Lengkap</span>
            </div>

            <div className="terms-checkbox-line">
              <label className="checkbox-label">
                <input type="checkbox" defaultChecked />
                <span>Saya menyatakan bahwa seluruh data yang diisi adalah benar dan siap mematuhi peraturan sekolah SMK Muhammadiyah 8 Medan.</span>
              </label>
            </div>
          </div>
        )}

        {/* Step 4: Konfirmasi Bukti Registrasi */}
        {step === 4 && (
          <div className="ppdb-step-body printable-card-area">
            <div className="registration-success-header">
              <div className="success-icon-badge">
                <CheckCircle2 size={36} />
              </div>
              <h3 className="reg-success-title">Selamat! Pra-Pendaftaran Anda Berhasil</h3>
              <p className="reg-success-sub">Simpan dan cetak kartu registrasi resmi di bawah ini:</p>
            </div>

            {/* Official Digital Registration Card */}
            <div className="digital-registration-card">
              <div className="card-top-strip">
                <div className="card-brand-row">
                  <img src={ASSETS.logos.official} alt="SMK MAPAN" width="36" height="36" />
                  <div>
                    <h4 className="card-school-title">SMK MUHAMMADIYAH 8 MEDAN</h4>
                    <span className="card-school-sub">KARTU BUKTI PRA-PENDAFTARAN PPDB 2026/2027</span>
                  </div>
                </div>
                <div className="card-code-block">
                  <span className="code-lbl">NO. REGISTRASI:</span>
                  <span className="code-val">{registrationCode}</span>
                </div>
              </div>

              <div className="card-table-grid">
                <div className="card-data-row">
                  <span className="k">Nama Calon Siswa:</span>
                  <span className="v font-bold">{formData.fullName || 'Muhammad Farhan'}</span>
                </div>
                <div className="card-data-row">
                  <span className="k">NISN Siswa:</span>
                  <span className="v font-mono">{formData.nisn || '0078129381'}</span>
                </div>
                <div className="card-data-row">
                  <span className="k">Asal Sekolah:</span>
                  <span className="v">{formData.juniorHigh || 'SMP Negeri 3 Medan'}</span>
                </div>
                <div className="card-data-row">
                  <span className="k">Program Keahlian:</span>
                  <span className="v font-bold text-orange">{selectedMajor.name} ({selectedMajor.code})</span>
                </div>
                <div className="card-data-row">
                  <span className="k">Jalur Pendaftaran:</span>
                  <span className="v">{formData.admissionTrack}</span>
                </div>
                <div className="card-data-row">
                  <span className="k">Biaya Pendaftaran:</span>
                  <span className="v font-bold">{selectedMajor.registrationFormatted}</span>
                </div>
              </div>

              <div className="card-footer-notes">
                <p>Silakan bawa bukti ini ke Panitia PPDB Kampus Jl. Gedung Arca No. 52 Medan untuk verifikasi fisik dan pengambilan seragam.</p>
              </div>
            </div>

            <div className="reg-actions-buttons">
              <button onClick={handlePrint} className="btn btn-secondary">
                <Printer size={16} />
                <span>Cetak Kartu Registrasi</span>
              </button>
              <button onClick={onClose} className="btn btn-primary">
                <span>Kembali ke Beranda Sekolah</span>
              </button>
            </div>
          </div>
        )}

        {/* Wizard Footer Controls */}
        {step < 4 && (
          <div className="ppdb-wizard-footer">
            {step > 1 ? (
              <button onClick={handlePrev} className="btn btn-outline btn-sm">
                <ArrowLeft size={16} />
                <span>Sebelumnya</span>
              </button>
            ) : <div />}

            <button onClick={handleNext} className="btn btn-primary btn-sm">
              <span>{step === 3 ? 'Kirim Pendaftaran & Dapatkan Nomor Registrasi' : 'Langkah Selanjutnya'}</span>
              <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
