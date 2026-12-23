import { useState } from 'react';
import { ExternalLink, FileCheck2, Send, CheckCircle2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FileUploadDemo,
  Input,
  Modal,
  PageHeader,
  Tabs,
  Textarea,
  type SelectedDemoFile,
} from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentStudent, useErpStore } from '@/store/useErpStore';
import { formatDate, formatDateTime, isValidUrl, todayIso } from '@/utils/format';
import type { AssignmentRecord, StudentSubmissionState } from '@/types/erp';

export function StudentAssignments() {
  const student = useCurrentStudent();
  const assignments = useErpStore((s) => s.db.assignments);
  const submissions = useErpStore((s) => s.db.submissions);
  const subjects = useErpStore((s) => s.db.subjects);
  const faculty = useErpStore((s) => s.db.faculty);
  const submitAssignment = useErpStore((s) => s.submitAssignment);
  const pushToast = useErpStore((s) => s.pushToast);

  const [tab, setTab] = useState<'all' | StudentSubmissionState>('all');
  const [activeAssignment, setActiveAssignment] = useState<AssignmentRecord | null>(null);
  const [file, setFile] = useState<SelectedDemoFile | null>(null);
  const [githubUrl, setGithubUrl] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  if (!student) return null;

  const list = assignments
    .filter(
      (a) =>
        a.status === 'Published' &&
        a.programme === student.programme &&
        a.semester === student.semester &&
        a.division === student.division,
    )
    .map((assignment) => {
      const history = submissions
        .filter((s) => s.assignmentId === assignment.id && s.studentId === student.id)
        .sort((a, b) => b.attempt - a.attempt);
      const latest = history[0];
      let state: StudentSubmissionState = 'Pending';
      if (latest?.marks !== undefined) state = 'Evaluated';
      else if (latest) state = 'Submitted';
      else if (assignment.dueDate < todayIso()) state = 'Overdue';
      return { assignment, history, latest, state };
    });

  const filtered = tab === 'all' ? list : list.filter((i) => i.state === tab);

  const openSubmitModal = (a: AssignmentRecord) => {
    setActiveAssignment(a);
    setFile(null);
    setGithubUrl('');
    setNote('');
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssignment) return;
    if (!file && !githubUrl.trim()) {
      setFormError('Please select a file or provide a GitHub repository URL.');
      return;
    }
    if (githubUrl.trim() && !isValidUrl(githubUrl.trim())) {
      setFormError('Please enter a valid URL starting with https://');
      return;
    }
    submitAssignment({
      assignmentId: activeAssignment.id,
      studentId: student.id,
      fileName: file?.name,
      fileSize: file?.size,
      githubUrl: githubUrl.trim() || undefined,
      note: note.trim() || undefined,
    });
    setActiveAssignment(null);
    pushToast({
      title: 'Assignment submitted',
      description: `${activeAssignment.title} is now visible to faculty for evaluation.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Digital Learning"
        title="Assignments & Practicals"
        subtitle="Submit work via simulated file selection and GitHub links. Faculty evaluations sync immediately."
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'all', label: 'All', count: list.length },
          { value: 'Pending', label: 'Pending', count: list.filter((x) => x.state === 'Pending').length },
          { value: 'Overdue', label: 'Overdue', count: list.filter((x) => x.state === 'Overdue').length },
          { value: 'Submitted', label: 'Submitted', count: list.filter((x) => x.state === 'Submitted').length },
          { value: 'Evaluated', label: 'Evaluated', count: list.filter((x) => x.state === 'Evaluated').length },
        ]}
      />

      {filtered.length === 0 ? (
        <EmptyState
          title="No assignments in this category"
          description="Switch tabs to view all assigned tasks."
          icon={<FileCheck2 className="h-5 w-5" />}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map(({ assignment, latest, history, state }) => {
            const sub = subjects.find((s) => s.id === assignment.subjectId);
            const fac = faculty.find((f) => f.id === assignment.facultyId);
            const canSubmit =
              state === 'Pending' ||
              state === 'Overdue' ||
              (assignment.allowResubmission && state === 'Submitted');

            return (
              <Card key={assignment.id}>
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-secondary">
                        {sub?.code}
                      </span>
                      <Badge tone={assignment.type === 'Practical' ? 'gold' : 'sage'}>
                        {assignment.type}
                      </Badge>
                      <StatusBadge status={state} />
                      <span className="text-xs text-muted">
                        Max Marks: <strong className="text-ink">{assignment.maxMarks}</strong>
                      </span>
                    </div>
                    <h3 className="text-base font-semibold font-heading text-ink">
                      {assignment.title}
                    </h3>
                    <p className="text-xs text-muted leading-relaxed">{assignment.description}</p>

                    <ul className="list-disc pl-5 text-xs text-ink/85 space-y-0.5 pt-1">
                      {assignment.instructions.map((ins, i) => (
                        <li key={i}>{ins}</li>
                      ))}
                    </ul>

                    <p className="text-[11.5px] text-muted pt-1">
                      Faculty: <span className="font-medium text-ink">{fac?.name}</span> · Due:{' '}
                      <span className="font-medium text-ink">{formatDate(assignment.dueDate)}</span>
                      {assignment.allowResubmission && ' · Resubmission allowed'}
                    </p>
                  </div>

                  <div className="lg:w-72 shrink-0 space-y-3">
                    {latest ? (
                      <div className="p-3.5 rounded-xl bg-ivory border border-border space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-ink inline-flex items-center gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                            Attempt #{latest.attempt}
                          </span>
                          <span className="text-[10.5px] text-muted">
                            {formatDateTime(latest.submittedAt)}
                          </span>
                        </div>
                        {latest.fileName && (
                          <p className="text-muted truncate">File: {latest.fileName}</p>
                        )}
                        {latest.githubUrl && (
                          <a
                            href={latest.githubUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-secondary font-medium hover:underline truncate max-w-full"
                          >
                            GitHub Link <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        )}
                        {latest.marks !== undefined && (
                          <div className="pt-2 mt-2 border-t border-border">
                            <p className="font-semibold text-forest">
                              Score: {latest.marks} / {assignment.maxMarks}
                            </p>
                            {latest.feedback && (
                              <p className="text-muted mt-1 leading-relaxed">
                                “{latest.feedback}”
                              </p>
                            )}
                          </div>
                        )}
                        {history.length > 1 && (
                          <p className="text-[10.5px] text-muted">
                            Total submission attempts: {history.length}
                          </p>
                        )}
                      </div>
                    ) : null}

                    {canSubmit && (
                      <Button
                        size="sm"
                        className="w-full"
                        leftIcon={<Send className="h-3.5 w-3.5" />}
                        onClick={() => openSubmitModal(assignment)}
                      >
                        {latest ? 'Resubmit Assignment' : 'Submit Assignment'}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(activeAssignment)}
        onClose={() => setActiveAssignment(null)}
        title={activeAssignment?.title ?? 'Submit Assignment'}
        subtitle="Attach your report/archive and/or GitHub repository URL."
        footer={
          <>
            <Button variant="outline" onClick={() => setActiveAssignment(null)}>
              Cancel
            </Button>
            <Button type="submit" form="asg-submit-form" leftIcon={<Send className="h-4 w-4" />}>
              Confirm Submission
            </Button>
          </>
        }
      >
        <form id="asg-submit-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <p className="text-xs text-danger bg-danger-soft border border-red-200 rounded-lg p-2.5">
              {formError}
            </p>
          )}
          <FileUploadDemo
            label="Upload Assignment File (PDF, DOCX, ZIP)"
            value={file}
            onChange={setFile}
          />
          <Input
            id="asg-github"
            label="GitHub Repository URL (Optional)"
            placeholder="https://github.com/username/repository"
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
          />
          <Textarea
            id="asg-note"
            label="Submission Notes"
            placeholder="Optional comments for the evaluating faculty…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </form>
      </Modal>
    </div>
  );
}
