import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, ExternalLink, RefreshCw, Video } from 'lucide-react';
import { endpoints } from '@/services/endpoints';
import { parseProblemDetails } from '@/services/apiClient';
import { useToastStore } from '@/store/useToastStore';
import { EmptyState, GlassButton, GlassCard, SectionHeader, StatusPill } from '@/components/glass';

interface StudentMeetItem {
  id: string;
  title: string;
  details: string;
  meetUrl: string;
  createdAt: string;
}

const MEET_PREFIX = '[MEET] ';

export function StudentMeetingsPage() {
  const pushToast = useToastStore((s) => s.pushToast);

  const [sessions, setSessions] = useState<StudentMeetItem[]>([]);
  const [loading, setLoading] = useState(() => endpoints.isApiMode());

  const loadMeetings = useCallback(async () => {
    if (!endpoints.isApiMode()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await endpoints.notices.list();
      const raw = Array.isArray(res.data) ? res.data : [];
      const meetRows = raw
        .filter((n) => String(n.title ?? '').startsWith(MEET_PREFIX) || String(n.attachmentUrl ?? '').includes('meet.google.com'))
        .map((n) => ({
          id: n.id,
          title: String(n.title).replace(MEET_PREFIX, ''),
          details: `${n.publishedByName ? `Meeting from ${n.publishedByName}${n.publishedByRole ? ` (${n.publishedByRole})` : ''} · ` : ''}${String(n.body ?? '')}`,
          meetUrl: String(n.attachmentUrl ?? ''),
          createdAt: (n.publishedAt || n.createdAt) ? new Date(String(n.publishedAt || n.createdAt)).toLocaleString('en-IN') : 'Recent',
        }));
      setSessions(meetRows);
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: 'Could not load meetings', description: problem.detail, variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void loadMeetings();
  }, [loadMeetings]);

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Live Online Sessions"
        title="Teacher Google Meet Sessions"
        subtitle="Join live Google Meet links shared by your department faculty. Only teachers can schedule meetings."
        actions={
          <GlassButton variant="ghost" size="sm" loading={loading} icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => void loadMeetings()}>
            Refresh
          </GlassButton>
        }
      />

      {sessions.length === 0 ? (
        <GlassCard padding="lg">
          <EmptyState
            icon={<Video className="w-6 h-6" />}
            title="No active Google Meet links"
            description="When a teacher shares a Google Meet session link, it will appear here for you to join."
          />
        </GlassCard>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {sessions.map((s) => (
            <GlassCard key={s.id} padding="md" className="flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <StatusPill tone="gold">Google Meet</StatusPill>
                  <span className="text-[11px] theme-text-muted flex items-center gap-1">
                    <CalendarDays className="w-3 h-3" /> {s.createdAt}
                  </span>
                </div>
                <h3 className="text-base font-bold theme-text">{s.title}</h3>
                <p className="text-xs theme-text-muted leading-relaxed">{s.details}</p>
              </div>
              <div className="pt-2 border-t theme-border flex items-center justify-between gap-3">
                <span className="text-[11px] font-mono theme-text-muted truncate">{s.meetUrl}</span>
                <a href={s.meetUrl} target="_blank" rel="noopener noreferrer">
                  <GlassButton variant="gold" size="sm" icon={<ExternalLink className="w-3.5 h-3.5" />}>
                    Join Google Meet
                  </GlassButton>
                </a>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
