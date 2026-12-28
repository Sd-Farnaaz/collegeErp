import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FileSpreadsheet,
  MessageSquareText,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  endpoints,
  type BackendCohortDto,
  type BackendLleAssessmentDto,
  type BackendLleAttemptDetailDto,
  type BackendLleAttemptDto,
  type BackendLleQuestionDto,
  type BackendSubjectDto,
} from '@/services/endpoints';
import { useToastStore } from '@/store/useToastStore';
import { EmptyState, GlassButton, GlassCard, GlassModal, KpiTile, StatusPill } from '@/components/glass';
import { cn } from '@/utils/cn';

const SAMPLE_5_LINES = [
  'Which data structure follows FIFO order? | Stack | Queue | Tree | Graph | 2 | 1',
  'What is the time complexity of binary search? | O(1) | O(log n) | O(n) | O(n^2) | 2 | 1',
  'Which keyword creates a subclass in Java? | implements | extends | inherits | super | 2 | 1',
  'SQL command to remove duplicate rows in SELECT? | UNIQUE | DISTINCT | SINGLE | ONLY | 2 | 1',
  'HTTP status code for Forbidden access? | 401 | 403 | 404 | 500 | 2 | 1',
].join('\n');

function safeParseOptions(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

/**
 * SF-09 — Database-Backed LLE Assessment Studio
 * Class-targeted assessments (FY/SY/TY · BCA/BCS), persistent history, bulk questions,
 * question-by-question Right/Wrong review, manual grading & feedback response to students.
 */
export function StaffLleStudioPage() {
  const pushToast = useToastStore((s) => s.pushToast);

  const [assessments, setAssessments] = useState<BackendLleAssessmentDto[]>([]);
  const [subjects, setSubjects] = useState<BackendSubjectDto[]>([]);
  const [cohorts, setCohorts] = useState<BackendCohortDto[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [questions, setQuestions] = useState<BackendLleQuestionDto[]>([]);
  const [attempts, setAttempts] = useState<BackendLleAttemptDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Create Assessment Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubjectId, setNewSubjectId] = useState('');
  const [newCohortId, setNewCohortId] = useState('');
  const [newInstructions, setNewInstructions] = useState('Attempt all questions carefully within the allotted time.');
  const [newDuration, setNewDuration] = useState(30);
  const [newMaxMarks, setNewMaxMarks] = useState(25);
  const [newPublishNow, setNewPublishNow] = useState(false);

  // Single Question Modal
  const [addOpen, setAddOpen] = useState(false);
  const [qType, setQType] = useState<'Mcq' | 'Short' | 'Code'>('Mcq');
  const [prompt, setPrompt] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIdx, setCorrectIdx] = useState(0);
  const [marks, setMarks] = useState(1);

  // Bulk Question Import Modal
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');

  // Question-by-Question Review & Feedback Modal
  const [reviewDetail, setReviewDetail] = useState<BackendLleAttemptDetailDto | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [manualScoreInput, setManualScoreInput] = useState(0);
  const [feedbackInput, setFeedbackInput] = useState('');

  const assessment = useMemo(
    () => assessments.find((a) => a.id === selectedId) ?? assessments[0] ?? null,
    [assessments, selectedId],
  );

  const loadMetaAndAssessments = useCallback(async () => {
    setLoading(true);
    try {
      const [assRes, subRes, cohRes] = await Promise.all([
        endpoints.lle.listAssessments(),
        endpoints.structure.getSubjects(),
        endpoints.structure.getCohorts(),
      ]);
      const assRows = Array.isArray(assRes.data) ? assRes.data : [];
      const subRows = Array.isArray(subRes.data) ? subRes.data : [];
      const cohRows = Array.isArray(cohRes.data) ? cohRes.data.filter((c) => c.isActive) : [];
      setAssessments(assRows);
      setSubjects(subRows);
      setCohorts(cohRows);
      setSelectedId((prev) => (prev && assRows.some((a) => a.id === prev) ? prev : assRows[0]?.id ?? ''));
      setNewCohortId((prev) => prev || cohRows[0]?.id || '');
      setNewSubjectId((prev) => prev || subRows[0]?.id || '');
    } catch (err) {
      const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Could not load LLE Studio data.';
      pushToast({ title: 'Load Failed', description: msg, variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  const loadSelectedDetails = useCallback(async (id: string) => {
    if (!id) {
      setQuestions([]);
      setAttempts([]);
      return;
    }
    try {
      const [qRes, attRes] = await Promise.all([
        endpoints.lle.listQuestions(id),
        endpoints.lle.listAttempts(id),
      ]);
      setQuestions(Array.isArray(qRes.data) ? qRes.data : []);
      setAttempts(Array.isArray(attRes.data) ? attRes.data : []);
    } catch {
      setQuestions([]);
      setAttempts([]);
    }
  }, []);

  useEffect(() => {
    void loadMetaAndAssessments();
  }, [loadMetaAndAssessments]);

  useEffect(() => {
    if (assessment?.id) {
      void loadSelectedDetails(assessment.id);
    } else {
      setQuestions([]);
      setAttempts([]);
    }
  }, [assessment?.id, loadSelectedDetails]);

  const handleCreateAssessment = async () => {
    if (newTitle.trim().length < 3 || !newSubjectId || !newCohortId) {
      pushToast({ title: 'Enter title, select Subject and Target Class (Cohort)', variant: 'warning' });
      return;
    }
    setBusy(true);
    try {
      const res = await endpoints.lle.createAssessment({
        subjectId: newSubjectId,
        cohortId: newCohortId,
        title: newTitle.trim(),
        instructions: newInstructions.trim() || 'Read every question carefully before answering.',
        durationMinutes: Math.max(5, newDuration),
        maxMarks: Math.max(1, newMaxMarks),
        isPublished: newPublishNow,
      });
      const created = res.data;
      setAssessments((prev) => [created, ...prev]);
      setSelectedId(created.id);
      setCreateOpen(false);
      setNewTitle('');
      pushToast({
        title: 'LLE Assessment Saved to Database',
        description: `Targeted strictly to ${created.cohortLabel}. Previous assessments remain intact.`,
        variant: 'success',
      });
    } catch (err) {
      const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Could not create assessment.';
      pushToast({ title: 'Create Failed', description: msg, variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleAddQuestion = async () => {
    if (!assessment) return;
    if (prompt.trim().length < 5) {
      pushToast({ title: 'Enter a valid question prompt', variant: 'warning' });
      return;
    }
    const opts = qType === 'Mcq'
      ? [optA.trim() || 'Option A', optB.trim() || 'Option B', optC.trim() || 'Option C', optD.trim() || 'Option D']
      : [];
    const correctAnswer = qType === 'Mcq' ? opts[correctIdx] : undefined;

    setBusy(true);
    try {
      await endpoints.lle.addQuestions(assessment.id, [
        {
          orderNo: questions.length + 1,
          type: qType,
          prompt: prompt.trim(),
          options: opts,
          correctAnswer,
          marks: Math.max(1, marks),
        },
      ]);
      await loadSelectedDetails(assessment.id);
      await loadMetaAndAssessments();
      setAddOpen(false);
      setPrompt('');
      setOptA('');
      setOptB('');
      setOptC('');
      setOptD('');
      setCorrectIdx(0);
      pushToast({ title: 'Question Saved to Database', variant: 'success' });
    } catch (err) {
      const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Could not save question.';
      pushToast({ title: 'Add Failed', description: msg, variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleBulkImport = async () => {
    if (!assessment) return;
    const lines = bulkText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) {
      pushToast({ title: 'Paste at least 1 question line', variant: 'warning' });
      return;
    }
    const payload = lines.map((line, i) => {
      const parts = line.split('|').map((p) => p.trim());
      const opts = [parts[1] || 'Option A', parts[2] || 'Option B', parts[3] || 'Option C', parts[4] || 'Option D'];
      const ansIdx = Math.max(0, Math.min(3, (Number(parts[5]) || 1) - 1));
      const qMarks = Math.max(1, Number(parts[6]) || 1);
      return {
        orderNo: questions.length + i + 1,
        type: 'Mcq' as const,
        prompt: parts[0] || `Question ${i + 1}`,
        options: opts,
        correctAnswer: opts[ansIdx],
        marks: qMarks,
      };
    });

    setBusy(true);
    try {
      const res = await endpoints.lle.addQuestions(assessment.id, payload);
      await loadSelectedDetails(assessment.id);
      await loadMetaAndAssessments();
      setBulkOpen(false);
      setBulkText('');
      pushToast({
        title: `Imported ${res.data.added} Question(s)`,
        description: `Total persisted bank size: ${res.data.totalQuestions}.`,
        variant: 'success',
      });
    } catch (err) {
      const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Bulk import failed.';
      pushToast({ title: 'Import Failed', description: msg, variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePublish = async (nextPublished: boolean, nextResults: boolean) => {
    if (!assessment) return;
    setBusy(true);
    try {
      await endpoints.lle.publishAssessment(assessment.id, {
        isPublished: nextPublished,
        resultsPublished: nextResults,
      });
      setAssessments((prev) =>
        prev.map((a) =>
          a.id === assessment.id ? { ...a, isPublished: nextPublished, resultsPublished: nextResults } : a,
        ),
      );
      pushToast({
        title: nextPublished
          ? nextResults
            ? 'Assessment & Results Live to Class!'
            : 'Assessment Live for Students!'
          : 'Assessment Moved to Draft',
        description: `Target Class: ${assessment.cohortLabel}`,
        variant: 'success',
      });
    } catch (err) {
      const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Update failed.';
      pushToast({ title: 'Publish Failed', description: msg, variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleOpenReview = async (attemptId: string) => {
    setReviewLoading(true);
    setReviewDetail(null);
    try {
      const res = await endpoints.lle.reviewAttempt(attemptId);
      setReviewDetail(res.data);
      setManualScoreInput(res.data.manualScore);
      setFeedbackInput(res.data.feedback ?? '');
    } catch (err) {
      const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Could not load student answers.';
      pushToast({ title: 'Review Failed', description: msg, variant: 'error' });
    } finally {
      setReviewLoading(false);
    }
  };

  const handleSaveGradeAndFeedback = async () => {
    if (!reviewDetail) return;
    setBusy(true);
    try {
      await endpoints.lle.gradeAttempt(reviewDetail.id, {
        manualScore: Math.max(0, manualScoreInput),
        feedback: feedbackInput.trim(),
      });
      await loadSelectedDetails(reviewDetail.assessmentId);
      setReviewDetail(null);
      pushToast({
        title: 'Grade & Feedback Sent!',
        description: `${reviewDetail.studentName} will see your response once Results are published.`,
        variant: 'success',
      });
    } catch (err) {
      const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Could not save grade.';
      pushToast({ title: 'Save Failed', description: msg, variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-6 py-5">
        <img src="/images/faculty-lab.jpg" alt="Faculty Lab" className="absolute inset-0 w-full h-full object-cover opacity-24" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] theme-gold">
              Live Database Studio · Class-Targeted
            </div>
            <h1 className="text-2xl font-bold theme-text">LLE Assessment Studio &amp; Evaluation</h1>
            <p className="text-xs theme-text-muted mt-0.5">
              Every assessment is permanently stored in Neon DB and sent only to the selected class (FY/SY/TY · BCA/BCS).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <GlassButton variant="ghost" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => void loadMetaAndAssessments()}>
              Refresh
            </GlassButton>
            <GlassButton variant="gold" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setCreateOpen(true)}>
              New Assessment
            </GlassButton>
          </div>
        </div>
      </div>

      {/* All Saved Assessments Switcher (Never Overwrites Previous Ones!) */}
      {loading ? (
        <GlassCard className="p-8 text-center text-xs theme-text-muted">Loading saved LLE assessments…</GlassCard>
      ) : assessments.length === 0 ? (
        <GlassCard className="p-8">
          <EmptyState
            icon={<Sparkles className="w-9 h-9" />}
            title="No LLE Assessments in Database Yet"
            description="Click 'New Assessment', choose Subject & Target Class (BCA/BCS FY/SY/TY), and add questions."
            action={
              <GlassButton variant="gold" size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="w-4 h-4" /> Create First LLE Assessment
              </GlassButton>
            }
          />
        </GlassCard>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {assessments.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setSelectedId(a.id)}
                className={cn(
                  'px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer text-left border transition',
                  a.id === assessment?.id
                    ? 'btn-burgundy text-[#F7EFE6] border-gold/50'
                    : 'glass-subtle theme-text-muted border-transparent hover:border-gold/30',
                )}
              >
                <div>{a.title}</div>
                <div className="text-[10px] opacity-80">
                  {a.cohortLabel} · {a.subjectCode} · {a.questionCount} Qs · {a.attemptCount} attempts
                </div>
              </button>
            ))}
          </div>

          {assessment && (
            <>
              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <KpiTile value={questions.length} label="Saved Questions" hint={`Target Class: ${assessment.cohortLabel}`} variant="gold" />
                <KpiTile value={`${assessment.maxMarks} m`} label="Max Marks" hint={`${assessment.durationMinutes} min timer`} />
                <KpiTile value={attempts.length} label="Student Submissions" hint={`${attempts.filter((a) => a.status !== 'Graded').length} pending review`} />
                <KpiTile
                  value={assessment.isPublished ? (assessment.resultsPublished ? 'RESULTS LIVE' : 'EXAM LIVE') : 'DRAFT'}
                  label="Visibility"
                  hint={assessment.isPublished ? 'Visible to target class' : 'Hidden from students'}
                />
              </div>

              {/* Action Toolbar for Selected Assessment */}
              <div className="flex flex-wrap items-center justify-between gap-2 glass-surface rounded-2xl p-3 border border-gold/20">
                <div className="text-xs">
                  <strong className="theme-text">{assessment.title}</strong>{' '}
                  <StatusPill tone="gold">{assessment.cohortLabel}</StatusPill>{' '}
                  <StatusPill tone="neutral">{assessment.subjectCode}</StatusPill>
                </div>
                <div className="flex flex-wrap gap-2">
                  <GlassButton
                    variant={assessment.isPublished ? 'ghost' : 'primary'}
                    size="sm"
                    disabled={busy || (!assessment.isPublished && questions.length === 0)}
                    icon={assessment.isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
                    onClick={() => void handleTogglePublish(!assessment.isPublished, assessment.isPublished ? false : assessment.resultsPublished)}
                  >
                    {assessment.isPublished ? 'Unpublish Exam' : 'Publish Exam to Class'}
                  </GlassButton>
                  <GlassButton
                    variant={assessment.resultsPublished ? 'success' : 'gold'}
                    size="sm"
                    disabled={busy || !assessment.isPublished}
                    icon={assessment.resultsPublished ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    onClick={() => void handleTogglePublish(assessment.isPublished, !assessment.resultsPublished)}
                  >
                    {assessment.resultsPublished ? 'Results Published (Hide)' : 'Publish Results & Answers'}
                  </GlassButton>
                  <GlassButton variant="gold" size="sm" icon={<FileSpreadsheet className="w-3.5 h-3.5" />} onClick={() => setBulkOpen(true)}>
                    Bulk Import
                  </GlassButton>
                  <GlassButton variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setAddOpen(true)}>
                    Add Question
                  </GlassButton>
                </div>
              </div>

              <div className="grid lg:grid-cols-12 gap-4 items-start">
                {/* Persisted Question Bank */}
                <GlassCard className="lg:col-span-6 space-y-3 max-h-[560px] overflow-y-auto">
                  <h2 className="text-sm font-semibold theme-text">Question Bank ({questions.length})</h2>
                  {questions.length === 0 ? (
                    <p className="text-xs theme-text-muted">No questions added yet. Add 1 question or Bulk Import MCQs before publishing.</p>
                  ) : (
                    questions.map((q) => {
                      const opts = safeParseOptions(q.optionsJson);
                      return (
                        <div key={q.id} className="rounded-xl theme-sub border theme-border p-3.5 text-xs space-y-1.5">
                          <div className="flex items-center justify-between">
                            <StatusPill tone="gold">Q{q.orderNo} · {q.type}</StatusPill>
                            <span className="font-mono font-bold theme-gold">{q.marks}m</span>
                          </div>
                          <p className="theme-text font-medium">{q.prompt}</p>
                          {opts.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {opts.map((o) => {
                                const isAns = q.correctAnswer && o.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
                                return (
                                  <span
                                    key={o}
                                    className={cn(
                                      'px-2 py-0.5 rounded-lg text-[10.5px] border',
                                      isAns
                                        ? 'bg-status-green/20 border-status-green/50 text-[#86EFAC] font-semibold'
                                        : 'theme-border theme-text-muted',
                                    )}
                                  >
                                    {isAns ? '✓ ' : ''}{o}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </GlassCard>

                {/* Student Responses & Grading Queue */}
                <GlassCard className="lg:col-span-6 space-y-3 max-h-[560px] overflow-y-auto">
                  <h2 className="text-sm font-semibold theme-text">Student Submissions &amp; Responses ({attempts.length})</h2>
                  {attempts.length === 0 ? (
                    <p className="text-xs theme-text-muted">No student from <strong>{assessment.cohortLabel}</strong> has submitted yet.</p>
                  ) : (
                    attempts.map((att) => (
                      <div key={att.id} className="rounded-xl theme-sub border theme-border p-4 space-y-2.5 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold theme-text">{att.studentName}</div>
                            <div className="text-[10.5px] theme-text-muted font-mono">
                              PRN: {att.collegePrn} · Submitted {att.submittedAt ? new Date(att.submittedAt).toLocaleString() : '—'}
                            </div>
                          </div>
                          <StatusPill tone={att.status === 'Graded' ? 'green' : 'amber'}>{att.status}</StatusPill>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] theme-text-soft">
                          <span>Auto MCQ: <strong>{att.autoScore}</strong></span>
                          <span>Manual: <strong>{att.manualScore}</strong></span>
                          <span className="theme-gold font-bold">Total: {att.totalScore} / {assessment.maxMarks}</span>
                          {att.tabSwitchCount > 0 && (
                            <StatusPill tone="red">{att.tabSwitchCount} tab switch(es)</StatusPill>
                          )}
                        </div>
                        {att.feedback && (
                          <div className="rounded-lg bg-white/5 border border-gold/20 p-2 text-[11px] theme-text-muted italic">
                            Your Response: {att.feedback}
                          </div>
                        )}
                        <div className="flex justify-end pt-1">
                          <GlassButton
                            variant="gold"
                            size="sm"
                            icon={<MessageSquareText className="w-3.5 h-3.5" />}
                            onClick={() => void handleOpenReview(att.id)}
                          >
                            Review Right/Wrong &amp; Respond
                          </GlassButton>
                        </div>
                      </div>
                    ))
                  )}
                </GlassCard>
              </div>
            </>
          )}
        </>
      )}

      {/* Create Assessment Modal */}
      <GlassModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New LLE Assessment"
        subtitle="Select Subject & Target Class — only students enrolled in that class will see it."
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>Cancel</GlassButton>
            <GlassButton variant="gold" size="sm" loading={busy} onClick={() => void handleCreateAssessment()}>Save Assessment</GlassButton>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block theme-text-soft font-medium mb-1">Assessment Title *</label>
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Unit 1 Java & OOP Test"
              className="w-full h-9 px-3 rounded-xl glass-input"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block theme-text-soft font-medium mb-1">Target Class / Cohort *</label>
              <select
                value={newCohortId}
                onChange={(e) => setNewCohortId(e.target.value)}
                className="w-full h-9 px-3 rounded-xl glass-input"
              >
                <option value="">Select Class</option>
                {cohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.programmeCode} {c.year} · Sem {c.semester}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Subject *</label>
              <select
                value={newSubjectId}
                onChange={(e) => setNewSubjectId(e.target.value)}
                className="w-full h-9 px-3 rounded-xl glass-input"
              >
                <option value="">Select Subject</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.name} ({s.programmeCode} Sem {s.semester})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block theme-text-soft font-medium mb-1">Duration (Minutes)</label>
              <input type="number" min={5} max={180} value={newDuration} onChange={(e) => setNewDuration(Number(e.target.value) || 30)} className="w-full h-9 px-3 rounded-xl glass-input font-mono" />
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Max Marks</label>
              <input type="number" min={1} max={100} value={newMaxMarks} onChange={(e) => setNewMaxMarks(Number(e.target.value) || 25)} className="w-full h-9 px-3 rounded-xl glass-input font-mono" />
            </div>
          </div>
          <div>
            <label className="block theme-text-soft font-medium mb-1">Instructions</label>
            <textarea rows={2} value={newInstructions} onChange={(e) => setNewInstructions(e.target.value)} className="w-full p-2.5 rounded-xl glass-input" />
          </div>
          <label className="inline-flex items-center gap-2 text-ivory-soft cursor-pointer">
            <input type="checkbox" checked={newPublishNow} onChange={(e) => setNewPublishNow(e.target.checked)} className="accent-[#C7A56A]" />
            Publish immediately after saving (you can also publish after adding questions)
          </label>
        </div>
      </GlassModal>

      {/* Add Single Question Modal */}
      <GlassModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Question to Assessment"
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setAddOpen(false)}>Cancel</GlassButton>
            <GlassButton variant="primary" size="sm" loading={busy} onClick={() => void handleAddQuestion()}>Save Question</GlassButton>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block theme-text-soft font-medium mb-1">Type</label>
              <select value={qType} onChange={(e) => setQType(e.target.value as 'Mcq' | 'Short' | 'Code')} className="w-full h-9 px-3 rounded-xl glass-input">
                <option value="Mcq">MCQ (Auto-Scored)</option>
                <option value="Short">Short Answer (Manual)</option>
                <option value="Code">Code Snippet (Manual)</option>
              </select>
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Marks</label>
              <input type="number" min={1} max={20} value={marks} onChange={(e) => setMarks(Number(e.target.value) || 1)} className="w-full h-9 px-3 rounded-xl glass-input font-mono" />
            </div>
          </div>
          <div>
            <label className="block theme-text-soft font-medium mb-1">Question Prompt</label>
            <textarea rows={2} value={prompt} onChange={(e) => setPrompt(e.target.value)} className="w-full p-2.5 rounded-xl glass-input" />
          </div>
          {qType === 'Mcq' && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <input value={optA} onChange={(e) => setOptA(e.target.value)} placeholder="Option 1" className="h-9 px-3 rounded-xl glass-input" />
                <input value={optB} onChange={(e) => setOptB(e.target.value)} placeholder="Option 2" className="h-9 px-3 rounded-xl glass-input" />
                <input value={optC} onChange={(e) => setOptC(e.target.value)} placeholder="Option 3" className="h-9 px-3 rounded-xl glass-input" />
                <input value={optD} onChange={(e) => setOptD(e.target.value)} placeholder="Option 4" className="h-9 px-3 rounded-xl glass-input" />
              </div>
              <div>
                <label className="block theme-text-soft font-medium mb-1">Correct Option</label>
                <select value={correctIdx} onChange={(e) => setCorrectIdx(Number(e.target.value))} className="w-full h-9 px-3 rounded-xl glass-input">
                  <option value={0}>Option 1 ({optA || 'Option A'})</option>
                  <option value={1}>Option 2 ({optB || 'Option B'})</option>
                  <option value={2}>Option 3 ({optC || 'Option C'})</option>
                  <option value={3}>Option 4 ({optD || 'Option D'})</option>
                </select>
              </div>
            </>
          )}
        </div>
      </GlassModal>

      {/* Bulk Import Modal */}
      <GlassModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Bulk Import MCQ Questions"
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setBulkText(SAMPLE_5_LINES)}>Fill 5-Q Sample</GlassButton>
            <GlassButton variant="gold" size="sm" loading={busy} onClick={() => void handleBulkImport()}>Import to DB</GlassButton>
          </>
        }
      >
        <div className="space-y-2 text-xs">
          <p className="theme-text-muted">
            One per line: <code className="text-gold-soft">Prompt | Opt1 | Opt2 | Opt3 | Opt4 | CorrectNo(1-4) | Marks</code>
          </p>
          <textarea
            rows={9}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={SAMPLE_5_LINES}
            className="w-full p-2.5 rounded-xl glass-input font-mono text-[11px]"
          />
        </div>
      </GlassModal>

      {/* Teacher Question-by-Question Review & Feedback Modal */}
      <GlassModal
        open={reviewLoading || Boolean(reviewDetail)}
        onClose={() => setReviewDetail(null)}
        title={reviewDetail ? `Response Review — ${reviewDetail.studentName}` : 'Loading student response…'}
        subtitle={reviewDetail ? `${reviewDetail.collegePrn} · ${reviewDetail.assessmentTitle} · Auto Score: ${reviewDetail.autoScore}` : undefined}
        size="lg"
        footer={
          reviewDetail ? (
            <>
              <GlassButton variant="ghost" size="sm" onClick={() => setReviewDetail(null)}>Close</GlassButton>
              <GlassButton variant="gold" size="sm" loading={busy} icon={<CheckCircle2 className="w-3.5 h-3.5" />} onClick={() => void handleSaveGradeAndFeedback()}>
                Save Grade &amp; Send Feedback
              </GlassButton>
            </>
          ) : undefined
        }
      >
        {reviewLoading && !reviewDetail ? (
          <div className="p-6 text-center text-xs theme-text-muted">Loading every answer…</div>
        ) : reviewDetail ? (
          <div className="space-y-4 text-xs">
            <div className="max-h-[42vh] overflow-y-auto space-y-2.5 pr-1">
              {reviewDetail.questions.map((q) => (
                <div key={q.questionId} className="rounded-xl theme-sub border theme-border p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <StatusPill tone="gold">Q{q.orderNo} · {q.type} ({q.maxMarks}m)</StatusPill>
                    {q.isCorrect === true && (
                      <StatusPill tone="green"><CheckCircle2 className="w-3 h-3" /> Right</StatusPill>
                    )}
                    {q.isCorrect === false && (
                      <StatusPill tone="red"><XCircle className="w-3 h-3" /> Wrong</StatusPill>
                    )}
                    {q.isCorrect === null && (
                      <StatusPill tone="amber">Manual Review</StatusPill>
                    )}
                  </div>
                  <p className="font-semibold theme-text">{q.prompt}</p>
                  <div className="grid sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-lg bg-black/25 p-2 border theme-border">
                      <span className="theme-text-muted block">Student Answer:</span>
                      <span className={cn('font-medium', q.isCorrect === false ? 'text-[#FCA5A5]' : q.isCorrect === true ? 'text-[#86EFAC]' : 'theme-text')}>
                        {q.studentAnswer || '(Not Answered)'}
                      </span>
                    </div>
                    {q.correctAnswer && (
                      <div className="rounded-lg bg-status-green/12 p-2 border border-status-green/35">
                        <span className="text-[#86EFAC] block">Correct Answer:</span>
                        <span className="font-semibold text-[#DCFCE7]">{q.correctAnswer}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t theme-border grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block theme-text-soft font-medium mb-1">Manual Marks (Short/Code)</label>
                <input
                  type="number"
                  min={0}
                  max={reviewDetail.maxMarks}
                  value={manualScoreInput}
                  onChange={(e) => setManualScoreInput(Number(e.target.value) || 0)}
                  className="w-full h-9 px-3 rounded-xl glass-input font-mono"
                />
                <div className="text-[10px] theme-text-muted mt-1">
                  Auto ({reviewDetail.autoScore}) + Manual ({manualScoreInput}) = <strong>{Math.min(reviewDetail.maxMarks, reviewDetail.autoScore + manualScoreInput)} / {reviewDetail.maxMarks}</strong>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block theme-text-soft font-medium mb-1">Feedback / Response to Student</label>
                <textarea
                  rows={2}
                  value={feedbackInput}
                  onChange={(e) => setFeedbackInput(e.target.value)}
                  placeholder="Write personalized feedback explaining mistakes or praising strong answers..."
                  className="w-full p-2.5 rounded-xl glass-input"
                />
              </div>
            </div>
          </div>
        ) : null}
      </GlassModal>
    </div>
  );
}
