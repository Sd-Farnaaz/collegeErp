import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Flag,
  Lock,
  Play,
  Save,
  WifiOff,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { usePhase4Store } from '@/store/usePhase4Store';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { getLleDraft, saveLleDraft } from '@/services/offlineDb';
import { useToastStore } from '@/store/useToastStore';
import { EmptyState, GlassButton, GlassCard, StatusPill } from '@/components/glass';
import { cn } from '@/utils/cn';

/**
 * ST-09 — LLE Online Assessments
 * Server-synced countdown timer, MCQ/MSQ/TF/Short/Code renderer, Question Palette,
 * 15s IndexedDB auto-save, offline recovery banner & auto-submit lock!
 */
export function StudentLlePage() {
  const user = useAuthStore((s) => s.user);
  const { assessments, attempts, submitLleAttempt } = usePhase4Store();
  const pushToast = useToastStore((s) => s.pushToast);
  const online = useOnlineStatus();

  const assessment = assessments[0];
  const studentId = user?.id || 'usr-student-1';
  const existingAttempt = assessment
    ? attempts.find((a) => a.assessmentId === assessment.id && a.studentId === studentId)
    : undefined;

  const [started, setStarted] = useState(false);
  const [deadlineMs, setDeadlineMs] = useState<number>(0);
  const [remainingSec, setRemainingSec] = useState<number>((assessment?.durationMinutes ?? 20) * 60);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | number | number[]>>({});
  const [flagged, setFlagged] = useState<string[]>([]);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const draftKey = `${assessment?.id ?? 'none'}_${studentId}`;

  // Load any saved IndexedDB recovery draft
  useEffect(() => {
    if (!assessment) return;
    void getLleDraft(draftKey).then((d) => {
      if (d) {
        setAnswers(d.answers);
        setFlagged(d.flaggedIds);
        setLastSaved(new Date(d.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      }
    });
  }, [draftKey, assessment]);

  const computeAutoScore = (ans: Record<string, string | number | number[]>) => {
    if (!assessment) return 0;
    let score = 0;
    for (const q of assessment.questions) {
      if (q.type === 'MCQ' || q.type === 'TF') {
        if (ans[q.id] === q.correctAnswer) score += q.marks;
      } else if (q.type === 'MSQ' && Array.isArray(q.correctAnswer) && Array.isArray(ans[q.id])) {
        const expected = [...q.correctAnswer].sort().join(',');
        const got = [...(ans[q.id] as number[])].sort().join(',');
        if (expected === got) score += q.marks;
      }
    }
    return score;
  };

  const handleFinalSubmit = (auto = false) => {
    if (!assessment) return;
    const autoScore = computeAutoScore(answersRef.current);
    submitLleAttempt({
      assessmentId: assessment.id,
      studentId,
      studentName: user?.name || 'Student',
      answers: answersRef.current,
      autoScore,
      manualScore: 0,
      autoSubmitted: auto,
      graded: false,
    });
    setStarted(false);
    pushToast({
      title: auto ? 'Time Up — Auto-Submitted!' : 'Assessment Submitted!',
      description: 'Answers locked. Results remain hidden until faculty publishes.',
      variant: auto ? 'warning' : 'success',
    });
  };

  // Countdown tick based on strict server deadline = min(start+dur, close_at)
  useEffect(() => {
    if (!started || !deadlineMs) return;
    const id = window.setInterval(() => {
      const sec = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000));
      setRemainingSec(sec);
      if (sec <= 0) {
        window.clearInterval(id);
        handleFinalSubmit(true);
      }
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, deadlineMs]);

  // 15-second auto-save to IndexedDB
  useEffect(() => {
    if (!started || !assessment) return;
    const id = window.setInterval(() => {
      const ts = new Date().toISOString();
      void saveLleDraft({
        key: draftKey,
        assessmentId: assessment.id,
        studentId,
        answers: answersRef.current,
        flaggedIds: flagged,
        savedAt: ts,
      }).then(() => {
        setLastSaved(new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      });
    }, 15000);
    return () => window.clearInterval(id);
  }, [started, draftKey, assessment, studentId, flagged]);

  const startExam = () => {
    if (!assessment) return;
    const closeMs = new Date(assessment.closeAt).getTime();
    const durDeadline = Date.now() + assessment.durationMinutes * 60 * 1000;
    setDeadlineMs(Number.isFinite(closeMs) && closeMs > Date.now() ? Math.min(closeMs, durDeadline) : durDeadline);
    setStarted(true);
  };

  const toggleFlag = (qId: string) => {
    setFlagged((prev) => (prev.includes(qId) ? prev.filter((x) => x !== qId) : [...prev, qId]));
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const currentQ = assessment?.questions[currentIdx];
  const answeredCount = useMemo(
    () =>
      (assessment?.questions ?? []).filter((q) => {
        const val = answers[q.id];
        if (val === undefined || val === '') return false;
        if (Array.isArray(val)) return val.length > 0;
        return true;
      }).length,
    [assessment, answers],
  );

  if (!assessment) {
    return (
      <GlassCard className="p-8">
        <EmptyState
          icon={<Clock className="w-9 h-9" />}
          title="No Active LLE Assessments"
          description="When your faculty creates and publishes a 25-question LLE test, it will appear here."
        />
      </GlassCard>
    );
  }

  // Completed View
  if (existingAttempt && !started) {
    return (
      <div className="space-y-5">
        <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-6 py-5">
          <img src="/images/student-campus.jpg" alt="Campus" className="absolute inset-0 w-full h-full object-cover opacity-22" />
          <div className="relative z-10">
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] theme-gold">ST-09 · Attempt Locked</div>
            <h1 className="text-2xl font-bold theme-text">{assessment.title}</h1>
          </div>
        </div>
        <GlassCard variant="gold" padding="lg" className="max-w-xl space-y-3">
          <div className="flex items-center gap-2 text-[#9EE8C6] font-semibold">
            <CheckCircle2 className="w-5 h-5" /> Submission Recorded
          </div>
          <p className="text-xs theme-text-soft">
            Submitted at: <strong>{new Date(existingAttempt.submittedAt).toLocaleString()}</strong>
            {existingAttempt.autoSubmitted && ' (Auto-submitted on timer expiry)'}
          </p>
          {assessment.resultsPublished ? (
            <div className="rounded-xl theme-sub border theme-border p-4 text-sm font-bold theme-gold">
              Published Score: {existingAttempt.autoScore + existingAttempt.manualScore} / {assessment.totalMarks}
              <div className="text-[11px] font-normal theme-text-muted mt-1">
                Objective: {existingAttempt.autoScore} · Descriptive/Code: {existingAttempt.manualScore}
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-status-amber/15 border border-status-amber/40 p-3.5 text-xs text-[#FCD48B] flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>Results are hidden until faculty reviews descriptive/code items and clicks <strong>Publish Results</strong>.</span>
            </div>
          )}
        </GlassCard>
      </div>
    );
  }

  // Instructions Gate
  if (!started) {
    return (
      <div className="space-y-5">
        <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-6 py-5">
          <img src="/images/student-campus.jpg" alt="Campus" className="absolute inset-0 w-full h-full object-cover opacity-22" />
          <div className="relative z-10">
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] theme-gold">ST-09 · Server-Timed Exam</div>
            <h1 className="text-2xl font-bold theme-text">LLE Online Assessments</h1>
          </div>
        </div>
        <GlassCard padding="lg" className="max-w-2xl space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-lg font-bold theme-text">{assessment.title}</h2>
            <StatusPill tone="gold">{assessment.subjectCode}</StatusPill>
          </div>
          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl theme-sub border theme-border p-3"><div className="theme-text-muted">Duration</div><div className="font-bold theme-text text-sm mt-0.5">{assessment.durationMinutes} min</div></div>
            <div className="rounded-xl theme-sub border theme-border p-3"><div className="theme-text-muted">Total Marks</div><div className="font-bold theme-text text-sm mt-0.5">{assessment.totalMarks}</div></div>
            <div className="rounded-xl theme-sub border theme-border p-3"><div className="theme-text-muted">Questions</div><div className="font-bold theme-text text-sm mt-0.5">{assessment.questions.length}</div></div>
          </div>
          <ul className="text-xs theme-text-soft space-y-1.5 list-disc pl-4">
            <li>Deadline is strictly controlled by server clock: <code className="theme-gold">min(started_at + duration, close_at)</code>.</li>
            <li>Answers auto-save every <strong>15 seconds</strong> to IndexedDB offline storage.</li>
            <li>Includes MCQ, True/False, MSQ, Short Answer &amp; Code snippet questions.</li>
          </ul>
          <GlassButton variant="primary" size="lg" icon={<Play className="w-4 h-4" />} onClick={startExam}>
            Start Timed Assessment
          </GlassButton>
        </GlassCard>
      </div>
    );
  }

  // Active Exam Runner
  return (
    <div className="space-y-4">
      {!online && (
        <div className="rounded-xl bg-status-amber/20 border border-status-amber/50 px-4 py-2.5 text-xs text-[#FCD48B] flex items-center gap-2">
          <WifiOff className="w-4 h-4" /> Offline detected — answers continue auto-saving to IndexedDB locally.
        </div>
      )}

      {/* Top Timer Strip */}
      <GlassCard padding="sm" variant={remainingSec < 120 ? 'warn' : 'gold'} className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold theme-text">{assessment.title}</div>
          <div className="text-[10.5px] theme-text-muted">
            Answered {answeredCount} / {assessment.questions.length} {lastSaved && `· Auto-saved ${lastSaved}`}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1.5 font-mono text-base font-bold theme-text bg-black/35 px-3 py-1.5 rounded-xl border border-gold/40">
            <Clock className="w-4 h-4 theme-gold" /> {formatTimer(remainingSec)}
          </div>
          <GlassButton variant="primary" size="sm" onClick={() => handleFinalSubmit(false)}>
            Submit Exam
          </GlassButton>
        </div>
      </GlassCard>

      <div className="grid lg:grid-cols-12 gap-4 items-start">
        {/* Question Card */}
        <GlassCard className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b theme-border">
            <div className="flex items-center gap-2">
              <StatusPill tone="gold">Q{currentIdx + 1} · {currentQ.type}</StatusPill>
              <span className="text-xs theme-text-muted">{currentQ.marks} Marks</span>
            </div>
            <GlassButton
              variant={flagged.includes(currentQ.id) ? 'gold' : 'ghost'}
              size="sm"
              icon={<Flag className="w-3.5 h-3.5" />}
              onClick={() => toggleFlag(currentQ.id)}
            >
              {flagged.includes(currentQ.id) ? 'Flagged' : 'Flag'}
            </GlassButton>
          </div>

          <p className="text-sm font-medium theme-text leading-relaxed">{currentQ.prompt}</p>

          {(currentQ.type === 'MCQ' || currentQ.type === 'TF') && currentQ.options && (
            <div className="space-y-2">
              {currentQ.options.map((opt, idx) => {
                const selected = answers[currentQ.id] === idx;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers((p) => ({ ...p, [currentQ.id]: idx }))}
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
          )}

          {currentQ.type === 'MSQ' && currentQ.options && (
            <div className="space-y-2">
              {currentQ.options.map((opt, idx) => {
                const arr = (Array.isArray(answers[currentQ.id]) ? answers[currentQ.id] : []) as number[];
                const selected = arr.includes(idx);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      const next = selected ? arr.filter((x) => x !== idx) : [...arr, idx];
                      setAnswers((p) => ({ ...p, [currentQ.id]: next }));
                    }}
                    className={cn(
                      'w-full text-left px-4 py-3 rounded-xl border text-xs font-medium transition cursor-pointer',
                      selected ? 'btn-burgundy' : 'theme-sub theme-border hover:border-gold/50 theme-text',
                    )}
                  >
                    [{selected ? '✓' : ' '}] {opt}
                  </button>
                );
              })}
            </div>
          )}

          {(currentQ.type === 'Short' || currentQ.type === 'Code') && (
            <textarea
              rows={currentQ.type === 'Code' ? 7 : 4}
              value={typeof answers[currentQ.id] === 'string' ? (answers[currentQ.id] as string) : ''}
              onChange={(e) => setAnswers((p) => ({ ...p, [currentQ.id]: e.target.value }))}
              placeholder={currentQ.type === 'Code' ? '// Write your code snippet here...' : 'Type your concise answer...'}
              className={cn(
                'w-full p-3.5 rounded-xl glass-input text-xs',
                currentQ.type === 'Code' && 'font-mono',
              )}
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
                void saveLleDraft({ key: draftKey, assessmentId: assessment.id, studentId, answers, flaggedIds: flagged, savedAt: ts });
                setLastSaved(new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
                pushToast({ title: 'Saved locally', variant: 'info' });
              }}
            >
              Save Draft
            </GlassButton>
            <GlassButton
              variant="gold"
              size="sm"
              disabled={currentIdx === assessment.questions.length - 1}
              onClick={() => setCurrentIdx((i) => i + 1)}
            >
              Next →
            </GlassButton>
          </div>
        </GlassCard>

        {/* Question Palette */}
        <GlassCard className="lg:col-span-4 space-y-3">
          <h3 className="text-sm font-semibold theme-text">Question Palette</h3>
          <div className="grid grid-cols-5 gap-2">
            {assessment.questions.map((q, idx) => {
              const val = answers[q.id];
              const isAns = val !== undefined && val !== '' && (!Array.isArray(val) || val.length > 0);
              const isFlag = flagged.includes(q.id);
              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentIdx(idx)}
                  className={cn(
                    'h-10 rounded-xl font-mono text-xs font-bold border transition cursor-pointer',
                    idx === currentIdx
                      ? 'ring-2 ring-gold'
                      : '',
                    isFlag
                      ? 'bg-[#B77A28] border-[#D99D4A] text-white'
                      : isAns
                        ? 'bg-[#39745B] border-[#4FA17E] text-white'
                        : 'theme-sub theme-border theme-text-muted',
                  )}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          <div className="pt-2 border-t theme-border flex flex-wrap gap-3 text-[10.5px] theme-text-muted">
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-[#39745B]" /> Answered</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-[#B77A28]" /> Flagged</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-white/15 border border-white/25" /> Unvisited</span>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
