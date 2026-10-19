import React, { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import SchoolProfile from './components/SchoolProfile';
import LearningEcosystem from './components/LearningEcosystem';
import CurriculumAndTuition from './components/CurriculumAndTuition';
import StudentShowcase from './components/StudentShowcase';
import TeacherDirectory from './components/TeacherDirectory';
import Extracurricular from './components/Extracurricular';
import CampusFacilities from './components/CampusFacilities';
import ContactAndPPDB from './components/ContactAndPPDB';
import Footer from './components/Footer';
import StudentLmsModal from './components/StudentLmsModal';
import PpdbModal from './components/PpdbModal';
import AdminCMSDashboard from './components/AdminCMSDashboard';
import { ContentProvider } from './context/ContentContext';
import LoginSiswa from './pages/LoginSiswa';
import LoginAdmin from './pages/LoginAdmin';
import LoginGuru from './pages/LoginGuru';
import DashboardAdmin from './pages/DashboardAdmin';
import DashboardSiswa from './pages/DashboardSiswa';
import DashboardGuru from './pages/DashboardGuru';
import './App.css';
// import { useState, useEffect } from 'react'
// import { supabase } from './utils/supabase'

export default function App() {
  const [isLmsModalOpen, setIsLmsModalOpen] = useState(false);
  const [isPpdbModalOpen, setIsPpdbModalOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [preselectedMajorId, setPreselectedMajorId] = useState('tkj');
  const [selectedMajorForView, setSelectedMajorForView] = useState('tkj');

  // Scroll Reveal: Animate sections as they enter viewport
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target); // only trigger once
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -60px 0px' }
    );

    const elements = document.querySelectorAll('.reveal-on-scroll');
    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  const handleOpenPpdbWithMajor = (majorId) => {
    setPreselectedMajorId(majorId);
    setIsPpdbModalOpen(true);
  };

  const scrollToCurriculum = (majorId) => {
    if (majorId) {
      setSelectedMajorForView(majorId);
    }
    const el = document.getElementById('jurusan');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <ContentProvider>
      <Routes>
        {/* Route: Login Siswa LMS */}
        <Route path="/login/siswa" element={<LoginSiswa />} />

        {/* Route: Login Admin */}
        <Route path="/login/admin" element={<LoginAdmin />} />

        {/* Route: Login Guru */}
        <Route path="/login/guru" element={<LoginGuru />} />

        {/* Route: Dashboard Admin */}
        <Route path="/admin/dashboard" element={<DashboardAdmin />} />

        {/* Route: Dashboard Guru */}
        <Route path="/guru/dashboard" element={<DashboardGuru />} />

        {/* Route: Dashboard Siswa LMS */}
        <Route path="/lms/dashboard" element={<DashboardSiswa />} />

        {/* Route: Homepage (default) */}
        <Route path="/*" element={
          <div className="app-container">
            {/* 1. Global Navigation Bar */}
            <Navbar 
              onOpenLms={() => setIsLmsModalOpen(true)}
              onOpenPpdb={() => setIsPpdbModalOpen(true)}
              onOpenAdmin={() => setIsAdminModalOpen(true)}
            />

            <main className="site-main">
              {/* 2. Hero Section */}
              <Hero 
                onOpenLms={() => setIsLmsModalOpen(true)}
                onOpenPpdb={() => setIsPpdbModalOpen(true)}
                onScrollToCurriculum={scrollToCurriculum}
              />

              {/* 3. Official School Profile & Visi Misi */}
              <SchoolProfile 
                onOpenPpdb={() => setIsPpdbModalOpen(true)}
              />

              {/* 4. Mapan Learning Ecosystem (Flagship LMS) */}
              <LearningEcosystem 
                onOpenLms={() => setIsLmsModalOpen(true)}
              />

              {/* 4. Curriculum & Transparent Tuition Breakdown */}
              <CurriculumAndTuition 
                onSelectMajorForPpdb={handleOpenPpdbWithMajor}
                activeMajorIdProp={selectedMajorForView}
              />

              {/* 5. Student Creative Showcase Showreel */}
              <StudentShowcase />

              {/* 6. Certified Teachers & Industry Instructors Directory */}
              <TeacherDirectory />

              {/* 7. Extracurricular Activities & Achievements */}
              <Extracurricular />

              {/* 8. Modern Campus Laboratories & Infrastructure */}
              <CampusFacilities />

              {/* 8. Integrated Feedback, Admission Inquiries & Campus Map */}
              <ContactAndPPDB />
            </main>

            {/* 9. Global Institutional Footer */}
            <Footer 
              onOpenAdmin={() => setIsAdminModalOpen(true)}
              onOpenLms={() => setIsLmsModalOpen(true)}
              onOpenPpdb={() => setIsPpdbModalOpen(true)}
            />

            {/* Interactive Modals */}
            <StudentLmsModal 
              isOpen={isLmsModalOpen}
              onClose={() => setIsLmsModalOpen(false)}
            />

            <PpdbModal 
              isOpen={isPpdbModalOpen}
              onClose={() => setIsPpdbModalOpen(false)}
              preselectedMajorId={preselectedMajorId}
            />

            {/* No-Code Admin CMS Dashboard */}
            <AdminCMSDashboard 
              isOpen={isAdminModalOpen}
              onClose={() => setIsAdminModalOpen(false)}
            />
          </div>
        } />
      </Routes>
    </ContentProvider>
  );
}
