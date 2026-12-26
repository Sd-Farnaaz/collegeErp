import { useMemo, useState } from 'react';
import { CalendarDays, Clock, ExternalLink, PlayCircle, Video } from 'lucide-react';
import {
  EmptyState,
  GlassButton,
  GlassCard,
  SectionHeader,
  SlideDrawer,
  StatusPill,
  TabsBar,
} from '@/components/glass';
import { useStudentPortalStore, type StudentOnlineClassItem } from '@/store/useStudentPortalStore';

export function StudentOnlineClassesPage() {
  const { onlineClasses } = useStudentPortalStore();
  const [tab, setTab] = useState<'Live' | 'Upcoming' | 'Recorded'>('Live');
  const [selected, setSelected] = useState<StudentOnlineClassItem | null>(null);

  const filtered = useMemo(
    () =>
      onlineClasses.filter((c) => {
        if (tab === 'Upcoming') return c.status === 'Upcoming' || c.status === 'Cancelled';
        return c.status === tab;
      }),
    [onlineClasses, tab],
  );

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Live & Recorded Lectures"
        title="Online Classes & Recordings"
        subtitle="Join active sessions securely (unlocks 10 minutes before start) or watch recorded lectures."
      />

      <GlassCard className="p-4">
        <TabsBar
          active={tab}
          onChange={setTab}
          tabs={[
            { value: 'Live', label: 'Live Now', count: onlineClasses.filter((c) => c.status === 'Live').length },
            {
              value: 'Upcoming',
              label: 'Upcoming',
              count: onlineClasses.filter((c) => c.status === 'Upcoming' || c.status === 'Cancelled').length,
            },
            { value: 'Recorded', label: 'Recorded', count: onlineClasses.filter((c) => c.status === 'Recorded').length },
          ]}
        />
      </GlassCard>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Video className="w-5 h-5" />}
          title={`No ${tab.toLowerCase()} classes right now`}
          description="Check the other tabs for upcoming schedules or recordings."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((cls) => (
            <GlassCard key={cls.id} variant={cls.status === 'Live' ? 'gold' : 'default'} className="flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <StatusPill tone="gold">{cls.subjectCode}</StatusPill>
                    <StatusPill tone="neutral">{cls.platform}</StatusPill>
                  </div>
                  <StatusPill tone={cls.status === 'Live' ? 'green' : cls.status === 'Cancelled' ? 'red' : cls.status === 'Recorded' ? 'gold' : 'amber'}>
                    {cls.status === 'Live' ? '● Live Now' : cls.status}
                  </StatusPill>
                </div>
                <h3 className="text-base font-bold theme-text">{cls.subjectName}</h3>
                <p className="text-xs theme-text-soft leading-relaxed">{cls.agenda}</p>
                <div className="flex flex-wrap items-center gap-4 text-[11px] theme-text-muted">
                  <span className="inline-flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5 theme-gold" /> {cls.scheduledDate}</span>
                  <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 theme-gold" /> {cls.startTime} – {cls.endTime}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t theme-border">
                <GlassButton variant="ghost" size="sm" onClick={() => setSelected(cls)}>
                  View Agenda
                </GlassButton>
                {cls.status === 'Recorded' && cls.recordingUrl ? (
                  <a
                    href={cls.recordingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium btn-burgundy"
                  >
                    <PlayCircle className="w-3.5 h-3.5" /> Watch Recording
                  </a>
                ) : cls.status === 'Live' ? (
                  <a
                    href={cls.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold btn-gold"
                  >
                    Join Now <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <GlassButton variant="ghost" size="sm" disabled>
                    Unlocks 10 min before start
                  </GlassButton>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <SlideDrawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.subjectName ?? 'Agenda'}
        subtitle={selected ? `${selected.subjectCode} · ${selected.platform}` : undefined}
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl theme-sub border theme-border p-4">
              <div className="font-bold theme-gold uppercase tracking-wider text-[10px] mb-1">Session Agenda</div>
              <p className="theme-text leading-relaxed">{selected.agenda}</p>
            </div>
            <div className="rounded-xl theme-sub border theme-border p-3">
              <div className="text-[10px] theme-text-muted">Verified HTTPS Link</div>
              <div className="font-mono theme-gold break-all mt-0.5">{selected.meetingUrl}</div>
            </div>
          </div>
        )}
      </SlideDrawer>
    </div>
  );
}
