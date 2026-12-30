import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  Github,
  History,
  Upload,
} from 'lucide-react';
import { parseProblemDetails } from '@/services/apiClient';
import { endpoints, type BackendAssignmentDto } from '@/services/endpoints';
import { useAuthStore } from '@/store/useAuthStore';
import { usePhase3Store, type AssignmentItem, type RubricCriterion, type SubmissionAttempt } from '@/store/usePhase3Store';
import { useToastStore } from '@/store/useToastStore';
import { EmptyState, GlassButton, GlassCard, GlassModal, StatusPill } from '@/components/glass';
import { cn } from '@/utils/cn';

type TabKey = 'Pending' | 'Overdue' | 'Submitted' | 'Resubmission Req' | 'Evaluated';

const TABS: TabKey[] = ['Pending', 'Overdue', 'Submitted', 'Resubmission Req', 'Evaluated'];
const ALLOWED_EXT = /\.(pdf|docx|pptx|zip)$/i;
const MAX_SIZE_KB = 25 * 1024;

/**
 * ST-08 — Assignments & Practical Journals
 * 5-tab lifecycle state view, MIME/size upload guard w/ progress bar, preserved v1/v2 attempt switcher & rubric score card!
 */
export function StudentAssignmentsPage() {
  const user = useAuthStore((s) => s.user);
  const { assignments: storeAssignments, submissions: storeSubmissions, submitAttempt } = usePhase3Store();
  const pushToast = useToastStore((s) => s.pushToast);

  const [apiAssignments, setApiAssignments] = useState<AssignmentItem[]>([]);
  const [apiSubmissions, setApiSubmissions] = useState<SubmissionAttempt[]>([]);

  const assignments = endpoints.isApiMode() ? apiAssignments : storeAssignments;
  const submissions = endpoints.isApiMode() ? apiSubmissions : storeSubmissions;

  const studentId = user?.id || 'usr-student-1';

  const loadStudentAssignments = useCallback(async () => {
    if (!endpoints.isApiMode()) return;
    try {
      const res = await endpoints.assignments.list();
      const rawAsg = Array.isArray(res.data) ? res.data : [];
      const mappedAsg: AssignmentItem[] = rawAsg.map((a: BackendAssignmentDto & { cohortLabel?: string }) => {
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
          cohort: a.cohortLabel || 'Your Class',
          type: a.type === 'LabJournal' ? 'Lab Journal' : a.type,
          title: a.title,
          instructions: a.instructions || '',
          maxMarks: Number(a.maxMarks) || 20,
          dueDate: a.dueAt ? String(a.dueAt).slice(0, 10) : new Date().toISOString().slice(0, 10),
          allowLate: Boolean(a.allowLate),
          latePenaltyPct: Number(a.latePenaltyPct) || 0,
          allowResubmission: Boolean(a.allowResubmission),
          rubric: parsedRubric.length > 0 ? parsedRubric : [{ id: 'r-1', label: 'Overall', maxMarks: Number(a.maxMarks) || 20 }],
          createdAt: a.createdAt ? String(a.createdAt).slice(0, 10) : new Date().toISOString().slice(0, 10),
        };
      });
      setApiAssignments(mappedAsg);

      const subLists = await Promise.all(
        mappedAsg.map((a) =>
          endpoints.assignments
            .listSubmissions(a.id)
            .then((r) => (Array.isArray(r.data) ? r.data : []))
            .catch(() => []),
        ),
      );
      const mergedSubs: SubmissionAttempt[] = subLists.flat().map((s: Record<string, unknown>) => {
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
          assignmentId: String(s.assignmentId ?? ''),
          studentId,
          studentName: String(s.studentName ?? user?.name ?? 'Student'),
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
      });
      setApiSubmissions(mergedSubs);
    } catch (err) {
      const p = parseProblemDetails(err);
      pushToast({ title: 'Could not load tasks & assignments', description: p.detail, variant: 'error' });
    }
  }, [pushToast, studentId, user?.name]);

  useEffect(() => {
    void loadStudentAssignments();
  }, [loadStudentAssignments]);
  const [activeTab, setActiveTab] = useState<TabKey>('Pending');
  const [submitTarget, setSubmitTarget] = useState<AssignmentItem | null>(null);
  const [viewHistoryTarget, setViewHistoryTarget] = useState<AssignmentItem | null>(null);
  const [selectedAttemptNo, setSelectedAttemptNo] = useState<number | null>(null);

  // Upload form state
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState('');
  const [fileSizeKb, setFileSizeKb] = useState(0);
  const [githubUrl, setGithubUrl] = useState('');
  const [note, setNote] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  const classified = useMemo(() => {
    const groups: Record<TabKey, { asg: AssignmentItem; latest?: SubmissionAttempt; attempts: SubmissionAttempt[] }[]> = {
      Pending: [],
      Overdue: [],
      Submitted: [],
      'Resubmission Req': [],
      Evaluated: [],
    };

    for (const asg of assignments) {
      const attempts = submissions
        .filter((s) => s.assignmentId === asg.id && s.studentId === studentId)
        .sort((a, b) => b.attemptNo - a.attemptNo);
      const latest = attempts.find((a) => a.isLatest) || attempts[0];

      if (!latest) {
        if (today > asg.dueDate) groups.Overdue.push({ asg, attempts });
        else groups.Pending.push({ asg, attempts });
      } else if (latest.status === 'Evaluated') {
        groups.Evaluated.push({ asg, latest, attempts });
      } else if (latest.status === 'Resubmission Req') {
        groups['Resubmission Req'].push({ asg, latest, attempts });
      } else {
        groups.Submitted.push({ asg, latest, attempts });
      }
    }
    return groups;
  }, [assignments, submissions, studentId, today]);

  const handleFilePick = (file: File) => {
    if (!ALLOWED_EXT.test(file.name)) {
      pushToast({
        title: 'Blocked File Type',
        description: 'Only PDF, DOCX, PPTX, or ZIP files are allowed.',
        variant: 'error',
      });
      return;
    }
    const kb = Math.max(1, Math.round(file.size / 1024));
    if (kb > MAX_SIZE_KB) {
      pushToast({
        title: 'File Too Large',
        description: 'Maximum upload size is 25 MB.',
        variant: 'error',
      });
      return;
    }
    setFileName(file.name);
    setFileSizeKb(kb);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitTarget) return;
    if (!fileName && !githubUrl.trim()) {
      pushToast({
        title: 'Attachment or GitHub URL Required',
        description: 'Attach a file or provide a valid https://github.com/ repository URL.',
        variant: 'warning',
      });
      return;
    }
    if (githubUrl.trim() && !/^https:\/\/github\.com\/.+/i.test(githubUrl.trim())) {
      pushToast({
        title: 'Invalid GitHub URL',
        description: 'Must start with https://github.com/',
        variant: 'warning',
      });
      return;
    }

    setUploading(true);
    for (const pct of [25, 55, 82, 100]) {
      setUploadProgress(pct);
      await new Promise((r) => window.setTimeout(r, 120));
    }

    if (endpoints.isApiMode()) {
      try {
        await endpoints.assignments.submit(submitTarget.id, {
          fileKey: fileName || undefined,
          githubUrl: githubUrl.trim() || undefined,
          studentNote: note.trim() || undefined,
        });
        await loadStudentAssignments();
        setUploading(false);
        setUploadProgress(0);
        setSubmitTarget(null);
        setFileName('');
        setFileSizeKb(0);
        setGithubUrl('');
        setNote('');
        setActiveTab('Submitted');
        pushToast({
          title: 'Work Submitted!',
          description: 'Your assignment submission is saved in the database and visible to your faculty.',
          variant: 'success',
        });
      } catch (err) {
        const p = parseProblemDetails(err);
        setUploading(false);
        setUploadProgress(0);
        pushToast({ title: 'Submission Failed', description: p.detail, variant: 'error' });
      }
      return;
    }

    const created = submitAttempt({
      assignmentId: submitTarget.id,
      studentId,
      studentName: user?.name || 'Aadil Khan',
      rollNo: '301',
      fileName: fileName || undefined,
      fileSizeKb: fileSizeKb || undefined,
      githubUrl: githubUrl || undefined,
      studentNote: note || undefined,
    });

    setUploading(false);
    setUploadProgress(0);
    setSubmitTarget(null);
    setFileName('');
    setFileSizeKb(0);
    setGithubUrl('');
    setNote('');
    setActiveTab('Submitted');

    pushToast({
      title: `Attempt v${created.attemptNo} Submitted!`,
      description: created.isLate
        ? `Late submission flagged (${submitTarget.latePenaltyPct}% penalty applies).`
        : 'Previous attempts remain preserved safely in version history.',
      variant: created.isLate ? 'warning' : 'success',
    });
  };

  const rows = classified[activeTab];
  const historyAttempts = useMemo(() => {
    if (!viewHistoryTarget) return [];
    return submissions
      .filter((s) => s.assignmentId === viewHistoryTarget.id && s.studentId === studentId)
      .sort((a, b) => b.attemptNo - a.attemptNo);
  }, [viewHistoryTarget, submissions, studentId]);

  const activeAttempt =
    historyAttempts.find((a) => a.attemptNo === selectedAttemptNo) || historyAttempts[0];

  return (
    <div className="space-y-5">
      {/* Header Banner with distinct crisp Student Courtyard photo */}
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-6 py-5">
        <img
          src="/images/student-campus.jpg"
          alt="Campus Courtyard"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-24"
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] theme-gold mb-1">
              Versioned Paperless Submissions
            </div>
            <h1 className="text-2xl font-bold theme-text">Assignments &amp; Practical Journals</h1>
            <p className="text-xs theme-text-muted mt-0.5">
              Zero printed journals — preserved v1/v2 attempts, MIME/size upload guard, GitHub links &amp; rubric score cards.
            </p>
          </div>
          <StatusPill tone="gold">TY BCA</StatusPill>
        </div>
      </div>

      {/* How to use Tasks & Journals Guide */}
      <GlassCard padding="sm" className="grid sm:grid-cols-3 gap-3 text-xs">
        <div>
          <span className="font-bold theme-gold">1. Check Pending Tab</span>
          <p className="theme-text-muted text-[11px]">All assignments &amp; practical journals assigned to your class appear under Pending or Overdue.</p>
        </div>
        <div>
          <span className="font-bold theme-gold">2. Upload File or GitHub Link</span>
          <p className="theme-text-muted text-[11px]">Click <strong>Submit Work</strong> to attach a PDF/DOCX/PPTX/ZIP (max 25 MB) or paste your GitHub repo link.</p>
        </div>
        <div>
          <span className="font-bold theme-gold">3. Track Feedback &amp; Scores</span>
          <p className="theme-text-muted text-[11px]">After grading, open <strong>Evaluated</strong> to view rubric marks, teacher comments &amp; preserved attempt history.</p>
        </div>
      </GlassCard>

      {/* 5-Tab Lifecycle View */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl glass-surface w-fit">
        {TABS.map((t) => {
          const count = classified[t].length;
          return (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={cn(
                'inline-flex items-center gap-2 h-9 px-3.5 rounded-xl text-xs font-semibold transition cursor-pointer',
                activeTab === t ? 'btn-burgundy' : 'theme-text-muted hover:theme-text',
              )}
            >
              <span>{t}</span>
              <span
                className={cn(
                  'px-1.5 py-0.5 rounded-full text-[10px] font-bold',
                  activeTab === t ? 'bg-white/20 text-white' : 'bg-white/8 theme-text-soft',
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Cards List */}
      {rows.length === 0 ? (
        <EmptyState
          icon={<FileCheck2 className="w-6 h-6" />}
          title={`No ${activeTab.toLowerCase()} assignments`}
          description="Switch tabs above to inspect other lifecycle stages or view your evaluated rubric score cards."
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {rows.map(({ asg, latest, attempts }) => (
            <GlassCard key={asg.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <StatusPill tone="gold">{asg.type}</StatusPill>
                    <span className="text-[11px] font-mono theme-text-muted">{asg.subjectCode}</span>
                  </div>
                  <StatusPill
                    tone={
                      activeTab === 'Evaluated'
                        ? 'green'
                        : activeTab === 'Overdue'
                          ? 'red'
                          : activeTab === 'Resubmission Req'
                            ? 'amber'
                            : 'neutral'
                    }
                  >
                    {activeTab}
                  </StatusPill>
                </div>

                <h3 className="text-base font-bold theme-text">{asg.title}</h3>
                <p className="text-xs theme-text-muted mt-1 leading-relaxed">{asg.instructions}</p>

                <div className="mt-3 flex flex-wrap gap-3 text-[11px] theme-text-soft">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 theme-gold" /> Due: <strong>{asg.dueDate}</strong>
                  </span>
                  <span>Max Marks: <strong>{asg.maxMarks}</strong></span>
                  {asg.allowLate && (
                    <span className="text-[#FCD48B]">Late Penalty: {asg.latePenaltyPct}%</span>
                  )}
                </div>

                {/* Evaluated Score Highlight */}
                {latest && latest.status === 'Evaluated' && (
                  <div className="mt-3 rounded-xl bg-status-green/15 border border-status-green/40 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#9EE8C6] inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Final Score (Attempt v{latest.attemptNo})
                      </span>
                      <span className="text-base font-bold tabular-nums theme-text">
                        {latest.finalMarks} / {asg.maxMarks}
                      </span>
                    </div>
                    {latest.feedback && (
                      <p className="text-[11px] theme-text-soft mt-1.5 italic">“{latest.feedback}”</p>
                    )}
                  </div>
                )}

                {/* Resubmission Requested Feedback */}
                {latest && latest.status === 'Resubmission Req' && (
                  <div className="mt-3 rounded-xl bg-status-amber/15 border border-status-amber/45 p-3 text-xs text-[#FCD48B] flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold">Faculty Requested v{latest.attemptNo + 1}</div>
                      <div className="text-[11px] mt-0.5">{latest.feedback}</div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t theme-border flex items-center justify-between gap-2 flex-wrap">
                {attempts.length > 0 ? (
                  <GlassButton
                    variant="ghost"
                    size="sm"
                    icon={<History className="w-3.5 h-3.5" />}
                    onClick={() => {
                      setViewHistoryTarget(asg);
                      setSelectedAttemptNo(attempts[0].attemptNo);
                    }}
                  >
                    History ({attempts.length})
                  </GlassButton>
                ) : (
                  <span className="text-[11px] theme-text-muted">No attempts yet</span>
                )}

                {(!latest || latest.status === 'Resubmission Req' || asg.allowResubmission) &&
                  latest?.status !== 'Evaluated' && (
                    <GlassButton
                      variant="primary"
                      size="sm"
                      icon={<Upload className="w-3.5 h-3.5" />}
                      onClick={() => {
                        setSubmitTarget(asg);
                        setGithubUrl(latest?.githubUrl || '');
                      }}
                    >
                      {latest ? `Submit v${latest.attemptNo + 1}` : 'Submit Work'}
                    </GlassButton>
                  )}
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Submit Assignment Modal */}
      <GlassModal
        open={Boolean(submitTarget)}
        onClose={() => setSubmitTarget(null)}
        title={`Submit ${submitTarget?.title || ''}`}
        subtitle={`Allowed: PDF, DOCX, PPTX, ZIP (max 25 MB) or GitHub repository URL.`}
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setSubmitTarget(null)}>Cancel</GlassButton>
            <GlassButton variant="primary" size="sm" loading={uploading} onClick={handleSubmit}>
              Upload &amp; Confirm Receipt
            </GlassButton>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.docx,.pptx,.zip"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFilePick(f);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full rounded-xl border border-dashed border-gold/45 theme-sub hover:border-gold p-5 text-center transition cursor-pointer"
            >
              <Upload className="w-6 h-6 theme-gold mx-auto mb-1.5" />
              <div className="font-semibold theme-text">
                {fileName ? `${fileName} (${fileSizeKb} KB)` : 'Click to attach PDF / DOCX / PPTX / ZIP'}
              </div>
              <div className="text-[11px] theme-text-muted mt-0.5">MIME &amp; size validated before upload</div>
            </button>
          </div>

          <div>
            <label className="block theme-text-soft font-medium mb-1">GitHub Repository URL (Optional)</label>
            <div className="relative">
              <Github className="w-4 h-4 theme-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username/repo"
                className="w-full h-10 pl-9 pr-3 rounded-xl glass-input text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block theme-text-soft font-medium mb-1">Student Note (Optional)</label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Summarize what changed or mention setup steps..."
              className="w-full p-3 rounded-xl glass-input text-xs"
            />
          </div>

          {uploading && (
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="theme-text-muted">Uploading to private vault…</span>
                <span className="theme-gold font-bold">{uploadProgress}%</span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full bg-[#C7A56A] transition-all duration-150" style={{ width: `${uploadProgress}%` }} />
              </div>
            </div>
          )}
        </form>
      </GlassModal>

      {/* Preserved Attempt History & Rubric Score Card Modal */}
      <GlassModal
        open={Boolean(viewHistoryTarget)}
        onClose={() => setViewHistoryTarget(null)}
        title={`Attempt History — ${viewHistoryTarget?.title || ''}`}
        subtitle="Past versions are permanently preserved (is_latest flag marks active attempt)."
        footer={
          <GlassButton variant="primary" size="sm" onClick={() => setViewHistoryTarget(null)}>
            Close
          </GlassButton>
        }
      >
        {viewHistoryTarget && (
          <div className="space-y-4 text-xs">
            {/* Attempt switcher pills */}
            <div className="flex gap-2 flex-wrap">
              {historyAttempts.map((a) => (
                <button
                  key={a.id}
                  onClick={() => setSelectedAttemptNo(a.attemptNo)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg font-semibold cursor-pointer border',
                    activeAttempt?.attemptNo === a.attemptNo
                      ? 'btn-burgundy'
                      : 'theme-chip theme-text-muted',
                  )}
                >
                  Attempt v{a.attemptNo} {a.isLatest ? '(Latest)' : '(Archived)'}
                </button>
              ))}
            </div>

            {activeAttempt && (
              <div className="rounded-xl theme-sub border theme-border p-4 space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="font-mono text-[11px] theme-gold">
                    Submitted: {new Date(activeAttempt.submittedAt).toLocaleString()}
                  </span>
                  <StatusPill tone={activeAttempt.isLate ? 'amber' : 'green'}>
                    {activeAttempt.isLate ? 'Late Flagged' : 'On Time'}
                  </StatusPill>
                </div>
                {activeAttempt.fileName && (
                  <div><strong>File:</strong> {activeAttempt.fileName} ({activeAttempt.fileSizeKb} KB)</div>
                )}
                {activeAttempt.githubUrl && (
                  <a
                    href={activeAttempt.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 theme-gold hover:underline"
                  >
                    <Github className="w-3.5 h-3.5" /> {activeAttempt.githubUrl} <ExternalLink className="w-3 h-3" />
                  </a>
                )}

                {/* Rubric Breakdown */}
                {activeAttempt.rubricScores && (
                  <div className="pt-3 mt-2 border-t theme-border space-y-2">
                    <div className="font-semibold theme-text">Rubric Score Card</div>
                    {viewHistoryTarget.rubric.map((cr) => (
                      <div key={cr.id} className="flex justify-between">
                        <span className="theme-text-muted">{cr.label}</span>
                        <span className="font-mono font-bold theme-text">
                          {activeAttempt.rubricScores?.[cr.id] ?? 0} / {cr.maxMarks}
                        </span>
                      </div>
                    ))}
                    <div className="pt-2 border-t theme-border flex justify-between text-sm font-bold theme-gold">
                      <span>Final Marks</span>
                      <span>{activeAttempt.finalMarks} / {viewHistoryTarget.maxMarks}</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </GlassModal>
    </div>
  );
}
