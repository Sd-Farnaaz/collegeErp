import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/useAuthStore';
import type { PermissionFlag, UserRole } from '@/types/erp';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
  requiredFlag?: PermissionFlag;
  allowPendingReset?: boolean;
}

export function ProtectedRoute({
  children,
  allowedRoles,
  requiredFlag,
  allowPendingReset = false,
}: ProtectedRouteProps) {
  const { isAuthenticated, user, hasFlag } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  // Enforce mandatory first-login temporary password reset before accessing any ERP screen
  if (user.mustResetPassword && !allowPendingReset) {
    return <Navigate to="/auth/first-reset" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  if (requiredFlag && !hasFlag(requiredFlag)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
}
