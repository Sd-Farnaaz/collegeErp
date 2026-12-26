import { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Download, ExternalLink, FileText, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { endpoints } from '@/services/endpoints';
import { useErpStore } from '@/store/useErpStore';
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
  const dbSubjects = useErpStore((s) => s.db.subjects);
  const attendanceSessions = usePhase2Store((s) => s.sessions);
  const pushToast = useToastStore((s) => s.pushToast);

  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [materials, setMaterials] = useState<Array<{ id: string; title: string; category: string; unitNo?: number; externalUrl?: string }>>([]);
  const [matTitle, setMatTitle] = useState('');
  const [matCategory, setMatCategory] = useState<'Notes' | 'Syllabus' | 'Manual' | 'PYQ' | 'PPT' | 'Link'>('Notes');
  const [matUrl, setMatUrl] = useState('');
  const [matSubjectId, setMatSubjectId] = useState('');

  const loadMaterials = async () => {
    if (!endpoints.isApiMode()) return;
    try {
      const res = await endpoints.materials.list();
      setMaterials(Array.isArray(res.data) ? res.data : []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadMaterials();
    if (dbSubjects.length > 0 && !matSubjectId) {
      setMatSubjectId(dbSubjects[0].id);
    }
  }, [dbSubjects]);

  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    const subId = matSubjectId || dbSubjects[0]?.id;
    if (!subId || !matTitle.trim()) {
      pushToast({ title: 'Select subject & enter material title', variant: 'warning' });
      return;
    }
    try {
      await endpoints.materials.create({
        subjectId: subId,
        unitNo: 1,
        category: matCategory,
        title: matTitle.trim(),
        externalUrl: matUrl.trim() || undefined,
        isPublished: true,
      });
      setMatTitle('');
      setMatUrl('');
      await loadMaterials();
      pushToast({ title: 'Material Published to Vault', variant: 'success' });
    } catch {
      pushToast({ title: 'Failed to publish material', variant: 'error' });
    }
  };

  const handleDeleteMaterial = async (id: string) => {
    try {
      await endpoints.materials.remove(id);
      await loadMaterials();
      pushToast({ title: 'Material Removed', variant: 'info' });
    } catch {
      pushToast({ title: 'Could not delete material', variant: 'error' });
    }
  };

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

      {/* SF-07 Study Materials Vault */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold theme-text flex items-center gap-2">
              <FileText className="w-4 h-4 text-gold" /> SF-07 · Study Materials Vault
            </h2>
            <p className="text-xs theme-text-muted">Publish Notes, Lab Manuals, PYQs, PPTs or reference links directly to Neon DB.</p>
          </div>
          <StatusPill tone="gold">{materials.length} Items</StatusPill>
        </div>

        <form onSubmit={(e) => void handleAddMaterial(e)} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <select
            value={matSubjectId || dbSubjects[0]?.id || ''}
            onChange={(e) => setMatSubjectId(e.target.value)}
            className="h-9 px-3 rounded-xl text-xs glass-input"
          >
            {dbSubjects.length === 0 ? (
              <option value="">No Subjects</option>
            ) : (
              dbSubjects.map((s) => (
                <option key={s.id} value={s.id}>{s.code} · {s.shortName}</option>
              ))
            )}
          </select>
          <select
            value={matCategory}
            onChange={(e) => setMatCategory(e.target.value as typeof matCategory)}
            className="h-9 px-3 rounded-xl text-xs glass-input"
          >
            {(['Notes', 'Syllabus', 'Manual', 'PYQ', 'PPT', 'Link'] as const).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            value={matTitle}
            onChange={(e) => setMatTitle(e.target.value)}
            placeholder="Material Title *"
            className="h-9 px-3 rounded-xl text-xs glass-input"
          />
          <input
            value={matUrl}
            onChange={(e) => setMatUrl(e.target.value)}
            placeholder="Drive / PDF URL (optional)"
            className="h-9 px-3 rounded-xl text-xs glass-input"
          />
          <GlassButton type="submit" variant="gold" size="sm">
            <Plus className="w-3.5 h-3.5" /> Publish Material
          </GlassButton>
        </form>

        {materials.length > 0 && (
          <div className="grid sm:grid-cols-2 gap-2.5">
            {materials.map((m) => (
              <div key={m.id} className="rounded-xl p-3 glass-subtle flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <StatusPill tone="gold">{m.category}</StatusPill>
                    <span className="font-semibold theme-text truncate">{m.title}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {m.externalUrl && (
                    <a href={m.externalUrl} target="_blank" rel="noreferrer" className="p-1.5 rounded-lg hover:bg-white/10 text-gold-soft">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDeleteMaterial(m.id)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/15 text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
