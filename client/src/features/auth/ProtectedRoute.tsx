import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth';
import { Logo } from '@/components/ui/Logo';

/** Full-screen loading state shown while the session is being restored. */
function AuthLoading() {
  return (
    <div className="grid min-h-full place-items-center">
      <div className="flex flex-col items-center gap-4">
        <Logo className="text-xl" />
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-ink-300 border-t-brand-600" />
      </div>
    </div>
  );
}

/** Guards nested routes: redirects unauthenticated users to /login. */
export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <AuthLoading />;
  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

/** Inverse guard: keeps signed-in users out of login/signup pages. */
export function PublicOnlyRoute() {
  const { status } = useAuth();
  if (status === 'loading') return <AuthLoading />;
  if (status === 'authenticated') return <Navigate to="/app" replace />;
  return <Outlet />;
}
