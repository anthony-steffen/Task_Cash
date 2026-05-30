import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../store/auth-store';
import type { UserRole } from '../../types/domain';
import type { ReactNode } from 'react';

export function ProtectedRoute() {
  const session = useAuthStore((state) => state.session);
  return session ? <Outlet /> : <Navigate to="/login" replace />;
}

export function RequireRole({ roles, children }: { roles: UserRole[]; children: ReactNode }) {
  const session = useAuthStore((state) => state.session);
  if (!session) return <Navigate to="/login" replace />;
  return roles.includes(session.user.role) ? <>{children}</> : <Navigate to="/app/dashboard" replace />;
}
