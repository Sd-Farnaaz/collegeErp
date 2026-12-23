import { Link } from 'react-router-dom';
import { Compass, ArrowLeft } from 'lucide-react';
import { Button, Card } from '@/components/ui';
import { useErpStore } from '@/store/useErpStore';
import { ROLE_HOME } from '@/routes/navigation';

export function NotFoundPage() {
  const session = useErpStore((s) => s.session);
  const backPath = session ? ROLE_HOME[session.role] : '/login';

  return (
    <div className="min-h-screen bg-ivory flex items-center justify-center p-6">
      <Card className="max-w-md w-full text-center" padding="lg">
        <div className="h-12 w-12 rounded-full bg-sage-soft text-forest flex items-center justify-center mx-auto mb-4">
          <Compass className="h-6 w-6" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-wider text-secondary">Error 404</p>
        <h1 className="text-xl font-bold font-heading text-ink mt-1">Page Not Found</h1>
        <p className="text-sm text-muted mt-2">
          The requested MACA ERP screen does not exist or may have been moved.
        </p>
        <div className="mt-6">
          <Link to={backPath}>
            <Button leftIcon={<ArrowLeft className="h-4 w-4" />}>Go Back</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
