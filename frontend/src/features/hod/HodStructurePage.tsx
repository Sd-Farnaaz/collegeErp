import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarRange,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  EmptyState,
  GlassButton,
  GlassCard,
  GlassModal,
  KpiTile,
  SectionHeader,
  StatusPill,
} from '@/components/glass';
import { parseProblemDetails } from '@/services/apiClient';
import {
  endpoints,
  type BackendCohortDto,
  type BackendSessionDto,
  type BackendSubjectDto,
} from '@/services/endpoints';
import { useErpStore } from '@/store/useErpStore';
import { useToastStore } from '@/store/useToastStore';
import { cn } from '@/utils/cn';
import type { AcademicYear, NepCategory, Programme, SubjectType } from '@/types/erp';

type StructureTab = 'cohorts' | 'subjects' | 'sessions';

const NEP_CATEGORIES: NepCategory[] = [
  'Major',
  'Minor',
  'OE',
  'VSC',
  'SEC',
  'AEC',
  'IKS',
  'CC',
  'OJT',
  'FP',
];

const DEFAULT_BATCHES = ['P1', 'P2', 'P3'];

function yearFromSemester(sem: number): AcademicYear {
  if (sem <= 2) return 'FY';
  if (sem <= 4) return 'SY';
  return 'TY';
}

export function HodStructurePage() {
  const { db } = useErpStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [tab, setTab] = useState<StructureTab>('cohorts');
  const [loading, setLoading] = useState(() => endpoints.isApiMode());
  const [liveConnected, setLiveConnected] = useState(false);

  const [sessions, setSessions] = useState<BackendSessionDto[]>([]);
  const [cohorts, setCohorts] = useState<BackendCohortDto[]>([]);
  const [subjects, setSubjects] = useState<BackendSubjectDto[]>([]);

  // Filters
  const [progFilter, setProgFilter] = useState<'ALL' | Programme>('ALL');
  const [semFilter, setSemFilter] = useState<'ALL' | number>('ALL');
  const [nepFilter, setNepFilter] = useState<'ALL' | NepCategory>('ALL');
  const [search, setSearch] = useState('');

  // Cohort modal state
  const [cohortModalOpen, setCohortModalOpen] = useState(false);
  const [savingCohort, setSavingCohort] = useState(false);
  const [cohortProg, setCohortProg] = useState<Programme>('BCA');
  const [cohortSem, setCohortSem] = useState<number>(1);
  const [cohortBatches, setCohortBatches] = useState<string[]>(DEFAULT_BATCHES);
  const [cohortCap, setCohortCap] = useState<string>('60');
  const [cohortError, setCohortError] = useState('');

  // Subject modal state
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [savingSubject, setSavingSubject] = useState(false);
  const [subCode, setSubCode] = useState('');
  const [subName, setSubName] = useState('');
  const [subShort, setSubShort] = useState('');
  const [subProg, setSubProg] = useState<Programme>('BCA');
  const [subSem, setSubSem] = useState<number>(1);
  const [subCredits, setSubCredits] = useState<string>('4');
  const [subType, setSubType] = useState<SubjectType>('Both');
  const [subNep, setSubNep] = useState<NepCategory>('Major');
  const [subTheoryHrs, setSubTheoryHrs] = useState<string>('3');
  const [subLabHrs, setSubLabHrs] = useState<string>('2');
  const [subjectError, setSubjectError] = useState('');

  // Session modal state
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [savingSession, setSavingSession] = useState(false);
  const [sessLabel, setSessLabel] = useState('2026-27');
  const [sessTerm, setSessTerm] = useState<'Odd' | 'Even'>('Odd');
  const [sessStart, setSessStart] = useState('2026-07-01');
  const [sessEnd, setSessEnd] = useState('2026-12-15');
  const [sessionError, setSessionError] = useState('');

  // Delete subject confirmation
  const [deletingSubject, setDeletingSubject] = useState<BackendSubjectDto | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const loadStructure = useCallback(async () => {
    if (!endpoints.isApiMode()) {
      setSessions(
        db.sessions.map((s) => ({
          id: s.id,
          sessionLabel: s.label,
          term: s.term,
          startDate: s.startDate,
          endDate: s.endDate,
          isActive: s.isActive,
        })),
      );
      setSubjects(
        db.subjects.map((s) => ({
          id: s.id,
          code: s.code,
          name: s.name,
          shortName: s.shortName,
          programmeCode: s.programme,
          year: s.year,
          semester: s.semester,
          credits: s.credits,
          subjectType: s.type,
          nepCategory: s.nepCategory,
          theoryHrsPerWeek: s.theoryHoursPerWeek,
          practicalHrsPerWeek: s.practicalHoursPerWeek,
        })),
      );
      setLiveConnected(false);
      return;
    }

    setLoading(true);
    try {
      const [sessRes, cohRes, subRes] = await Promise.all([
        endpoints.structure.getSessions(),
        endpoints.structure.getCohorts(),
        endpoints.structure.getSubjects(),
      ]);
      setSessions(Array.isArray(sessRes.data) ? sessRes.data : []);
      setCohorts(Array.isArray(cohRes.data) ? cohRes.data : []);
      setSubjects(Array.isArray(subRes.data) ? subRes.data : []);
      setLiveConnected(true);
    } catch (err) {
      const problem = parseProblemDetails(err);
      setLiveConnected(false);
      pushToast({
        title: 'Could not load academic structure',
        description: problem.detail,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pushToast]);

  useEffect(() => {
    void loadStructure();
  }, [loadStructure]);

  const filteredCohorts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cohorts
      .filter((c) => {
        if (progFilter !== 'ALL' && c.programmeCode !== progFilter) return false;
        if (semFilter !== 'ALL' && c.semester !== semFilter) return false;
        if (!q) return true;
        return `${c.programmeCode} ${c.year} sem ${c.semester} ${(c.batches || []).join(' ')}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => a.programmeCode.localeCompare(b.programmeCode) || a.semester - b.semester);
  }, [cohorts, progFilter, semFilter, search]);

  const filteredSubjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjects
      .filter((s) => {
        if (progFilter !== 'ALL' && s.programmeCode !== progFilter) return false;
        if (semFilter !== 'ALL' && s.semester !== semFilter) return false;
        if (nepFilter !== 'ALL' && s.nepCategory !== nepFilter) return false;
        if (!q) return true;
        return `${s.code} ${s.name} ${s.shortName} ${s.nepCategory}`.toLowerCase().includes(q);
      })
      .sort((a, b) => a.programmeCode.localeCompare(b.programmeCode) || a.semester - b.semester || a.code.localeCompare(b.code));
  }, [subjects, progFilter, semFilter, nepFilter, search]);

  const filteredCredits = useMemo(
    () => filteredSubjects.reduce((sum, s) => sum + (s.credits || 0), 0),
    [filteredSubjects],
  );

  const activeCohortsCount = useMemo(
    () => cohorts.filter((c) => c.isActive).length,
    [cohorts],
  );

  const toggleBatchSelection = (batch: string) => {
    setCohortBatches((prev) =>
      prev.includes(batch) ? prev.filter((b) => b !== batch) : [...prev, batch].sort(),
    );
  };

  const handleCreateCohort = async () => {
    setCohortError('');
    const cap = Number(cohortCap);
    if (!Number.isInteger(cap) || cap < 1 || cap > 300) {
      setCohortError('Intake cap must be a whole number between 1 and 300.');
      return;
    }
    if (cohortBatches.length === 0) {
      setCohortError('Select at least one practical batch.');
      return;
    }

    const payload = {
      programmeCode: cohortProg,
      year: yearFromSemester(cohortSem),
      semester: cohortSem,
      division: 'A', // Kept silently for backend schema compatibility
      batches: cohortBatches,
      intakeCap: cap,
    };

    setSavingCohort(true);
    try {
      if (endpoints.isApiMode()) {
        const res = await endpoints.structure.createCohort(payload);
        setCohorts((prev) => [...prev, res.data]);
      } else {
        setCohorts((prev) => [...prev, { id: `coh-${Date.now()}`, ...payload, isActive: true }]);
      }
      setCohortModalOpen(false);
      setCohortCap('60');
      setCohortBatches(DEFAULT_BATCHES);
      pushToast({
        title: `Added ${payload.year} ${payload.programmeCode} · Semester ${payload.semester}`,
        variant: 'success',
      });
    } catch (err) {
      const problem = parseProblemDetails(err);
      setCohortError(problem.detail);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    } finally {
      setSavingCohort(false);
    }
  };

  const handleToggleCohort = async (row: BackendCohortDto) => {
    try {
      if (endpoints.isApiMode()) {
        await endpoints.structure.toggleCohortActive(row.id);
      }
      setCohorts((prev) =>
        prev.map((c) => (c.id === row.id ? { ...c, isActive: !c.isActive } : c)),
      );
      pushToast({
        title: `${row.year} ${row.programmeCode} Sem ${row.semester} marked ${row.isActive ? 'Inactive' : 'Active'}`,
        variant: 'info',
      });
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    }
  };

  const handleCreateSubject = async () => {
    setSubjectError('');
    const code = subCode.trim().toUpperCase();
    const name = subName.trim();
    const shortName = (subShort.trim() || name.split(' ').slice(0, 2).join(' ')).trim();
    const credits = Number(subCredits);
    const theoryHrs = Number(subTheoryHrs);
    const labHrs = Number(subLabHrs);

    if (code.length < 3) {
      setSubjectError('Enter a valid subject code (at least 3 characters).');
      return;
    }
    if (name.length < 3) {
      setSubjectError('Enter the full subject name.');
      return;
    }
    if (Number.isNaN(credits) || credits < 1 || credits > 12) {
      setSubjectError('Credits must be between 1 and 12.');
      return;
    }
    if (Number.isNaN(theoryHrs) || theoryHrs < 0 || Number.isNaN(labHrs) || labHrs < 0) {
      setSubjectError('Weekly hours cannot be negative.');
      return;
    }
    if (theoryHrs + labHrs === 0) {
      setSubjectError('Total weekly hours must be at least 1.');
      return;
    }

    const payload: Omit<BackendSubjectDto, 'id'> = {
      code,
      name,
      shortName,
      programmeCode: subProg,
      year: yearFromSemester(subSem),
      semester: subSem,
      credits,
      subjectType: subType,
      nepCategory: subNep,
      theoryHrsPerWeek: theoryHrs,
      practicalHrsPerWeek: labHrs,
    };

    setSavingSubject(true);
    try {
      if (endpoints.isApiMode()) {
        const res = await endpoints.structure.createSubject(payload);
        setSubjects((prev) => [...prev, res.data]);
      } else {
        setSubjects((prev) => [...prev, { id: `sub-${Date.now()}`, ...payload }]);
      }
      setSubjectModalOpen(false);
      setSubCode('');
      setSubName('');
      setSubShort('');
      setSubCredits('4');
      setSubTheoryHrs('3');
      setSubLabHrs('2');
      pushToast({ title: `Subject ${code} added to ${subProg} Sem ${subSem}`, variant: 'success' });
    } catch (err) {
      const problem = parseProblemDetails(err);
      setSubjectError(problem.detail);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    } finally {
      setSavingSubject(false);
    }
  };

  const handleConfirmDeleteSubject = async () => {
    if (!deletingSubject) return;
    setDeletingBusy(true);
    try {
      if (endpoints.isApiMode()) {
        await endpoints.structure.deleteSubject(deletingSubject.id);
      }
      setSubjects((prev) => prev.filter((s) => s.id !== deletingSubject.id));
      pushToast({ title: `Removed subject ${deletingSubject.code}`, variant: 'info' });
      setDeletingSubject(null);
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleCreateSession = async () => {
    setSessionError('');
    const label = sessLabel.trim();
    if (!/^\d{4}-\d{2}$/.test(label)) {
      setSessionError('Use format YYYY-YY (for example, 2026-27).');
      return;
    }
    if (!sessStart || !sessEnd || sessEnd <= sessStart) {
      setSessionError('End date must be after start date.');
      return;
    }

    setSavingSession(true);
    try {
      if (endpoints.isApiMode()) {
        const res = await endpoints.structure.createSession({
          sessionLabel: label,
          term: sessTerm,
          startDate: sessStart,
          endDate: sessEnd,
        });
        setSessions((prev) => [res.data, ...prev]);
      } else {
        setSessions((prev) => [
          {
            id: `sess-${Date.now()}`,
            sessionLabel: label,
            term: sessTerm,
            startDate: sessStart,
            endDate: sessEnd,
            isActive: false,
          },
          ...prev,
        ]);
      }
      setSessionModalOpen(false);
      pushToast({ title: `Created session ${label} (${sessTerm} term)`, variant: 'success' });
    } catch (err) {
      const problem = parseProblemDetails(err);
      setSessionError(problem.detail);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    } finally {
      setSavingSession(false);
    }
  };

  const primaryAction =
    tab === 'cohorts' ? (
      <GlassButton
        variant="primary"
        size="sm"
        icon={<Plus className="w-3.5 h-3.5" />}
        onClick={() => {
          setCohortError('');
          setCohortModalOpen(true);
        }}
      >
        Add Class Cohort
      </GlassButton>
    ) : tab === 'subjects' ? (
      <GlassButton
        variant="primary"
        size="sm"
        icon={<Plus className="w-3.5 h-3.5" />}
        onClick={() => {
          setSubjectError('');
          setSubjectModalOpen(true);
        }}
      >
        Add Subject
      </GlassButton>
    ) : (
      <GlassButton
        variant="primary"
        size="sm"
        icon={<Plus className="w-3.5 h-3.5" />}
        onClick={() => {
          setSessionError('');
          setSessionModalOpen(true);
        }}
      >
        New Session
      </GlassButton>
    );

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Department Master Setup"
        title="Academic Structure & NEP Matrix"
        subtitle="Manage BCA & BCS programmes, academic sessions, semesters I–VI, practical batches (P1–P3), intake caps, and NEP 2020 courses."
        actions={
          <>
            <StatusPill tone={liveConnected ? 'green' : 'gold'}>
              {liveConnected ? 'Connected' : endpoints.isApiMode() ? 'Offline / Retrying' : 'Preview Mode'}
            </StatusPill>
            <GlassButton
              variant="ghost"
              size="sm"
              loading={loading}
              icon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={() => void loadStructure()}
            >
              Refresh
            </GlassButton>
            {primaryAction}
          </>
        }
      />

      {/* KPI Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiTile
          value={sessions.length}
          label="Academic Sessions"
          hint={sessions.find((s) => s.isActive)?.sessionLabel ?? 'No active term'}
          icon={<CalendarRange className="w-4 h-4" />}
        />
        <KpiTile
          value={`${activeCohortsCount}/${cohorts.length}`}
          label="Active Cohorts"
          hint="BCA & BCS Sem I–VI"
          icon={<Layers className="w-4 h-4" />}
          variant="gold"
        />
        <KpiTile
          value={subjects.length}
          label="NEP Courses"
          hint="Across all semesters"
          icon={<BookOpen className="w-4 h-4" />}
        />
        <KpiTile
          value={filteredCredits}
          label="Filtered Credits"
          hint={`${filteredSubjects.length} matching subjects`}
          icon={<BookOpen className="w-4 h-4" />}
        />
      </div>

      {/* Tabs + Filters */}
      <GlassCard className="p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {(
              [
                { key: 'cohorts', label: 'Programmes & Batches', count: cohorts.length, icon: Layers },
                { key: 'subjects', label: 'NEP Course Matrix', count: subjects.length, icon: BookOpen },
                { key: 'sessions', label: 'Academic Sessions', count: sessions.length, icon: CalendarRange },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0',
                    active ? 'btn-burgundy border border-gold/45' : 'theme-chip theme-text-muted hover:theme-text',
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                  <span
                    className={cn(
                      'px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums',
                      active ? 'bg-gold/25 text-gold-soft' : 'bg-white/10 theme-text-muted',
                    )}
                  >
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>

          {tab !== 'sessions' && (
            <div className="relative w-full lg:w-64">
              <Search className="w-3.5 h-3.5 theme-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tab === 'cohorts' ? 'Filter year, sem or batch…' : 'Search code, title or NEP…'}
                className="w-full h-9 pl-9 pr-3 rounded-xl glass-input text-xs"
              />
            </div>
          )}
        </div>

        {tab !== 'sessions' && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t theme-border">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'BCA', 'BCS'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProgFilter(p)}
                  className={cn(
                    'px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition',
                    progFilter === p ? 'btn-gold' : 'theme-chip theme-text-muted hover:theme-text',
                  )}
                >
                  {p === 'ALL' ? 'All Programmes' : p}
                </button>
              ))}
              <span className="w-px h-4 bg-gold/20 mx-1 hidden sm:inline-block" />
              {(['ALL', 1, 2, 3, 4, 5, 6] as const).map((sem) => (
                <button
                  key={String(sem)}
                  type="button"
                  onClick={() => setSemFilter(sem)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition',
                    semFilter === sem ? 'btn-burgundy' : 'theme-chip theme-text-muted hover:theme-text',
                  )}
                >
                  {sem === 'ALL' ? 'All Sem' : `Sem ${sem}`}
                </button>
              ))}
            </div>

            {tab === 'subjects' && (
              <div className="flex flex-wrap items-center gap-1">
                {(['ALL', ...NEP_CATEGORIES] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setNepFilter(cat)}
                    className={cn(
                      'px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer transition',
                      nepFilter === cat ? 'bg-gold/25 text-gold-bright border border-gold/45' : 'theme-chip theme-text-muted hover:theme-text',
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </GlassCard>

      {/* Main Content */}
      {loading && cohorts.length === 0 && subjects.length === 0 ? (
        <GlassCard className="p-10 text-center text-xs theme-text-muted">
          <span className="inline-block w-5 h-5 rounded-full border-2 border-gold border-t-transparent animate-spin mb-2" />
          <div>Loading academic structure…</div>
        </GlassCard>
      ) : tab === 'cohorts' ? (
        filteredCohorts.length === 0 ? (
          <EmptyState
            icon={<Layers className="w-5 h-5" />}
            title="No class cohorts found"
            description="No BCA or BCS cohorts match the current filters. Add a cohort to get started."
            action={
              <GlassButton variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setCohortModalOpen(true)}>
                Add Class Cohort
              </GlassButton>
            }
          />
        ) : (
          <GlassCard padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[620px]">
                <thead className="theme-table-head text-[11px] uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Programme</th>
                    <th className="px-4 py-3">Year</th>
                    <th className="px-4 py-3">Semester</th>
                    <th className="px-4 py-3">Practical Batches</th>
                    <th className="px-4 py-3">Intake Cap</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y theme-border">
                  {filteredCohorts.map((c) => (
                    <tr key={c.id} className="theme-table-row transition">
                      <td className="px-4 py-3">
                        <StatusPill tone="gold">{c.programmeCode}</StatusPill>
                      </td>
                      <td className="px-4 py-3 font-semibold theme-text">{c.year}</td>
                      <td className="px-4 py-3 theme-text-soft">Semester {c.semester}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {(c.batches?.length ? c.batches : DEFAULT_BATCHES).map((b) => (
                            <StatusPill key={b} tone="neutral">
                              {b}
                            </StatusPill>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold theme-gold tabular-nums">
                        {c.intakeCap} seats
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => void handleToggleCohort(c)}
                          title="Click to toggle active status"
                          className="cursor-pointer"
                        >
                          <StatusPill tone={c.isActive ? 'green' : 'red'}>
                            {c.isActive ? 'Active' : 'Inactive'}
                          </StatusPill>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        )
      ) : tab === 'subjects' ? (
        filteredSubjects.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-5 h-5" />}
            title="No subjects match your filters"
            description="Adjust the programme, semester, or NEP category filter — or add a new subject."
            action={
              <GlassButton variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setSubjectModalOpen(true)}>
                Add Subject
              </GlassButton>
            }
          />
        ) : (
          <GlassCard padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[740px]">
                <thead className="theme-table-head text-[11px] uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Subject Title</th>
                    <th className="px-4 py-3">Programme / Sem</th>
                    <th className="px-4 py-3">NEP Category</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Credits</th>
                    <th className="px-4 py-3">Hrs / Wk</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y theme-border">
                  {filteredSubjects.map((s) => (
                    <tr key={s.id} className="theme-table-row transition">
                      <td className="px-4 py-3 font-mono font-semibold theme-gold whitespace-nowrap">{s.code}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold theme-text">{s.name}</div>
                        <div className="text-[10.5px] theme-text-muted">{s.shortName}</div>
                      </td>
                      <td className="px-4 py-3 theme-text-soft whitespace-nowrap">
                        {s.programmeCode} · {s.year} Sem {s.semester}
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill tone="gold">{s.nepCategory}</StatusPill>
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill tone="neutral">{s.subjectType}</StatusPill>
                      </td>
                      <td className="px-4 py-3 font-semibold theme-text tabular-nums">{s.credits} Cr</td>
                      <td className="px-4 py-3 theme-text-muted tabular-nums whitespace-nowrap">
                        {s.theoryHrsPerWeek}T + {s.practicalHrsPerWeek}P
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setDeletingSubject(s)}
                          aria-label={`Remove ${s.code}`}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg theme-chip theme-text-muted hover:text-[#FCA5A5] hover:border-status-red/50 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        )
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={<CalendarRange className="w-5 h-5" />}
          title="No academic sessions yet"
          description="Create an Odd or Even semester session to organize cohorts, timetables, and attendance."
          action={
            <GlassButton variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setSessionModalOpen(true)}>
              New Session
            </GlassButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sessions.map((sess) => (
            <GlassCard key={sess.id} variant={sess.isActive ? 'gold' : 'default'} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-base font-bold theme-text">{sess.sessionLabel}</div>
                <StatusPill tone={sess.isActive ? 'green' : 'neutral'}>
                  {sess.isActive ? 'Active Term' : 'Archived / Planned'}
                </StatusPill>
              </div>
              <div className="flex items-center gap-2">
                <StatusPill tone="gold">{sess.term} Semester</StatusPill>
              </div>
              <div className="pt-2 border-t theme-border text-xs theme-text-muted space-y-1">
                <div>
                  Start: <strong className="theme-text">{sess.startDate}</strong>
                </div>
                <div>
                  End: <strong className="theme-text">{sess.endDate}</strong>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Add Cohort Modal */}
      <GlassModal
        open={cohortModalOpen}
        onClose={() => setCohortModalOpen(false)}
        title="Add Class Cohort"
        subtitle="Configure programme, semester, practical batches, and seat intake cap."
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setCohortModalOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton variant="primary" size="sm" loading={savingCohort} onClick={() => void handleCreateCohort()}>
              Save Cohort
            </GlassButton>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          {cohortError && (
            <div role="alert" className="rounded-xl border border-status-red/50 bg-status-red/15 px-3 py-2 text-[#FCA5A5]">
              {cohortError}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Programme</span>
              <select
                value={cohortProg}
                onChange={(e) => setCohortProg(e.target.value as Programme)}
                className="w-full h-10 px-3 rounded-xl glass-input"
              >
                <option value="BCA">BCA</option>
                <option value="BCS">BCS</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Semester (Year auto-set)</span>
              <select
                value={cohortSem}
                onChange={(e) => setCohortSem(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl glass-input"
              >
                {[1, 2, 3, 4, 5, 6].map((s) => (
                  <option key={s} value={s}>
                    Semester {s} ({yearFromSemester(s)})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Intake Cap (Seats)</span>
            <input
              type="number"
              min={1}
              max={300}
              value={cohortCap}
              onChange={(e) => setCohortCap(e.target.value)}
              className="w-full h-10 px-3 rounded-xl glass-input tabular-nums"
            />
          </label>

          <div className="space-y-1.5">
            <span className="font-semibold theme-text-soft block">Practical Batches</span>
            <div className="flex flex-wrap gap-2">
              {DEFAULT_BATCHES.map((b) => {
                const selected = cohortBatches.includes(b);
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => toggleBatchSelection(b)}
                    className={cn(
                      'px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition',
                      selected ? 'btn-gold' : 'theme-chip theme-text-muted',
                    )}
                  >
                    Batch {b}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </GlassModal>

      {/* Add Subject Modal */}
      <GlassModal
        open={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
        title="Add NEP 2020 Subject"
        subtitle="Add a theory, practical, or combined course to the department matrix."
        size="lg"
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setSubjectModalOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton variant="primary" size="sm" loading={savingSubject} onClick={() => void handleCreateSubject()}>
              Add Subject
            </GlassButton>
          </>
        }
      >
        <div className="space-y-3.5 text-xs">
          {subjectError && (
            <div role="alert" className="rounded-xl border border-status-red/50 bg-status-red/15 px-3 py-2 text-[#FCA5A5]">
              {subjectError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Subject Code *</span>
              <input
                value={subCode}
                onChange={(e) => setSubCode(e.target.value)}
                placeholder="e.g., BCA501"
                className="w-full h-10 px-3 rounded-xl glass-input uppercase"
              />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Short Name</span>
              <input
                value={subShort}
                onChange={(e) => setSubShort(e.target.value)}
                placeholder="e.g., DSA"
                className="w-full h-10 px-3 rounded-xl glass-input"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Full Subject Name *</span>
            <input
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              placeholder="e.g., Data Structures and Algorithms"
              className="w-full h-10 px-3 rounded-xl glass-input"
            />
          </label>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Programme</span>
              <select value={subProg} onChange={(e) => setSubProg(e.target.value as Programme)} className="w-full h-10 px-3 rounded-xl glass-input">
                <option value="BCA">BCA</option>
                <option value="BCS">BCS</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Semester</span>
              <select value={subSem} onChange={(e) => setSubSem(Number(e.target.value))} className="w-full h-10 px-3 rounded-xl glass-input">
                {[1, 2, 3, 4, 5, 6].map((s) => (
                  <option key={s} value={s}>Sem {s}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">NEP Category</span>
              <select value={subNep} onChange={(e) => setSubNep(e.target.value as NepCategory)} className="w-full h-10 px-3 rounded-xl glass-input">
                {NEP_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Type</span>
              <select value={subType} onChange={(e) => setSubType(e.target.value as SubjectType)} className="w-full h-10 px-3 rounded-xl glass-input">
                <option value="Theory">Theory</option>
                <option value="Practical">Practical</option>
                <option value="Both">Both</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Credits</span>
              <input type="number" min={1} max={12} value={subCredits} onChange={(e) => setSubCredits(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input tabular-nums" />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Theory Hrs/Wk</span>
              <input type="number" min={0} max={10} value={subTheoryHrs} onChange={(e) => setSubTheoryHrs(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input tabular-nums" />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Practical Hrs/Wk</span>
              <input type="number" min={0} max={10} value={subLabHrs} onChange={(e) => setSubLabHrs(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input tabular-nums" />
            </label>
          </div>
        </div>
      </GlassModal>

      {/* New Session Modal */}
      <GlassModal
        open={sessionModalOpen}
        onClose={() => setSessionModalOpen(false)}
        title="Create Academic Session"
        subtitle="Define a new Odd or Even academic term."
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setSessionModalOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton variant="primary" size="sm" loading={savingSession} onClick={() => void handleCreateSession()}>
              Create Session
            </GlassButton>
          </>
        }
      >
        <div className="space-y-3.5 text-xs">
          {sessionError && (
            <div role="alert" className="rounded-xl border border-status-red/50 bg-status-red/15 px-3 py-2 text-[#FCA5A5]">
              {sessionError}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Session Label *</span>
              <input
                value={sessLabel}
                onChange={(e) => setSessLabel(e.target.value)}
                placeholder="2026-27"
                className="w-full h-10 px-3 rounded-xl glass-input"
              />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Term</span>
              <select
                value={sessTerm}
                onChange={(e) => setSessTerm(e.target.value as 'Odd' | 'Even')}
                className="w-full h-10 px-3 rounded-xl glass-input"
              >
                <option value="Odd">Odd Semester</option>
                <option value="Even">Even Semester</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Start Date</span>
              <input type="date" value={sessStart} onChange={(e) => setSessStart(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input" />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">End Date</span>
              <input type="date" value={sessEnd} onChange={(e) => setSessEnd(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input" />
            </label>
          </div>
        </div>
      </GlassModal>

      {/* Delete Subject Confirmation Modal */}
      <GlassModal
        open={Boolean(deletingSubject)}
        onClose={() => setDeletingSubject(null)}
        title="Remove Subject?"
        subtitle={deletingSubject ? `${deletingSubject.code} · ${deletingSubject.name}` : undefined}
        size="sm"
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setDeletingSubject(null)}>
              Cancel
            </GlassButton>
            <GlassButton variant="danger" size="sm" loading={deletingBusy} onClick={() => void handleConfirmDeleteSubject()}>
              Remove Subject
            </GlassButton>
          </>
        }
      >
        <p className="text-xs theme-text-soft leading-relaxed">
          This removes <strong>{deletingSubject?.code}</strong> from the department NEP course matrix. Subjects already linked to active timetables may be blocked by the server.
        </p>
      </GlassModal>
    </div>
  );
}
