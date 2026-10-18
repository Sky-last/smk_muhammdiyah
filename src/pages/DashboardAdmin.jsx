import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminCMSDashboard from '../components/AdminCMSDashboard';

export default function DashboardAdmin() {
  const navigate = useNavigate();

  useEffect(() => {
    const isAuth = sessionStorage.getItem('smk_mapan_admin_auth') === 'true';
    if (!isAuth) {
      navigate('/login/admin');
    }
  }, [navigate]);

  return (
    <div className="dashboard-admin-page-root">
      <AdminCMSDashboard 
        isOpen={true} 
        isFullPage={true}
        onClose={() => navigate('/')}
        onLogout={() => navigate('/login/admin')}
      />
    </div>
  );
}
