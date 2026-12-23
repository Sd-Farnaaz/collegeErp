import { useState } from 'react';
import { Plus, Award } from 'lucide-react';
import {
  Button,
  Card,
  CardHeader,
  Input,
  Modal,
  PageHeader,
  Select,
  TableEmpty,
  TableWrapper,
  Td,
  Th,
  Textarea,
} from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentFaculty, useErpStore } from '@/store/useErpStore';
import { formatDate, formatDateTime } from '@/utils/format';
import type { AssessmentAttempt } from '@/types/erp';

export function StaffAssessments() {
  const fac = useCurrentFaculty();
  const db = useErpStore((s) => s.db);
  const createAssessment = useErpStore((s) => s.createAssessment);
  const evaluateAttempt = useErpStore((s) => s.evaluateAssessmentAttempt);
  const pushToast = useErpStore((s) => s.pushToast);

  const mySubjects = db.subjects.filter((s) => s.facultyId === fac?.id || s.labFacultyId === fac?.id);
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(mySubjects[0]?.id ?? 'sub_bca_501');
  const [duration, setDuration] = useState(15);
  const [dueDate, setDueDate] = useState('2027-01-10');
  const [mcqPrompt, setMcqPrompt] = useState('Which principle promotes clean separation between UI and API calls?');
  const [shortPrompt, setShortPrompt] = useState('List two benefits of TypeScript strict mode in ERP projects.');

  const [grading, setGrading] = useState<AssessmentAttempt | null>(null);
  const [shortScore, setShortScore] = useState(4);
  const [feedback, setFeedback] = useState('');

  if (!fac) return null;

  const myAssessments = db.assessments.filter((a) => a.facultyId === fac.id);
  const myAttempts = db.attempts.filter((at) => myAssessments.some((a) => a.id === at.assessmentId));

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const sub = db.subjects.find((s) => s.id === subjectId);
    if (!title.trim() || !sub) return;
    createAssessment({
      title: title.trim(),
      subjectId,
      facultyId: fac.id,
      programme: sub.programme,
      semester: sub.semester,
      division: 'A',
      durationMinutes: duration,
      totalMarks: 10,
      dueDate,
      status: 'Published',
      instructions: [
        'One MCQ (5 marks) and one short-answer question (5 marks).',
        'Objective score is calculated automatically.',
      ],
      questions: [
        {
          id: `qm_${Date.now()}`,
          type: 'mcq',
          prompt: mcqPrompt,
          marks: 5,
          options: ['Service Layer Abstraction', 'Global Variable Coupling', 'Hardcoded HTML Strings', 'Unchecked Casting'],
          correctOptionIndex: 0,
        },
        {
          id: `qs_${Date.now()}`,
          type: 'short',
          prompt: shortPrompt,
          marks: 5,
          sampleAnswer: 'Early compile-time error detection and safer refactoring across modules.',
        },
      ],
    });
    setCreateOpen(false);
    setTitle('');
    pushToast({ title: 'LLE Assessment published to students', variant: 'success' });
  };

  const handleGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!grading) return;
    evaluateAttempt(grading.id, Number(shortScore), feedback.trim(), fac.id);
    setGrading(null);
    pushToast({ title: 'Assessment feedback published', variant: 'success' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Digital Learning"
        title="LLE Assessment Management"
        subtitle="Create quick MCQ + short-answer assessments and evaluate submitted responses."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            Create LLE Quiz
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {myAssessments.map((asg) => {
          const sub = db.subjects.find((s) => s.id === asg.subjectId);
          return (
            <Card key={asg.id} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-semibold text-secondary">{sub?.code}</span>
                <StatusBadge status={asg.status} />
              </div>
              <h3 className="text-base font-semibold font-heading text-ink">{asg.title}</h3>
              <p className="text-xs text-muted">
                {asg.questions.length} questions · {asg.durationMinutes} min · {asg.totalMarks} marks · Due {formatDate(asg.dueDate)}
              </p>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader title="Student Attempts" subtitle="Evaluate short-answer questions and publish final score." />
        <TableWrapper>
          <thead>
            <tr>
              <Th>Student</Th>
              <Th>Assessment</Th>
              <Th>Objective</Th>
              <Th>Total</Th>
              <Th>Submitted</Th>
              <Th>Action</Th>
            </tr>
          </thead>
          <tbody>
            {myAttempts.length === 0 ? (
              <TableEmpty colSpan={6} title="No student attempts yet" description="Attempts submitted by students appear here." />
            ) : (
              myAttempts.map((at) => {
                const stu = db.students.find((s) => s.id === at.studentId);
                const asg = db.assessments.find((a) => a.id === at.assessmentId);
                return (
                  <tr key={at.id}>
                    <Td className="font-semibold text-ink">{stu?.name}</Td>
                    <Td className="text-xs">{asg?.title}</Td>
                    <Td className="tabular-nums text-xs">{at.objectiveScore}</Td>
                    <Td className="tabular-nums text-xs font-semibold text-forest">
                      {at.totalScore !== undefined ? `${at.totalScore} / ${asg?.totalMarks}` : 'Pending'}
                    </Td>
                    <Td className="text-xs text-muted">{formatDateTime(at.submittedAt)}</Td>
                    <Td>
                      <Button
                        size="sm"
                        variant={at.evaluated ? 'outline' : 'primary'}
                        leftIcon={<Award className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setGrading(at);
                          setShortScore(at.shortAnswerScore ?? 4);
                          setFeedback(at.feedback ?? '');
                        }}
                      >
                        {at.evaluated ? 'Edit Score' : 'Evaluate'}
                      </Button>
                    </Td>
                  </tr>
                );
              })
            )}
          </tbody>
        </TableWrapper>
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Quick LLE Assessment"
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" form="create-lle-form">Publish Quiz</Button>
          </>
        }
      >
        <form id="create-lle-form" onSubmit={handleCreate} className="space-y-4">
          <Input label="Assessment Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select label="Subject" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              {mySubjects.map((s) => (
                <option key={s.id} value={s.id}>{s.code}</option>
              ))}
            </Select>
            <Input label="Duration (min)" type="number" min={5} max={60} value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
            <Input label="Due Date" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <Input label="MCQ Prompt" required value={mcqPrompt} onChange={(e) => setMcqPrompt(e.target.value)} />
          <Input label="Short-Answer Prompt" required value={shortPrompt} onChange={(e) => setShortPrompt(e.target.value)} />
        </form>
      </Modal>

      <Modal
        open={Boolean(grading)}
        onClose={() => setGrading(null)}
        title="Evaluate Short-Answer Responses"
        footer={
          <>
            <Button variant="outline" onClick={() => setGrading(null)}>Cancel</Button>
            <Button type="submit" form="grade-lle-form">Save Score</Button>
          </>
        }
      >
        <form id="grade-lle-form" onSubmit={handleGrade} className="space-y-4">
          <div className="text-xs space-y-2 p-3 rounded-lg bg-ivory border border-border">
            {grading &&
              db.assessments
                .find((a) => a.id === grading.assessmentId)
                ?.questions.filter((q) => q.type === 'short')
                .map((q) => (
                  <div key={q.id}>
                    <p className="font-semibold text-ink">{q.prompt}</p>
                    <p className="text-muted mt-0.5">Student: {String(grading.answers[q.id] ?? 'Unanswered')}</p>
                  </div>
                ))}
          </div>
          <Input label="Short-Answer Marks" type="number" min={0} max={20} value={shortScore} onChange={(e) => setShortScore(Number(e.target.value))} />
          <Textarea label="Feedback" required value={feedback} onChange={(e) => setFeedback(e.target.value)} />
        </form>
      </Modal>
    </div>
  );
}
