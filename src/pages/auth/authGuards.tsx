import { useState, type ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthState } from '../../lib/authStore';

/** App pages need a signed-in demo user; otherwise go to Sign in and come back after. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { signedIn } = useAuthState();
  const location = useLocation();
  if (!signedIn) return <Navigate to="/sign-in" replace state={{ from: location.pathname + location.search }} />;
  return children;
}

/**
 * Signed-in users skip the sign-in block, like a real product. Only the state on arrival
 * counts: once someone signs in here, the page itself decides where to go next (the
 * dashboard, or onboarding after sign-up), even while that page is still loading.
 */
export function RedirectIfSignedIn() {
  const { signedIn } = useAuthState();
  const [signedInOnArrival] = useState(signedIn);
  return signedInOnArrival ? <Navigate to="/dashboard" replace /> : <Outlet />;
}
