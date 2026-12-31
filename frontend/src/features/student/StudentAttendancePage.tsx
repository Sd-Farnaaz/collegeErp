import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { endpoints } from '@/services/endpoints';
import { parseProblemDetails } from '@/services/apiClient';
import { useErpStore } from '@/store/useErpStore';
import { DECEMBER_2026_HEATMAP, usePhase2Store } from '@/store/usePhase2Store';
import { useToastStore } from '@/store/useToastStore';
import type { StudentApplicationDto } from '@/types/erp';
import {
  calculateClassesCanMiss,
  calculateClassesNeeded,
  computeStats,
} from '@/utils/attendanceMath';
import { GlassButton, GlassCard, GlassModal, StatusPill } from '@/components/glass';
import { cn } from '@/utils/cn';

/**
 * ST-06 — Attendance Overview & Recovery Simulator (Matches Showcase PDF Sheet 6 strictly!)
 */
export function StudentAttendancePage() {
  const subjectHealth = usePhase2Store((s) => s.subjectHealth);
  const holidays = usePhase2Store((s) => s.holidays);
  const dbSubjects = useErpStore((s) => s.db.subjects);
  const pushToast = useToastStore((s) => s.pushToast);

  const subjectOptions = useMemo(() => {
    if (subjectHealth.length > 0) return subjectHealth.map((s) => ({ code: s.code, name: s.name }));
    return dbSubjects.map((s) => ({ code: s.code, name: s.name }));
  }, [subjectHealth, dbSubjects]);

  const [targetPct, setTargetPct] = useState<75 | 80>(75);
  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [submittedReqs, setSubmittedReqs] = useState<StudentApplicationDto[]>([]);
  const [editingReqId, setEditingReqId] = useState<string | null>(null);
  const [reqType, setReqType] = useState<'Duty Leave' | 'Attendance Correction'>('Duty Leave');
  const [reqSubject, setReqSubject] = useState('');
  const [reqFromDate, setReqFromDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reqReason, setReqReason] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);

  const loadSubmittedReqs = useCallback(async () => {
    if (!endpoints.isApiMode()) return;
    try {
      const res = await endpoints.applications.myList();
      if (Array.isArray(res.data)) {
        setSubmittedReqs(
          (res.data as StudentApplicationDto[]).filter((a) => a.type === 'DutyLeave' || a.type === 'Leave'),
        );
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadSubmittedReqs();
  }, [loadSubmittedReqs]);

  // Formula A: ALWAYS exact totals (NEVER unweighted average of subject percentages!)
  const overall = useMemo(() => {
    const p = subjectHealth.reduce((s, x) => s + x.present, 0);
    const a = subjectHealth.reduce((s, x) => s + x.absent, 0);
    const dl = subjectHealth.reduce((s, x) => s + x.dutyLeave, 0);
    return computeStats(p, a, dl);
  }, [subjectHealth]);

  const enriched = useMemo(
    () =>
      subjectHealth.map((s) => {
        const stats = computeStats(s.present, s.absent, s.dutyLeave);
        const needed = calculateClassesNeeded(stats.credited, stats.total, targetPct);
        const canMiss = calculateClassesCanMiss(stats.credited, stats.total, targetPct);
        return { ...s, ...stats, needed, canMiss, below: stats.percentage < targetPct };
      }),
    [subjectHealth, targetPct],
  );

  const belowCount = enriched.filter((s) => s.below).length;
  const totalRecovery = enriched.reduce((sum, s) => sum + s.needed, 0);

  const r = 21;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(100, overall.percentage) / 100) * circ;

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const monthLabel = endpoints.isApiMode()
    ? now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
    : 'December 2026';
  const calendarDays = Array.from({ length: endpoints.isApiMode() ? daysInMonth : 31 }, (_, i) => i + 1);

  const activeHeatmap: Record<number, 'P' | 'A' | 'DL' | 'H' | null> = useMemo(() => {
    if (!endpoints.isApiMode()) return DECEMBER_2026_HEATMAP;
    const map: Record<number, 'P' | 'A' | 'DL' | 'H'> = {};
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    for (const h of holidays) {
      if (h.date.startsWith(ym)) {
        const d = Number(h.date.slice(8, 10));
        if (d >= 1 && d <= daysInMonth) map[d] = 'H';
      }
    }
    return map;
  }, [holidays, daysInMonth]);

  const presentDays = Object.values(activeHeatmap).filter((v) => v === 'P').length;
  const absentDays = Object.values(activeHeatmap).filter((v) => v === 'A').length;
  const dlDays = Object.values(activeHeatmap).filter((v) => v === 'DL').length;

  const handleSubmitReq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reqReason.trim().length < 6) {
      pushToast({ title: 'Reason required', description: 'Provide at least 6 characters.', variant: 'warning' });
      return;
    }
    const chosenSubject = reqSubject || subjectOptions[0]?.name || 'Department Lecture';
    if (endpoints.isApiMode()) {
      setSubmittingReq(true);
      try {
        const payload = {
          type: (reqType === 'Duty Leave' ? 'DutyLeave' : 'Leave') as 'DutyLeave' | 'Leave',
          subject: `${reqType}: ${chosenSubject}`,
          reason: reqReason.trim(),
          fromDate: reqFromDate || null,
          toDate: reqFromDate || null,
        };
        if (editingReqId) {
          await endpoints.applications.update(editingReqId, payload);
          setReqModalOpen(false);
          setEditingReqId(null);
          setReqReason('');
          await loadSubmittedReqs();
          pushToast({
            title: `${reqType} Updated`,
            description: 'Your pending request changes have been saved.',
            variant: 'success',
          });
        } else {
          const res = await endpoints.applications.submit(payload);
          const created = res.data as { refId?: string };
          setReqModalOpen(false);
          setEditingReqId(null);
          setReqReason('');
          await loadSubmittedReqs();
          pushToast({
            title: `${reqType} Submitted`,
            description: `Ref ${created?.refId || 'created'} sent to HOD Approval Queue.`,
            variant: 'success',
          });
        }
      } catch (err) {
        const problem = parseProblemDetails(err);
        pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
      } finally {
        setSubmittingReq(false);
      }
      return;
    }
    setReqModalOpen(false);
    setReqReason('');
    pushToast({
      title: `${reqType} Submitted`,
      description: `Ref MACA/CS/26-27/${reqType === 'Duty Leave' ? 'DL' : 'AC'}/${Math.floor(1000 + Math.random() * 9000)} queued for faculty review.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5">
      {/* Header strip with distinct crisp Student Courtyard backdrop */}
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-5 py-4">
        <img
          src="/images/student-campus.jpg"
          alt="Campus Courtyard"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-22"
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold theme-text">Attendance Overview</h1>
            <p className="text-xs theme-text-muted mt-0.5">
              Exact Formula A Totals (Credited ÷ Conducted) · Academic Year 2026–27
            </p>
          </div>
          <StatusPill tone="gold">Threshold: {targetPct}.0% Mandatory</StatusPill>
        </div>
      </div>

      {/* Top 3 KPI Strip — EXACT Showcase Sheet 6 Layout */}
      <div className="grid md:grid-cols-3 gap-4">
        {/* Overall % Card */}
        <GlassCard variant="gold" className="flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold tabular-nums theme-text">{overall.percentage.toFixed(1)}%</span>
                <span className="text-xs font-medium theme-gold">Overall</span>
              </div>
              <div className="text-xs theme-text-muted mt-1">
                {overall.credited} / {overall.total} Total Classes
              </div>
            </div>
            <svg width="52" height="52" className="-rotate-90 shrink-0">
              <circle cx="26" cy="26" r={r} stroke="rgba(247,239,230,0.14)" strokeWidth="5" fill="none" />
              <circle
                cx="26"
                cy="26"
                r={r}
                stroke="#D7B87B"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={offset}
                fill="none"
              />
            </svg>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full rounded-full bg-[#C7A56A]" style={{ width: `${overall.percentage}%` }} />
          </div>
          <div className="text-[11px] theme-text-muted">
            {overall.total === 0
              ? 'No lectures conducted yet'
              : overall.percentage >= 75
                ? 'Above 75% Threshold · Good Standing'
                : 'Below 75% Threshold · Action Needed'}
          </div>
        </GlassCard>

        {/* Required 75% Card */}
        <GlassCard className="flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold tabular-nums theme-text">{targetPct}.0%</span>
              <span className="text-xs font-medium theme-text-muted">Required</span>
            </div>
            <div className="text-xs theme-text-muted mt-1">University Mandatory Minimum</div>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full rounded-full bg-white/40" style={{ width: `${targetPct}%` }} />
          </div>
          <div className="text-[11px] theme-text-muted">Required to qualify for End Sem exams</div>
        </GlassCard>

        {/* Red Shortage Warning Card */}
        <GlassCard variant={belowCount > 0 ? 'warn' : 'default'} className="flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-baseline gap-2">
                <span className={`text-3xl font-bold tabular-nums ${belowCount > 0 ? 'text-[#FCA5A5]' : 'theme-text'}`}>
                  {belowCount}
                </span>
                <span className="text-xs font-semibold theme-text">
                  Subject{belowCount === 1 ? '' : 's'} Below {targetPct}%
                </span>
              </div>
              <div className="text-xs theme-text-muted mt-1">
                {belowCount > 0
                  ? enriched.filter((e) => e.below).map((e) => e.name.split(' ')[0]).join(' & ') + ' need attention'
                  : 'All subjects above threshold!'}
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-status-red/25 border border-status-red/50 flex items-center justify-center text-[#FCA5A5]">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-[11px] text-[#FCA5A5] font-medium">
            {belowCount > 0 ? 'Risk of exam debarment' : 'Zero shortage risk'}
          </div>
        </GlassCard>
      </div>

      {/* Main 3-Column Sheet 6 Layout: Attendance Health | Monthly Heatmap | Recovery Simulator */}
      <div className="grid lg:grid-cols-12 gap-4 items-stretch">
        {/* Column 1: Attendance Health Bars */}
        <GlassCard className="lg:col-span-4 flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold theme-text">Attendance Health</h2>
            <button
              type="button"
              onClick={() => setSubjectModalOpen(true)}
              className="px-3 py-1 rounded-full text-[11px] font-semibold btn-burgundy cursor-pointer hover:brightness-110 transition"
              title="Click to view all subjects & Present/Absent breakdown"
            >
              All Subjects ({subjectOptions.length})
            </button>
          </div>
          <div className="space-y-4 flex-1">
            {enriched.length === 0 ? (
              <div className="py-8 text-center text-xs theme-text-muted">
                No attendance sessions recorded yet for your cohort.
              </div>
            ) : (
              enriched.map((s) => (
              <div key={s.code}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold theme-text truncate pr-2">{s.name}</span>
                  <span
                    className={cn(
                      'font-bold tabular-nums shrink-0 flex items-center gap-1',
                      s.below ? 'text-[#FCA5A5]' : 'text-[#9EE8C6]',
                    )}
                  >
                    {s.below && <AlertTriangle className="w-3 h-3" />}
                    {s.percentage.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-500',
                      s.below ? 'bg-[#A33A3A]' : 'bg-[#39745B]',
                    )}
                    style={{ width: `${s.percentage}%` }}
                  />
                </div>
                <div className="text-[10.5px] theme-text-muted mt-1 tabular-nums">
                  {s.credited} / {s.total} classes · Present: {s.present} | Absent: {s.absent} | DL: {s.dutyLeave}
                </div>
              </div>
            ))
            )}
          </div>
        </GlassCard>

        {/* Column 2: Monthly Heatmap */}
        <GlassCard className="lg:col-span-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[15px] font-semibold theme-text">Monthly Heatmap</h2>
            <div className="flex items-center gap-1 text-[11px] theme-text-soft">
              <ChevronLeft className="w-3.5 h-3.5 opacity-60" />
              <span className="font-medium">{monthLabel}</span>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-semibold theme-text-muted mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5 flex-1">
            {calendarDays.map((day) => {
              const mark = activeHeatmap[day];
              const cls =
                mark === 'P'
                  ? 'bg-[#39745B]/60 border-[#39745B] text-[#DCFCE7]'
                  : mark === 'A'
                    ? 'bg-[#A33A3A]/70 border-[#A33A3A] text-[#FFD9D9]'
                    : mark === 'DL'
                      ? 'bg-[#B77A28]/70 border-[#B77A28] text-[#FEF3D9]'
                      : mark === 'H'
                        ? 'bg-gold/18 border-gold/45 theme-gold'
                        : 'theme-sub theme-border theme-text-muted';
              return (
                <div
                  key={day}
                  title={`Dec ${day}: ${mark === 'P' ? 'Present' : mark === 'A' ? 'Absent' : mark === 'DL' ? 'Duty Leave' : mark === 'H' ? 'Holiday' : 'No Class'}`}
                  className={cn(
                    'rounded-lg border flex flex-col items-center justify-center py-1.5 min-h-[38px] text-[11px] font-semibold',
                    cls,
                  )}
                >
                  <span>{day}</span>
                  {mark && <span className="text-[8.5px] opacity-90 leading-none">{mark}</span>}
                </div>
              );
            })}
          </div>

          <div className="mt-3 pt-2.5 border-t theme-border flex items-center justify-between text-[10.5px] theme-text-muted">
            <span>Present: {presentDays}d</span>
            <span>Absent: {absentDays}d</span>
            <span>DL: {dlDays}d</span>
          </div>
        </GlassCard>

        {/* Column 3: Recovery Simulator */}
        <GlassCard className="lg:col-span-4 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold theme-text">Recovery Simulator</h2>
              <div className="flex gap-1 p-0.5 rounded-lg theme-chip">
                {([75, 80] as const).map((pct) => (
                  <button
                    key={pct}
                    onClick={() => setTargetPct(pct)}
                    className={cn(
                      'px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition',
                      targetPct === pct ? 'btn-burgundy' : 'theme-text-muted',
                    )}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-status-amber/12 border border-status-amber/40 p-3.5 space-y-1.5 text-xs">
              <div className="font-semibold text-[#FCD48B] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> Classes needed to reach {targetPct}%
              </div>
              {enriched.filter((e) => e.needed > 0).length === 0 ? (
                <div className="text-[#9EE8C6]">All subjects meet {targetPct}% target!</div>
              ) : (
                enriched
                  .filter((e) => e.needed > 0)
                  .map((e) => (
                    <div key={e.code} className="theme-text-soft flex justify-between">
                      <span className="pr-2">{e.name.includes('DBMS') ? 'DBMS' : e.name.split('(')[0].trim()}:</span>
                      <strong className="font-mono text-[#FCD48B] shrink-0">+{e.needed} classes</strong>
                    </div>
                  ))
              )}
              {totalRecovery > 0 && (
                <div className="pt-1.5 mt-1.5 border-t border-status-amber/25 text-[11px] theme-text-muted flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 theme-gold" /> +{totalRecovery} total recovery lectures required
                </div>
              )}
            </div>

            <div className="rounded-xl bg-status-green/12 border border-status-green/40 p-3.5 space-y-1.5 text-xs">
              <div className="font-semibold text-[#9EE8C6] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Safe-to-skip estimate
              </div>
              {enriched.filter((e) => e.canMiss > 0).map((e) => (
                <div key={e.code} className="theme-text-soft flex justify-between">
                  <span className="truncate pr-2">{e.name.split('(')[0].trim()}:</span>
                  <strong className="font-mono text-[#9EE8C6] shrink-0">{e.canMiss} safe</strong>
                </div>
              ))}
              <div className="pt-1 text-[10.5px] theme-text-muted">Stay above {targetPct}% minimum threshold</div>
            </div>
          </div>

          <GlassButton
            variant="primary"
            size="lg"
            className="w-full"
            icon={<Edit3 className="w-4 h-4" />}
            onClick={() => {
              setEditingReqId(null);
              setReqReason('');
              setReqModalOpen(true);
            }}
          >
            Request Correction / Duty Leave
          </GlassButton>
        </GlassCard>
      </div>

      {/* Submitted Correction / Duty Leave Requests with Edit & Delete */}
      {submittedReqs.length > 0 && (
        <GlassCard className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold theme-text">My Submitted Correction &amp; Duty Leave Requests</h2>
            <StatusPill tone="gold">{submittedReqs.length} Request{submittedReqs.length === 1 ? '' : 's'}</StatusPill>
          </div>
          <div className="space-y-2.5">
            {submittedReqs.map((r) => (
              <div key={r.id} className="rounded-xl theme-sub border theme-border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusPill tone={r.status === 'Approved' ? 'green' : r.status === 'Rejected' ? 'red' : 'amber'}>
                      {r.status}
                    </StatusPill>
                    <span className="font-mono font-semibold theme-gold">{r.refId}</span>
                    {r.fromDate && <span className="theme-text-muted">· {r.fromDate}</span>}
                  </div>
                  <div className="font-semibold theme-text">{r.subject}</div>
                  <div className="theme-text-muted">{r.reason}</div>
                </div>
                {r.status === 'Pending' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <GlassButton
                      variant="ghost"
                      size="sm"
                      icon={<Edit3 className="w-3.5 h-3.5" />}
                      onClick={() => {
                        setEditingReqId(r.id);
                        setReqType(r.type === 'DutyLeave' ? 'Duty Leave' : 'Attendance Correction');
                        setReqReason(r.reason);
                        if (r.fromDate) setReqFromDate(r.fromDate);
                        setReqModalOpen(true);
                      }}
                    >
                      Edit
                    </GlassButton>
                    <GlassButton
                      variant="danger"
                      size="sm"
                      icon={<Trash2 className="w-3.5 h-3.5" />}
                      onClick={async () => {
                        if (!endpoints.isApiMode()) return;
                        try {
                          await endpoints.applications.remove(r.id);
                          await loadSubmittedReqs();
                          pushToast({ title: 'Request Deleted', description: `${r.refId} withdrawn cleanly.`, variant: 'info' });
                        } catch (err) {
                          const p = parseProblemDetails(err);
                          pushToast({ title: p.title, description: p.detail, variant: 'error' });
                        }
                      }}
                    >
                      Delete
                    </GlassButton>
                  </div>
                )}
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* All Subjects Present / Absent Breakdown Modal */}
      <GlassModal
        open={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
        title="All Subjects — Present & Absent Summary"
        subtitle="Subject-wise lecture attendance breakdown for your cohort."
        footer={
          <GlassButton variant="gold" size="sm" onClick={() => setSubjectModalOpen(false)}>
            Close
          </GlassButton>
        }
      >
        <div className="space-y-2.5 max-h-[60vh] overflow-y-auto text-xs">
          {subjectOptions.length === 0 ? (
            <div className="py-6 text-center theme-text-muted">No subjects loaded yet.</div>
          ) : (
            subjectOptions.map((sub) => {
              const found = enriched.find((e) => e.code === sub.code || e.name === sub.name);
              return (
                <div key={sub.code} className="rounded-xl theme-sub border theme-border p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] theme-gold font-semibold">{sub.code}</div>
                    <div className="font-semibold theme-text truncate">{sub.name}</div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="font-bold theme-text">{found ? `${found.percentage.toFixed(1)}%` : '0.0%'}</div>
                    <div className="text-[10.5px] theme-text-muted">
                      Present: {found?.present ?? 0} · Absent: {found?.absent ?? 0} · DL: {found?.dutyLeave ?? 0}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </GlassModal>

      {/* Request Correction Modal */}
      <GlassModal
        open={reqModalOpen}
        onClose={() => setReqModalOpen(false)}
        title={editingReqId ? 'Edit Correction / Duty Leave Request' : 'Request Attendance Correction / Duty Leave'}
        subtitle="Routed to subject faculty & HOD approval queue (audited)."
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setReqModalOpen(false)}>Cancel</GlassButton>
            <GlassButton variant="primary" size="sm" loading={submittingReq} onClick={handleSubmitReq}>Submit Request</GlassButton>
          </>
        }
      >
        <form onSubmit={handleSubmitReq} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2">
            {(['Attendance Correction', 'Duty Leave'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setReqType(t)}
                className={cn(
                  'h-9 rounded-xl font-semibold border cursor-pointer',
                  reqType === t ? 'btn-burgundy' : 'theme-chip theme-text-muted',
                )}
              >
                {t}
              </button>
            ))}
          </div>
          <div>
            <label className="block theme-text-soft font-medium mb-1">Subject</label>
            <select
              value={reqSubject || subjectOptions[0]?.name || ''}
              onChange={(e) => setReqSubject(e.target.value)}
              className="w-full h-10 px-3 rounded-xl glass-input text-xs"
            >
              {subjectOptions.length === 0 ? (
                <option value="Department Lecture">Department Lecture</option>
              ) : (
                subjectOptions.map((s) => (
                  <option key={s.code} value={s.name}>{s.code} — {s.name}</option>
                ))
              )}
            </select>
          </div>
          <div>
            <label className="block theme-text-soft font-medium mb-1">Lecture / Event Date</label>
            <input
              type="date"
              value={reqFromDate}
              onChange={(e) => setReqFromDate(e.target.value)}
              className="w-full h-10 px-3 rounded-xl glass-input text-xs"
            />
          </div>
          <div>
            <label className="block theme-text-soft font-medium mb-1">Justification / Proof Details</label>
            <textarea
              rows={3}
              value={reqReason}
              onChange={(e) => setReqReason(e.target.value)}
              placeholder="Mention exact lecture date, slot, and reason (e.g., Inter-collegiate event or marking discrepancy)."
              className="w-full p-3 rounded-xl glass-input text-xs"
            />
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
