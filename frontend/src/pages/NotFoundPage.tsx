import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';
import { GlassButton, GlassCard } from '@/components/glass';

export function NotFoundPage() {
  return (
    <div className="min-h-screen campus-bg-layer flex items-center justify-center p-6">
      <GlassCard padding="lg" className="max-w-md text-center">
        <div className="w-14 h-14 rounded-2xl bg-gold/18 border border-gold/45 flex items-center justify-center text-gold-bright mx-auto mb-4">
          <Compass className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-bold text-ivory">404 · Route Not Found</h1>
        <p className="text-xs text-ivory-muted mt-2">
          The page you requested does not exist in the MACA BCA &amp; BCS ERP workspace.
        </p>
        <div className="mt-6 flex justify-center">
          <Link to="/">
            <GlassButton variant="primary" icon={<Home className="w-4 h-4" />}>
              Return Home
            </GlassButton>
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
