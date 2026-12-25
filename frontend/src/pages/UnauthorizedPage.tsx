import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { GlassButton, GlassCard } from '@/components/glass';
import { ROLE_HOME } from '@/config/constants';
import { useAuthStore } from '@/store/useAuthStore';

export function UnauthorizedPage() {
  const user = useAuthStore((s) => s.user);
  return (
    <div className="min-h-screen campus-bg-layer flex items-center justify-center p-6">
      <GlassCard variant="warn" padding="lg" className="max-w-md text-center">
        <div className="w-14 h-14 rounded-2xl bg-status-red/28 border border-status-red/50 flex items-center justify-center text-[#FCA5A5] mx-auto mb-4">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-bold text-ivory">403 · Access Restricted</h1>
        <p className="text-xs text-ivory-muted mt-2 leading-relaxed">
          Your authenticated role does not have permission for this module. Server-side Zero-IDOR and RBAC policies enforce strict department and cohort scoping.
        </p>
        <div className="mt-6 flex justify-center gap-2.5">
          <Link to={user ? ROLE_HOME[user.role] : '/'}>
            <GlassButton variant="gold" icon={<ArrowLeft className="w-4 h-4" />}>
              Back to Workspace
            </GlassButton>
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
