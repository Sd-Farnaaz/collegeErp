import { ExternalLink, PlayCircle, Video, CalendarClock } from 'lucide-react';
import { Badge, Button, Card, PageHeader } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentStudent, useErpStore } from '@/store/useErpStore';
import { formatDate, formatTime12 } from '@/utils/format';

export function OnlineClasses() {
  const student = useCurrentStudent();
  const onlineClasses = useErpStore((s) => s.db.onlineClasses);
  const subjects = useErpStore((s) => s.db.subjects);
  const faculty = useErpStore((s) => s.db.faculty);

  if (!student) return null;

  const list = onlineClasses.filter(
    (c) => c.programme === student.programme && c.semester === student.semester,
  );
  const upcoming = list.filter((c) => c.status !== 'Recorded');
  const recorded = list.filter((c) => c.status === 'Recorded');

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Digital Learning"
        title="Online Classes & Recordings"
        subtitle="Scheduled virtual sessions with external meeting links and recorded revision lectures."
      />

      <div className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-secondary" /> Upcoming Sessions
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {upcoming.map((cls) => {
            const sub = subjects.find((s) => s.id === cls.subjectId);
            const fac = faculty.find((f) => f.id === cls.facultyId);
            return (
              <Card key={cls.id} className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge tone="forest">{cls.platform}</Badge>
                      <span className="text-xs font-mono text-secondary font-semibold">
                        {sub?.code}
                      </span>
                    </div>
                    <StatusBadge status={cls.status} />
                  </div>
                  <h3 className="text-base font-semibold font-heading text-ink mt-2.5">
                    {cls.title}
                  </h3>
                  <p className="text-xs text-muted mt-1 leading-relaxed">{cls.agenda}</p>
                  <p className="text-xs text-ink mt-3 font-medium">
                    {formatDate(cls.date)} · {formatTime12(cls.startTime)} – {formatTime12(cls.endTime)}
                  </p>
                  <p className="text-xs text-muted mt-0.5">Faculty: {fac?.name}</p>
                </div>
                <div className="pt-3 border-t border-border flex items-center justify-between">
                  <span className="text-[11px] text-muted">External meeting link</span>
                  <a href={cls.meetingUrl} target="_blank" rel="noreferrer">
                    <Button size="sm" leftIcon={<Video className="h-3.5 w-3.5" />} rightIcon={<ExternalLink className="h-3 w-3" />}>
                      Join Session
                    </Button>
                  </a>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      <div className="space-y-3 pt-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted flex items-center gap-2">
          <PlayCircle className="h-4 w-4 text-secondary" /> Recorded Lectures
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {recorded.map((cls) => {
            const sub = subjects.find((s) => s.id === cls.subjectId);
            const fac = faculty.find((f) => f.id === cls.facultyId);
            return (
              <Card key={cls.id} className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-semibold text-secondary">{sub?.code}</span>
                    <Badge tone="neutral">{cls.durationLabel}</Badge>
                  </div>
                  <h3 className="text-sm font-semibold text-ink font-heading mt-1.5">{cls.title}</h3>
                  <p className="text-xs text-muted mt-1">{cls.agenda}</p>
                  <p className="text-[11px] text-muted mt-2">
                    {fac?.name} · Recorded {formatDate(cls.date)}
                  </p>
                </div>
                <a
                  href={cls.recordingUrl ?? cls.meetingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0"
                >
                  <Button variant="outline" size="sm" leftIcon={<PlayCircle className="h-3.5 w-3.5" />}>
                    Watch
                  </Button>
                </a>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
