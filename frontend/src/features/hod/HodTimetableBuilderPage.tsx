import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Download,
  Plus,
  Send,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { downloadCsvFile } from '@/services/csvHelpers';
import { useErpStore } from '@/store/useErpStore';
import { usePhase2Store } from '@/store/usePhase2Store';
import { useToastStore } from '@/store/useToastStore';
import {
  detectTimetableConflicts,
  type DayOfWeek,
  type SessionType,
  type TimetableConflict,
  type TimetableSlotItem,
} from '@/utils/timetableConflicts';
import { GlassButton, GlassCard, GlassModal, StatusPill } from '@/components/glass';
import { cn } from '@/utils/cn';
import type { PracticalBatch, Programme, Semester } from '@/types/erp';

const DAYS: DayOfWeek[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ROOMS = ['Room 204', 'Room 301', 'Room 402', 'Lab 1', 'Lab 2', 'Lab 3', 'Seminar Hall'];

/**
 * HD-06 — Conflict-Free Master Timetable Builder
 * Enforces HTTP 409-style Hard Blocks (faculty/room/div-vs-batch) & Soft Warnings live!
 */
export function HodTimetableBuilderPage() {
  const { db } = useErpStore();
  const { timetable, addTimetableSlot, deleteTimetableSlot, publishAllTimetable } = usePhase2Store();
  const pushToast = useToastStore((s) => s.pushToast);

  const [viewMode, setViewMode] = useState<'division' | 'room' | 'faculty'>('division');
  const [modalOpen, setModalOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkPreview, setBulkPreview] = useState<string[][]>([]);

  // Add Slot form state
  const [day, setDay] = useState<DayOfWeek>('Monday');
  const [startTime, setStartTime] = useState('11:30');
  const [endTime, setEndTime] = useState('13:30');
  const [subjectId, setSubjectId] = useState(db.subjects[0]?.id || 'sub-bca-301');
  const [facultyId, setFacultyId] = useState(db.faculty[1]?.id || 'fac-01');
  const division = 'A' as const;
  const [batch, setBatch] = useState<'' | PracticalBatch>('');
  const [sessionType, setSessionType] = useState<SessionType>('Theory');
  const [room, setRoom] = useState('Room 204');
  const [lastConflicts, setLastConflicts] = useState<TimetableConflict[]>([]);

  const draftCount = timetable.filter((t) => !t.isPublished).length;

  const candidateSubj = db.subjects.find((s) => s.id === subjectId);
  const candidateFac = db.faculty.find((f) => f.id === facultyId);

  const liveConflicts = useMemo(() => {
    if (!candidateSubj || !candidateFac) return [];
    const candidate: Omit<TimetableSlotItem, 'id'> = {
      day,
      startTime,
      endTime,
      subjectId: candidateSubj.id,
      subjectCode: candidateSubj.code,
      subjectName: candidateSubj.name,
      facultyId: candidateFac.id,
      facultyName: candidateFac.name,
      programme: candidateSubj.programme as Programme,
      semester: candidateSubj.semester as Semester,
      division,
      batch: batch || undefined,
      sessionType,
      room,
      status: 'Scheduled',
      isPublished: false,
    };
    const currentHrs = timetable.filter((t) => t.facultyId === facultyId && t.status !== 'Cancelled').length;
    return detectTimetableConflicts(candidate, timetable, undefined, candidateFac.maxWeeklyLoad, currentHrs);
  }, [day, startTime, endTime, candidateSubj, candidateFac, division, batch, sessionType, room, timetable, facultyId]);

  const hardBlocks = liveConflicts.filter((c) => c.severity === 'hard');
  const softWarnings = liveConflicts.filter((c) => c.severity === 'soft');

  const grouped = useMemo(() => {
    const map = new Map<string, TimetableSlotItem[]>();
    for (const s of timetable) {
      const key =
        viewMode === 'division'
          ? `${s.programme} Sem ${s.semester}`
          : viewMode === 'room'
            ? s.room
            : s.facultyName;
      const arr = map.get(key) || [];
      arr.push(s);
      map.set(key, arr);
    }
    return Array.from(map.entries());
  }, [timetable, viewMode]);

  const handleAddSlot = () => {
    setLastConflicts(liveConflicts);
    if (hardBlocks.length > 0) {
      pushToast({
        title: `HTTP 409 · ${hardBlocks.length} Hard Conflict(s) Blocked`,
        description: hardBlocks[0].message,
        variant: 'error',
      });
      return;
    }
    if (!candidateSubj || !candidateFac) return;
    addTimetableSlot({
      day,
      startTime,
      endTime,
      subjectId: candidateSubj.id,
      subjectCode: candidateSubj.code,
      subjectName: candidateSubj.name,
      facultyId: candidateFac.id,
      facultyName: candidateFac.name,
      programme: candidateSubj.programme,
      semester: candidateSubj.semester,
      division,
      batch: batch || undefined,
      sessionType,
      room,
      status: 'Scheduled',
      isPublished: false,
    });
    setModalOpen(false);
    setLastConflicts([]);
    pushToast({
      title: 'Draft Slot Added (Conflict-Free)',
      description: `${candidateSubj.code} on ${day} ${startTime}–${endTime}. Click Publish to notify cohorts.`,
      variant: 'success',
    });
  };

  const handlePublish = () => {
    const count = publishAllTimetable();
    pushToast({
      title: count > 0 ? `Published ${count} Draft Slot(s)` : 'Timetable Already Published',
      description: count > 0 ? 'Delta alerts dispatched to affected students & faculty.' : 'Zero unpublished changes.',
      variant: count > 0 ? 'success' : 'info',
    });
  };

  return (
    <div className="space-y-5">
      {/* Banner with crisp HOD Heritage Facade */}
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-5 py-4">
        <img src="/images/hod-campus.jpg" alt="Heritage Campus" className="absolute inset-0 w-full h-full object-cover opacity-25" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] theme-gold">
              Conflict Detection Engine
            </div>
            <h1 className="text-2xl font-bold theme-text">Master Timetable Builder</h1>
            <p className="text-xs theme-text-muted mt-0.5">
              Parallel P1/P2/P3 practical batches allowed · Whole-div vs batch, room &amp; faculty overlaps hard-blocked (409).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <GlassButton
              variant="ghost"
              size="sm"
              icon={<Upload className="w-3.5 h-3.5" />}
              onClick={() => setBulkOpen(true)}
            >
              Upload Full-Sem CSV
            </GlassButton>
            <GlassButton
              variant="gold"
              size="sm"
              icon={<Send className="w-3.5 h-3.5" />}
              onClick={handlePublish}
            >
              Publish ({draftCount} Draft)
            </GlassButton>
            <GlassButton
              variant="primary"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => setModalOpen(true)}
            >
              Add Time Slot
            </GlassButton>
          </div>
        </div>
      </div>

      {/* View Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5 p-1 rounded-xl glass-surface w-fit">
          {([
            ['division', 'By Class & Sem'],
            ['room', 'By Room / Lab'],
            ['faculty', 'By Faculty'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setViewMode(key)}
              className={cn(
                'h-8 px-4 rounded-lg text-xs font-semibold cursor-pointer transition',
                viewMode === key ? 'btn-burgundy' : 'theme-text-muted hover:theme-text',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <StatusPill tone="green">
          <CheckCircle2 className="w-3 h-3" /> {timetable.length} Total Slots
        </StatusPill>
      </div>

      {/* Grouped Matrix */}
      <div className="space-y-4">
        {grouped.map(([groupName, slots]) => (
          <GlassCard key={groupName} padding="none" className="overflow-hidden">
            <div className="px-4 py-3 border-b theme-border flex items-center justify-between theme-table-head">
              <div className="flex items-center gap-2 text-sm font-bold theme-text">
                <CalendarDays className="w-4 h-4 theme-gold" />
                {groupName}
              </div>
              <StatusPill tone="gold">{slots.length} slot(s)</StatusPill>
            </div>
            <div className="p-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {slots
                .sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || a.startTime.localeCompare(b.startTime))
                .map((slot) => (
                  <div
                    key={slot.id}
                    className={cn(
                      'rounded-xl border p-3.5 text-xs flex flex-col justify-between gap-2',
                      !slot.isPublished
                        ? 'border-gold/60 bg-gold/10 border-dashed'
                        : slot.status === 'Cancelled'
                          ? 'border-status-red/50 bg-status-red/12'
                          : 'theme-border theme-sub',
                    )}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-semibold theme-gold">{slot.day} · {slot.startTime}–{slot.endTime}</span>
                        {!slot.isPublished && <StatusPill tone="gold">Draft</StatusPill>}
                      </div>
                      <div className="font-bold theme-text">{slot.subjectName}</div>
                      <div className="text-[11px] theme-text-muted mt-0.5">
                        {slot.facultyName} · {slot.room}
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t theme-border">
                      <div className="flex gap-1.5">
                        <StatusPill tone="neutral">{slot.sessionType}</StatusPill>
                        {slot.batch && <StatusPill tone="amber">{slot.batch}</StatusPill>}
                      </div>
                      <button
                        onClick={() => {
                          deleteTimetableSlot(slot.id);
                          pushToast({ title: 'Slot removed', variant: 'info' });
                        }}
                        className="theme-text-muted hover:text-[#FCA5A5] p-1 cursor-pointer"
                        title="Delete slot"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </GlassCard>
        ))}
      </div>

      {/* Add Slot Modal with LIVE HTTP 409 Conflict Panel */}
      <GlassModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Timetable Slot — Live Conflict Check"
        subtitle="Try Monday 11:30–13:30 Whole Division to test the HTTP 409 batch-overlap hard block!"
        size="lg"
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setModalOpen(false)}>Cancel</GlassButton>
            <GlassButton
              variant={hardBlocks.length > 0 ? 'danger' : 'primary'}
              size="sm"
              onClick={handleAddSlot}
            >
              {hardBlocks.length > 0
                ? `Blocked (${hardBlocks.length} Conflict${hardBlocks.length === 1 ? '' : 's'})`
                : 'Add Draft Slot'}
            </GlassButton>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block theme-text-soft font-medium mb-1">Day</label>
              <select value={day} onChange={(e) => setDay(e.target.value as DayOfWeek)} className="w-full h-9 px-3 rounded-xl glass-input text-xs">
                {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Start Time</label>
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full h-9 px-3 rounded-xl glass-input text-xs" />
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">End Time</label>
              <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full h-9 px-3 rounded-xl glass-input text-xs" />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block theme-text-soft font-medium mb-1">Subject</label>
              <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-full h-9 px-3 rounded-xl glass-input text-xs">
                {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name} ({s.programme} S{s.semester})</option>)}
              </select>
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Faculty</label>
              <select value={facultyId} onChange={(e) => setFacultyId(e.target.value)} className="w-full h-9 px-3 rounded-xl glass-input text-xs">
                {db.faculty.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block theme-text-soft font-medium mb-1">Batch</label>
              <select value={batch} onChange={(e) => setBatch(e.target.value as '' | PracticalBatch)} className="w-full h-9 px-3 rounded-xl glass-input text-xs">
                <option value="">Whole Class</option>
                <option value="P1">P1</option>
                <option value="P2">P2</option>
                <option value="P3">P3</option>
              </select>
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Type</label>
              <select value={sessionType} onChange={(e) => setSessionType(e.target.value as SessionType)} className="w-full h-9 px-3 rounded-xl glass-input text-xs">
                <option value="Theory">Theory</option>
                <option value="Practical">Practical</option>
              </select>
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Room / Lab</label>
              <select value={room} onChange={(e) => setRoom(e.target.value)} className="w-full h-9 px-3 rounded-xl glass-input text-xs">
                {ROOMS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          </div>

          {/* Live Conflict Engine Panel */}
          <div className="space-y-2 pt-2 border-t theme-border">
            {hardBlocks.length === 0 && softWarnings.length === 0 && (
              <div className="rounded-xl bg-status-green/18 border border-status-green/45 p-3 text-[#9EE8C6] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span><strong>Zero conflicts detected!</strong> Safe to save &amp; publish.</span>
              </div>
            )}
            {(hardBlocks.length > 0 ? hardBlocks : lastConflicts.filter((c) => c.severity === 'hard')).map((c, i) => (
              <div key={i} className="rounded-xl bg-status-red/20 border border-status-red/55 p-3 text-[#FFD9D9] flex items-start gap-2">
                <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FCA5A5]" />
                <span><strong>HTTP 409 HARD BLOCK ({c.code}):</strong> {c.message}</span>
              </div>
            ))}
            {softWarnings.map((c, i) => (
              <div key={i} className="rounded-xl bg-status-amber/18 border border-status-amber/45 p-3 text-[#FCD48B] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{c.message}</span>
              </div>
            ))}
          </div>
        </div>
      </GlassModal>

      {/* Bulk Upload Full-Semester Timetable CSV Modal */}
      <GlassModal
        open={bulkOpen}
        onClose={() => { setBulkOpen(false); setBulkPreview([]); }}
        title="Upload Full-Semester Timetable (CSV)"
        subtitle="Upload all weekly lectures & practicals for the full semester at once."
        size="lg"
        footer={
          <>
            <GlassButton
              variant="ghost"
              size="sm"
              icon={<Download className="w-3.5 h-3.5" />}
              onClick={() =>
                downloadCsvFile(
                  'maca_full_semester_timetable_template.csv',
                  ['day', 'startTime', 'endTime', 'subjectCode', 'facultyName', 'room', 'sessionType', 'batch'],
                  [
                    ['Monday', '10:00', '11:00', db.subjects[0]?.code || 'BCA401T', db.faculty[0]?.name || 'Khan Ansar', 'Room 204', 'Theory', ''],
                    ['Monday', '11:00', '13:00', db.subjects[1]?.code || 'BCA402P', db.faculty[1]?.name || 'Amer Syed', 'Lab 1', 'Practical', 'P1'],
                  ],
                )
              }
            >
              Download Template
            </GlassButton>
            <GlassButton
              variant="gold"
              size="sm"
              disabled={bulkPreview.length === 0}
              onClick={() => {
                let added = 0;
                for (const cols of bulkPreview) {
                  const [dRaw, startRaw, endRaw, subCode, facName, roomRaw, typeRaw, batchRaw] = cols;
                  const sub = db.subjects.find((s) => s.code.toLowerCase() === (subCode || '').toLowerCase()) ?? db.subjects[0];
                  const fac = db.faculty.find((f) => f.name.toLowerCase().includes((facName || '').toLowerCase())) ?? db.faculty[0];
                  const dayValid = DAYS.find((d) => d.toLowerCase() === (dRaw || '').toLowerCase()) ?? 'Monday';
                  if (!sub || !fac || !startRaw || !endRaw) continue;
                  addTimetableSlot({
                    day: dayValid,
                    startTime: startRaw.slice(0, 5),
                    endTime: endRaw.slice(0, 5),
                    subjectId: sub.id,
                    subjectCode: sub.code,
                    subjectName: sub.name,
                    facultyId: fac.id,
                    facultyName: fac.name,
                    programme: sub.programme,
                    semester: sub.semester,
                    division: 'A',
                    batch: (batchRaw?.trim().toUpperCase() || undefined) as PracticalBatch | undefined,
                    sessionType: (typeRaw || '').toLowerCase() === 'practical' ? 'Practical' : 'Theory',
                    room: roomRaw || 'Room 204',
                    status: 'Scheduled',
                    isPublished: false,
                  });
                  added++;
                }
                setBulkOpen(false);
                setBulkPreview([]);
                pushToast({
                  title: `Imported ${added} Timetable Slot(s)`,
                  description: 'Review slots and click Publish to push to students & professors.',
                  variant: 'success',
                });
              }}
            >
              Import {bulkPreview.length} Row(s)
            </GlassButton>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <p className="theme-text-muted">
            Columns: <code className="theme-gold">day, startTime, endTime, subjectCode, facultyName, room, sessionType, batch</code>
          </p>
          <input
            type="file"
            accept=".csv"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const text = await file.text();
              const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
              const rows = lines.slice(1).map((l) => l.split(',').map((c) => c.trim()));
              setBulkPreview(rows);
            }}
            className="w-full h-10 px-3 py-2 rounded-xl glass-input text-[11px] file:mr-2 file:rounded-md file:border-0 file:bg-gold/25 file:px-2 file:py-0.5 file:text-gold-bright file:cursor-pointer"
          />
          {bulkPreview.length > 0 && (
            <div className="rounded-xl theme-sub border theme-border p-3 max-h-48 overflow-y-auto space-y-1">
              <div className="font-bold theme-gold mb-1">Preview ({bulkPreview.length} slots ready)</div>
              {bulkPreview.slice(0, 10).map((r, idx) => (
                <div key={idx} className="font-mono text-[11px] theme-text-soft truncate">
                  {r.join(' · ')}
                </div>
              ))}
            </div>
          )}
        </div>
      </GlassModal>
    </div>
  );
}
