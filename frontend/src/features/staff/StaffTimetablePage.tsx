import { useCallback, useEffect, useState } from 'react';
import { ArrowLeftRight, Ban, CalendarDays, Plus, RefreshCw } from 'lucide-react';
import {
  EmptyState,
  GlassButton,
  GlassCard,
  GlassModal,
  SectionHeader,
  StatusPill,
} from '@/components/glass';
import { parseProblemDetails } from '@/services/apiClient';
import {
  endpoints,
  type BackendAllocationDto,
  type BackendClassSwapDto,
  type BackendCohortDto,
  type BackendFacultyDto,
  type BackendSubjectDto,
  type BackendTimetableSlotDto,
} from '@/services/endpoints';
import { useFacultyPortalStore } from '@/store/useFacultyPortalStore';
import { useToastStore } from '@/store/useToastStore';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

interface DisplaySlot {
  id: string;
  dayLabel: string;
  time: string;
  subject: string;
  cohort: string;
  room: string;
  sessionType: 'Theory' | 'Practical';
  status: 'Scheduled' | 'Cancelled';
  cancelReason?: string | null;
}

const PREVIEW_SLOTS: DisplaySlot[] = [
  { id: 'ps-1', dayLabel: 'Monday', time: '10:00 – 11:15', subject: 'Data Structures & Algorithms', cohort: 'TY BCA · Sem 5', room: 'Lab 3', sessionType: 'Theory', status: 'Scheduled' },
  { id: 'ps-2', dayLabel: 'Tuesday', time: '11:30 – 12:45', subject: 'Web Technology (Full Stack)', cohort: 'TY BCA · Sem 5', room: 'Room 204', sessionType: 'Theory', status: 'Scheduled' },
  { id: 'ps-3', dayLabel: 'Wednesday', time: '14:00 – 16:00', subject: 'Full Stack Lab (Batch P2)', cohort: 'TY BCA · Sem 5', room: 'Lab 1', sessionType: 'Practical', status: 'Scheduled' },
  { id: 'ps-4', dayLabel: 'Thursday', time: '10:00 – 11:15', subject: 'Database Management Systems', cohort: 'SY BCS · Sem 3', room: 'Room 202', sessionType: 'Theory', status: 'Scheduled' },
];

export function StaffTimetablePage() {
  const { adjustments, addAdjustment } = useFacultyPortalStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [slots, setSlots] = useState<DisplaySlot[]>(() => (endpoints.isApiMode() ? [] : PREVIEW_SLOTS));
  const [swaps, setSwaps] = useState<BackendClassSwapDto[]>([]);
  const [allocations, setAllocations] = useState<Array<BackendAllocationDto & { label: string }>>([]);
  const [selectedAllocationId, setSelectedAllocationId] = useState('');
  const [facultyList, setFacultyList] = useState<BackendFacultyDto[]>([]);
  const [facultyOptions, setFacultyOptions] = useState<string[]>([
    'Khan Ansar',
    'Amer Syed',
    'Naseema Kausar',
    'Khan Irfan Illahi',
    'Tahera Afroz',
    'Ariba Fatema',
    'Miss Amera',
  ]);
  const [targetFacultyId, setTargetFacultyId] = useState('');
  const [loading, setLoading] = useState(() => endpoints.isApiMode());

  const [modalMode, setModalMode] = useState<'Cancelled' | 'Extra' | 'Swap' | null>(null);
  const [activeSlotId, setActiveSlotId] = useState<string | null>(null);
  const [subject, setSubject] = useState('Web Technology (Full Stack)');
  const [cohort, setCohort] = useState('TY BCA · Sem 5');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slotTime, setSlotTime] = useState('15:00 – 16:00');
  const [room, setRoom] = useState('Lab 2');
  const [colleague, setColleague] = useState('Khan Ansar');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadSchedule = useCallback(async () => {
    if (!endpoints.isApiMode()) {
      setSlots(PREVIEW_SLOTS);
      return;
    }

    setLoading(true);
    try {
      const [ttRes, facRes, swapRes, allocRes, subRes, cohRes] = await Promise.all([
        endpoints.timetable.me(),
        endpoints.faculty.list().catch(() => ({ data: [] as BackendFacultyDto[] })),
        endpoints.timetable.listSwaps().catch(() => ({ data: [] as BackendClassSwapDto[] })),
        endpoints.allocations.list().catch(() => ({ data: [] as BackendAllocationDto[] })),
        endpoints.structure.getSubjects().catch(() => ({ data: [] as BackendSubjectDto[] })),
        endpoints.structure.getCohorts().catch(() => ({ data: [] as BackendCohortDto[] })),
      ]);
      const apiSlots = Array.isArray(ttRes.data) ? ttRes.data : [];
      setSlots(
        apiSlots.map((s: BackendTimetableSlotDto & { subjectCode?: string; subjectName?: string; cohortLabel?: string; rescheduleNote?: string | null }) => ({
          id: s.id,
          dayLabel: DAY_NAMES[s.dayOfWeek] ?? `Day ${s.dayOfWeek}`,
          time: `${s.startTime.slice(0, 5)} – ${s.endTime.slice(0, 5)}`,
          subject: s.subjectName ? `${s.subjectCode ? `${s.subjectCode} · ` : ''}${s.subjectName}` : (s.sessionType === 'Practical' && s.batch ? `Practical Lab (Batch ${s.batch})` : `${s.sessionType} Lecture`),
          cohort: s.cohortLabel || (s.batch ? `Batch ${s.batch}` : 'All Students'),
          room: s.roomCode,
          sessionType: s.sessionType,
          status: s.status === 'Cancelled' ? 'Cancelled' : 'Scheduled',
          cancelReason: s.rescheduleNote ?? s.cancelReason,
        })),
      );
      setSwaps(Array.isArray(swapRes.data) ? swapRes.data : []);
      const subMap = new Map((Array.isArray(subRes.data) ? subRes.data : []).map((s) => [s.id, s]));
      const cohMap = new Map((Array.isArray(cohRes.data) ? cohRes.data : []).map((c) => [c.id, c]));
      const allocData = (Array.isArray(allocRes.data) ? allocRes.data : []).map((a) => {
        const sub = subMap.get(a.subjectId);
        const coh = cohMap.get(a.cohortId);
        return {
          ...a,
          label: `${sub ? `${sub.code} · ${sub.shortName || sub.name}` : 'Subject'} (${coh ? `${coh.programmeCode} ${coh.year} · Sem ${coh.semester}` : 'Cohort'})`,
        };
      });
      setAllocations(allocData);
      if (allocData.length > 0) {
        setSelectedAllocationId((prev) => prev || allocData[0].id);
      }
      const facData = Array.isArray(facRes.data) ? facRes.data : [];
      setFacultyList(facData);
      if (facData.length > 0) {
        setTargetFacultyId((prev) => prev || facData[0].id);
      }
      const facNames = facData
        .map((f) => f.fullName?.trim())
        .filter((n): n is string => Boolean(n));
      if (facNames.length > 0) {
        setFacultyOptions(facNames);
        setColleague((prev) => (facNames.includes(prev) ? prev : facNames[0]));
      }
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: 'Could not load teaching timetable', description: problem.detail, variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void loadSchedule();
  }, [loadSchedule]);

  const openModal = (mode: 'Cancelled' | 'Extra' | 'Swap', slot?: DisplaySlot) => {
    setModalMode(mode);
    setActiveSlotId(slot?.id ?? null);
    if (slot) {
      setSubject(slot.subject);
      setCohort(slot.cohort);
      setSlotTime(slot.time);
      setRoom(slot.room);
    }
    setNote('');
    setError('');
  };

  const handleSave = async () => {
    setError('');
    if (!modalMode) return;
    if (note.trim().length < 4) {
      setError('Please enter a brief reason or note (at least 4 characters).');
      return;
    }

    setSaving(true);
    try {
      if (modalMode === 'Cancelled' && activeSlotId) {
        if (endpoints.isApiMode()) {
          await endpoints.timetable.cancelSlot(activeSlotId, note.trim());
        }
        setSlots((prev) =>
          prev.map((s) =>
            s.id === activeSlotId ? { ...s, status: 'Cancelled', cancelReason: note.trim() } : s,
          ),
        );
      } else if (modalMode === 'Swap' && endpoints.isApiMode()) {
        const fromId = activeSlotId || slots[0]?.id;
        const fac = facultyList.find((f) => f.id === targetFacultyId || f.fullName === colleague);
        if (!fromId || !fac) {
          setError('Select a valid timetable slot and colleague faculty.');
          setSaving(false);
          return;
        }
        await endpoints.timetable.createSwap({
          fromSlotId: fromId,
          targetFacultyId: fac.id,
          swapDate: date,
          reason: note.trim(),
        });
        await loadSchedule();
      } else if (modalMode === 'Extra' && endpoints.isApiMode()) {
        const alloc = allocations.find((a) => a.id === selectedAllocationId) || allocations[0];
        if (!alloc) {
          setError('No subject allocation found to schedule an Extra Class.');
          setSaving(false);
          return;
        }
        const [startRaw, endRaw] = slotTime.replace(/–|-/g, '-').split('-').map((x) => x.trim());
        const startTime = /^\d{2}:\d{2}$/.test(startRaw || '') ? startRaw : '15:00';
        const endTime = /^\d{2}:\d{2}$/.test(endRaw || '') ? endRaw : '16:00';
        const parsedDate = new Date(date);
        const dayOfWeek = Number.isNaN(parsedDate.getTime()) ? 1 : parsedDate.getDay();
        await endpoints.timetable.createSlot({
          sessionId: alloc.sessionId,
          allocationId: alloc.id,
          dayOfWeek,
          startTime,
          endTime,
          roomCode: room.trim() || 'Room 101',
          sessionType: 'Theory',
          effectiveFrom: date,
          effectiveTo: date,
          confirmSoftWarnings: true,
          isExtra: true,
          publishImmediately: true,
        });
        await loadSchedule();
      }

      addAdjustment({
        id: `adj-${Date.now()}`,
        kind: modalMode,
        subject,
        cohort,
        date,
        slotTime,
        room,
        note: note.trim(),
        colleagueName: modalMode === 'Swap' ? colleague.trim() : undefined,
        createdAt: new Date().toLocaleDateString('en-IN'),
      });
      pushToast({ title: `${modalMode} class request recorded`, variant: 'success' });
      setModalMode(null);
    } catch (err) {
      const problem = parseProblemDetails(err);
      setError(problem.detail);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Weekly Teaching Schedule"
        title="Teaching Timetable & Adjustments"
        subtitle="Review your weekly theory and practical slots, mark lectures cancelled with a reason, schedule extra classes, or request a swap."
        actions={
          <>
            <GlassButton variant="ghost" size="sm" loading={loading} icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => void loadSchedule()}>
              Refresh
            </GlassButton>
            <GlassButton variant="gold" size="sm" icon={<ArrowLeftRight className="w-3.5 h-3.5" />} onClick={() => openModal('Swap')}>
              Request Swap
            </GlassButton>
            <GlassButton variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => openModal('Extra')}>
              Extra Class
            </GlassButton>
          </>
        }
      />

      {slots.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="w-5 h-5" />}
          title="No teaching slots assigned yet"
          description="Published weekly slots from the HOD Master Timetable will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {slots.map((slot) => (
            <GlassCard
              key={slot.id}
              variant={slot.status === 'Cancelled' ? 'warn' : 'default'}
              className="flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold theme-gold">
                    <CalendarDays className="w-3.5 h-3.5" /> {slot.dayLabel}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <StatusPill tone={slot.sessionType === 'Practical' ? 'gold' : 'neutral'}>
                      {slot.sessionType}
                    </StatusPill>
                    <StatusPill tone={slot.status === 'Cancelled' ? 'red' : 'green'}>
                      {slot.status}
                    </StatusPill>
                  </div>
                </div>
                <h3 className="text-base font-bold theme-text">{slot.subject}</h3>
                <p className="text-xs theme-text-muted">
                  {slot.time} · {slot.cohort} · {slot.room}
                </p>
                {slot.cancelReason && (
                  <p className="text-[11px] text-[#FCA5A5]">Reason: {slot.cancelReason}</p>
                )}
              </div>

              {slot.status !== 'Cancelled' && (
                <div className="flex items-center gap-2 pt-3 border-t theme-border">
                  <GlassButton variant="danger" size="sm" icon={<Ban className="w-3.5 h-3.5" />} onClick={() => openModal('Cancelled', slot)}>
                    Mark Cancelled
                  </GlassButton>
                  <GlassButton variant="ghost" size="sm" icon={<ArrowLeftRight className="w-3.5 h-3.5" />} onClick={() => openModal('Swap', slot)}>
                    Swap
                  </GlassButton>
                </div>
              )}
            </GlassCard>
          ))}
        </div>
      )}

      {/* Live Class Swaps Queue */}
      {endpoints.isApiMode() && swaps.length > 0 && (
        <GlassCard className="space-y-3">
          <h2 className="text-sm font-bold theme-text">Live Class Swap Requests ({swaps.length})</h2>
          <div className="space-y-2.5">
            {swaps.map((sw) => (
              <div
                key={sw.id}
                className="p-3.5 rounded-xl theme-sub border theme-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusPill tone={sw.hodStatus === 'Approved' ? 'green' : sw.hodStatus === 'Rejected' ? 'red' : 'amber'}>
                      HOD: {sw.hodStatus}
                    </StatusPill>
                    <StatusPill tone={sw.targetStatus === 'Accepted' ? 'green' : sw.targetStatus === 'Declined' ? 'red' : 'gold'}>
                      Faculty: {sw.targetStatus}
                    </StatusPill>
                    <strong className="theme-text">{sw.fromSubjectCode} · {sw.fromSubjectName}</strong>
                    <span className="theme-text-muted">({sw.fromCohortLabel})</span>
                  </div>
                  <p className="theme-text-muted">
                    {sw.swapDate} · {sw.fromStartTime.slice(0, 5)}–{sw.fromEndTime.slice(0, 5)} · {sw.requestedByFacultyName} → {sw.targetFacultyName} · {sw.reason}
                  </p>
                </div>
                {sw.targetStatus === 'Pending' && sw.hodStatus === 'Pending' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <GlassButton
                      variant="primary"
                      size="sm"
                      onClick={async () => {
                        try {
                          await endpoints.timetable.respondSwap(sw.id, { accept: true });
                          await loadSchedule();
                          pushToast({ title: 'Swap Accepted', variant: 'success' });
                        } catch (err) {
                          const p = parseProblemDetails(err);
                          pushToast({ title: p.title, description: p.detail, variant: 'error' });
                        }
                      }}
                    >
                      Accept
                    </GlassButton>
                    <GlassButton
                      variant="danger"
                      size="sm"
                      onClick={async () => {
                        try {
                          await endpoints.timetable.respondSwap(sw.id, { accept: false });
                          await loadSchedule();
                          pushToast({ title: 'Swap Declined', variant: 'info' });
                        } catch (err) {
                          const p = parseProblemDetails(err);
                          pushToast({ title: p.title, description: p.detail, variant: 'error' });
                        }
                      }}
                    >
                      Decline
                    </GlassButton>
                  </div>
                )}
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Recent Adjustment Log */}
      <GlassCard className="space-y-3">
        <h2 className="text-sm font-bold theme-text">Adjustment History (Cancelled / Extra / Swap)</h2>
        {adjustments.length === 0 ? (
          <p className="text-xs theme-text-muted">No schedule adjustments recorded yet.</p>
        ) : (
          <div className="space-y-2.5">
            {adjustments.map((adj) => (
              <div
                key={adj.id}
                className="p-3.5 rounded-xl theme-sub border theme-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusPill tone={adj.kind === 'Cancelled' ? 'red' : adj.kind === 'Extra' ? 'green' : 'amber'}>
                      {adj.kind}
                    </StatusPill>
                    <strong className="theme-text">{adj.subject}</strong>
                    <span className="theme-text-muted">({adj.cohort})</span>
                  </div>
                  <p className="theme-text-muted mt-1">
                    {adj.note}
                    {adj.colleagueName ? ` · Swap with ${adj.colleagueName}` : ''}
                  </p>
                </div>
                <span className="text-[11px] font-semibold theme-gold shrink-0">
                  {adj.date} · {adj.slotTime} · {adj.room}
                </span>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      <GlassModal
        open={Boolean(modalMode)}
        onClose={() => setModalMode(null)}
        title={
          modalMode === 'Cancelled'
            ? 'Mark Lecture Cancelled'
            : modalMode === 'Swap'
              ? 'Request Class Swap'
              : 'Schedule Extra Class'
        }
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setModalMode(null)}>
              Cancel
            </GlassButton>
            <GlassButton variant="primary" size="sm" loading={saving} onClick={() => void handleSave()}>
              Confirm {modalMode}
            </GlassButton>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          {error && (
            <div role="alert" className="rounded-xl border border-status-red/50 bg-status-red/15 px-3 py-2 text-[#FCA5A5]">
              {error}
            </div>
          )}
          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Subject</span>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Cohort</span>
              <input value={cohort} onChange={(e) => setCohort(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input" />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Date</span>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input" />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Time Slot</span>
              <input value={slotTime} onChange={(e) => setSlotTime(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input" />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Room / Lab</span>
              <input value={room} onChange={(e) => setRoom(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input" />
            </label>
          </div>
          {modalMode === 'Extra' && endpoints.isApiMode() && allocations.length > 0 && (
            <label className="block space-y-1.5">
              <span className="font-semibold theme-text-soft">Allocated Subject &amp; Class *</span>
              <select
                value={selectedAllocationId}
                onChange={(e) => setSelectedAllocationId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl glass-input"
              >
                {allocations.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {modalMode === 'Swap' && (
            <label className="block space-y-1.5">
              <span className="font-semibold theme-text-soft">Colleague Faculty Name</span>
              <select
                value={facultyList.length > 0 ? targetFacultyId : colleague}
                onChange={(e) => {
                  if (facultyList.length > 0) {
                    setTargetFacultyId(e.target.value);
                    const found = facultyList.find((f) => f.id === e.target.value);
                    if (found) setColleague(found.fullName);
                  } else {
                    setColleague(e.target.value);
                  }
                }}
                className="w-full h-10 px-3 rounded-xl glass-input"
              >
                {facultyList.length > 0
                  ? facultyList.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.fullName}
                      </option>
                    ))
                  : facultyOptions.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
              </select>
            </label>
          )}
          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Reason / Note *</span>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Visible to students on their timetable…"
              className="w-full p-3 rounded-xl glass-input resize-none"
            />
          </label>
        </div>
      </GlassModal>
    </div>
  );
}
