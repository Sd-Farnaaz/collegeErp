import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  Github,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { parseProblemDetails } from '@/services/apiClient';
import {
  endpoints,
  type BackendAssignmentDto,
  type BackendCohortDto,
  type BackendSubjectDto,
} from '@/services/endpoints';
import {
  usePhase3Store,
  type AssignmentItem,
  type AssignmentKind,
  type RubricCriterion,
  type SubmissionAttempt,
} from '@/store/usePhase3Store';
import { useToastStore } from '@/store/useToastStore';
import { downloadCsvFile } from '@/services/csvHelpers';
import { GlassButton, GlassCard, GlassModal, KpiTile, StatusPill } from '@/components/glass';
import { cn } from '@/utils/cn';

/**
 * SF-08 — Assignments & Rubric Grading Workbench
 * Dynamic rubric builder (enforces Sum(rubric) === maxMarks), side-by-side preview,
 * live late-penalty math, automatic duplicate GitHub URL detection & resubmission requests!
 */
export function StaffAssignmentsPage() {
  const { assignments: storeAssignments, submissions: storeSubmissions, createAssignment, evaluateSubmission } = usePhase3Store();
  const pushToast = useToastStore((s) => s.pushToast);

  const [apiAssignments, setApiAssignments] = useState<AssignmentItem[]>([]);
  const [apiSubmissions, setApiSubmissions] = useState<SubmissionAttempt[]>([]);
  const [apiSubjects, setApiSubjects] = useState<BackendSubjectDto[]>([]);
  const [apiCohorts, setApiCohorts] = useState<BackendCohortDto[]>([]);
  const [saving, setSaving] = useState(false);

  const assignments = endpoints.isApiMode() ? apiAssignments : storeAssignments;
  const submissions = endpoints.isApiMode() ? apiSubmissions : storeSubmissions;

  const [selectedAsgId, setSelectedAsgId] = useState(assignments[0]?.id || '');
  const [selectedSubId, setSelectedSubId] = useState<string>('');

  // Grading inline scores
  const [scores, setScores] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState('');

  // Create Assignment Modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [subjectCode, setSubjectCode] = useState('BCA-301');
  const [cohortId, setCohortId] = useState('');
  const [targetCohort, setTargetCohort] = useState('BCA 3rd Year');
  const [attachmentName, setAttachmentName] = useState('');
  const [kind, setKind] = useState<AssignmentKind>('Practical');
  const [maxMarks, setMaxMarks] = useState(20);
  const [dueDate, setDueDate] = useState('2026-12-30');
  const [latePenaltyPct, setLatePenaltyPct] = useState(10);
  const [instructions, setInstructions] = useState('');
  const [rubric, setRubric] = useState<RubricCriterion[]>([
    { id: 'nc-1', label: 'Logic & Correctness', maxMarks: 10 },
    { id: 'nc-2', label: 'Code Style & Docs', maxMarks: 10 },
  ]);

  const mapBackendAssignment = useCallback((a: BackendAssignmentDto & { cohortLabel?: string }): AssignmentItem => {
    let parsedRubric: RubricCriterion[] = [];
    try {
      const raw = (a as unknown as { rubricJson?: string }).rubricJson ?? a.rubric;
      if (typeof raw === 'string' && raw.trim()) parsedRubric = JSON.parse(raw) as RubricCriterion[];
    } catch {
      parsedRubric = [];
    }
    return {
      id: a.id,
      subjectCode: a.subjectCode || 'SUB',
      subjectName: a.subjectName || 'Department Subject',
      cohort: a.cohortLabel || 'Target Cohort',
      type: a.type === 'LabJournal' ? 'Lab Journal' : a.type,
      title: a.title,
      instructions: a.instructions || '',
      maxMarks: Number(a.maxMarks) || 20,
      dueDate: a.dueAt ? String(a.dueAt).slice(0, 10) : new Date().toISOString().slice(0, 10),
      allowLate: Boolean(a.allowLate),
      latePenaltyPct: Number(a.latePenaltyPct) || 0,
      allowResubmission: Boolean(a.allowResubmission),
      rubric: parsedRubric.length > 0 ? parsedRubric : [{ id: 'r-1', label: 'Overall Score', maxMarks: Number(a.maxMarks) || 20 }],
      createdAt: a.createdAt ? String(a.createdAt).slice(0, 10) : new Date().toISOString().slice(0, 10),
    };
  }, []);

  const loadAssignments = useCallback(async () => {
    if (!endpoints.isApiMode()) return;
    try {
      const [asgRes, subRes, cohRes] = await Promise.all([
        endpoints.assignments.list(),
        endpoints.structure.getSubjects().catch(() => ({ data: [] as BackendSubjectDto[] })),
        endpoints.structure.getCohorts().catch(() => ({ data: [] as BackendCohortDto[] })),
      ]);
      const list = (Array.isArray(asgRes.data) ? asgRes.data : []).map(mapBackendAssignment);
      setApiAssignments(list);
      setSelectedAsgId((prev) => (prev && list.some((a) => a.id === prev) ? prev : list[0]?.id || ''));

      const subs = Array.isArray(subRes.data) ? subRes.data : [];
      setApiSubjects(subs);
      if (subs.length > 0) {
        setSubjectId((p) => p || subs[0].id);
      }

      const cohs = Array.isArray(cohRes.data) ? cohRes.data : [];
      setApiCohorts(cohs);
      if (cohs.length > 0) {
        setCohortId((p) => p || cohs[0].id);
      }
    } catch (err) {
      const p = parseProblemDetails(err);
      pushToast({ title: 'Could not load assignments', description: p.detail, variant: 'error' });
    }
  }, [mapBackendAssignment, pushToast]);

  useEffect(() => {
    void loadAssignments();
  }, [loadAssignments]);

  const activeAsg = assignments.find((a) => a.id === selectedAsgId) || assignments[0];

  const loadSubmissions = useCallback(async (assignmentId: string) => {
    if (!endpoints.isApiMode() || !assignmentId) return;
    try {
      const res = await endpoints.assignments.listSubmissions(assignmentId);
      const raw = Array.isArray(res.data) ? res.data : [];
      setApiSubmissions(
        raw.map((s: Record<string, unknown>) => {
          let parsedScores: Record<string, number> | undefined;
          try {
            if (typeof s.rubricScoresJson === 'string' && s.rubricScoresJson) {
              parsedScores = JSON.parse(s.rubricScoresJson) as Record<string, number>;
            }
          } catch {
            parsedScores = undefined;
          }
          const st = String(s.status ?? 'Submitted');
          return {
            id: String(s.id ?? ''),
            assignmentId: String(s.assignmentId ?? assignmentId),
            studentId: String(s.studentId ?? ''),
            studentName: String(s.studentName ?? 'Student'),
            rollNo: String(s.collegePrn ?? ''),
            attemptNo: Number(s.attemptNo ?? 1),
            isLatest: Boolean(s.isLatest ?? true),
            fileName: s.fileKey ? String(s.fileKey) : undefined,
            githubUrl: s.githubUrl ? String(s.githubUrl) : undefined,
            studentNote: s.studentNote ? String(s.studentNote) : undefined,
            submittedAt: s.submittedAt ? new Date(String(s.submittedAt)).toLocaleString('en-IN') : 'Recent',
            isLate: Boolean(s.isLate),
            rawMarks: s.rawMarks !== null && s.rawMarks !== undefined ? Number(s.rawMarks) : undefined,
            finalMarks: s.finalMarks !== null && s.finalMarks !== undefined ? Number(s.finalMarks) : undefined,
            rubricScores: parsedScores,
            feedback: s.feedback ? String(s.feedback) : undefined,
            status: st === 'ResubmissionRequired' ? 'Resubmission Req' : (st as SubmissionAttempt['status']),
          };
        }),
      );
    } catch {
      setApiSubmissions([]);
    }
  }, []);

  useEffect(() => {
    if (activeAsg?.id) {
      void loadSubmissions(activeAsg.id);
    }
  }, [activeAsg?.id, loadSubmissions]);

  const asgSubmissions = useMemo(
    () => submissions.filter((s) => s.assignmentId === activeAsg?.id && s.isLatest),
    [submissions, activeAsg?.id],
  );

  // Automatic Duplicate GitHub URL detector across different students!
  const duplicateUrls = useMemo(() => {
    const byUrl = new Map<string, Set<string>>();
    for (const s of asgSubmissions) {
      if (!s.githubUrl) continue;
      const norm = s.githubUrl.trim().toLowerCase().replace(/\/+$/, '');
      const set = byUrl.get(norm) || new Set<string>();
      set.add(s.studentId);
      byUrl.set(norm, set);
    }
    const dupes = new Set<string>();
    for (const [url, ids] of byUrl.entries()) {
      if (ids.size > 1) dupes.add(url);
    }
    return dupes;
  }, [asgSubmissions]);

  const isDupeSub = (s: SubmissionAttempt) =>
    Boolean(s.githubUrl && duplicateUrls.has(s.githubUrl.trim().toLowerCase().replace(/\/+$/, '')));

  const activeSub =
    asgSubmissions.find((s) => s.id === selectedSubId) || asgSubmissions[0] || null;

  const openSubForGrading = (s: SubmissionAttempt) => {
    setSelectedSubId(s.id);
    setScores(s.rubricScores || {});
    setFeedback(s.feedback || '');
  };

  const rubricSum = rubric.reduce((a, b) => a + (Number(b.maxMarks) || 0), 0);
  const rubricValid = rubricSum === maxMarks && rubric.length > 0 && rubric.every((r) => r.label.trim());

  const currentRaw = Object.values(scores).reduce((a, b) => a + (Number(b) || 0), 0);
  const activePenalty = activeSub?.isLate && activeAsg?.allowLate ? activeAsg.latePenaltyPct : 0;
  const projectedFinal = Math.round(currentRaw * (1 - activePenalty / 100) * 10) / 10;

  const handleEvaluate = async (requestResubmission: boolean) => {
    if (!activeSub) return;
    if (requestResubmission && feedback.trim().length < 6) {
      pushToast({
        title: 'Feedback Required for Resubmission',
        description: 'Tell the student exactly what needs fixing.',
        variant: 'warning',
      });
      return;
    }
    if (endpoints.isApiMode()) {
      setSaving(true);
      try {
        await endpoints.assignments.evaluate(activeSub.id, {
          rawMarks: currentRaw,
          rubricScores: scores,
          feedback: feedback.trim(),
          requestResubmission,
        });
        if (activeAsg?.id) await loadSubmissions(activeAsg.id);
      } catch (err) {
        const p = parseProblemDetails(err);
        pushToast({ title: 'Evaluation Failed', description: p.detail, variant: 'error' });
        setSaving(false);
        return;
      } finally {
        setSaving(false);
      }
    } else {
      evaluateSubmission({
        submissionId: activeSub.id,
        rubricScores: scores,
        feedback: feedback.trim(),
        requestResubmission,
      });
    }
    pushToast({
      title: requestResubmission ? 'Resubmission Requested' : 'Evaluation Published!',
      description: requestResubmission
        ? `${activeSub.studentName} will submit v${activeSub.attemptNo + 1} (v${activeSub.attemptNo} preserved).`
        : `${activeSub.studentName} scored ${projectedFinal} / ${activeAsg?.maxMarks}.`,
      variant: requestResubmission ? 'warning' : 'success',
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4) {
      pushToast({ title: 'Title too short', variant: 'warning' });
      return;
    }
    if (!rubricValid) {
      pushToast({
        title: 'Rubric Sum Mismatch',
        description: `Sum of rubric criteria (${rubricSum}) must equal Max Marks (${maxMarks}).`,
        variant: 'error',
      });
      return;
    }
    if (endpoints.isApiMode()) {
      if (!subjectId || !cohortId) {
        pushToast({ title: 'Select Subject and Target Class', variant: 'warning' });
        return;
      }
      setSaving(true);
      try {
        const res = await endpoints.assignments.create({
          subjectId,
          cohortId,
          batch: null,
          type: kind === 'Lab Journal' ? 'LabJournal' : kind,
          title: title.trim(),
          instructions:
            (instructions.trim() || 'Submit PDF/Photo/ZIP report or GitHub URL before due date.') +
            (attachmentName ? ` [Attachment: ${attachmentName}]` : ''),
          attachmentUrl: null,
          maxMarks,
          dueAt: new Date(`${dueDate}T23:59:00`).toISOString(),
          rubric: rubric.map((r) => ({ id: r.id, label: r.label.trim(), maxMarks: Number(r.maxMarks) || 0 })),
          allowLate: latePenaltyPct > 0,
          latePenaltyPct,
          allowResubmission: true,
          maxAttempts: 3,
          status: 'Published',
        });
        await loadAssignments();
        if (res.data?.id) setSelectedAsgId(res.data.id);
        setCreateOpen(false);
        setTitle('');
        setInstructions('');
        pushToast({ title: 'Assignment Published', description: `${title.trim()} is now live for students in Tasks & Journals.`, variant: 'success' });
      } catch (err) {
        const p = parseProblemDetails(err);
        pushToast({ title: 'Could not publish assignment', description: p.detail, variant: 'error' });
      } finally {
        setSaving(false);
      }
      return;
    }
    const created = createAssignment({
      subjectCode,
      subjectName:
        subjectCode === 'BCA-301'
          ? 'Data Structures & Algorithms'
          : subjectCode === 'BCA-302'
            ? 'Java Programming'
            : 'Full Stack Web Development',
      cohort: targetCohort,
      type: kind,
      title: title.trim(),
      instructions:
        (instructions.trim() || 'Submit PDF/Photo/ZIP report or GitHub URL before due date.') +
        (attachmentName ? ` [Attachment: ${attachmentName}]` : ''),
      maxMarks,
      dueDate,
      allowLate: latePenaltyPct > 0,
      latePenaltyPct,
      allowResubmission: true,
      rubric,
    });
    setSelectedAsgId(created.id);
    setCreateOpen(false);
    setTitle('');
    setInstructions('');
    pushToast({ title: 'Assignment Published', description: `${created.title} is now live for students.`, variant: 'success' });
  };

  const handleExportMarks = () => {
    if (!activeAsg) return;
    downloadCsvFile(
      `${activeAsg.subjectCode}_marks.csv`,
      ['RollNo', 'Student', 'Attempt', 'IsLate', 'RawMarks', 'FinalMarks', 'MaxMarks', 'DuplicateURL', 'Status'],
      asgSubmissions.map((s) => [
        s.rollNo,
        s.studentName,
        `v${s.attemptNo}`,
        s.isLate ? 'Yes' : 'No',
        s.rawMarks ?? '',
        s.finalMarks ?? '',
        activeAsg.maxMarks,
        isDupeSub(s) ? 'FLAGGED' : 'Clean',
        s.status,
      ]),
    );
    pushToast({ title: 'Marks Ledger Exported (CSV)', variant: 'success' });
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-6 py-5">
        <img src="/images/faculty-lab.jpg" alt="Faculty Lab" className="absolute inset-0 w-full h-full object-cover opacity-24" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] theme-gold mb-1">
              Dynamic Rubric Workbench
            </div>
            <h1 className="text-2xl font-bold theme-text">Assignments &amp; Rubric Grading</h1>
            <p className="text-xs theme-text-muted mt-0.5">
              Enforces Sum(rubric) == maxMarks, flags duplicate GitHub URLs, computes late penalties &amp; handles resubmissions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <GlassButton variant="gold" size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={handleExportMarks}>
              Export Marks CSV
            </GlassButton>
            <GlassButton variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setCreateOpen(true)}>
              New Assignment
            </GlassButton>
          </div>
        </div>
      </div>

      {/* How to use Tasks & Journals Guide */}
      <GlassCard padding="sm" className="grid sm:grid-cols-3 gap-3 text-xs">
        <div>
          <span className="font-bold theme-gold">1. Create Task / Journal</span>
          <p className="theme-text-muted text-[11px]">Click <strong>New Assignment</strong>, pick the exact target class, set due date &amp; rubric rows matching Max Marks.</p>
        </div>
        <div>
          <span className="font-bold theme-gold">2. Review Queue &amp; Integrity</span>
          <p className="theme-text-muted text-[11px]">Select a student submission on the left; duplicate GitHub URLs and late submissions are auto-flagged.</p>
        </div>
        <div>
          <span className="font-bold theme-gold">3. Grade with Rubrics</span>
          <p className="theme-text-muted text-[11px]">Enter marks per criterion, write feedback &amp; click <strong>Publish Evaluation</strong> (or Request Resubmission).</p>
        </div>
      </GlassCard>

      {/* KPI Strip */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile value={assignments.length} label="Active Assignments" hint="BCA & BCS Odd Term" icon={<CheckCircle2 className="w-4 h-4" />} />
        <KpiTile value={asgSubmissions.length} label="Latest Submissions" hint={activeAsg?.subjectCode || ''} icon={<CheckCircle2 className="w-4 h-4" />} />
        <KpiTile
          value={duplicateUrls.size}
          label="Duplicate GitHub URLs"
          hint={duplicateUrls.size > 0 ? 'Integrity review required' : 'All repositories unique'}
          icon={<AlertTriangle className="w-4 h-4" />}
          variant={duplicateUrls.size > 0 ? 'warn' : 'default'}
        />
        <KpiTile
          value={asgSubmissions.filter((s) => s.status === 'Evaluated').length}
          label="Evaluated"
          hint={`${asgSubmissions.filter((s) => s.status === 'Submitted').length} pending review`}
          variant="gold"
          icon={<CheckCircle2 className="w-4 h-4" />}
        />
      </div>

      {/* Assignment Picker Strip */}
      <div className="flex flex-wrap gap-2">
        {assignments.map((a) => (
          <button
            key={a.id}
            onClick={() => { setSelectedAsgId(a.id); setSelectedSubId(''); }}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer',
              activeAsg?.id === a.id
                ? 'btn-burgundy'
                : 'glass-surface theme-text-muted hover:theme-text',
            )}
          >
            {a.subjectCode} · {a.title.length > 28 ? `${a.title.slice(0, 28)}…` : a.title}
          </button>
        ))}
      </div>

      {/* Side-by-Side Submissions Queue + Rubric Grading Panel */}
      <div className="grid lg:grid-cols-12 gap-4 items-start">
        <GlassCard padding="none" className="lg:col-span-5 overflow-hidden">
          <div className="px-4 py-3 border-b theme-border flex items-center justify-between theme-table-head">
            <h2 className="text-xs font-bold uppercase tracking-wider">Submission Queue</h2>
            <StatusPill tone="gold">{asgSubmissions.length} student(s)</StatusPill>
          </div>
          {asgSubmissions.length === 0 ? (
            <div className="p-8 text-center text-xs theme-text-muted">No submissions received yet.</div>
          ) : (
            <div className="divide-y theme-border">
              {asgSubmissions.map((s) => {
                const dupe = isDupeSub(s);
                const selected = activeSub?.id === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => openSubForGrading(s)}
                    className={cn(
                      'w-full text-left p-4 transition cursor-pointer',
                      selected ? 'bg-burgundy/25 border-l-2 border-l-[#C7A56A]' : 'hover:bg-white/4',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold theme-text">
                        {s.rollNo} · {s.studentName}
                      </span>
                      <StatusPill
                        tone={
                          s.status === 'Evaluated'
                            ? 'green'
                            : s.status === 'Resubmission Req'
                              ? 'amber'
                              : 'neutral'
                        }
                      >
                        {s.status}
                      </StatusPill>
                    </div>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap text-[10.5px]">
                      <span className="theme-text-muted">Attempt v{s.attemptNo}</span>
                      {s.isLate && <StatusPill tone="amber">Late</StatusPill>}
                      {dupe && (
                        <StatusPill tone="red">
                          <AlertTriangle className="w-3 h-3" /> Dupe GitHub URL
                        </StatusPill>
                      )}
                      {s.finalMarks !== undefined && (
                        <span className="font-mono font-bold text-[#9EE8C6] ml-auto">
                          {s.finalMarks}/{activeAsg?.maxMarks}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </GlassCard>

        {/* Inline Rubric Evaluator */}
        <GlassCard className="lg:col-span-7 space-y-4">
          {!activeSub || !activeAsg ? (
            <div className="py-12 text-center text-xs theme-text-muted">
              Select a submission from the left queue to inspect and grade with rubrics.
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b theme-border">
                <div>
                  <h2 className="text-base font-bold theme-text">
                    {activeSub.studentName} (Roll {activeSub.rollNo})
                  </h2>
                  <p className="text-[11px] theme-text-muted">
                    Attempt v{activeSub.attemptNo} · Submitted {new Date(activeSub.submittedAt).toLocaleString()}
                  </p>
                </div>
                {isDupeSub(activeSub) && (
                  <StatusPill tone="red">
                    <AlertTriangle className="w-3 h-3" /> Shared GitHub URL Flagged!
                  </StatusPill>
                )}
              </div>

              {/* Preview Strip */}
              <div className="rounded-xl theme-sub border theme-border p-3.5 text-xs space-y-1.5">
                {activeSub.fileName && (
                  <div><strong>Attachment:</strong> {activeSub.fileName} ({activeSub.fileSizeKb} KB)</div>
                )}
                {activeSub.githubUrl && (
                  <a
                    href={activeSub.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 theme-gold hover:underline break-all"
                  >
                    <Github className="w-3.5 h-3.5 shrink-0" /> {activeSub.githubUrl} <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                )}
                {activeSub.studentNote && (
                  <div className="text-[11px] theme-text-muted italic">“{activeSub.studentNote}”</div>
                )}
              </div>

              {/* Dynamic Rubric Scoring */}
              <div className="space-y-3">
                <div className="text-xs font-semibold theme-text">Rubric Criteria Scoring</div>
                {activeAsg.rubric.map((cr) => (
                  <div key={cr.id} className="flex items-center justify-between gap-4 text-xs">
                    <span className="theme-text-soft">{cr.label}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="number"
                        min={0}
                        max={cr.maxMarks}
                        value={scores[cr.id] ?? 0}
                        onChange={(e) => {
                          const val = Math.max(0, Math.min(cr.maxMarks, Number(e.target.value) || 0));
                          setScores((prev) => ({ ...prev, [cr.id]: val }));
                        }}
                        className="w-20 h-9 px-2.5 rounded-lg glass-input text-right font-mono font-bold"
                      />
                      <span className="text-xs theme-text-muted w-10">/ {cr.maxMarks}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Live Score Summary */}
              <div className="rounded-xl glass-kpi-gold p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="theme-text-muted">Raw Total:</span>{' '}
                  <strong className="font-mono theme-text">{currentRaw} / {activeAsg.maxMarks}</strong>
                  {activePenalty > 0 && (
                    <span className="ml-2 text-[#FCD48B]">(−{activePenalty}% late penalty)</span>
                  )}
                </div>
                <div className="text-base font-bold font-mono theme-gold">
                  Final: {projectedFinal} / {activeAsg.maxMarks}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium theme-text-soft mb-1">Faculty Feedback</label>
                <textarea
                  rows={2}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Write constructive feedback or resubmission instructions..."
                  className="w-full p-3 rounded-xl glass-input text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-2.5">
                <GlassButton
                  variant="primary"
                  size="md"
                  className="flex-1"
                  icon={<CheckCircle2 className="w-4 h-4" />}
                  onClick={() => handleEvaluate(false)}
                >
                  Publish Evaluation
                </GlassButton>
                <GlassButton
                  variant="ghost"
                  size="md"
                  icon={<RotateCcw className="w-4 h-4" />}
                  onClick={() => handleEvaluate(true)}
                >
                  Request Resubmission
                </GlassButton>
              </div>
            </>
          )}
        </GlassCard>
      </div>

      {/* Create Assignment Modal with Dynamic Rubric Builder */}
      <GlassModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Assignment with Rubric Builder"
        subtitle="Strict guard: Sum of rubric criteria must equal Max Marks."
        size="lg"
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>Cancel</GlassButton>
            <GlassButton variant="primary" size="sm" disabled={!rubricValid || saving} loading={saving} onClick={handleCreate}>
              Publish Assignment
            </GlassButton>
          </>
        }
      >
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block theme-text-soft font-medium mb-1">Title *</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Lab 05: Graph BFS/DFS" className="w-full h-9 px-3 rounded-xl glass-input" />
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Subject</label>
              {endpoints.isApiMode() && apiSubjects.length > 0 ? (
                <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-full h-9 px-3 rounded-xl glass-input">
                  {apiSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} {s.shortName || s.name}
                    </option>
                  ))}
                </select>
              ) : (
                <select value={subjectCode} onChange={(e) => setSubjectCode(e.target.value)} className="w-full h-9 px-3 rounded-xl glass-input">
                  <option value="BCA-301">BCA-301 Data Structures</option>
                  <option value="BCA-302">BCA-302 Java Programming</option>
                  <option value="BCA-502">BCA-502 Full Stack Web</option>
                </select>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-4 gap-3">
            <div>
              <label className="block theme-text-soft font-medium mb-1">Type</label>
              <select value={kind} onChange={(e) => setKind(e.target.value as AssignmentKind)} className="w-full h-9 px-3 rounded-xl glass-input">
                <option value="Assignment">Assignment</option>
                <option value="Practical">Practical</option>
                <option value="Lab Journal">Lab Journal</option>
              </select>
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Max Marks</label>
              <input type="number" min={5} value={maxMarks} onChange={(e) => setMaxMarks(Number(e.target.value) || 0)} className="w-full h-9 px-3 rounded-xl glass-input font-mono" />
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Due Date</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full h-9 px-3 rounded-xl glass-input" />
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Late Penalty %</label>
              <input type="number" min={0} max={50} value={latePenaltyPct} onChange={(e) => setLatePenaltyPct(Number(e.target.value) || 0)} className="w-full h-9 px-3 rounded-xl glass-input font-mono" />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block theme-text-soft font-medium mb-1">Target Class / Year *</label>
              {endpoints.isApiMode() && apiCohorts.length > 0 ? (
                <select value={cohortId} onChange={(e) => setCohortId(e.target.value)} className="w-full h-9 px-3 rounded-xl glass-input">
                  {apiCohorts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.programmeCode} {c.year} · Sem {c.semester}
                    </option>
                  ))}
                </select>
              ) : (
                <select value={targetCohort} onChange={(e) => setTargetCohort(e.target.value)} className="w-full h-9 px-3 rounded-xl glass-input">
                  <option value="BCA 1st Year">BCA 1st Year</option>
                  <option value="BCA 2nd Year">BCA 2nd Year</option>
                  <option value="BCA 3rd Year">BCA 3rd Year</option>
                  <option value="BCS 1st Year">BCS 1st Year</option>
                  <option value="BCS 2nd Year">BCS 2nd Year</option>
                  <option value="BCS 3rd Year">BCS 3rd Year</option>
                </select>
              )}
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Attach PDF / Photo (optional)</label>
              <input
                type="file"
                accept=".pdf,image/*,.doc,.docx"
                onChange={(e) => setAttachmentName(e.target.files?.[0]?.name || '')}
                className="w-full h-9 px-2.5 py-1.5 rounded-xl glass-input text-[11px] file:mr-2 file:rounded-md file:border-0 file:bg-gold/25 file:px-2 file:py-0.5 file:text-gold-bright file:cursor-pointer"
              />
            </div>
          </div>

          <div>
            <label className="block theme-text-soft font-medium mb-1">Instructions</label>
            <textarea rows={2} value={instructions} onChange={(e) => setInstructions(e.target.value)} className="w-full p-2.5 rounded-xl glass-input" />
          </div>

          {/* Dynamic Rubric Criteria */}
          <div className="space-y-2 pt-2 border-t theme-border">
            <div className="flex items-center justify-between">
              <span className="font-semibold theme-text">Rubric Criteria</span>
              <div className="flex items-center gap-2">
                <StatusPill tone={rubricValid ? 'green' : 'red'}>
                  Sum: {rubricSum} / {maxMarks}
                </StatusPill>
                <GlassButton
                  type="button"
                  variant="ghost"
                  size="sm"
                  icon={<Plus className="w-3 h-3" />}
                  onClick={() => setRubric((prev) => [...prev, { id: `nc-${Date.now()}`, label: '', maxMarks: 0 }])}
                >
                  Add Row
                </GlassButton>
              </div>
            </div>
            {rubric.map((cr) => (
              <div key={cr.id} className="flex items-center gap-2">
                <input
                  value={cr.label}
                  onChange={(e) =>
                    setRubric((prev) => prev.map((x) => (x.id === cr.id ? { ...x, label: e.target.value } : x)))
                  }
                  placeholder="Criterion label..."
                  className="flex-1 h-9 px-3 rounded-lg glass-input"
                />
                <input
                  type="number"
                  min={0}
                  value={cr.maxMarks}
                  onChange={(e) =>
                    setRubric((prev) =>
                      prev.map((x) => (x.id === cr.id ? { ...x, maxMarks: Number(e.target.value) || 0 } : x)),
                    )
                  }
                  className="w-20 h-9 px-2.5 rounded-lg glass-input font-mono text-right"
                />
                <button
                  type="button"
                  onClick={() => setRubric((prev) => prev.filter((x) => x.id !== cr.id))}
                  className="p-2 theme-text-muted hover:text-[#FCA5A5] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
