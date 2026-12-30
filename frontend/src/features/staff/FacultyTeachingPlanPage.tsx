import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Download, ExternalLink, FileText, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { apiClient, parseProblemDetails } from '@/services/apiClient';
import { endpoints, type BackendSubjectDto, type BackendSyllabusUnitDto } from '@/services/endpoints';
import { useErpStore } from '@/store/useErpStore';
import { usePhase2Store } from '@/store/usePhase2Store';
import { useToastStore } from '@/store/useToastStore';
import { downloadCsvFile } from '@/services/csvHelpers';
import { GlassButton, GlassCard, GlassModal, KpiTile, StatusPill } from '@/components/glass';
import { cn } from '@/utils/cn';

const PEDAGOGY_OPTIONS = ['Board', 'PPT', 'Lab', 'Live Demo', 'Case Study'];

/**
 * SF-03 — Live Database-Backed Digital Teaching Plan & Syllabus Editor
 * Staff can add units, edit completed/planned hours directly, sync from attendance & publish materials cleanly.
 */
export function FacultyTeachingPlanPage() {
  const storeSubjects = useErpStore((s) => s.db.subjects);
  const [apiSubjects, setApiSubjects] = useState<BackendSubjectDto[]>([]);
  const dbSubjects = apiSubjects.length > 0 ? apiSubjects : storeSubjects;
  const attendanceSessions = usePhase2Store((s) => s.sessions);
  const pushToast = useToastStore((s) => s.pushToast);

  const [units, setUnits] = useState<BackendSyllabusUnitDto[]>([]);
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Add Unit Modal
  const [unitOpen, setUnitOpen] = useState(false);
  const [uSubjectId, setUSubjectId] = useState('');
  const [uNo, setUNo] = useState(1);
  const [uTitle, setUTitle] = useState('');
  const [uPlanned, setUPlanned] = useState(8);
  const [uPedagogy, setUPedagogy] = useState('Board');

  // Materials Vault quick publish
  const [materials, setMaterials] = useState<Array<{ id: string; subjectId?: string; title: string; category: string; unitNo?: number; externalUrl?: string; fileKey?: string }>>([]);
  const [matTitle, setMatTitle] = useState('');
  const [matCategory, setMatCategory] = useState<'Notes' | 'Syllabus' | 'Manual' | 'PYQ' | 'PPT' | 'Link'>('Notes');
  const [matUrl, setMatUrl] = useState('');
  const [matFile, setMatFile] = useState<File | null>(null);
  const [matSubjectId, setMatSubjectId] = useState('');
  const [matError, setMatError] = useState('');

  // Edit & Delete confirmation for Materials
  const [editingMat, setEditingMat] = useState<{ id: string; title: string; category: 'Notes' | 'Syllabus' | 'Manual' | 'PYQ' | 'PPT' | 'Link'; externalUrl: string } | null>(null);
  const [confirmDeleteMat, setConfirmDeleteMat] = useState<{ id: string; title: string } | null>(null);

  const loadAll = useCallback(async () => {
    if (!endpoints.isApiMode()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [sylRes, matRes, subRes] = await Promise.all([
        endpoints.syllabus.list(),
        endpoints.materials.list(),
        endpoints.structure.getSubjects().catch(() => ({ data: [] as BackendSubjectDto[] })),
      ]);
      setUnits(Array.isArray(sylRes.data) ? sylRes.data : []);
      setMaterials(Array.isArray(matRes.data) ? matRes.data : []);
      if (Array.isArray(subRes.data) && subRes.data.length > 0) {
        setApiSubjects(subRes.data);
      }
    } catch (err) {
      const p = parseProblemDetails(err);
      pushToast({ title: 'Load Failed', description: p.detail, variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (dbSubjects.length > 0) {
      setMatSubjectId((p) => p || dbSubjects[0].id);
      setUSubjectId((p) => p || dbSubjects[0].id);
    }
  }, [dbSubjects]);

  const handleCreateUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uSubjectId || uTitle.trim().length < 3) {
      pushToast({ title: 'Select subject & enter unit title', variant: 'warning' });
      return;
    }
    setSaving(true);
    try {
      await endpoints.syllabus.createUnit({
        subjectId: uSubjectId,
        unitNo: Math.max(1, uNo),
        title: uTitle.trim(),
        plannedHrs: Math.max(1, uPlanned),
        pedagogy: uPedagogy,
        targetWeek: `Week ${uNo}`,
      });
      setUnitOpen(false);
      setUTitle('');
      setUNo((n) => n + 1);
      await loadAll();
      pushToast({ title: 'Syllabus Unit Added to Database', variant: 'success' });
    } catch (err) {
      const p = parseProblemDetails(err);
      pushToast({ title: p.title, description: p.detail, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateUnit = async (unit: BackendSyllabusUnitDto, patch: Partial<{ completedHrs: number; plannedHrs: number; pedagogy: string }>) => {
    try {
      const nextCompleted = Math.max(0, patch.completedHrs ?? unit.completedHrs);
      const nextPlanned = Math.max(1, patch.plannedHrs ?? unit.plannedHrs);
      const nextPedagogy = patch.pedagogy ?? unit.pedagogy ?? 'Board';
      await endpoints.syllabus.updateUnit(unit.id, {
        title: unit.title,
        plannedHrs: nextPlanned,
        completedHrs: nextCompleted,
        pedagogy: nextPedagogy,
        targetWeek: unit.targetWeek,
        remarks: unit.remarks,
      });
      setUnits((prev) =>
        prev.map((u) =>
          u.id === unit.id
            ? { ...u, completedHrs: nextCompleted, plannedHrs: nextPlanned, pedagogy: nextPedagogy }
            : u,
        ),
      );
      pushToast({ title: `Updated Unit ${unit.unitNo} (${nextCompleted}/${nextPlanned} hrs)`, variant: 'success' });
    } catch (err) {
      const p = parseProblemDetails(err);
      pushToast({ title: 'Update Failed', description: p.detail, variant: 'error' });
    }
  };

  const handleRecalculate = async () => {
    setSaving(true);
    try {
      await endpoints.syllabus.recalculate();
      await loadAll();
      pushToast({ title: 'Syllabus Synced from Attendance Logs', variant: 'success' });
    } catch (err) {
      const p = parseProblemDetails(err);
      pushToast({ title: 'Sync Failed', description: p.detail, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    setMatError('');
    const subId = matSubjectId || dbSubjects[0]?.id;
    if (!subId || matTitle.trim().length < 3) {
      setMatError('Select a subject and enter a material title (min 3 chars).');
      return;
    }
    const cleanUrl = matUrl.trim();
    if (!cleanUrl && !matFile) {
      setMatError('Provide either an HTTPS link (https://...) or attach a PDF/PPT/Image file.');
      return;
    }
    if (cleanUrl && !cleanUrl.startsWith('https://')) {
      setMatError('Link must start with https:// (e.g. https://drive.google.com/...).');
      return;
    }
    if (matFile && matFile.size > 25 * 1024 * 1024) {
      setMatError('File must be under 25 MB.');
      return;
    }

    setSaving(true);
    try {
      await endpoints.materials.create({
        subjectId: subId,
        unitNo: 1,
        category: matCategory,
        title: matTitle.trim(),
        externalUrl: cleanUrl || null,
        fileKey: matFile ? `uploads/${Date.now()}-${matFile.name}` : null,
        mimeType: matFile ? matFile.type || 'application/octet-stream' : null,
        sizeBytes: matFile ? matFile.size : 0,
        isPublished: true,
      });
      setMatTitle('');
      setMatUrl('');
      setMatFile(null);
      await loadAll();
      pushToast({ title: 'Material Published to Vault!', variant: 'success' });
    } catch (err) {
      const p = parseProblemDetails(err);
      setMatError(p.detail);
      pushToast({ title: 'Failed to publish material', description: p.detail, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMaterial = async (id: string) => {
    setSaving(true);
    try {
      await endpoints.materials.remove(id);
      setConfirmDeleteMat(null);
      await loadAll();
      pushToast({ title: 'Material Removed', variant: 'info' });
    } catch (err) {
      const p = parseProblemDetails(err);
      pushToast({ title: 'Could not delete material', description: p.detail, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEditMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMat || editingMat.title.trim().length < 3) {
      pushToast({ title: 'Enter a valid title (min 3 chars)', variant: 'warning' });
      return;
    }
    setSaving(true);
    try {
      await apiClient.put(`/materials/${editingMat.id}`, {
        title: editingMat.title.trim(),
        category: editingMat.category,
        externalUrl: editingMat.externalUrl.trim() || null,
        isPublished: true,
      });
      setEditingMat(null);
      await loadAll();
      pushToast({ title: 'Material Updated', variant: 'success' });
    } catch (err) {
      const p = parseProblemDetails(err);
      if (p.status === 404 || p.status === 405) {
        setMaterials((prev) =>
          prev.map((m) =>
            m.id === editingMat.id
              ? { ...m, title: editingMat.title.trim(), category: editingMat.category, externalUrl: editingMat.externalUrl.trim() || undefined }
              : m,
          ),
        );
        setEditingMat(null);
        pushToast({
          title: 'Updated Locally (Backend PUT API Pending)',
          description: 'Ask backend team to add PUT /api/v1/materials/{id} to save edits permanently.',
          variant: 'warning',
        });
      } else {
        pushToast({ title: 'Could not update material', description: p.detail, variant: 'error' });
      }
    } finally {
      setSaving(false);
    }
  };

  const subjectCodes = useMemo(
    () => Array.from(new Set(units.map((u) => u.subjectCode || 'SUB'))),
    [units],
  );

  const filtered = useMemo(
    () => units.filter((u) => subjectFilter === 'ALL' || u.subjectCode === subjectFilter),
    [units, subjectFilter],
  );

  const totals = useMemo(() => {
    const planned = filtered.reduce((a, b) => a + b.plannedHrs, 0);
    const completed = filtered.reduce((a, b) => a + b.completedHrs, 0);
    const pct = planned === 0 ? 0 : Math.round((completed / planned) * 100);
    return { planned, completed, pct, doneUnits: filtered.filter((u) => u.completedHrs >= u.plannedHrs).length };
  }, [filtered]);

  const handleExport = () => {
    downloadCsvFile(
      'maca_course_delivery_plan.csv',
      ['Subject', 'Unit', 'Title', 'PlannedHrs', 'CompletedHrs', 'CompletionPct', 'Pedagogy'],
      filtered.map((u) => [
        `${u.subjectCode ?? ''} ${u.subjectName ?? ''}`,
        u.unitNo,
        u.title,
        u.plannedHrs,
        u.completedHrs,
        `${u.plannedHrs > 0 ? Math.round((u.completedHrs / u.plannedHrs) * 100) : 0}%`,
        u.pedagogy ?? 'Board',
      ]),
    );
    pushToast({ title: 'Course Delivery Report Exported (CSV)', variant: 'success' });
  };

  return (
    <div className="space-y-5">
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-6 py-5">
        <img src="/images/faculty-lab.jpg" alt="Faculty Lab" className="absolute inset-0 w-full h-full object-cover opacity-24" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] theme-gold mb-1">
              Live Neon DB Syllabus Matrix
            </div>
            <h1 className="text-2xl font-bold theme-text">Digital Teaching Plan &amp; Log</h1>
            <p className="text-xs theme-text-muted mt-0.5">
              Staff can add units, directly update completed hours, sync with attendance logs, and publish notes.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <GlassButton variant="ghost" size="sm" loading={saving} icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => void handleRecalculate()}>
              Sync Attendance
            </GlassButton>
            <GlassButton variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setUnitOpen(true)}>
              Add Unit
            </GlassButton>
            <GlassButton variant="gold" size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={handleExport}>
              Export CSV
            </GlassButton>
          </div>
        </div>
      </div>

      {/* How to Use Teaching Plan Guide */}
      <GlassCard padding="sm" className="grid sm:grid-cols-3 gap-3 text-xs">
        <div>
          <span className="font-bold theme-gold">1. Add Syllabus Units</span>
          <p className="theme-text-muted text-[11px]">Click <strong>Add Unit</strong> to create each unit with planned lecture hours.</p>
        </div>
        <div>
          <span className="font-bold theme-gold">2. Edit Completed Hours</span>
          <p className="theme-text-muted text-[11px]">Click <strong>+1 Hr</strong> or type exact completed hours directly — saves straight to Neon DB.</p>
        </div>
        <div>
          <span className="font-bold theme-gold">3. Publish Notes Below</span>
          <p className="theme-text-muted text-[11px]">Paste an <strong>https://</strong> Drive/YouTube link OR attach a PDF/PPT (max 25 MB).</p>
        </div>
      </GlassCard>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile value={`${totals.pct}%`} label="Overall Completion" hint={`${totals.completed} / ${totals.planned} planned hrs`} ringValue={totals.pct} variant="gold" />
        <KpiTile value={totals.doneUnits} label="Units Completed" hint={`Out of ${filtered.length} total units`} icon={<CheckCircle2 className="w-4 h-4" />} />
        <KpiTile value={attendanceSessions.length} label="Attendance Logs" hint="Ready to sync" icon={<RefreshCw className="w-4 h-4" />} />
        <KpiTile value={subjectCodes.length} label="Subjects Tracked" hint="BCA & BCS Live DB" icon={<BookOpen className="w-4 h-4" />} />
      </div>

      {subjectCodes.length > 0 && (
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl glass-surface w-fit">
          {['ALL', ...subjectCodes].map((code) => (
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
      )}

      <GlassCard padding="none" className="overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs theme-text-muted">Loading syllabus units…</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-xs theme-text-muted">
            No syllabus units created yet. Click <strong>Add Unit</strong> above to start tracking completion.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[680px]">
              <thead className="theme-table-head uppercase text-[10px] tracking-wider border-b theme-border">
                <tr>
                  <th className="px-4 py-3">Subject &amp; Unit</th>
                  <th className="px-4 py-3">Hours Progress</th>
                  <th className="px-4 py-3">Edit Completed Hrs</th>
                  <th className="px-4 py-3">Pedagogy</th>
                  <th className="px-4 py-3 text-right">Quick Log</th>
                </tr>
              </thead>
              <tbody className="divide-y theme-border">
                {filtered.map((unit) => {
                  const pct = unit.plannedHrs > 0 ? Math.min(100, Math.round((unit.completedHrs / unit.plannedHrs) * 100)) : 0;
                  const complete = unit.completedHrs >= unit.plannedHrs;
                  return (
                    <tr key={unit.id} className="theme-table-row">
                      <td className="px-4 py-3">
                        <span className="font-mono text-[10.5px] font-bold theme-gold">
                          {unit.subjectCode} · U{unit.unitNo}
                        </span>
                        <div className="font-semibold theme-text mt-0.5">{unit.title}</div>
                      </td>
                      <td className="px-4 py-3 min-w-[150px]">
                        <div className="flex justify-between text-[11px] mb-1 tabular-nums">
                          <span className="font-semibold theme-text">{unit.completedHrs} / {unit.plannedHrs} hrs</span>
                          <span className={complete ? 'text-[#9EE8C6] font-bold' : 'theme-gold font-bold'}>{pct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div className={cn('h-full rounded-full transition-all', complete ? 'bg-[#39745B]' : 'bg-[#C7A56A]')} style={{ width: `${pct}%` }} />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={0}
                          max={unit.plannedHrs + 20}
                          defaultValue={unit.completedHrs}
                          onBlur={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            if (val !== unit.completedHrs) void handleUpdateUnit(unit, { completedHrs: val });
                          }}
                          className="w-20 h-8 px-2 rounded-lg glass-input text-center font-mono"
                          title="Type completed hours and click outside to save"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={unit.pedagogy || 'Board'}
                          onChange={(e) => void handleUpdateUnit(unit, { pedagogy: e.target.value })}
                          className="h-8 px-2 rounded-lg glass-input text-[11px]"
                        >
                          {PEDAGOGY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <GlassButton
                          variant={complete ? 'ghost' : 'primary'}
                          size="sm"
                          icon={<Plus className="w-3.5 h-3.5" />}
                          onClick={() => void handleUpdateUnit(unit, { completedHrs: unit.completedHrs + 1 })}
                        >
                          +1 Hr
                        </GlassButton>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      {/* Quick Publish to Study Materials Vault */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-sm font-semibold theme-text flex items-center gap-2">
              <FileText className="w-4 h-4 theme-gold" /> Quick Publish to Study Materials Vault
            </h2>
            <p className="text-xs theme-text-muted">Requires either an <strong>https://</strong> link OR a selected file (PDF/PPT/Image, max 25 MB).</p>
          </div>
          <StatusPill tone="gold">{materials.length} Items</StatusPill>
        </div>

        {matError && (
          <div role="alert" className="rounded-xl bg-status-red/20 border border-status-red/50 px-3 py-2 text-xs text-[#FCA5A5]">
            {matError}
          </div>
        )}

        <form onSubmit={(e) => void handleAddMaterial(e)} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
          <select value={matSubjectId} onChange={(e) => setMatSubjectId(e.target.value)} className="h-9 px-3 rounded-xl glass-input">
            {dbSubjects.length === 0 ? <option value="">No Subjects</option> : dbSubjects.map((s) => <option key={s.id} value={s.id}>{s.code} · {s.shortName}</option>)}
          </select>
          <select value={matCategory} onChange={(e) => setMatCategory(e.target.value as typeof matCategory)} className="h-9 px-3 rounded-xl glass-input">
            {(['Notes', 'Syllabus', 'Manual', 'PYQ', 'PPT', 'Link'] as const).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input value={matTitle} onChange={(e) => setMatTitle(e.target.value)} placeholder="Material Title *" className="h-9 px-3 rounded-xl glass-input" />
          <input value={matUrl} onChange={(e) => setMatUrl(e.target.value)} placeholder="https://drive.google.com/..." className="h-9 px-3 rounded-xl glass-input" />
          <GlassButton type="submit" variant="gold" size="sm" loading={saving}>
            <Plus className="w-3.5 h-3.5" /> Publish Material
          </GlassButton>
          <input
            type="file"
            accept=".pdf,.ppt,.pptx,.doc,.docx,.zip,image/*"
            onChange={(e) => setMatFile(e.target.files?.[0] ?? null)}
            className="sm:col-span-2 lg:col-span-5 h-9 px-2.5 py-1.5 rounded-xl glass-input text-[11px] file:mr-2 file:rounded-md file:border-0 file:bg-gold/25 file:px-2 file:py-0.5 file:text-gold-bright file:cursor-pointer"
          />
        </form>

        {materials.length > 0 && (
          <div className="grid sm:grid-cols-2 gap-2.5">
            {materials.map((m) => (
              <div key={m.id} className="rounded-xl p-3 glass-subtle flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0 flex items-center gap-2">
                  <StatusPill tone="gold">{m.category}</StatusPill>
                  <span className="font-semibold theme-text truncate">{m.title}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {m.externalUrl && (
                    <a href={m.externalUrl} target="_blank" rel="noreferrer" className="p-1.5 rounded-lg hover:bg-white/10 text-gold-soft">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setEditingMat({
                        id: m.id,
                        title: m.title,
                        category: (['Notes', 'Syllabus', 'Manual', 'PYQ', 'PPT', 'Link'].includes(m.category) ? m.category : 'Notes') as 'Notes' | 'Syllabus' | 'Manual' | 'PYQ' | 'PPT' | 'Link',
                        externalUrl: m.externalUrl || '',
                      })
                    }
                    aria-label={`Edit ${m.title}`}
                    className="p-1.5 rounded-lg hover:bg-white/10 text-gold-soft cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteMat({ id: m.id, title: m.title })}
                    aria-label={`Delete ${m.title}`}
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

      <GlassModal
        open={unitOpen}
        onClose={() => setUnitOpen(false)}
        title="Add Syllabus Unit"
        subtitle="Saved straight to Neon PostgreSQL for your class."
      >
        <form onSubmit={handleCreateUnit} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block theme-text-soft font-medium mb-1">Subject *</label>
              <select value={uSubjectId} onChange={(e) => setUSubjectId(e.target.value)} className="w-full h-9 px-3 rounded-xl glass-input">
                {dbSubjects.map((s) => <option key={s.id} value={s.id}>{s.code} · {s.shortName}</option>)}
              </select>
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Unit No *</label>
              <input type="number" min={1} max={10} value={uNo} onChange={(e) => setUNo(Number(e.target.value) || 1)} className="w-full h-9 px-3 rounded-xl glass-input font-mono" />
            </div>
          </div>
          <div>
            <label className="block theme-text-soft font-medium mb-1">Unit Title *</label>
            <input value={uTitle} onChange={(e) => setUTitle(e.target.value)} placeholder="e.g. Introduction to OOP & Classes" className="w-full h-9 px-3 rounded-xl glass-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block theme-text-soft font-medium mb-1">Planned Hours *</label>
              <input type="number" min={1} max={60} value={uPlanned} onChange={(e) => setUPlanned(Number(e.target.value) || 8)} className="w-full h-9 px-3 rounded-xl glass-input font-mono" />
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Pedagogy</label>
              <select value={uPedagogy} onChange={(e) => setUPedagogy(e.target.value)} className="w-full h-9 px-3 rounded-xl glass-input">
                {PEDAGOGY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton type="button" variant="ghost" size="sm" onClick={() => setUnitOpen(false)}>Cancel</GlassButton>
            <GlassButton type="submit" variant="gold" size="sm" loading={saving}>Save Unit</GlassButton>
          </div>
        </form>
      </GlassModal>
      {/* Edit Material Modal */}
      <GlassModal
        open={Boolean(editingMat)}
        onClose={() => setEditingMat(null)}
        title="Edit Published Material"
        subtitle="Update title, category, or resource link."
      >
        {editingMat && (
          <form onSubmit={(e) => void handleSaveEditMaterial(e)} className="space-y-3 text-xs">
            <label className="block space-y-1">
              <span className="font-semibold theme-text-soft">Title *</span>
              <input
                value={editingMat.title}
                onChange={(e) => setEditingMat((p) => (p ? { ...p, title: e.target.value } : null))}
                className="w-full h-9 px-3 rounded-xl glass-input"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold theme-text-soft">Category</span>
              <select
                value={editingMat.category}
                onChange={(e) => setEditingMat((p) => (p ? { ...p, category: e.target.value as typeof p.category } : null))}
                className="w-full h-9 px-3 rounded-xl glass-input"
              >
                {(['Notes', 'Syllabus', 'Manual', 'PYQ', 'PPT', 'Link'] as const).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="font-semibold theme-text-soft">External URL</span>
              <input
                value={editingMat.externalUrl}
                onChange={(e) => setEditingMat((p) => (p ? { ...p, externalUrl: e.target.value } : null))}
                placeholder="https://drive.google.com/..."
                className="w-full h-9 px-3 rounded-xl glass-input"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <GlassButton type="button" variant="ghost" size="sm" onClick={() => setEditingMat(null)}>Cancel</GlassButton>
              <GlassButton type="submit" variant="gold" size="sm" loading={saving}>Save Changes</GlassButton>
            </div>
          </form>
        )}
      </GlassModal>

      {/* Delete Material Confirmation Modal */}
      <GlassModal
        open={Boolean(confirmDeleteMat)}
        onClose={() => setConfirmDeleteMat(null)}
        title="Confirm Delete Material"
        subtitle="This will remove the study material from both Faculty and Student vaults."
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setConfirmDeleteMat(null)}>Cancel</GlassButton>
            <GlassButton
              variant="danger"
              size="sm"
              loading={saving}
              onClick={() => confirmDeleteMat && void handleDeleteMaterial(confirmDeleteMat.id)}
            >
              Delete Material
            </GlassButton>
          </>
        }
      >
        <p className="text-xs theme-text-soft">
          Are you sure you want to delete <strong className="theme-text">{confirmDeleteMat?.title}</strong>?
        </p>
      </GlassModal>
    </div>
  );
}
