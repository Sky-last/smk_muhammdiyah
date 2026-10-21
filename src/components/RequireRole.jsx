import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function RequireRole({ role, redirectTo = '/login', children }) {
  const { user, profile, loading } = useAuth();

  if (loading || (user && !profile)) return null;
  if (!user || profile?.role !== role) {
    return <Navigate to={redirectTo} replace />;
  }

  return children;
}
