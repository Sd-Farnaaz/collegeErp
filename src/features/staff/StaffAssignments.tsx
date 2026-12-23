import { useState } from 'react';
import { ExternalLink, Plus, Award } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  PageHeader,
  Select,
  TableEmpty,
  TableWrapper,
  Tabs,
  Td,
  Th,
  Textarea,
} from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentFaculty, useErpStore } from '@/store/useErpStore';
import { formatDate, formatDateTime } from '@/utils/format';
import type { AssignmentSubmission } from '@/types/erp';

export function StaffAssignments() {
  const fac = useCurrentFaculty();
  const db = useErpStore((s) => s.db);
  const createAssignment = useErpStore((s) => s.createAssignment);
  const evaluateSubmission = useErpStore((s) => s.evaluateSubmission);
  const pushToast = useErpStore((s) => s.pushToast);

  const mySubjects = db.subjects.filter((s) => s.facultyId === fac?.id || s.labFacultyId === fac?.id);
  const mySubjectIds = new Set(mySubjects.map((s) => s.id));

  const [tab, setTab] = useState<'submissions' | 'assignments'>('submissions');
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(mySubjects[0]?.id ?? 'sub_bca_501');
  const [division, setDivision] = useState<'A' | 'B'>('A');
  const [type, setType] = useState<'Assignment' | 'Practical' | 'Lab Journal'>('Assignment');
  const [maxMarks, setMaxMarks] = useState(20);
  const [dueDate, setDueDate] = useState('2027-01-05');
  const [description, setDescription] = useState('');
  const [allowResubmission, setAllowResubmission] = useState(true);

  const [evalTarget, setEvalTarget] = useState<AssignmentSubmission | null>(null);
  const [marks, setMarks] = useState<number>(18);
  const [feedback, setFeedback] = useState('');

  if (!fac) return null;

  const myAssignments = db.assignments.filter((a) => mySubjectIds.has(a.subjectId));
  const mySubmissions = db.submissions
    .filter((subm) => {
      const asg = db.assignments.find((a) => a.id === subm.assignmentId);
      return asg && mySubjectIds.has(asg.subjectId);
    })
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const sub = db.subjects.find((s) => s.id === subjectId);
    if (!title.trim() || !sub) return;
    createAssignment({
      title: title.trim(),
      subjectId,
      facultyId: fac.id,
      programme: sub.programme,
      semester: sub.semester,
      division,
      type,
      description: description.trim() || 'Complete the task and attach your document or repository link.',
      instructions: [
        'Submit before the due date.',
        'Include clean screenshots or PDF report.',
      ],
      maxMarks,
      dueDate,
      allowResubmission,
      status: 'Published',
    });
    setCreateOpen(false);
    setTitle('');
    setDescription('');
    pushToast({
      title: 'Assignment published',
      description: 'Now live inside Student Portal → Assignments.',
      variant: 'success',
    });
  };

  const handleEvaluate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evalTarget) return;
    const asg = db.assignments.find((a) => a.id === evalTarget.assignmentId);
    const bounded = Math.max(0, Math.min(asg?.maxMarks ?? 100, Number(marks) || 0));
    evaluateSubmission(evalTarget.id, bounded, feedback.trim(), fac.id);
    setEvalTarget(null);
    pushToast({
      title: 'Submission evaluated',
      description: `Marks (${bounded}/${asg?.maxMarks ?? 20}) published to student.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Digital Learning"
        title="Assignments & Evaluation"
        subtitle="Create assignments and evaluate student submissions. Marks and feedback sync directly with the Student Portal."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            Create Assignment
          </Button>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'submissions', label: 'Student Submissions', count: mySubmissions.filter((s) => s.marks === undefined).length },
          { value: 'assignments', label: 'Published Assignments', count: myAssignments.length },
        ]}
      />

      {tab === 'submissions' ? (
        <Card padding="none">
          <TableWrapper className="border-0">
            <thead>
              <tr>
                <Th>Student</Th>
                <Th>Assignment</Th>
                <Th>Attachment / Repo</Th>
                <Th>Submitted</Th>
                <Th>Evaluation</Th>
                <Th>Action</Th>
              </tr>
            </thead>
            <tbody>
              {mySubmissions.length === 0 ? (
                <TableEmpty colSpan={6} title="No submissions yet" description="Student submissions appear here immediately." />
              ) : (
                mySubmissions.map((subm) => {
                  const stu = db.students.find((s) => s.id === subm.studentId);
                  const asg = db.assignments.find((a) => a.id === subm.assignmentId);
                  return (
                    <tr key={subm.id}>
                      <Td>
                        <p className="font-semibold text-ink">{stu?.name}</p>
                        <p className="text-[11px] font-mono text-muted">{stu?.rollNo}</p>
                      </Td>
                      <Td>
                        <p className="text-xs font-semibold text-ink">{asg?.title}</p>
                        <p className="text-[11px] text-muted">Attempt #{subm.attempt}</p>
                      </Td>
                      <Td className="text-xs">
                        {subm.fileName && <p className="text-ink truncate max-w-[180px]">{subm.fileName}</p>}
                        {subm.githubUrl && (
                          <a href={subm.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-secondary hover:underline">
                            GitHub <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </Td>
                      <Td className="text-xs text-muted whitespace-nowrap">
                        {formatDateTime(subm.submittedAt)}
                      </Td>
                      <Td>
                        {subm.marks !== undefined ? (
                          <div>
                            <Badge tone="success">
                              {subm.marks} / {asg?.maxMarks}
                            </Badge>
                          </div>
                        ) : (
                          <StatusBadge status="Pending" />
                        )}
                      </Td>
                      <Td>
                        <Button
                          size="sm"
                          variant={subm.marks !== undefined ? 'outline' : 'primary'}
                          leftIcon={<Award className="h-3.5 w-3.5" />}
                          onClick={() => {
                            setEvalTarget(subm);
                            setMarks(subm.marks ?? Math.round((asg?.maxMarks ?? 20) * 0.8));
                            setFeedback(subm.feedback ?? '');
                          }}
                        >
                          {subm.marks !== undefined ? 'Update Grade' : 'Evaluate'}
                        </Button>
                      </Td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </TableWrapper>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {myAssignments.map((asg) => {
            const sub = db.subjects.find((s) => s.id === asg.subjectId);
            const subCount = db.submissions.filter((s) => s.assignmentId === asg.id).length;
            return (
              <Card key={asg.id} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-semibold text-secondary">{sub?.code}</span>
                    <Badge tone="sage">{asg.type}</Badge>
                    <Badge tone="neutral">Div {asg.division}</Badge>
                  </div>
                  <StatusBadge status={asg.status} />
                </div>
                <h3 className="text-base font-semibold font-heading text-ink">{asg.title}</h3>
                <p className="text-xs text-muted leading-relaxed">{asg.description}</p>
                <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-muted">
                  <span>Due {formatDate(asg.dueDate)} · Max {asg.maxMarks} marks</span>
                  <span className="font-semibold text-forest">{subCount} submission(s)</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create & Publish Assignment"
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" form="create-asg-form">Publish Assignment</Button>
          </>
        }
      >
        <form id="create-asg-form" onSubmit={handleCreate} className="space-y-4">
          <Input label="Assignment Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select label="Subject" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              {mySubjects.map((s) => (
                <option key={s.id} value={s.id}>{s.code} — {s.shortName}</option>
              ))}
            </Select>
            <Select label="Division" value={division} onChange={(e) => setDivision(e.target.value as 'A' | 'B')}>
              <option value="A">Division A</option>
              <option value="B">Division B</option>
            </Select>
            <Select label="Type" value={type} onChange={(e) => setType(e.target.value as typeof type)}>
              <option>Assignment</option>
              <option>Practical</option>
              <option>Lab Journal</option>
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Maximum Marks" type="number" min={5} max={100} value={maxMarks} onChange={(e) => setMaxMarks(Number(e.target.value))} />
            <Input label="Due Date" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <Textarea label="Description" required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
            <input type="checkbox" className="accent-forest" checked={allowResubmission} onChange={(e) => setAllowResubmission(e.target.checked)} />
            Allow students to resubmit before evaluation
          </label>
        </form>
      </Modal>

      {/* Evaluate Modal */}
      <Modal
        open={Boolean(evalTarget)}
        onClose={() => setEvalTarget(null)}
        title="Evaluate Submission"
        subtitle={
          evalTarget
            ? `${db.students.find((s) => s.id === evalTarget.studentId)?.name ?? ''} · ${db.assignments.find((a) => a.id === evalTarget.assignmentId)?.title ?? ''}`
            : undefined
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setEvalTarget(null)}>Cancel</Button>
            <Button type="submit" form="eval-form">Publish Grade</Button>
          </>
        }
      >
        <form id="eval-form" onSubmit={handleEvaluate} className="space-y-4">
          <Input
            label={`Marks (Out of ${db.assignments.find((a) => a.id === evalTarget?.assignmentId)?.maxMarks ?? 20})`}
            type="number"
            min={0}
            max={db.assignments.find((a) => a.id === evalTarget?.assignmentId)?.maxMarks ?? 100}
            required
            value={marks}
            onChange={(e) => setMarks(Number(e.target.value))}
          />
          <Textarea
            label="Faculty Feedback"
            required
            rows={4}
            placeholder="Share constructive comments on structure, accuracy, and areas to improve."
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
          />
        </form>
      </Modal>
    </div>
  );
}
