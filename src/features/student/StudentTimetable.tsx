import { useState } from 'react';
import { ExternalLink, MapPin, User } from 'lucide-react';
import { Badge, Card, PageHeader, Select, Tabs } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentStudent, useErpStore } from '@/store/useErpStore';
import { formatTime12, getWeekdayName, semesterLabel } from '@/utils/format';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export function StudentTimetable() {
  const student = useCurrentStudent();
  const timetable = useErpStore((s) => s.db.timetable);
  const subjects = useErpStore((s) => s.db.subjects);
  const faculty = useErpStore((s) => s.db.faculty);

  const [view, setView] = useState<'week' | 'day'>('week');
  const [selectedDay, setSelectedDay] = useState<(typeof DAYS)[number]>(getWeekdayName());
  const [batchFilter, setBatchFilter] = useState<'mine' | 'all'>('mine');

  if (!student) return null;

  const mySlots = timetable.filter(
    (t) =>
      t.programme === student.programme &&
      t.semester === student.semester &&
      t.division === student.division &&
      (batchFilter === 'all' || !t.batch || t.batch === student.batch),
  );

  const renderSlotCard = (slot: (typeof mySlots)[number]) => {
    const sub = subjects.find((s) => s.id === slot.subjectId);
    const fac = faculty.find((f) => f.id === slot.facultyId);
    const subFac = slot.substituteFacultyId
      ? faculty.find((f) => f.id === slot.substituteFacultyId)
      : null;

    return (
      <div
        key={slot.id}
        className={`p-3 rounded-lg border text-xs transition-colors ${
          slot.status === 'Cancelled'
            ? 'bg-danger-soft/50 border-red-200 opacity-85'
            : slot.status === 'Rescheduled'
              ? 'bg-warning-soft/50 border-amber-200'
              : slot.sessionType === 'Practical'
                ? 'bg-gold-soft/45 border-[#e4d2ae]'
                : 'bg-surface border-border'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="font-semibold text-forest tabular-nums">
            {formatTime12(slot.startTime)} – {formatTime12(slot.endTime)}
          </span>
          {slot.status !== 'Scheduled' && <StatusBadge status={slot.status} dot={false} />}
        </div>
        <p className="font-semibold text-ink text-[13px] leading-snug">
          {sub?.name ?? 'Subject'}
        </p>
        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
          <Badge tone={slot.sessionType === 'Practical' ? 'gold' : 'sage'}>
            {slot.sessionType}
            {slot.batch ? ` · ${slot.batch}` : ''}
          </Badge>
          <span className="inline-flex items-center gap-1 text-[11px] text-muted">
            <MapPin className="h-3 w-3" /> {slot.room}
          </span>
        </div>
        <p className="mt-1.5 text-[11px] text-muted flex items-center gap-1">
          <User className="h-3 w-3 shrink-0" />
          {subFac ? (
            <span>
              <span className="line-through mr-1">{fac?.name}</span>
              <strong className="text-warning">{subFac.name} (Sub)</strong>
            </span>
          ) : (
            fac?.name ?? 'Faculty'
          )}
        </p>
        {slot.rescheduledNote && (
          <p className="mt-1 text-[11px] text-warning font-medium">{slot.rescheduledNote}</p>
        )}
        {slot.onlineLink && (
          <a
            href={slot.onlineLink}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-secondary hover:underline"
          >
            Join Online Lecture <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Academics"
        title="Class Timetable"
        subtitle={`${student.programme} ${student.year} · ${semesterLabel(student.semester)} · Division ${student.division} · Batch ${student.batch}`}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              aria-label="Filter practical batches"
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value as 'mine' | 'all')}
              className="w-40"
            >
              <option value="mine">My Batch ({student.batch})</option>
              <option value="all">All Batches</option>
            </Select>
            <Tabs
              value={view}
              onChange={setView}
              items={[
                { value: 'week', label: 'Weekly Grid' },
                { value: 'day', label: 'Daily View' },
              ]}
            />
          </div>
        }
      />

      {view === 'week' ? (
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
                  {isToday ? (
                    <Badge tone="forest">Today</Badge>
                  ) : (
                    <span className="text-[11px] text-muted">{slots.length} sessions</span>
                  )}
                </div>
                {slots.length === 0 ? (
                  <p className="text-xs text-muted py-4 text-center">No lectures scheduled.</p>
                ) : (
                  <div className="space-y-2.5">{slots.map(renderSlotCard)}</div>
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            {DAYS.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  selectedDay === day
                    ? 'bg-forest text-white'
                    : 'bg-ivory border border-border text-ink hover:bg-sage-soft'
                }`}
              >
                {day}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {mySlots
              .filter((s) => s.day === selectedDay)
              .sort((a, b) => a.startTime.localeCompare(b.startTime))
              .map(renderSlotCard)}
          </div>
        </Card>
      )}
    </div>
  );
}
