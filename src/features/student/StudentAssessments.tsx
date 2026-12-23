import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Play,
  ArrowLeft,
  ArrowRight,
  Award,
} from 'lucide-react';
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader, Textarea } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentStudent, useErpStore } from '@/store/useErpStore';
import { formatDate, formatDateTime } from '@/utils/format';
import type { AssessmentAttempt, AssessmentRecord } from '@/types/erp';

export function StudentAssessments() {
  const student = useCurrentStudent();
  const assessments = useErpStore((s) => s.db.assessments);
  const attempts = useErpStore((s) => s.db.attempts);
  const subjects = useErpStore((s) => s.db.subjects);
  const submitAssessmentAttempt = useErpStore((s) => s.submitAssessmentAttempt);
  const pushToast = useErpStore((s) => s.pushToast);

  const [taking, setTaking] = useState<AssessmentRecord | null>(null);
  const [startedAt, setStartedAt] = useState<string>('');
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [viewingAttempt, setViewingAttempt] = useState<AssessmentAttempt | null>(null);

  useEffect(() => {
    if (!taking || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [taking, secondsLeft]);

  if (!student) return null;

  const myAssessments = assessments.filter(
    (a) =>
      a.programme === student.programme &&
      a.semester === student.semester &&
      a.division === student.division &&
      a.status !== 'Draft',
  );

  const startAssessment = (a: AssessmentRecord) => {
    setTaking(a);
    setStartedAt(new Date().toISOString());
    setQIndex(0);
    setAnswers({});
    setSecondsLeft(a.durationMinutes * 60);
    setViewingAttempt(null);
  };

  const finishAssessment = () => {
    if (!taking) return;
    const attempt = submitAssessmentAttempt({
      assessmentId: taking.id,
      studentId: student.id,
      answers,
      startedAt,
    });
    setTaking(null);
    setViewingAttempt(attempt);
    pushToast({
      title: 'Assessment submitted',
      description: `Objective score calculated: ${attempt.objectiveScore} marks.`,
      variant: 'success',
    });
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Active Quiz Taking Screen
  if (taking) {
    const question = taking.questions[qIndex];
    const answeredCount = taking.questions.filter((q) => answers[q.id] !== undefined && String(answers[q.id]).trim() !== '').length;

    return (
      <div className="space-y-5">
        <div className="bg-surface border border-border rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 sticky top-18 z-10 shadow-xs">
          <div>
            <p className="text-xs font-semibold text-secondary">LLE Assessment In Progress</p>
            <h1 className="text-lg font-bold font-heading text-ink">{taking.title}</h1>
          </div>
          <div className="flex items-center gap-3">
            <Badge tone="sage">
              {answeredCount} / {taking.questions.length} Answered
            </Badge>
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-sm font-bold border ${
                secondsLeft < 120
                  ? 'bg-danger-soft text-danger border-red-200'
                  : 'bg-forest text-white border-forest'
              }`}
            >
              <Clock className="h-4 w-4" />
              {formatTimer(secondsLeft)}
            </div>
            <Button variant="gold" size="sm" onClick={finishAssessment}>
              Submit Assessment
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Question Card */}
          <Card className="lg:col-span-3" padding="lg">
            <div className="flex items-center justify-between mb-3">
              <Badge tone={question.type === 'mcq' ? 'info' : 'gold'}>
                Question {qIndex + 1} · {question.type === 'mcq' ? 'Multiple Choice' : 'Short Answer'}
              </Badge>
              <span className="text-xs font-semibold text-muted">{question.marks} marks</span>
            </div>
            <p className="text-base font-semibold text-ink leading-relaxed mb-5">
              {question.prompt}
            </p>

            {question.type === 'mcq' && question.options ? (
              <div className="space-y-2.5">
                {question.options.map((opt, idx) => {
                  const selected = answers[question.id] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [question.id]: idx }))}
                      className={`w-full text-left p-3.5 rounded-lg border text-sm transition-colors cursor-pointer flex items-center gap-3 ${
                        selected
                          ? 'bg-sage-soft border-forest text-forest font-medium'
                          : 'bg-surface border-border hover:bg-ivory text-ink'
                      }`}
                    >
                      <span
                        className={`h-6 w-6 rounded-full border text-xs font-semibold flex items-center justify-center shrink-0 ${
                          selected
                            ? 'bg-forest text-white border-forest'
                            : 'border-border-strong text-muted'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <Textarea
                rows={5}
                label="Your Response"
                placeholder="Write a clear, concise answer…"
                value={typeof answers[question.id] === 'string' ? (answers[question.id] as string) : ''}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))}
              />
            )}

            <div className="flex items-center justify-between pt-6 mt-6 border-t border-border">
              <Button
                variant="outline"
                size="sm"
                disabled={qIndex === 0}
                leftIcon={<ArrowLeft className="h-4 w-4" />}
                onClick={() => setQIndex((i) => Math.max(0, i - 1))}
              >
                Previous
              </Button>
              {qIndex < taking.questions.length - 1 ? (
                <Button
                  size="sm"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                  onClick={() => setQIndex((i) => Math.min(taking.questions.length - 1, i + 1))}
                >
                  Save &amp; Next
                </Button>
              ) : (
                <Button variant="primary" size="sm" onClick={finishAssessment}>
                  Finish &amp; Submit
                </Button>
              )}
            </div>
          </Card>

          {/* Question Navigator */}
          <Card>
            <CardHeader title="Question Navigator" subtitle="Jump to any question" />
            <div className="grid grid-cols-5 gap-2">
              {taking.questions.map((q, idx) => {
                const isDone = answers[q.id] !== undefined && String(answers[q.id]).trim() !== '';
                const isCur = idx === qIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setQIndex(idx)}
                    className={`h-9 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      isCur
                        ? 'bg-forest text-white border-forest'
                        : isDone
                          ? 'bg-sage text-forest border-secondary/40'
                          : 'bg-ivory text-muted border-border hover:bg-sage-soft'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-muted mt-4 leading-relaxed">
              Answers are held automatically in this session until you click Submit Assessment.
            </p>
          </Card>
        </div>
      </div>
    );
  }

  // Result & Feedback View
  if (viewingAttempt) {
    const asg = assessments.find((a) => a.id === viewingAttempt.assessmentId);
    if (!asg) return null;
    const objMax = asg.questions.filter((q) => q.type === 'mcq').reduce((s, q) => s + q.marks, 0);
    return (
      <div className="space-y-5">
        <PageHeader
          eyebrow="Assessment Result"
          title={asg.title}
          subtitle={`Submitted on ${formatDateTime(viewingAttempt.submittedAt)}`}
          actions={
            <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={() => setViewingAttempt(null)}>
              Back to Assessments
            </Button>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <p className="text-xs text-muted">Objective Score (Auto-graded)</p>
            <p className="text-2xl font-bold font-heading text-forest mt-1 tabular-nums">
              {viewingAttempt.objectiveScore} / {objMax}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-muted">Evaluation Status</p>
            <div className="mt-2">
              <StatusBadge status={viewingAttempt.evaluated ? 'Evaluated' : 'Under Review'} />
            </div>
          </Card>
          <Card>
            <p className="text-xs text-muted">Total Score</p>
            <p className="text-2xl font-bold font-heading text-ink mt-1 tabular-nums">
              {viewingAttempt.totalScore !== undefined
                ? `${viewingAttempt.totalScore} / ${asg.totalMarks}`
                : 'Pending Short Ans.'}
            </p>
          </Card>
        </div>

        {viewingAttempt.feedback && (
          <Card className="bg-sage-soft/50 border-sage">
            <p className="text-xs font-semibold text-forest flex items-center gap-1.5">
              <Award className="h-4 w-4 text-gold-dark" /> Faculty Feedback
            </p>
            <p className="text-sm text-ink mt-1.5 leading-relaxed">{viewingAttempt.feedback}</p>
          </Card>
        )}

        <Card>
          <CardHeader title="Response Breakdown" />
          <div className="space-y-4">
            {asg.questions.map((q, idx) => {
              const userAns = viewingAttempt.answers[q.id];
              const isCorrect = q.type === 'mcq' && userAns === q.correctOptionIndex;
              return (
                <div key={q.id} className="p-4 rounded-lg border border-border bg-ivory/40">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-semibold text-ink">
                      Q{idx + 1}. {q.type === 'mcq' ? 'MCQ' : 'Short Answer'}
                    </span>
                    {q.type === 'mcq' ? (
                      <Badge tone={isCorrect ? 'success' : 'danger'}>
                        {isCorrect ? `Correct (+${q.marks})` : 'Incorrect (0)'}
                      </Badge>
                    ) : (
                      <Badge tone="warning">Faculty Graded ({q.marks}m)</Badge>
                    )}
                  </div>
                  <p className="text-sm text-ink font-medium">{q.prompt}</p>
                  {q.type === 'mcq' && q.options ? (
                    <div className="mt-2 text-xs space-y-1">
                      <p className="text-muted">
                        Your answer:{' '}
                        <strong className="text-ink">
                          {typeof userAns === 'number' ? q.options[userAns] : 'Unanswered'}
                        </strong>
                      </p>
                      {!isCorrect && q.correctOptionIndex !== undefined && (
                        <p className="text-success">
                          Correct answer: <strong>{q.options[q.correctOptionIndex]}</strong>
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="mt-2 text-xs space-y-1.5">
                      <p className="p-2.5 rounded bg-surface border border-border text-ink">
                        {String(userAns || 'No answer provided')}
                      </p>
                      {q.sampleAnswer && (
                        <p className="text-muted">
                          <strong className="text-secondary">Reference key:</strong> {q.sampleAnswer}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Digital Learning"
        title="LLE Assessments"
        subtitle="Take scheduled departmental quizzes with timer, question navigation, instant MCQ scoring, and faculty feedback."
      />

      {myAssessments.length === 0 ? (
        <EmptyState
          title="No LLE assessments scheduled"
          description="Published quizzes for your semester will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {myAssessments.map((asg) => {
            const sub = subjects.find((s) => s.id === asg.subjectId);
            const attempt = attempts.find(
              (at) => at.assessmentId === asg.id && at.studentId === student.id,
            );
            return (
              <Card key={asg.id} className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-secondary">
                        {sub?.code}
                      </span>
                      <Badge tone="neutral">{asg.durationMinutes} min</Badge>
                      <Badge tone="gold">{asg.totalMarks} marks</Badge>
                    </div>
                    <StatusBadge
                      status={
                        attempt
                          ? attempt.evaluated
                            ? 'Evaluated'
                            : 'Submitted'
                          : asg.status
                      }
                    />
                  </div>
                  <h3 className="text-base font-semibold font-heading text-ink mt-2.5">
                    {asg.title}
                  </h3>
                  <p className="text-xs text-muted mt-1">
                    {asg.questions.length} questions · Due {formatDate(asg.dueDate)}
                  </p>
                  <ul className="list-disc pl-5 mt-3 text-xs text-ink/85 space-y-1">
                    {asg.instructions.map((ins, i) => (
                      <li key={i}>{ins}</li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3 border-t border-border flex items-center justify-between gap-3">
                  {attempt ? (
                    <>
                      <div className="text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-success">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Attempted
                        </span>
                        <span className="text-muted ml-2">
                          {attempt.totalScore !== undefined
                            ? `Score: ${attempt.totalScore}/${asg.totalMarks}`
                            : `Obj: ${attempt.objectiveScore}`}
                        </span>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => setViewingAttempt(attempt)}>
                        View Result
                      </Button>
                    </>
                  ) : (
                    <>
                      <span className="text-xs text-muted">Ready to start</span>
                      <Button
                        size="sm"
                        leftIcon={<Play className="h-3.5 w-3.5" />}
                        onClick={() => startAssessment(asg)}
                      >
                        Start Assessment
                      </Button>
                    </>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
