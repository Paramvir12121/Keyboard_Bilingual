import { Outlet, Navigate, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import ROUTES from '../Routes';

const ProtectedRoute = () => {
  const signedIn = useAuth();
  const { pathname, search } = useLocation();

  return signedIn ? <Outlet /> : <Navigate to={ROUTES.LOGIN} state={{ returnTo: pathname + search }} replace />;
};

export default ProtectedRoute;
