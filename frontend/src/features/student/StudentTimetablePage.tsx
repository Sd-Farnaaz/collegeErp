import { useMemo, useState } from 'react';
import { CalendarDays, Clock, Download, ExternalLink, MapPin, UserCheck, Video } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { usePhase2Store } from '@/store/usePhase2Store';
import { useToastStore } from '@/store/useToastStore';
import { exportTimetableToIcs } from '@/services/icsExport';
import { GlassButton, GlassCard, GlassModal, StatusPill } from '@/components/glass';
import type { DayOfWeek, TimetableSlotItem } from '@/utils/timetableConflicts';
import type { PracticalBatch } from '@/types/erp';

const DAYS: DayOfWeek[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function StudentTimetablePage() {
  const user = useAuthStore((s) => s.user);
  const { timetable, holidays } = usePhase2Store();
  const pushToast = useToastStore((s) => s.pushToast);

  const [viewMode, setViewMode] = useState<'week' | 'today'>('week');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Scheduled' | 'Rescheduled' | 'Cancelled' | 'Extra'>('ALL');
  const [batchFilter, setBatchFilter] = useState<'ALL' | PracticalBatch>(user?.batch || 'ALL');
  const [selectedSlot, setSelectedSlot] = useState<TimetableSlotItem | null>(null);

  // Map current week's Mon-Sat dates to any official holidays so lectures are actively masked on holiday dates
  const holidayByDay = useMemo(() => {
    const map = new Map<DayOfWeek, { date: string; label: string; type: string }>();
    const now = new Date();
    const mondayOffset = (now.getDay() + 6) % 7;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayOffset);
    DAYS.forEach((day, idx) => {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const match = holidays.find((h) => h.date === iso);
      if (match) map.set(day, match);
    });
    return map;
  }, [holidays]);

  const filteredSlots = useMemo(() => {
    return timetable
      .filter((s) => s.isPublished)
      .filter((s) => !holidayByDay.has(s.day))
      .filter((s) => {
        if (!s.batch) return true; // whole division theory always visible
        if (batchFilter === 'ALL') return true;
        return s.batch === batchFilter;
      })
      .filter((s) => (statusFilter === 'ALL' ? true : s.status === statusFilter))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [timetable, batchFilter, statusFilter, holidayByDay]);

  const todayName = DAYS[Math.min(5, Math.max(0, new Date().getDay() - 1))] || 'Monday';
  const todaySlots = filteredSlots.filter((s) => s.day === todayName);

  const handleExportIcs = () => {
    exportTimetableToIcs(filteredSlots, `MACA_${user?.programme || 'BCA'}_${batchFilter}`);
    pushToast({
      title: 'Timetable Exported (.ics)',
      description: 'Import into Google Calendar, Outlook, or Apple Calendar.',
      variant: 'success',
    });
  };

  return (
    <div className="relative space-y-5">
      {/* Crisp distinct Student courtyard photo banner */}
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 p-5 sm:p-6">
        <img
          src="/images/student-campus.jpg"
          alt="Campus Courtyard"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-28"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#2D0D14]/92 via-[#1D1619]/80 to-transparent" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#E7CE99] mb-1">
              Dynamic Timetable
            </div>
            <h1 className="text-2xl font-bold text-[#F7EFE6]">Weekly Schedule &amp; Practical Batches</h1>
            <p className="text-xs text-[#E5D9CE]/85 mt-1">
              Auto-filtered to your programme & semester with live Substitute, Cancelled, Extra &amp; Online lecture badges.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value as 'ALL' | PracticalBatch)}
              className="h-9 px-3 rounded-xl bg-black/50 border border-[#C7A56A]/45 text-xs text-[#F7EFE6]"
            >
              <option value="ALL">All Batches (P1–P3)</option>
              <option value="P1">Batch P1 Only</option>
              <option value="P2">Batch P2 Only</option>
              <option value="P3">Batch P3 Only</option>
            </select>
            <GlassButton
              variant="gold"
              size="sm"
              icon={<Download className="w-3.5 h-3.5" />}
              onClick={handleExportIcs}
            >
              Export .ICS
            </GlassButton>
          </div>
        </div>
      </div>

      {/* View Mode + Holiday Notice */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-1.5 p-1 rounded-xl glass-surface w-fit">
          {(['week', 'today'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setViewMode(m)}
              className={`h-8 px-4 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === m ? 'btn-burgundy' : 'theme-text-muted hover:theme-text'
              }`}
            >
              {m === 'week' ? 'Weekly Grid' : `Today (${todayName})`}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap text-xs">
          {(
            [
              { key: 'ALL', label: 'All' },
              { key: 'Scheduled', label: 'Scheduled' },
              { key: 'Rescheduled', label: 'Substitute / Rescheduled' },
              { key: 'Cancelled', label: 'Cancelled' },
              { key: 'Extra', label: 'Extra / Makeup' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setStatusFilter(item.key)}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                statusFilter === item.key
                  ? 'btn-burgundy border-gold/50'
                  : 'theme-chip theme-text-muted hover:theme-text'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Active Holiday Masking Strip (only when a holiday masks lectures this week) */}
      {holidayByDay.size > 0 && (
        <div className="rounded-xl glass-kpi-gold px-4 py-2.5 flex items-center gap-2.5 text-xs flex-wrap">
          <CalendarDays className="w-4 h-4 theme-gold shrink-0" />
          <span className="font-semibold theme-text">Holiday Masking Active This Week:</span>
          {Array.from(holidayByDay.entries()).map(([day, h]) => (
            <span key={h.date} className="theme-text-soft">
              {day} ({h.date}) — <strong>{h.label}</strong> (lectures masked)
            </span>
          ))}
        </div>
      )}

      {/* Grid / Today View */}
      {viewMode === 'today' ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {todaySlots.length === 0 ? (
            <GlassCard className="col-span-full text-center py-10">
              <div className="text-sm font-semibold theme-text">No scheduled classes for {todayName}</div>
              <p className="text-xs theme-text-muted mt-1">Switch to Weekly Grid to view your full schedule.</p>
            </GlassCard>
          ) : (
            todaySlots.map((slot) => (
              <SlotCard key={slot.id} slot={slot} onClick={() => setSelectedSlot(slot)} />
            ))
          )}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {DAYS.map((day) => {
            const daySlots = filteredSlots.filter((s) => s.day === day);
            const dayHoliday = holidayByDay.get(day);
            const isToday = day === todayName;
            return (
              <GlassCard
                key={day}
                variant={isToday ? 'gold' : 'default'}
                padding="md"
                className="flex flex-col gap-3"
              >
                <div className="flex items-center justify-between pb-2 border-b theme-border">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 theme-gold" />
                    <span className="text-sm font-bold theme-text">{day}</span>
                  </div>
                  <StatusPill tone={dayHoliday ? 'amber' : isToday ? 'gold' : 'neutral'}>
                    {dayHoliday ? 'Holiday' : isToday ? 'Today' : `${daySlots.length} slot${daySlots.length === 1 ? '' : 's'}`}
                  </StatusPill>
                </div>
                {dayHoliday ? (
                  <p className="text-xs theme-gold py-4 text-center">
                    Holiday: {dayHoliday.label} — lectures masked
                  </p>
                ) : daySlots.length === 0 ? (
                  <p className="text-xs theme-text-muted py-4 text-center">No lectures for selected batch</p>
                ) : (
                  <div className="space-y-2.5">
                    {daySlots.map((slot) => (
                      <SlotCard key={slot.id} slot={slot} compact onClick={() => setSelectedSlot(slot)} />
                    ))}
                  </div>
                )}
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      <GlassModal
        open={Boolean(selectedSlot)}
        onClose={() => setSelectedSlot(null)}
        title={selectedSlot?.subjectName || ''}
        subtitle={selectedSlot ? `${selectedSlot.day} · ${selectedSlot.startTime} – ${selectedSlot.endTime}` : ''}
        footer={
          <>
            {selectedSlot?.onlineUrl && (
              <a href={selectedSlot.onlineUrl} target="_blank" rel="noreferrer">
                <GlassButton variant="gold" size="sm" icon={<ExternalLink className="w-3.5 h-3.5" />}>
                  Join Online
                </GlassButton>
              </a>
            )}
            <GlassButton variant="primary" size="sm" onClick={() => setSelectedSlot(null)}>
              Close
            </GlassButton>
          </>
        }
      >
        {selectedSlot && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap gap-2">
              <StatusPill
                tone={
                  selectedSlot.status === 'Cancelled'
                    ? 'red'
                    : selectedSlot.status === 'Rescheduled'
                      ? 'amber'
                      : selectedSlot.status === 'Extra'
                        ? 'gold'
                        : 'green'
                }
              >
                {selectedSlot.status}
              </StatusPill>
              <StatusPill tone="neutral">{selectedSlot.sessionType}</StatusPill>
              {selectedSlot.batch && <StatusPill tone="gold">Batch {selectedSlot.batch}</StatusPill>}
            </div>
            <div className="rounded-xl theme-sub border theme-border p-3.5 space-y-2">
              <div className="flex items-center gap-2"><UserCheck className="w-3.5 h-3.5 theme-gold" /> <strong>Faculty:</strong> {selectedSlot.substituteFacultyName || selectedSlot.facultyName}</div>
              <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 theme-gold" /> <strong>Room / Lab:</strong> {selectedSlot.room}</div>
              <div className="flex items-center gap-2"><Clock className="w-3.5 h-3.5 theme-gold" /> <strong>Cohort:</strong> {selectedSlot.programme} Sem {selectedSlot.semester}</div>
              {selectedSlot.note && <div className="pt-1 border-t theme-border theme-text-muted">{selectedSlot.note}</div>}
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  );
}

function SlotCard({
  slot,
  compact,
  onClick,
}: {
  slot: TimetableSlotItem;
  compact?: boolean;
  onClick: () => void;
}) {
  const toneBorder =
    slot.status === 'Cancelled'
      ? 'border-status-red/50 bg-status-red/12 opacity-80'
      : slot.status === 'Rescheduled'
        ? 'border-status-amber/50 bg-status-amber/10'
        : slot.status === 'Extra'
          ? 'border-gold/55 bg-gold/10'
          : 'theme-border theme-sub hover:border-gold/45';

  return (
    <button
      onClick={onClick}
      className={`w-full text-left rounded-xl border transition cursor-pointer ${toneBorder} ${compact ? 'p-3' : 'p-4'}`}
    >
      <div className="flex items-center justify-between gap-2 text-[11px] theme-text-muted tabular-nums mb-1">
        <span>{slot.startTime} – {slot.endTime}</span>
        <div className="flex items-center gap-1.5">
          {slot.batch && (
            <span className="px-1.5 py-0.5 rounded bg-gold/20 text-gold-soft text-[9.5px] font-bold">
              {slot.batch}
            </span>
          )}
          {slot.onlineUrl && <Video className="w-3 h-3 text-[#9EE8C6]" />}
        </div>
      </div>
      <div className={`text-xs font-semibold theme-text ${slot.status === 'Cancelled' ? 'line-through' : ''}`}>
        {slot.subjectName}
      </div>
      <div className="flex items-center justify-between gap-2 mt-1 text-[10.5px] theme-text-muted">
        <span className="truncate">{slot.substituteFacultyName || slot.facultyName}</span>
        <span className="font-mono shrink-0">{slot.room}</span>
      </div>
      {slot.status !== 'Scheduled' && (
        <div className="mt-1.5">
          <StatusPill
            tone={slot.status === 'Cancelled' ? 'red' : slot.status === 'Rescheduled' ? 'amber' : 'gold'}
          >
            {slot.status}
          </StatusPill>
        </div>
      )}
    </button>
  );
}
