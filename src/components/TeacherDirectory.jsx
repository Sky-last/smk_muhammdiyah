import React, { useState } from 'react';
import { 
  Sparkles, 
  Award, 
  Mail, 
  Clock, 
  BookOpen, 
  ShieldCheck, 
  ChevronRight, 
  X, 
  Calendar,
  Send,
  UserCheck
} from 'lucide-react';
import { TEACHERS_DATA } from '../data/schoolData';
import { useContent } from '../context/ContentContext';
import './TeacherDirectory.css';

export default function TeacherDirectory() {
  const { teachers = TEACHERS_DATA } = useContent();
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [consultationSent, setConsultationSent] = useState(false);

  const handleBookConsultation = (e) => {
    e.preventDefault();
    setConsultationSent(true);
    setTimeout(() => {
      setConsultationSent(false);
      setSelectedTeacher(null);
      alert('Permintaan jadwal konsultasi berhasil dikirimkan ke guru pengajar melalui LMS Mapan!');
    }, 1200);
  };

  return (
    <section id="guru" className="teachers-section reveal-on-scroll">
      <div className="container">
        {/* Section Header */}
        <div className="section-header">
          <div className="section-badge">
            <Sparkles size={14} />
            <span>Pendidik Unggul & Instruktur Industri</span>
          </div>
          <h2 className="section-title">
            Direktori Tenaga Pendidik <span className="text-orange">Bersertifikasi</span>
          </h2>
          <p className="section-subtitle">
            Guru dan instruktur kejuruan tersertifikasi BNSP, Cisco, Adobe, dan MikroTik yang 
            berdedikasi membimbing siswa menguasai kompetensi abad 21.
          </p>
        </div>

        {/* Teachers Grid */}
        <div className="teachers-grid">
          {teachers.map((teacher) => (
            <div 
              key={teacher.id} 
              className="teacher-card card-hover"
              onClick={() => setSelectedTeacher(teacher)}
            >
              <div className="teacher-photo-wrap">
                {teacher.image ? (
                  <img src={teacher.image} alt={teacher.name} className="teacher-photo-img" />
                ) : (
                  <div className="teacher-avatar-fallback" style={{ background: teacher.color || '#0284c7' }}>
                    <span>{teacher.initials || teacher.name.slice(0, 2).toUpperCase()}</span>
                  </div>
                )}
                <div className="teacher-dept-pill">
                  {teacher.department}
                </div>
              </div>

              <div className="teacher-info-wrap">
                <h3 className="teacher-name">{teacher.name}</h3>
                <p className="teacher-role">{teacher.role}</p>

                <div className="teacher-cert-chips">
                  {(teacher.certifications || ['Pendidik Profesional']).slice(0, 2).map((cert, idx) => (
                    <span key={idx} className="cert-chip">
                      <ShieldCheck size={12} className="text-orange" />
                      <span>{cert}</span>
                    </span>
                  ))}
                </div>

                <div className="teacher-card-footer">
                  <span className="office-hours">
                    <Clock size={13} className="text-muted" />
                    <span>{teacher.hours}</span>
                  </span>

                  <button className="view-profile-btn" title="Lihat Profil Lengkap">
                    <span>Lihat Profil</span>
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Teacher Profile Detail Modal */}
      {selectedTeacher && (
        <div className="modal-overlay" onClick={() => setSelectedTeacher(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setSelectedTeacher(null)}>
              <X size={20} />
            </button>

            <div className="teacher-modal-body">
              <div className="teacher-modal-header">
                <div className="modal-photo-area">
                  {selectedTeacher.image ? (
                    <img src={selectedTeacher.image} alt={selectedTeacher.name} className="modal-teacher-img" />
                  ) : (
                    <div className="teacher-avatar-fallback large" style={{ background: selectedTeacher.color }}>
                      <span>{selectedTeacher.initials}</span>
                    </div>
                  )}
                </div>

                <div className="modal-teacher-titles">
                  <span className="teacher-dept-tag">{selectedTeacher.department}</span>
                  <h2 className="modal-name">{selectedTeacher.name}</h2>
                  <p className="modal-role">{selectedTeacher.role}</p>
                  
                  <div className="modal-contact-row">
                    <span className="contact-item">
                      <Mail size={14} className="text-orange" />
                      <span>{selectedTeacher.email}</span>
                    </span>
                    <span className="contact-item">
                      <Clock size={14} className="text-orange" />
                      <span>{selectedTeacher.hours}</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="modal-teacher-content">
                <div className="bio-block">
                  <h4 className="sub-title">Profil & Dedikasi Pengajar</h4>
                  <p className="bio-text">{selectedTeacher.bio}</p>
                </div>

                <div className="certs-block">
                  <h4 className="sub-title">Sertifikasi Kompetensi & Lisensi Industri</h4>
                  <div className="certs-list-modal">
                    {(selectedTeacher.certifications || ['Pendidik Bersertifikasi']).map((cert, idx) => (
                      <div key={idx} className="cert-full-pill">
                        <Award size={16} className="text-orange" />
                        <span>{cert}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Consultation Booking Form */}
                <div className="consult-form-box">
                  <h4 className="sub-title">Konsultasi / Jadwal Bimbingan Siswa</h4>
                  <p className="consult-desc">
                    Wali murid dan siswa dapat menjadwalkan bimbingan teknis atau konsultasi kurikulum daring.
                  </p>

                  <form onSubmit={handleBookConsultation} className="consult-form">
                    <div className="form-row">
                      <input 
                        type="text" 
                        required 
                        placeholder="Nama Siswa / Wali Murid" 
                        className="form-control"
                      />
                      <input 
                        type="tel" 
                        required 
                        placeholder="Nomor WhatsApp (Aktif)" 
                        className="form-control"
                      />
                    </div>
                    <textarea 
                      rows="2" 
                      required 
                      placeholder="Topik konsultasi (misal: Praktikum Mikrotik, Portofolio Animasi, dll)" 
                      className="form-control"
                    ></textarea>

                    <button 
                      type="submit" 
                      className="btn btn-primary btn-block"
                      disabled={consultationSent}
                    >
                      {consultationSent ? (
                        <span>Mengirim Permintaan...</span>
                      ) : (
                        <>
                          <Calendar size={16} />
                          <span>Ajukan Jadwal Konsultasi LMS</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
