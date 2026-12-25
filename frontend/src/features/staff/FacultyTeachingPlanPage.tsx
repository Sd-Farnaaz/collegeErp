import { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Download, Plus, RefreshCw } from 'lucide-react';
import { usePhase2Store } from '@/store/usePhase2Store';
import { usePhase3Store, type PedagogyTag } from '@/store/usePhase3Store';
import { useToastStore } from '@/store/useToastStore';
import { downloadCsvFile } from '@/services/csvHelpers';
import { GlassButton, GlassCard, KpiTile, StatusPill } from '@/components/glass';
import { cn } from '@/utils/cn';

const PEDAGOGY_OPTIONS: PedagogyTag[] = ['Board', 'PPT', 'Lab', 'Live Demo', 'Case Study'];

/**
 * SF-03 — Digital Teaching Plan & Syllabus Log
 * Auto-syncs live with locked/submitted attendance sessions from SF-05!
 */
export function FacultyTeachingPlanPage() {
  const { teachingPlan, incrementUnitHours, updateUnitPedagogy } = usePhase3Store();
  const attendanceSessions = usePhase2Store((s) => s.sessions);
  const pushToast = useToastStore((s) => s.pushToast);

  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');

  const subjects = useMemo(
    () => Array.from(new Set(teachingPlan.map((u) => u.subjectCode))),
    [teachingPlan],
  );

  // Live auto-sync count from SF-05 attendance sessions tagged with subjectCode + unitNumber
  const syncedByUnit = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const s of attendanceSessions) {
      const key = `${s.subjectCode}-U${s.unitNumber}`;
      const existing = map.get(key) || [];
      existing.push(`${s.date}: ${s.topicCovered}`);
      map.set(key, existing);
    }
    return map;
  }, [attendanceSessions]);

  const filtered = useMemo(
    () => teachingPlan.filter((u) => subjectFilter === 'ALL' || u.subjectCode === subjectFilter),
    [teachingPlan, subjectFilter],
  );

  const totals = useMemo(() => {
    const planned = filtered.reduce((a, b) => a + b.plannedHours, 0);
    const completed = filtered.reduce((a, b) => a + b.completedHours, 0);
    const pct = planned === 0 ? 0 : Math.round((completed / planned) * 100);
    return { planned, completed, pct, doneUnits: filtered.filter((u) => u.completedHours >= u.plannedHours).length };
  }, [filtered]);

  const handleExport = () => {
    downloadCsvFile(
      'maca_course_delivery_plan.csv',
      ['Subject', 'Unit', 'Title', 'PlannedHrs', 'CompletedHrs', 'CompletionPct', 'Pedagogy', 'TargetWeek', 'Remarks'],
      filtered.map((u) => [
        `${u.subjectCode} ${u.subjectName}`,
        u.unitNumber,
        u.title,
        u.plannedHours,
        u.completedHours,
        `${Math.round((u.completedHours / u.plannedHours) * 100)}%`,
        u.pedagogy,
        u.targetWeek,
        u.remarks,
      ]),
    );
    pushToast({ title: 'Course Delivery Report Exported (CSV)', variant: 'success' });
  };

  return (
    <div className="space-y-5">
      {/* Header Banner with crisp Faculty Lab photo */}
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-6 py-5">
        <img
          src="/images/faculty-lab.jpg"
          alt="Faculty Lab"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-24"
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] theme-gold mb-1">
              SF-03 · Auto-Synced Syllabus Matrix
            </div>
            <h1 className="text-2xl font-bold theme-text">Digital Teaching Plan &amp; Log</h1>
            <p className="text-xs theme-text-muted mt-0.5">
              Replaces physical teaching binders — unit hours auto-link directly to locked SF-05 attendance topics.
            </p>
          </div>
          <GlassButton variant="gold" size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={handleExport}>
            Export Delivery CSV
          </GlassButton>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile value={`${totals.pct}%`} label="Overall Completion" hint={`${totals.completed} / ${totals.planned} planned hrs`} ringValue={totals.pct} variant="gold" />
        <KpiTile value={totals.doneUnits} label="Units Completed" hint={`Out of ${filtered.length} total units`} icon={<CheckCircle2 className="w-4 h-4" />} />
        <KpiTile value={attendanceSessions.length} label="Synced Attendance Logs" hint="Live link from SF-05" icon={<RefreshCw className="w-4 h-4" />} />
        <KpiTile value={subjects.length} label="Assigned Subjects" hint="BCA & BCS Odd Term" icon={<BookOpen className="w-4 h-4" />} />
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl glass-surface">
          {['ALL', ...subjects].map((code) => (
            <button
              key={code}
              onClick={() => setSubjectFilter(code)}
              className={cn(
                'h-8 px-3.5 rounded-lg text-xs font-semibold cursor-pointer transition',
                subjectFilter === code ? 'btn-burgundy' : 'theme-text-muted hover:theme-text',
              )}
            >
              {code === 'ALL' ? 'All Subjects' : code}
            </button>
          ))}
        </div>
        <StatusPill tone="green">
          <RefreshCw className="w-3 h-3" /> Auto-Sync Active (SF-05 → SF-03)
        </StatusPill>
      </div>

      {/* Unit Matrix Table */}
      <GlassCard padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="theme-table-head uppercase text-[10px] tracking-wider border-b theme-border">
              <tr>
                <th className="px-4 py-3">Subject &amp; Unit</th>
                <th className="px-4 py-3">Hours Progress</th>
                <th className="px-4 py-3">Pedagogy</th>
                <th className="px-4 py-3">Auto-Synced Topics (SF-05)</th>
                <th className="px-4 py-3 text-right">Quick Log</th>
              </tr>
            </thead>
            <tbody className="divide-y theme-border">
              {filtered.map((unit) => {
                const pct = Math.round((unit.completedHours / unit.plannedHours) * 100);
                const syncKey = `${unit.subjectCode}-U${unit.unitNumber}`;
                const syncedTopics = syncedByUnit.get(syncKey) || [];
                const complete = unit.completedHours >= unit.plannedHours;

                return (
                  <tr key={unit.id} className="theme-table-row">
                    <td className="px-4 py-3 max-w-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10.5px] font-bold theme-gold">
                          {unit.subjectCode} · U{unit.unitNumber}
                        </span>
                        <span className="text-[10px] theme-text-muted">{unit.targetWeek}</span>
                      </div>
                      <div className="font-semibold theme-text mt-0.5">{unit.title}</div>
                      <div className="text-[10.5px] theme-text-muted mt-0.5">{unit.remarks}</div>
                    </td>

                    <td className="px-4 py-3 min-w-[160px]">
                      <div className="flex justify-between text-[11px] mb-1 tabular-nums">
                        <span className="font-semibold theme-text">
                          {unit.completedHours} / {unit.plannedHours} hrs
                        </span>
                        <span className={complete ? 'text-[#9EE8C6] font-bold' : 'theme-gold font-bold'}>
                          {pct}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all duration-300',
                            complete ? 'bg-[#39745B]' : 'bg-[#C7A56A]',
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <select
                        value={unit.pedagogy}
                        onChange={(e) => {
                          updateUnitPedagogy(unit.id, e.target.value as PedagogyTag, unit.remarks);
                          pushToast({ title: `Pedagogy updated to ${e.target.value}`, variant: 'info' });
                        }}
                        className="h-8 px-2.5 rounded-lg glass-input text-[11px]"
                      >
                        {PEDAGOGY_OPTIONS.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </td>

                    <td className="px-4 py-3 max-w-xs">
                      {syncedTopics.length > 0 ? (
                        <div className="space-y-1">
                          {syncedTopics.slice(0, 2).map((t, i) => (
                            <div
                              key={i}
                              className="text-[10.5px] rounded-md bg-status-green/14 border border-status-green/35 px-2 py-1 text-[#9EE8C6]"
                            >
                              {t}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[11px] theme-text-muted italic">
                          No locked SF-05 topics yet
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <GlassButton
                        variant={complete ? 'ghost' : 'primary'}
                        size="sm"
                        disabled={complete}
                        icon={<Plus className="w-3.5 h-3.5" />}
                        onClick={() => {
                          incrementUnitHours(unit.id, 1);
                          pushToast({
                            title: 'Logged +1 hr',
                            description: `${unit.subjectCode} Unit ${unit.unitNumber} updated.`,
                            variant: 'success',
                          });
                        }}
                      >
                        {complete ? 'Done' : '+1 Hr'}
                      </GlassButton>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}
