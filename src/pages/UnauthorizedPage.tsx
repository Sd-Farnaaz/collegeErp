import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { Button, Card } from '@/components/ui';
import { useErpStore } from '@/store/useErpStore';
import { ROLE_HOME } from '@/routes/navigation';

export function UnauthorizedPage() {
  const session = useErpStore((s) => s.session);
  const backPath = session ? ROLE_HOME[session.role] : '/login';

  return (
    <div className="min-h-screen bg-ivory flex items-center justify-center p-6">
      <Card className="max-w-md w-full text-center" padding="lg">
        <div className="h-12 w-12 rounded-full bg-danger-soft text-danger flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold font-heading text-ink">Unauthorized Access</h1>
        <p className="text-sm text-muted mt-2 leading-relaxed">
          Your current demo role ({session?.role.toUpperCase() ?? 'Guest'}) does not have permission
          to view that portal route. Role-based route guards enforce navigation separation in this prototype.
        </p>
        <div className="mt-6 flex items-center justify-center gap-2.5">
          <Link to={backPath}>
            <Button leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Return to My Portal
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
