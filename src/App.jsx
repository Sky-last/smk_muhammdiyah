import React, { useState } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import PpdbModal from './components/PpdbModal';
import AdminCMSDashboard from './components/AdminCMSDashboard';
import { ContentProvider } from './context/ContentContext';
import LoginAdmin from './pages/LoginAdmin';
import LoginPortal from './pages/LoginPortal';
import DashboardAdmin from './pages/DashboardAdmin';
import DashboardSiswa from './pages/DashboardSiswa';
import DashboardGuru from './pages/DashboardGuru';
import AnalyticsTracker from './components/AnalyticsTracker';
import LandingPage from './landing/LandingPage';
import './App.css';

function AdminCmsRoute() {
  const navigate = useNavigate();

  return (
    <AdminCMSDashboard
      isOpen
      onClose={() => navigate('/admin/dashboard')}
    />
  );
}

export default function App() {
  const [isPpdbModalOpen, setIsPpdbModalOpen] = useState(false);

  return (
    <ContentProvider>
      <AnalyticsTracker />
      <Routes>
        {/* Route: Login Admin (Dedicated Routes) */}
        <Route path="/admin" element={<LoginAdmin />} />
        <Route path="/admin/login" element={<LoginAdmin />} />
        <Route path="/login/admin" element={<LoginAdmin />} />

        {/* Route: Dashboard Admin */}
        <Route path="/admin/dashboard" element={<DashboardAdmin />} />

        {/* Route: Admin CMS */}
        <Route path="/admin/cms" element={<AdminCmsRoute />} />

        {/* Route: Login Gabungan Guru & Siswa */}
        <Route path="/login" element={<LoginPortal />} />
        <Route path="/login/guru" element={<LoginPortal />} />

        {/* Route: Dashboard Guru */}
        <Route path="/guru/dashboard" element={<DashboardGuru />} />

        {/* Route: E-Learning / LMS Siswa */}
        <Route path="/elearning" element={<LoginPortal />} />
        <Route path="/lms" element={<LoginPortal />} />
        <Route path="/lms/login" element={<LoginPortal />} />
        <Route path="/login/siswa" element={<LoginPortal />} />

        {/* Route: Dashboard Siswa LMS */}
        <Route path="/lms/dashboard" element={<DashboardSiswa />} />

        {/* Route: Homepage (default) */}
        <Route
          path="/*"
          element={
            <>
              <LandingPage onOpenPpdb={() => setIsPpdbModalOpen(true)} />

              <PpdbModal
                isOpen={isPpdbModalOpen}
                onClose={() => setIsPpdbModalOpen(false)}
                preselectedMajorId="tkj"
              />
            </>
          }
        />
      </Routes>
    </ContentProvider>
  );
}
