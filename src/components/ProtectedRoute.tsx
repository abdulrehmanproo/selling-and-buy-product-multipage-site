import React from 'react';
import { Navigate } from 'react-router-dom';
import { getStoredToken } from '../services/api';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  if (!getStoredToken()) {
    return <Navigate to="/sign-in" replace />;
  }

  return <>{children}</>;
};
