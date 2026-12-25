import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  GitBranch,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useErpStore } from '@/store/useErpStore';
import { useToastStore } from '@/store/useToastStore';
import {
  GlassButton,
  GlassCard,
  GlassModal,
  KpiTile,
  SectionHeader,
  StatusPill,
} from '@/components/glass';
import type { Division, PracticalBatch, Programme } from '@/types/erp';

export function HodAllocationPage() {
  const user = useAuthStore((s) => s.user);
  const { db, upsertAllocation, removeAllocation, clonePreviousTermAllocations } = useErpStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const activeSession = db.sessions.find((s) => s.isActive) || db.sessions[0];
  const [progFilter, setProgFilter] = useState<'ALL' | Programme>('ALL');
  const [semFilter, setSemFilter] = useState<'ALL' | number>('ALL');

  // Allocation / Override modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [subjectId, setSubjectId] = useState(db.subjects[0]?.id || '');
  const [division, setDivision] = useState<Division>('A');
  const [batch, setBatch] = useState<'' | PracticalBatch>('');
  const [theoryFacultyId, setTheoryFacultyId] = useState(db.faculty[1]?.id || db.faculty[0]?.id || '');
  const [labFacultyId, setLabFacultyId] = useState('');
  const [overrideNote, setOverrideNote] = useState('');

  // Compute live weekly teaching load per faculty across current active session
  const facultyLoads = useMemo(() => {
    const loads = new Map<string, number>();
    for (const f of db.faculty) loads.set(f.id, 0);

    for (const alloc of db.allocations) {
      if (alloc.sessionId !== activeSession.id) continue;
      const subj = db.subjects.find((s) => s.id === alloc.subjectId);
      const thHrs = subj ? subj.theoryHoursPerWeek : alloc.weeklyHours;
      const prHrs = subj ? subj.practicalHoursPerWeek : 0;

      loads.set(alloc.theoryFacultyId, (loads.get(alloc.theoryFacultyId) || 0) + thHrs);
      if (alloc.labFacultyId) {
        loads.set(alloc.labFacultyId, (loads.get(alloc.labFacultyId) || 0) + prHrs);
      } else if (prHrs > 0) {
        loads.set(alloc.theoryFacultyId, (loads.get(alloc.theoryFacultyId) || 0) + prHrs);
      }
    }
    return loads;
  }, [db.allocations, db.faculty, db.subjects, activeSession.id]);

  const overloadedCount = useMemo(
    () => db.faculty.filter((f) => (facultyLoads.get(f.id) || 0) > f.maxWeeklyLoad).length,
    [db.faculty, facultyLoads],
  );

  const filteredAllocations = useMemo(
    () =>
      db.allocations.filter((a) => {
        if (a.sessionId !== activeSession.id) return false;
        if (progFilter !== 'ALL' && a.programme !== progFilter) return false;
        if (semFilter !== 'ALL' && a.semester !== semFilter) return false;
        return true;
      }),
    [db.allocations, activeSession.id, progFilter, semFilter],
  );

  const selectedSubject = db.subjects.find((s) => s.id === subjectId);
  const selectedFaculty = db.faculty.find((f) => f.id === theoryFacultyId);
  const projectedLoad = useMemo(() => {
    if (!selectedSubject || !selectedFaculty) return 0;
    const base = facultyLoads.get(selectedFaculty.id) || 0;
    const add =
      selectedSubject.theoryHoursPerWeek +
      (!labFacultyId ? selectedSubject.practicalHoursPerWeek : 0);
    return base + add;
  }, [selectedSubject, selectedFaculty, facultyLoads, labFacultyId]);

  const willOverload = Boolean(selectedFaculty && projectedLoad > selectedFaculty.maxWeeklyLoad);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedSubject) return;
    if (willOverload && overrideNote.trim().length < 8) {
      pushToast({
        title: 'Override Note Required',
        description: 'Faculty weekly cap exceeded. Add an HOD justification (min 8 chars).',
        variant: 'warning',
      });
      return;
    }

    upsertAllocation(
      {
        subjectId: selectedSubject.id,
        programme: selectedSubject.programme,
        year: selectedSubject.year,
        semester: selectedSubject.semester,
        division,
        batch: batch || undefined,
        theoryFacultyId,
        labFacultyId: labFacultyId || undefined,
        weeklyHours: selectedSubject.theoryHoursPerWeek + selectedSubject.practicalHoursPerWeek,
        overrideNote: willOverload ? overrideNote.trim() : undefined,
      },
      { id: user.id, name: user.name, role: user.role },
    );

    pushToast({
      title: 'Allocation Saved & Audited',
      description: `${selectedSubject.code} assigned to ${selectedFaculty?.name}.`,
      variant: 'success',
    });
    setModalOpen(false);
    setOverrideNote('');
  };

  const handleClone = () => {
    if (!user) return;
    const count = clonePreviousTermAllocations({ id: user.id, name: user.name, role: user.role });
    pushToast({
      title: count > 0 ? 'Previous Term Cloned' : 'Already Up to Date',
      description:
        count > 0
          ? `Cloned ${count} missing allocation(s) from the previous academic term.`
          : 'All previous-term allocations already exist in this session.',
      variant: count > 0 ? 'success' : 'info',
    });
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        eyebrow="HD-05 · Subject-to-Faculty Allocation"
        title="Faculty Workload & Allocation Matrix"
        subtitle={`Live weekly load bars (amber ≥ 90%, red > cap) with previous-term cloning and mandatory HOD overload override notes.`}
        actions={
          <>
            <GlassButton
              variant="ghost"
              size="sm"
              icon={<Copy className="w-3.5 h-3.5" />}
              onClick={handleClone}
            >
              Clone Previous Term
            </GlassButton>
            <GlassButton
              variant="primary"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => setModalOpen(true)}
            >
              Assign Subject
            </GlassButton>
          </>
        }
      />

      {/* KPI Strip */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile
          value={filteredAllocations.length}
          label="Active Allocations"
          hint={`${activeSession.label} · ${activeSession.term} Term`}
          icon={<GitBranch className="w-4 h-4" />}
        />
        <KpiTile
          value={db.faculty.length}
          label="Department Faculty"
          hint="BCA & BCS teaching pool"
          icon={<Users className="w-4 h-4" />}
        />
        <KpiTile
          value={overloadedCount}
          label="Overloaded Faculty"
          hint={overloadedCount === 0 ? 'All within max weekly cap' : 'Requires HOD override note'}
          icon={overloadedCount > 0 ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          variant={overloadedCount > 0 ? 'warn' : 'gold'}
        />
        <KpiTile
          value={Array.from(facultyLoads.values()).reduce((a, b) => a + b, 0)}
          label="Total Weekly Hrs Assigned"
          hint="Theory + Practical combined"
          icon={<CheckCircle2 className="w-4 h-4" />}
        />
      </div>

      {/* Live Faculty Workload Bars */}
      <GlassCard>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-semibold text-ivory">Live Faculty Load vs Max Cap</h2>
          <div className="flex items-center gap-3 text-[11px] text-ivory-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-gold" /> Balanced
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-status-amber" /> ≥90% Cap
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-status-red" /> Overloaded
            </span>
          </div>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {db.faculty.map((f) => {
            const hrs = facultyLoads.get(f.id) || 0;
            const ratio = f.maxWeeklyLoad > 0 ? (hrs / f.maxWeeklyLoad) * 100 : 0;
            const isOver = hrs > f.maxWeeklyLoad;
            const isNear = !isOver && ratio >= 90;
            const barColor = isOver ? 'bg-status-red' : isNear ? 'bg-status-amber' : 'bg-gold';

            return (
              <div
                key={f.id}
                className={`rounded-xl p-3.5 border ${
                  isOver
                    ? 'bg-status-red/14 border-status-red/50'
                    : isNear
                      ? 'bg-status-amber/12 border-status-amber/45'
                      : 'bg-black/25 border-gold/18'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-ivory truncate">{f.name}</div>
                    <div className="text-[10.5px] text-ivory-muted truncate">{f.designation}</div>
                  </div>
                  <div className="text-xs font-bold tabular-nums text-ivory whitespace-nowrap">
                    {hrs} <span className="text-ivory-muted font-normal">/ {f.maxWeeklyLoad} hrs</span>
                  </div>
                </div>
                <div className="h-2 rounded-full bg-white/10 mt-2.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${Math.min(100, ratio)}%` }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[10px]">
                  <span className="text-ivory-muted truncate">{f.specialization}</span>
                  {isOver ? (
                    <span className="text-[#FCA5A5] font-semibold">+{hrs - f.maxWeeklyLoad}h over</span>
                  ) : isNear ? (
                    <span className="text-[#FCD48B] font-semibold">{Math.round(ratio)}%</span>
                  ) : (
                    <span className="text-gold-soft">{Math.round(ratio)}%</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>

      {/* Allocation Matrix Table */}
      <GlassCard padding="none" className="overflow-hidden">
        <div className="p-4 border-b border-gold/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-ivory">Subject Allocation Matrix</h2>
          <div className="flex items-center gap-2">
            <select
              value={progFilter}
              onChange={(e) => setProgFilter(e.target.value as 'ALL' | Programme)}
              className="h-9 px-3 rounded-xl glass-input text-xs"
            >
              <option value="ALL">All Programmes</option>
              <option value="BCA">BCA</option>
              <option value="BCS">BCS</option>
            </select>
            <select
              value={semFilter}
              onChange={(e) => setSemFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
              className="h-9 px-3 rounded-xl glass-input text-xs"
            >
              <option value="ALL">All Semesters</option>
              {[1, 2, 3, 4, 5, 6].map((s) => (
                <option key={s} value={s}>Semester {s}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-black/30 text-gold-soft uppercase text-[10.5px] tracking-wider border-b border-gold/15">
              <tr>
                <th className="px-4 py-3">Subject</th>
                <th className="px-4 py-3">Cohort / Batch</th>
                <th className="px-4 py-3">NEP Tag</th>
                <th className="px-4 py-3">Theory Faculty</th>
                <th className="px-4 py-3">Lab Co-Faculty</th>
                <th className="px-4 py-3 text-right">Weekly Hrs</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/10">
              {filteredAllocations.map((alloc) => {
                const subj = db.subjects.find((s) => s.id === alloc.subjectId);
                const thFac = db.faculty.find((f) => f.id === alloc.theoryFacultyId);
                const labFac = db.faculty.find((f) => f.id === alloc.labFacultyId);
                return (
                  <tr key={alloc.id} className="hover:bg-white/4">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-ivory">{subj?.name || alloc.subjectId}</div>
                      <div className="text-[11px] font-mono text-gold-soft">{subj?.code}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-ivory-soft">
                      {alloc.programme} {alloc.year} · Sem {alloc.semester} · Div {alloc.division}
                      {alloc.batch ? ` (${alloc.batch})` : ''}
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill tone="gold">{subj?.nepCategory || 'Major'}</StatusPill>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-ivory">{thFac?.name || 'Unassigned'}</div>
                      {alloc.overrideNote && (
                        <div className="text-[10px] text-[#FCD48B] mt-0.5">Override: {alloc.overrideNote}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-ivory-muted">
                      {labFac ? labFac.name : subj?.practicalHoursPerWeek ? `${thFac?.name} (Same)` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-ivory tabular-nums">
                      {alloc.weeklyHours}h
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => {
                          if (!user) return;
                          removeAllocation(alloc.id, { id: user.id, name: user.name, role: user.role });
                          pushToast({ title: 'Allocation Removed', variant: 'info' });
                        }}
                        className="p-1.5 rounded-lg text-ivory-muted hover:text-[#FCA5A5] hover:bg-status-red/20 transition cursor-pointer"
                        title="Remove allocation"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Assign Subject Modal */}
      <GlassModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Assign Subject to Faculty"
        subtitle="Real-time cap check enforces mandatory override notes on weekly overload."
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton variant="primary" size="sm" onClick={handleSave}>
              Save Allocation
            </GlassButton>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ivory-soft mb-1.5">Subject</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl glass-input text-xs"
            >
              {db.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name} ({s.programme} S{s.semester} · {s.theoryHoursPerWeek}T+{s.practicalHoursPerWeek}P)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ivory-soft mb-1.5">Division</label>
              <select
                value={division}
                onChange={(e) => setDivision(e.target.value as Division)}
                className="w-full h-10 px-3 rounded-xl glass-input text-xs"
              >
                <option value="A">Division A</option>
                <option value="B">Division B</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ivory-soft mb-1.5">Batch (Optional)</label>
              <select
                value={batch}
                onChange={(e) => setBatch(e.target.value as '' | PracticalBatch)}
                className="w-full h-10 px-3 rounded-xl glass-input text-xs"
              >
                <option value="">Whole Division (Theory + Lab)</option>
                <option value="P1">Batch P1</option>
                <option value="P2">Batch P2</option>
                <option value="P3">Batch P3</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ivory-soft mb-1.5">Theory Faculty</label>
              <select
                value={theoryFacultyId}
                onChange={(e) => setTheoryFacultyId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl glass-input text-xs"
              >
                {db.faculty.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({facultyLoads.get(f.id) || 0}/{f.maxWeeklyLoad}h)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ivory-soft mb-1.5">Lab Co-Faculty (Optional)</label>
              <select
                value={labFacultyId}
                onChange={(e) => setLabFacultyId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl glass-input text-xs"
              >
                <option value="">Same as Theory Faculty</option>
                {db.faculty.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({facultyLoads.get(f.id) || 0}/{f.maxWeeklyLoad}h)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Live Load Projection Banner */}
          <div
            className={`rounded-xl p-3 border text-xs flex items-start gap-2.5 ${
              willOverload
                ? 'bg-status-red/20 border-status-red/55 text-[#FFD9D9]'
                : 'bg-status-green/18 border-status-green/45 text-[#DCFCE7]'
            }`}
          >
            {willOverload ? (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#FCA5A5]" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#86EFAC]" />
            )}
            <span>
              Projected load for <strong>{selectedFaculty?.name}</strong>:{' '}
              <strong className="font-mono">
                {projectedLoad} / {selectedFaculty?.maxWeeklyLoad} hrs/wk
              </strong>
              {willOverload ? ' — EXCEEDS CAP! Mandatory HOD override note required.' : ' — Within healthy cap.'}
            </span>
          </div>

          {willOverload && (
            <div>
              <label className="block text-xs font-medium text-[#FCD48B] mb-1.5">
                HOD Overload Override Note (Required)
              </label>
              <textarea
                rows={2}
                value={overrideNote}
                onChange={(e) => setOverrideNote(e.target.value)}
                placeholder="e.g., Temporary coverage until visiting faculty joins next week."
                className="w-full p-3 rounded-xl glass-input text-xs"
              />
            </div>
          )}
        </form>
      </GlassModal>
    </div>
  );
}
