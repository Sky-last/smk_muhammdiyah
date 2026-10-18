import React from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  Network, 
  Palette, 
  Calculator, 
  Wrench, 
  CheckCircle2, 
  MessageCircle, 
  ArrowRight, 
  Sparkles,
  PhoneCall
} from 'lucide-react';
import { SCHOOL_INFO } from '../data/schoolData';
import './PpdbModal.css';

const PPDB_PLANS = [
  {
    id: 'tkj',
    code: 'TKJ',
    title: 'Teknik Komputer dan Jaringan',
    badge: 'Spesialis Jaringan',
    icon: Network,
    themeColor: '#0284c7',
    themeBg: '#e0f2fe',
    themeGlow: 'rgba(2, 132, 199, 0.28)',
    regFee: 'Rp 825.000,00',
    sppFee: 'Rp 275.000,00',
    features: [
      'Administrasi Infrastruktur Jaringan',
      'Teknologi Jaringan Berbasis Luas',
      'Teknologi Layanan Jaringan',
      'Perakitan Komputer',
      'Sistem Operasi Jaringan'
    ]
  },
  {
    id: 'dkv',
    code: 'DKV',
    title: 'Desain Komunikasi Visual',
    badge: 'Paling Diminati',
    isPopular: true,
    icon: Palette,
    themeColor: '#ff6b00',
    themeBg: '#fff7ed',
    themeGlow: 'rgba(255, 107, 0, 0.32)',
    regFee: 'Rp 825.000,00',
    sppFee: 'Rp 300.000,00',
    features: [
      'Digital Marketing & Konten',
      'Mendesain Grafis & Vektor',
      'Videografi & Sinematografi',
      'Fotografi Studio & Lighting',
      'Animator 2D & 3D Modeling'
    ]
  },
  {
    id: 'akl',
    code: 'AKL',
    title: 'Akuntansi',
    badge: 'Finansial & Perbankan',
    icon: Calculator,
    themeColor: '#059669',
    themeBg: '#ecfdf5',
    themeGlow: 'rgba(5, 150, 105, 0.28)',
    regFee: 'Rp 825.000,00',
    sppFee: 'Rp 275.000,00',
    features: [
      'Bisnis dan Administrasi Umum',
      'Akuntansi Dagang dan Manufaktur',
      'Akuntansi Lembaga Pemerintah',
      'Komputer Akuntansi (MYOB/Accurate)'
    ]
  },
  {
    id: 'tsm',
    code: 'TBSM',
    title: 'Teknik Sepeda Motor',
    badge: 'Teknisi Otomotif',
    icon: Wrench,
    themeColor: '#e11d48',
    themeBg: '#ffe4e6',
    themeGlow: 'rgba(225, 29, 72, 0.28)',
    regFee: 'Rp 825.000,00',
    sppFee: 'Rp 275.000,00',
    features: [
      'Service Berkala Sepeda Motor',
      'Perbaikan Unit Mekanisme Katup',
      'Overhaul Engine & Komponennya',
      'Perbaikan Blok dan Silinder',
      'Perbaikan Sistem Kelistrikan',
      'Sistem Chasis Sepeda Motor'
    ]
  }
];

export default function PpdbModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const hotline = SCHOOL_INFO?.hotlineRaw || '6281370806663';

  const getWhatsappUrl = (majorTitle) => {
    const message = `Halo Admin PPDB SMK Muhammadiyah 8 Medan, saya ingin mendaftar untuk jurusan *${majorTitle}*. Mohon informasi panduan pra-pendaftaran dan persyaratan berkasnya. Terima kasih!`;
    return `https://wa.me/${hotline}?text=${encodeURIComponent(message)}`;
  };

  const modalContent = (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 99999 }}>
      <div className="ppdb-pra-modal-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Floating Close Button */}
        <button 
          className="ppdb-pra-close-btn" 
          onClick={onClose} 
          aria-label="Tutup Modal"
        >
          <X size={20} />
        </button>

        {/* Modal Header */}
        <div className="ppdb-pra-header-block">
          <div className="ppdb-pra-top-badge">
            <Sparkles size={14} className="text-orange" />
            <span>PPDB T.A. 2026/2027 • SMK PUSAT KEUNGGULAN</span>
          </div>
          <h2 className="ppdb-pra-main-title">
            PRA <span className="title-gradient">PENDAFTARAN</span>
          </h2>
          <p className="ppdb-pra-sub-title">
            Pilih jurusan vokasi impianmu dengan rincian biaya transparan dan terjangkau. Klik <strong>Daftar Sekarang</strong> untuk langsung konsultasi dan registrasi via WhatsApp resmi.
          </p>
        </div>

        {/* 4 Cards Responsive Grid */}
        <div className="ppdb-pra-cards-grid">
          {PPDB_PLANS.map((plan) => {
            const IconComponent = plan.icon;
            return (
              <div 
                key={plan.id} 
                className={`ppdb-pra-card ${plan.isPopular ? 'popular-card' : ''}`}
                style={{
                  '--card-theme': plan.themeColor,
                  '--card-theme-bg': plan.themeBg,
                  '--card-theme-glow': plan.themeGlow
                }}
              >
                {/* Popular / Featured Badge */}
                {plan.isPopular && (
                  <div className="card-popular-pill">
                    <Sparkles size={12} />
                    <span>Rekomendasi Favorit</span>
                  </div>
                )}

                {/* Card Top Identity */}
                <div className="card-head-area">
                  <div className="card-icon-bubble">
                    <IconComponent size={22} color={plan.themeColor} />
                  </div>
                  <span className="card-code-pill">{plan.code}</span>
                </div>

                <h3 className="ppdb-pra-card-title">{plan.title}</h3>

                {/* Pricing Box Block */}
                <div className="ppdb-pra-pricing-box">
                  <div className="pricing-row">
                    <div className="pricing-meta">
                      <span className="pricing-label">Biaya Pendaftaran</span>
                      <span className="pricing-period">Sekali bayar</span>
                    </div>
                    <span className="pricing-amount reg-price">{plan.regFee}</span>
                  </div>

                  <div className="pricing-divider" />

                  <div className="pricing-row spp-row">
                    <div className="pricing-meta">
                      <span className="pricing-label">Biaya SPP / bulan</span>
                      <span className="pricing-period">SPP reguler</span>
                    </div>
                    <div className="spp-amount-wrap">
                      <span className="pricing-amount spp-price">{plan.sppFee}</span>
                    </div>
                  </div>
                </div>

                {/* Curriculum Competencies Checklist */}
                <div className="ppdb-pra-competencies">
                  <span className="competencies-header-lbl">Kompetensi Keahlian:</span>
                  <ul className="ppdb-pra-features-list">
                    {plan.features.map((item, idx) => (
                      <li key={idx}>
                        <CheckCircle2 size={14} className="feature-check-icon" style={{ color: plan.themeColor }} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Action CTA Button */}
                <a 
                  href={getWhatsappUrl(plan.title)} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="ppdb-pra-btn"
                >
                  <MessageCircle size={16} className="btn-wa-icon" />
                  <span>Daftar Sekarang</span>
                  <ArrowRight size={14} className="btn-arrow-icon" />
                </a>
              </div>
            );
          })}
        </div>

        {/* Footer Support Info */}
        <div className="ppdb-pra-footer-bar">
          <div className="footer-support-item">
            <PhoneCall size={15} className="text-orange" />
            <span>Butuh informasi lebih lanjut? Hubungi Hotline: <strong>{SCHOOL_INFO?.hotline}</strong> (Senin – Sabtu: 07.30 – 16.00 WIB)</span>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
