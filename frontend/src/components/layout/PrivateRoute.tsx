import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useCurrentUser } from '../../stores/authStore';

/** Sends visitors who are not signed in to the login page and brings them back afterwards. */
export const PrivateRoute = () => {
  const user = useCurrentUser();
  const { pathname, search } = useLocation();
  return user ? <Outlet /> : <Navigate to="/auth" replace state={{ from: pathname + search }} />;
};
