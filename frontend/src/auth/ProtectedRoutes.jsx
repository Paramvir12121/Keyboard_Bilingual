import React from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import ROUTES from '../Routes';

const ProtectedRoute = () => {
  const signedIn = useAuth();
  const { pathname } = useLocation();

  return signedIn ? <Outlet /> : <Navigate to={ROUTES.LOGIN} state={{ returnTo: pathname }} replace />;
};

export default ProtectedRoute;
