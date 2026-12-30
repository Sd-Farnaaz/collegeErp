import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  Flag,
  History,
  Lock,
  Play,
  RefreshCw,
  Save,
  WifiOff,
  XCircle,
} from 'lucide-react';
import {
  endpoints,
  type BackendLleAssessmentDto,
  type BackendLleAttemptDetailDto,
  type BackendLleMyAttemptDto,
  type BackendLleQuestionDto,
} from '@/services/endpoints';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { getLleDraft, saveLleDraft } from '@/services/offlineDb';
import { useToastStore } from '@/store/useToastStore';
import { EmptyState, GlassButton, GlassCard, GlassModal, StatusPill } from '@/components/glass';
import { cn } from '@/utils/cn';

function safeParseOptions(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

/**
 * ST-09 — Database-Backed Student LLE Online Assessments
 * Shows ALL published assessments strictly for the student's enrolled class (cohortId),
 * stores every attempt forever in Neon DB, and displays teacher feedback + Right/Wrong breakdown.
 */
export function StudentLlePage() {
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.pushToast);
  const online = useOnlineStatus();

  const [assessments, setAssessments] = useState<BackendLleAssessmentDto[]>([]);
  const [myAttempts, setMyAttempts] = useState<BackendLleMyAttemptDto[]>([]);
  const [loading, setLoading] = useState(true);

  // Active exam state
  const [activeAssessment, setActiveAssessment] = useState<BackendLleAssessmentDto | null>(null);
  const [questions, setQuestions] = useState<BackendLleQuestionDto[]>([]);
  const [startedAtIso, setStartedAtIso] = useState<string>('');
  const [deadlineMs, setDeadlineMs] = useState(0);
  const [remainingSec, setRemainingSec] = useState(0);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<string[]>([]);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Review modal state
  const [reviewDetail, setReviewDetail] = useState<BackendLleAttemptDetailDto | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const tabRef = useRef(tabSwitches);
  tabRef.current = tabSwitches;

  const studentId = user?.id || 'student';

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [assRes, attRes] = await Promise.all([
        endpoints.lle.listAssessments(),
        endpoints.lle.myAttempts(),
      ]);
      setAssessments(Array.isArray(assRes.data) ? assRes.data : []);
      setMyAttempts(Array.isArray(attRes.data) ? attRes.data : []);
    } catch (err) {
      const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Could not load LLE exams.';
      pushToast({ title: 'Load Failed', description: msg, variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const attemptByAssessment = useMemo(() => {
    const map = new Map<string, BackendLleMyAttemptDto>();
    for (const a of myAttempts) map.set(a.assessmentId, a);
    return map;
  }, [myAttempts]);

  const draftKey = `${activeAssessment?.id ?? 'none'}_${studentId}`;

  const handleFinalSubmit = useCallback(
    async (auto = false) => {
      if (!activeAssessment || submitting) return;
      if (!auto && questions.length > 0) {
        const unanswered = questions.filter((q) => !String(answersRef.current[q.id] ?? '').trim());
        if (unanswered.length > 0) {
          const firstUnansweredIdx = questions.findIndex((q) => q.id === unanswered[0].id);
          if (firstUnansweredIdx >= 0) setCurrentIdx(firstUnansweredIdx);
          pushToast({
            title: 'Attempt All Questions Required',
            description: `${unanswered.length} question${unanswered.length === 1 ? ' is' : 's are'} unanswered. Please attempt every question before submitting.`,
            variant: 'warning',
          });
          return;
        }
      }
      setSubmitting(true);
      try {
        await endpoints.lle.submitAttempt(activeAssessment.id, {
          startedAt: startedAtIso || new Date().toISOString(),
          answers: answersRef.current,
          tabSwitchCount: tabRef.current,
        });
        setActiveAssessment(null);
        setQuestions([]);
        setAnswers({});
        setFlagged([]);
        setTabSwitches(0);
        await loadAll();
        pushToast({
          title: auto ? 'Time Up — Auto-Submitted!' : 'Assessment Submitted!',
          description: 'Your responses are stored safely in the database. View score & teacher feedback in History once published.',
          variant: auto ? 'warning' : 'success',
        });
      } catch (err) {
        const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Submission failed.';
        pushToast({ title: 'Submit Failed', description: msg, variant: 'error' });
      } finally {
        setSubmitting(false);
      }
    },
    [activeAssessment, loadAll, pushToast, questions, startedAtIso, submitting],
  );

  // Timer countdown
  useEffect(() => {
    if (!activeAssessment || !deadlineMs) return;
    const id = window.setInterval(() => {
      const sec = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000));
      setRemainingSec(sec);
      if (sec <= 0) {
        window.clearInterval(id);
        void handleFinalSubmit(true);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeAssessment, deadlineMs, handleFinalSubmit]);

  // Tab switch detection
  useEffect(() => {
    if (!activeAssessment) return;
    const onVis = () => {
      if (document.hidden) setTabSwitches((c) => c + 1);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [activeAssessment]);

  // 15s IndexedDB auto-save
  useEffect(() => {
    if (!activeAssessment) return;
    const id = window.setInterval(() => {
      const ts = new Date().toISOString();
      void saveLleDraft({
        key: draftKey,
        assessmentId: activeAssessment.id,
        studentId,
        answers: answersRef.current,
        flaggedIds: flagged,
        savedAt: ts,
      }).then(() => {
        setLastSaved(new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      });
    }, 15000);
    return () => window.clearInterval(id);
  }, [activeAssessment, draftKey, flagged, studentId]);

  const startAssessment = async (ass: BackendLleAssessmentDto) => {
    try {
      const res = await endpoints.lle.listQuestions(ass.id);
      const qRows = Array.isArray(res.data) ? res.data : [];
      if (qRows.length === 0) {
        pushToast({ title: 'No questions uploaded yet', description: 'Please wait for your teacher to add questions.', variant: 'warning' });
        return;
      }
      setQuestions(qRows);
      const draft = await getLleDraft(`${ass.id}_${studentId}`);
      if (draft?.answers) {
        const strMap: Record<string, string> = {};
        for (const [k, v] of Object.entries(draft.answers)) strMap[k] = String(v);
        setAnswers(strMap);
        setFlagged(draft.flaggedIds ?? []);
      } else {
        setAnswers({});
        setFlagged([]);
      }
      setCurrentIdx(0);
      setTabSwitches(0);
      const nowIso = new Date().toISOString();
      setStartedAtIso(nowIso);
      setDeadlineMs(Date.now() + ass.durationMinutes * 60 * 1000);
      setRemainingSec(ass.durationMinutes * 60);
      setActiveAssessment(ass);
    } catch (err) {
      const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Could not start assessment.';
      pushToast({ title: 'Access Denied', description: msg, variant: 'error' });
    }
  };

  const openAttemptReview = async (attemptId: string) => {
    setReviewLoading(true);
    setReviewDetail(null);
    try {
      const res = await endpoints.lle.reviewAttempt(attemptId);
      setReviewDetail(res.data);
    } catch (err) {
      const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Results are not published yet.';
      pushToast({ title: 'Unavailable', description: msg, variant: 'warning' });
    } finally {
      setReviewLoading(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Active Exam Runner
  if (activeAssessment && questions.length > 0) {
    const currentQ = questions[currentIdx];
    const opts = safeParseOptions(currentQ.optionsJson);
    const answeredCount = questions.filter((q) => (answers[q.id] ?? '').trim().length > 0).length;

    return (
      <div className="space-y-4">
        {!online && (
          <div className="rounded-xl bg-status-amber/20 border border-status-amber/50 px-4 py-2.5 text-xs text-[#FCD48B] flex items-center gap-2">
            <WifiOff className="w-4 h-4" /> Offline detected — answers keep auto-saving locally.
          </div>
        )}

        <GlassCard padding="sm" variant={remainingSec < 120 ? 'warn' : 'gold'} className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold theme-text">{activeAssessment.title}</div>
            <div className="text-[10.5px] theme-text-muted">
              {activeAssessment.subjectCode} · Answered {answeredCount}/{questions.length}
              {lastSaved && ` · Saved ${lastSaved}`}
              {tabSwitches > 0 && ` · Tab switches: ${tabSwitches}`}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 font-mono text-base font-bold theme-text bg-black/35 px-3 py-1.5 rounded-xl border border-gold/40">
              <Clock className="w-4 h-4 theme-gold" /> {formatTimer(remainingSec)}
            </div>
            <GlassButton variant="primary" size="sm" loading={submitting} onClick={() => void handleFinalSubmit(false)}>
              Submit Exam
            </GlassButton>
          </div>
        </GlassCard>

        <div className="grid lg:grid-cols-12 gap-4 items-start">
          <GlassCard className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b theme-border">
              <div className="flex items-center gap-2">
                <StatusPill tone="gold">Q{currentQ.orderNo} · {currentQ.type}</StatusPill>
                <span className="text-xs theme-text-muted">{currentQ.marks} Marks</span>
              </div>
              <GlassButton
                variant={flagged.includes(currentQ.id) ? 'gold' : 'ghost'}
                size="sm"
                icon={<Flag className="w-3.5 h-3.5" />}
                onClick={() => setFlagged((p) => (p.includes(currentQ.id) ? p.filter((x) => x !== currentQ.id) : [...p, currentQ.id]))}
              >
                {flagged.includes(currentQ.id) ? 'Flagged' : 'Flag'}
              </GlassButton>
            </div>

            <p className="text-sm font-medium theme-text leading-relaxed">{currentQ.prompt}</p>

            {currentQ.type === 'Mcq' && opts.length > 0 ? (
              <div className="space-y-2">
                {opts.map((opt) => {
                  const selected = answers[currentQ.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, [currentQ.id]: opt }))}
                      className={cn(
                        'w-full text-left px-4 py-3 rounded-xl border text-xs font-medium transition cursor-pointer',
                        selected ? 'btn-burgundy' : 'theme-sub theme-border hover:border-gold/50 theme-text',
                      )}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            ) : (
              <textarea
                rows={currentQ.type === 'Code' ? 7 : 4}
                value={answers[currentQ.id] ?? ''}
                onChange={(e) => setAnswers((p) => ({ ...p, [currentQ.id]: e.target.value }))}
                placeholder={currentQ.type === 'Code' ? '// Write your code snippet here...' : 'Type your concise answer...'}
                className={cn('w-full p-3.5 rounded-xl glass-input text-xs', currentQ.type === 'Code' && 'font-mono')}
              />
            )}

            <div className="flex items-center justify-between pt-3 border-t theme-border">
              <GlassButton variant="ghost" size="sm" disabled={currentIdx === 0} onClick={() => setCurrentIdx((i) => i - 1)}>
                ← Previous
              </GlassButton>
              <GlassButton
                variant="ghost"
                size="sm"
                icon={<Save className="w-3.5 h-3.5" />}
                onClick={() => {
                  const ts = new Date().toISOString();
                  void saveLleDraft({ key: draftKey, assessmentId: activeAssessment.id, studentId, answers, flaggedIds: flagged, savedAt: ts });
                  setLastSaved(new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
                  pushToast({ title: 'Draft saved locally', variant: 'info' });
                }}
              >
                Save Draft
              </GlassButton>
              <GlassButton variant="gold" size="sm" disabled={currentIdx === questions.length - 1} onClick={() => setCurrentIdx((i) => i + 1)}>
                Next →
              </GlassButton>
            </div>
          </GlassCard>

          <GlassCard className="lg:col-span-4 space-y-3">
            <h3 className="text-sm font-semibold theme-text">Question Palette</h3>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isAns = (answers[q.id] ?? '').trim().length > 0;
                const isFlag = flagged.includes(q.id);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={cn(
                      'h-10 rounded-xl font-mono text-xs font-bold border transition cursor-pointer',
                      idx === currentIdx && 'ring-2 ring-gold',
                      isFlag
                        ? 'bg-[#B77A28] border-[#D99D4A] text-white'
                        : isAns
                          ? 'bg-[#39745B] border-[#4FA17E] text-white'
                          : 'theme-sub theme-border theme-text-muted',
                    )}
                  >
                    {q.orderNo}
                  </button>
                );
              })}
            </div>
          </GlassCard>
        </div>
      </div>
    );
  }

  // Assessments List + Persistent Attempt History
  return (
    <div className="space-y-6">
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-6 py-5">
        <img src="/images/student-campus.jpg" alt="Campus" className="absolute inset-0 w-full h-full object-cover opacity-22" />
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] theme-gold">
              Class-Filtered Server-Timed Exams
            </div>
            <h1 className="text-2xl font-bold theme-text">LLE Online Assessments</h1>
            <p className="text-xs theme-text-muted mt-0.5">
              Showing only assessments assigned to your enrolled class. Every completed assessment stays saved in your history.
            </p>
          </div>
          <GlassButton variant="ghost" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => void loadAll()}>
            Refresh
          </GlassButton>
        </div>
      </div>

      {/* Available Class Assessments */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold theme-text">Assigned to Your Class ({assessments.length})</h2>
        {loading ? (
          <GlassCard className="p-6 text-center text-xs theme-text-muted">Loading your class assessments…</GlassCard>
        ) : assessments.length === 0 ? (
          <GlassCard className="p-8">
            <EmptyState
              icon={<Clock className="w-9 h-9" />}
              title="No Published LLE Assessments for Your Class"
              description="When your teacher publishes an assessment for your class, it will appear here automatically."
            />
          </GlassCard>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {assessments.map((ass) => {
              const done = attemptByAssessment.get(ass.id);
              return (
                <GlassCard key={ass.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <StatusPill tone="gold">{ass.subjectCode}</StatusPill>
                        <StatusPill tone="neutral">{ass.cohortLabel}</StatusPill>
                      </div>
                      <h3 className="text-sm font-bold theme-text">{ass.title}</h3>
                      <p className="text-xs theme-text-muted mt-0.5">{ass.instructions}</p>
                    </div>
                    {done ? (
                      <StatusPill tone="green"><CheckCircle2 className="w-3 h-3" /> Submitted</StatusPill>
                    ) : (
                      <StatusPill tone="amber">Pending</StatusPill>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3 text-[11px] theme-text-soft">
                    <span>Duration: <strong>{ass.durationMinutes} min</strong></span>
                    <span>Questions: <strong>{ass.questionCount}</strong></span>
                    <span>Max Marks: <strong>{ass.maxMarks}</strong></span>
                  </div>
                  <div className="pt-2 border-t theme-border flex justify-end">
                    {done ? (
                      done.resultsPublished ? (
                        <GlassButton variant="gold" size="sm" icon={<Eye className="w-3.5 h-3.5" />} onClick={() => void openAttemptReview(done.id)}>
                          View Score &amp; Answers
                        </GlassButton>
                      ) : (
                        <span className="text-[11px] text-[#FCD48B] inline-flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5" /> Awaiting teacher review &amp; publish
                        </span>
                      )
                    ) : (
                      <GlassButton variant="primary" size="sm" icon={<Play className="w-3.5 h-3.5" />} onClick={() => void startAssessment(ass)}>
                        Start Assessment
                      </GlassButton>
                    )}
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}
      </div>

      {/* Persistent Assessment History */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold theme-text flex items-center gap-2">
          <History className="w-4 h-4 theme-gold" /> My Assessment History ({myAttempts.length})
        </h2>
        {myAttempts.length === 0 ? (
          <GlassCard className="p-6 text-xs theme-text-muted">
            No completed assessments yet. Once you submit an LLE exam, it will remain permanently stored here.
          </GlassCard>
        ) : (
          <div className="space-y-3">
            {myAttempts.map((att) => (
              <GlassCard key={att.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusPill tone="gold">{att.subjectCode}</StatusPill>
                    <span className="font-bold text-sm theme-text">{att.assessmentTitle}</span>
                    <StatusPill tone={att.status === 'Graded' ? 'green' : 'amber'}>{att.status}</StatusPill>
                  </div>
                  <div className="text-[11px] theme-text-muted">
                    {att.cohortLabel} · Submitted {att.submittedAt ? new Date(att.submittedAt).toLocaleString() : '—'}
                  </div>
                  {att.resultsPublished && att.feedback && (
                    <div className="text-[11px] text-[#DCFCE7] bg-status-green/12 border border-status-green/35 rounded-lg px-2.5 py-1.5 mt-1">
                      <strong>Teacher Feedback:</strong> {att.feedback}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {att.resultsPublished ? (
                    <>
                      <div className="text-right">
                        <div className="text-base font-bold theme-gold font-mono">
                          {att.totalScore ?? 0} / {att.maxMarks}
                        </div>
                        <div className="text-[10px] theme-text-muted">
                          Auto {att.autoScore ?? 0} + Manual {att.manualScore ?? 0}
                        </div>
                      </div>
                      <GlassButton variant="gold" size="sm" icon={<Eye className="w-3.5 h-3.5" />} onClick={() => void openAttemptReview(att.id)}>
                        Review
                      </GlassButton>
                    </>
                  ) : (
                    <StatusPill tone="neutral"><Lock className="w-3 h-3" /> Results Hidden</StatusPill>
                  )}
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </div>

      {/* Student Right/Wrong Answer Review Modal */}
      <GlassModal
        open={reviewLoading || Boolean(reviewDetail)}
        onClose={() => setReviewDetail(null)}
        title={reviewDetail ? `Result & Review — ${reviewDetail.assessmentTitle}` : 'Loading results…'}
        subtitle={reviewDetail ? `Total Score: ${reviewDetail.totalScore} / ${reviewDetail.maxMarks} (Auto: ${reviewDetail.autoScore} · Manual: ${reviewDetail.manualScore})` : undefined}
        size="lg"
      >
        {reviewLoading && !reviewDetail ? (
          <div className="p-6 text-center text-xs theme-text-muted">Loading your answers…</div>
        ) : reviewDetail ? (
          <div className="space-y-3 text-xs">
            {reviewDetail.feedback && (
              <div className="rounded-xl bg-status-green/12 border border-status-green/40 p-3 text-[#DCFCE7]">
                <strong>Teacher Feedback:</strong> {reviewDetail.feedback}
              </div>
            )}
            <div className="max-h-[55vh] overflow-y-auto space-y-2.5 pr-1">
              {reviewDetail.questions.map((q) => (
                <div key={q.questionId} className="rounded-xl theme-sub border theme-border p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <StatusPill tone="gold">Q{q.orderNo} · {q.type} ({q.maxMarks}m)</StatusPill>
                    {q.isCorrect === true && <StatusPill tone="green"><CheckCircle2 className="w-3 h-3" /> Right</StatusPill>}
                    {q.isCorrect === false && <StatusPill tone="red"><XCircle className="w-3 h-3" /> Wrong</StatusPill>}
                    {q.isCorrect === null && <StatusPill tone="amber">Teacher Graded</StatusPill>}
                  </div>
                  <p className="font-semibold theme-text">{q.prompt}</p>
                  <div className="grid sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-lg bg-black/25 p-2 border theme-border">
                      <span className="theme-text-muted block">Your Answer:</span>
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
          </div>
        ) : null}
      </GlassModal>
    </div>
  );
}
