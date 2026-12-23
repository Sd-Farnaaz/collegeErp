import { MapPin } from 'lucide-react';
import { Badge, Card, PageHeader } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentFaculty, useErpStore } from '@/store/useErpStore';
import { formatTime12, getWeekdayName, semesterLabel } from '@/utils/format';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export function StaffTimetable() {
  const fac = useCurrentFaculty();
  const timetable = useErpStore((s) => s.db.timetable);
  const subjects = useErpStore((s) => s.db.subjects);

  if (!fac) return null;

  const mySlots = timetable.filter(
    (t) => t.facultyId === fac.id || t.substituteFacultyId === fac.id,
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Academics"
        title="Teaching Timetable"
        subtitle={`Weekly lecture and practical allocation for ${fac.name}.`}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {DAYS.map((day) => {
          const slots = mySlots
            .filter((s) => s.day === day)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));
          const isToday = day === getWeekdayName();
          return (
            <Card key={day} className={isToday ? 'border-secondary ring-1 ring-secondary/20' : ''}>
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-border">
                <h3 className="text-sm font-semibold font-heading text-ink">{day}</h3>
                {isToday ? <Badge tone="forest">Today</Badge> : <span className="text-[11px] text-muted">{slots.length} slots</span>}
              </div>
              {slots.length === 0 ? (
                <p className="text-xs text-muted py-4 text-center">No lectures scheduled.</p>
              ) : (
                <div className="space-y-2.5">
                  {slots.map((slot) => {
                    const sub = subjects.find((s) => s.id === slot.subjectId);
                    return (
                      <div key={slot.id} className="p-3 rounded-lg border border-border bg-ivory/60 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-forest tabular-nums">
                            {formatTime12(slot.startTime)} – {formatTime12(slot.endTime)}
                          </span>
                          <StatusBadge status={slot.status} dot={false} />
                        </div>
                        <p className="font-semibold text-ink text-[13px] mt-1">{sub?.name}</p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          <Badge tone={slot.sessionType === 'Practical' ? 'gold' : 'sage'}>
                            {slot.sessionType}
                            {slot.batch ? ` · ${slot.batch}` : ''}
                          </Badge>
                          <Badge tone="neutral">
                            {slot.programme} {semesterLabel(slot.semester)} · Div {slot.division}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-muted mt-1.5 flex items-center gap-1">
                          <MapPin className="h-3 w-3" /> {slot.room}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
