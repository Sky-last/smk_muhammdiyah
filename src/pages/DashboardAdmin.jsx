import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminCMSDashboard from '../components/AdminCMSDashboard';
import { useAuth } from '../hooks/useAuth';

export default function DashboardAdmin() {
  const navigate = useNavigate();
  const { user, profile, loading, signOut } = useAuth();

  
  useEffect(() => {
    if (loading) return;
    if (!user || profile?.role !== 'admin') {
      navigate('/login/admin');
    }
  }, [user, profile, loading, navigate]);

  
  if (loading || !user || profile?.role !== 'admin') return null;

  return (
    <div className="dashboard-admin-page-root">
      <AdminCMSDashboard 
        isOpen={true} 
        isFullPage={true}
        onClose={() => navigate('/')}
        onLogout={async () => {
          await signOut();
          navigate('/login/admin');
        }}
      />
    </div>
  );
}
