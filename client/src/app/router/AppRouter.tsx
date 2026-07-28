import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { LandingPage } from '@/pages/LandingPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { AppHomePage } from '@/pages/AppHomePage';
import { WellnessAgePage } from '@/pages/WellnessAgePage';
import { BiologicalAgePage } from '@/features/biological-age/pages/BiologicalAgePage';
import { LabBiologicalAgePage } from '@/features/lab-biological-age/pages/LabBiologicalAgePage';
import { ProtectedRoute, PublicOnlyRoute } from '@/features/auth/ProtectedRoute';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { SignupPage } from '@/features/auth/pages/SignupPage';
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage';
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage';

/**
 * Application routes. Public marketing + auth pages, and a guarded /app area.
 * Feature modules register their protected routes under /app as they are built.
 */
const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/wellness-age', element: <WellnessAgePage /> },
  // Two independent biological-age calculators: habits-based and lab-based.
  { path: '/biological-age', element: <BiologicalAgePage /> },
  { path: '/lab-biological-age', element: <LabBiologicalAgePage /> },

  // Auth pages — redirect to /app if already signed in.
  {
    element: <PublicOnlyRoute />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/signup', element: <SignupPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/reset-password', element: <ResetPasswordPage /> },
    ],
  },

  // Protected app area.
  {
    element: <ProtectedRoute />,
    children: [{ path: '/app', element: <AppHomePage /> }],
  },

  { path: '*', element: <NotFoundPage /> },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
