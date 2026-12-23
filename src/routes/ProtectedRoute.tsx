import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { UserRole } from '@/types/erp';
import { useErpStore } from '@/store/useErpStore';

export function ProtectedRoute({ allowedRoles }: { allowedRoles: UserRole[] }) {
  const session = useErpStore((s) => s.session);
  const location = useLocation();

  if (!session) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!allowedRoles.includes(session.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}
