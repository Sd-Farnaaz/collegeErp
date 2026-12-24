import { Link } from 'react-router-dom';
import { CalendarClock, CheckCircle2, Layers } from 'lucide-react';
import { GlassButton, GlassCard, SectionHeader, StatusPill } from '@/components/glass';
import { ROLE_HOME } from '@/config/constants';
import { useAuthStore } from '@/store/useAuthStore';

export function UpcomingModulePage({
  code,
  title,
  phase,
  summary,
}: {
  code: string;
  title: string;
  phase: string;
  summary: string;
}) {
  const user = useAuthStore((s) => s.user);
  return (
    <div className="space-y-5">
      <SectionHeader
        eyebrow={`${code} · Scheduled for ${phase}`}
        title={title}
        subtitle="Rumana Track B module queued in the next build phase."
      />
      <GlassCard padding="lg" className="max-w-2xl">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gold/18 border border-gold/45 flex items-center justify-center text-gold-bright shrink-0">
            <CalendarClock className="w-6 h-6" />
          </div>
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              <StatusPill tone="gold">{code}</StatusPill>
              <StatusPill tone="amber">Next Build: {phase}</StatusPill>
            </div>
            <p className="text-sm text-ivory-soft leading-relaxed">{summary}</p>
            <div className="pt-2 flex items-center gap-2 text-xs text-[#9EE8C6]">
              <CheckCircle2 className="w-4 h-4" />
              <span>Phase 1 core complete: Landing, ST-01, HD-03, HD-05 &amp; /verify/:refId are live!</span>
            </div>
            <div className="pt-3 flex gap-2 flex-wrap">
              <Link to={user ? ROLE_HOME[user.role] : '/'}>
                <GlassButton variant="primary" size="sm" icon={<Layers className="w-3.5 h-3.5" />}>
                  Go to Live Module
                </GlassButton>
              </Link>
              <Link to="/auth/sessions">
                <GlassButton variant="ghost" size="sm">View ST-01 Sessions</GlassButton>
              </Link>
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
