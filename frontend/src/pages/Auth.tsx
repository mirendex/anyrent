import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { AuthCard } from '../components/auth/AuthCard';
import { AuthModeLink } from '../components/auth/AuthModeLink';
import { LoginForm } from '../components/auth/LoginForm';
import { Registration } from '../components/auth/Registration';
import { usePageMeta } from '../hooks/usePageMeta';
import { useCurrentUser } from '../stores/authStore';

const Auth = () => {
  const user = useCurrentUser();
  const { state } = useLocation();
  const [searchParams] = useSearchParams();
  const isRegistration = searchParams.get('mode') === 'register';

  usePageMeta({
    title: isRegistration ? 'Create an account | AnyRent' : 'Sign in | AnyRent',
    description: isRegistration
      ? 'Create an AnyRent account to rent things and rent out your own.'
      : 'Sign in to AnyRent to rent things and rent out your own.',
    noindex: true,
  });

  // The page that required signing in, see PrivateRoute.
  if (user) return <Navigate to={state?.from ?? '/'} replace />;

  if (isRegistration) return <Registration />;

  return (
    <AuthCard title="Welcome back" subtitle="Sign in to continue">
      <LoginForm />
      <AuthModeLink to="/auth?mode=register">No account yet? Create one</AuthModeLink>
    </AuthCard>
  );
};

export default Auth;
