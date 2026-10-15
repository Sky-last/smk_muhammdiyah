import React, { useState } from 'react';
import { 
  Network, 
  Palette, 
  Calculator, 
  Check, 
  Sparkles, 
  ArrowRight, 
  ShieldCheck, 
  DollarSign, 
  HelpCircle,
  FileCheck2,
  Building,
  GraduationCap
} from 'lucide-react';
import { MAJORS_DATA } from '../data/schoolData';
import { useContent } from '../context/ContentContext';
import './CurriculumAndTuition.css';

export default function CurriculumAndTuition({ onSelectMajorForPpdb, activeMajorIdProp }) {
  const { majors = MAJORS_DATA } = useContent();
  const [activeMajorId, setActiveMajorId] = useState('tkj');
  const [sppMonths, setSppMonths] = useState(6); // 6 months or 12 months calculator

  React.useEffect(() => {
    if (activeMajorIdProp) {
      setActiveMajorId(activeMajorIdProp);
    }
  }, [activeMajorIdProp]);

  const activeMajor = majors.find((m) => m.id === activeMajorId) || majors[0] || MAJORS_DATA[0];

  // Calculation breakdown
  const uniformFee = 650000; // Seragam 3 pasang + Wearpack Praktik
  const insuranceLabFee = 250000; // Asuransi & Kartu Pelajar Digital RFID
  const totalRegistrationAndDues = activeMajor.registrationFee + uniformFee + insuranceLabFee;
  const totalSppCalculated = activeMajor.monthlySpp * sppMonths;
  const grandTotalEstimate = totalRegistrationAndDues + totalSppCalculated;

  const formatRupiah = (num) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(num);
  };

  return (
    <section id="jurusan" className="curriculum-section reveal-on-scroll">
      <div className="container">
        {/* Section Header */}
        <div className="section-header">
          <div className="section-badge">
            <Sparkles size={14} />
            <span>Kurikulum Vokasi Industri & Biaya Transparan</span>
          </div>
          <h2 className="section-title">
            Program Keahlian & <span className="text-orange">Transparansi Biaya</span>
          </h2>
          <p className="section-subtitle">
            Seluruh biaya pendaftaran, SPP bulanan, dan fasilitas laboratorium dipaparkan secara 
            terbuka tanpa biaya tersembunyi. Kurikulum diselaraskan langsung dengan Standar Kompetensi Kerja Nasional Indonesia (SKKNI).
          </p>
        </div>

        {/* 3 Major Selector Navigation Pills */}
        <div className="major-tabs-wrapper">
          {majors.map((major) => {
            const isActive = major.id === activeMajorId;
            return (
              <button
                key={major.id}
                className={`major-nav-pill ${isActive ? 'active' : ''}`}
                onClick={() => setActiveMajorId(major.id)}
                id={`pill-major-${major.id}`}
              >
                <div className="pill-icon-wrap" style={{ color: major.color }}>
                  {major.image ? (
                    <img src={major.image} alt={major.code} style={{ width: '24px', height: '24px', objectFit: 'contain' }} />
                  ) : (
                    <Network size={22} />
                  )}
                </div>
                <div className="pill-text-wrap">
                  <span className="pill-code">{major.code}</span>
                  <span className="pill-name">{major.name}</span>
                </div>
                {isActive && <div className="pill-highlight-bar" style={{ background: major.color }} />}
              </button>
            );
          })}
        </div>

        {/* Major Detailed Card Display */}
        <div className="major-display-card">
          <div className="major-display-grid">
            {/* Left: Info, Curriculum & Facilities */}
            <div className="major-left-details">
              <div className="major-hero-meta">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
                  <div>
                    <span className="major-badge-type" style={{ color: activeMajor.color, background: activeMajor.colorSoft }}>
                      Program Keahlian {activeMajor.code}
                    </span>
                    <h3 className="major-main-name">{activeMajor.name}</h3>
                  </div>
                  {activeMajor.image && (
                    <img 
                      src={activeMajor.image} 
                      alt={activeMajor.name} 
                      style={{ width: '60px', height: '60px', objectFit: 'contain', flexShrink: 0 }} 
                    />
                  )}
                </div>
                <p className="major-tagline-text">{activeMajor.tagline}</p>
                <p className="major-full-desc">{activeMajor.description}</p>
              </div>

              {/* Kurikulum Kejuruan Terstruktur */}
              <div className="curriculum-block">
                <h4 className="block-title">
                  <FileCheck2 size={18} className="text-orange" />
                  <span>Materi & Kurikulum Kejuruan Unggulan</span>
                </h4>
                <div className="curriculum-list-grid">
                  {activeMajor.curriculum.map((item, idx) => (
                    <div key={idx} className="curriculum-item-pill">
                      <Check size={16} className="text-green flex-shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Fasilitas & Sertifikasi Industri */}
              <div className="facilities-cert-row">
                <div className="mini-block">
                  <h5 className="mini-block-title">
                    <Building size={16} className="text-orange" />
                    <span>Fasilitas Lab Utama</span>
                  </h5>
                  <ul className="mini-bullet-list">
                    {activeMajor.facilities.map((fac, idx) => (
                      <li key={idx}>{fac}</li>
                    ))}
                  </ul>
                </div>

                <div className="mini-block">
                  <h5 className="mini-block-title">
                    <GraduationCap size={16} className="text-blue" />
                    <span>Sertifikasi Kompetensi</span>
                  </h5>
                  <ul className="mini-bullet-list cert-list">
                    {activeMajor.certifications.map((cert, idx) => (
                      <li key={idx}>
                        <ShieldCheck size={14} className="text-orange flex-shrink-0" />
                        <span>{cert}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Prospek Karir & Peluang Kerja */}
              <div className="career-block">
                <h5 className="career-title">Peluang Karir Lulusan:</h5>
                <div className="career-tags-row">
                  {activeMajor.careers.map((career, idx) => (
                    <span key={idx} className="career-tag-pill">{career}</span>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Transparent Cost Breakdown & Calculator */}
            <div className="major-right-pricing">
              <div className="pricing-card-header">
                <div className="cost-tag">BIAYA RESMI TAHUN AJARAN 2026/2027</div>
                <h4 className="pricing-title">Rincian Investasi Pendidikan</h4>
                <p className="pricing-subtitle">Transparan, bebas pungutan liar, berstandar PPDB resmi.</p>
              </div>

              <div className="fee-highlight-banner">
                <div className="fee-col">
                  <span className="fee-lbl">Biaya Pendaftaran / Awal</span>
                  <span className="fee-amount text-orange">{activeMajor.registrationFormatted}</span>
                  <span className="fee-note">Satu kali saat registrasi</span>
                </div>
                <div className="fee-divider"></div>
                <div className="fee-col">
                  <span className="fee-lbl">SPP Bulanan</span>
                  <span className="fee-amount text-slate">{activeMajor.sppFormatted}</span>
                  <span className="fee-note">Sudah termasuk praktikum lab</span>
                </div>
              </div>

              {/* Interactive Estimator / Fee Breakdown */}
              <div className="calculator-box">
                <div className="calc-header">
                  <span className="calc-title">Simulasi Estimasi Biaya Pra-Pendaftaran</span>
                  <div className="months-toggle">
                    <button 
                      className={`month-btn ${sppMonths === 6 ? 'active' : ''}`}
                      onClick={() => setSppMonths(6)}
                    >
                      1 Semester (6 Bln)
                    </button>
                    <button 
                      className={`month-btn ${sppMonths === 12 ? 'active' : ''}`}
                      onClick={() => setSppMonths(12)}
                    >
                      1 Tahun (12 Bln)
                    </button>
                  </div>
                </div>

                <div className="calc-breakdown-list">
                  <div className="calc-row">
                    <span>Biaya Pendaftaran & Tes Minat Bakat:</span>
                    <span className="font-bold">{formatRupiah(activeMajor.registrationFee)}</span>
                  </div>
                  <div className="calc-row">
                    <span>Paket 3 Seragam Sekolah + Wearpack Lab:</span>
                    <span className="font-bold">{formatRupiah(uniformFee)}</span>
                  </div>
                  <div className="calc-row">
                    <span>Kartu Pelajar RFID Digital & Asuransi:</span>
                    <span className="font-bold">{formatRupiah(insuranceLabFee)}</span>
                  </div>
                  <div className="calc-row">
                    <span>SPP ({sppMonths} Bulan x {formatRupiah(activeMajor.monthlySpp)}):</span>
                    <span className="font-bold text-orange">{formatRupiah(totalSppCalculated)}</span>
                  </div>
                  <div className="calc-divider"></div>
                  <div className="calc-row total-row">
                    <div>
                      <span className="total-label">Estimasi Total ({sppMonths} Bulan):</span>
                      <span className="total-sub">Dapat diangsur saat registrasi ulang</span>
                    </div>
                    <span className="total-amount">{formatRupiah(grandTotalEstimate)}</span>
                  </div>
                </div>

                <button 
                  onClick={() => onSelectMajorForPpdb(activeMajor.id)}
                  className="btn btn-primary btn-block btn-daftar-jurusan"
                  id={`btn-apply-major-${activeMajor.id}`}
                >
                  <span>Daftar Jurusan {activeMajor.code} Sekarang</span>
                  <ArrowRight size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
