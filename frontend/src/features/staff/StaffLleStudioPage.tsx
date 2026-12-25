import { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Plus } from 'lucide-react';
import { usePhase4Store, type LleQuestionType } from '@/store/usePhase4Store';
import { useToastStore } from '@/store/useToastStore';
import { GlassButton, GlassCard, GlassModal, KpiTile, StatusPill } from '@/components/glass';

/**
 * SF-09 — LLE Question Bank, Authoring Studio & Grading Queue
 */
export function StaffLleStudioPage() {
  const { assessments, attempts, addLleQuestion, togglePublishLle, gradeLleAttempt } = usePhase4Store();
  const pushToast = useToastStore((s) => s.pushToast);

  const assessment = assessments[0];
  const quizAttempts = attempts.filter((a) => a.assessmentId === assessment.id);

  const [addOpen, setAddOpen] = useState(false);
  const [qType, setQType] = useState<LleQuestionType>('MCQ');
  const [prompt, setPrompt] = useState('');
  const [marks, setMarks] = useState(4);
  const [manualInput, setManualInput] = useState<Record<string, number>>({});

  const handleAddQuestion = () => {
    if (prompt.trim().length < 6) {
      pushToast({ title: 'Enter a valid question prompt', variant: 'warning' });
      return;
    }
    addLleQuestion(assessment.id, {
      subjectCode: assessment.subjectCode,
      unitNumber: 3,
      type: qType,
      prompt: prompt.trim(),
      options: qType === 'TF' ? ['True', 'False'] : qType === 'MCQ' ? ['Option A', 'Option B', 'Option C', 'Option D'] : undefined,
      correctAnswer: qType === 'MCQ' || qType === 'TF' ? 0 : undefined,
      marks,
    });
    setAddOpen(false);
    setPrompt('');
    pushToast({ title: 'Question added to LLE Studio', variant: 'success' });
  };

  return (
    <div className="space-y-5">
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-6 py-5">
        <img src="/images/faculty-lab.jpg" alt="Faculty Lab" className="absolute inset-0 w-full h-full object-cover opacity-24" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] theme-gold">
              SF-09 · Authoring Studio &amp; Grading
            </div>
            <h1 className="text-2xl font-bold theme-text">LLE Question Bank &amp; Evaluation</h1>
            <p className="text-xs theme-text-muted mt-0.5">{assessment.title}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <GlassButton
              variant={assessment.resultsPublished ? 'success' : 'gold'}
              size="sm"
              icon={assessment.resultsPublished ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              onClick={() => {
                togglePublishLle(assessment.id);
                pushToast({
                  title: assessment.resultsPublished ? 'Results Hidden' : 'Results Published to Students!',
                  variant: assessment.resultsPublished ? 'info' : 'success',
                });
              }}
            >
              {assessment.resultsPublished ? 'Published (Hide)' : 'Publish Results'}
            </GlassButton>
            <GlassButton variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setAddOpen(true)}>
              Add Question
            </GlassButton>
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile value={assessment.questions.length} label="Bank Questions" hint="MCQ/MSQ/TF/Short/Code" />
        <KpiTile value={assessment.totalMarks} label="Total Marks" hint={`${assessment.durationMinutes} min timer`} variant="gold" />
        <KpiTile value={quizAttempts.length} label="Student Attempts" hint={`${quizAttempts.filter((a) => !a.graded).length} awaiting manual grade`} />
        <KpiTile value={assessment.resultsPublished ? 'LIVE' : 'HIDDEN'} label="Results Visibility" hint="Explicit publish gate" />
      </div>

      <div className="grid lg:grid-cols-12 gap-4 items-start">
        <GlassCard className="lg:col-span-6 space-y-3">
          <h2 className="text-sm font-semibold theme-text">Question Bank ({assessment.questions.length})</h2>
          {assessment.questions.map((q, idx) => (
            <div key={q.id} className="rounded-xl theme-sub border theme-border p-3.5 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <StatusPill tone="gold">Q{idx + 1} · {q.type}</StatusPill>
                <span className="font-mono font-bold theme-gold">{q.marks}m</span>
              </div>
              <p className="theme-text font-medium pt-1">{q.prompt}</p>
            </div>
          ))}
        </GlassCard>

        <GlassCard className="lg:col-span-6 space-y-3">
          <h2 className="text-sm font-semibold theme-text">Manual Grading Queue (Short / Code)</h2>
          {quizAttempts.map((att) => (
            <div key={att.id} className="rounded-xl theme-sub border theme-border p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold theme-text">{att.studentName}</div>
                  <div className="text-[10.5px] theme-text-muted">Auto Objective Score: <strong>{att.autoScore}</strong></div>
                </div>
                <StatusPill tone={att.graded ? 'green' : 'amber'}>{att.graded ? 'Graded' : 'Pending'}</StatusPill>
              </div>
              <div className="flex items-center gap-2 pt-2 border-t theme-border">
                <label className="theme-text-muted">Manual (Short/Code):</label>
                <input
                  type="number"
                  min={0}
                  max={8}
                  value={manualInput[att.id] ?? att.manualScore}
                  onChange={(e) => setManualInput((p) => ({ ...p, [att.id]: Number(e.target.value) || 0 }))}
                  className="w-20 h-8 px-2 rounded-lg glass-input font-mono text-right"
                />
                <GlassButton
                  variant="primary"
                  size="sm"
                  icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                  onClick={() => {
                    gradeLleAttempt(att.id, manualInput[att.id] ?? att.manualScore);
                    pushToast({ title: `Manual grade saved for ${att.studentName}`, variant: 'success' });
                  }}
                >
                  Save
                </GlassButton>
              </div>
            </div>
          ))}
        </GlassCard>
      </div>

      <GlassModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Question to LLE Bank"
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setAddOpen(false)}>Cancel</GlassButton>
            <GlassButton variant="primary" size="sm" onClick={handleAddQuestion}>Save Question</GlassButton>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block theme-text-soft font-medium mb-1">Type</label>
              <select value={qType} onChange={(e) => setQType(e.target.value as LleQuestionType)} className="w-full h-9 px-3 rounded-xl glass-input">
                {(['MCQ', 'MSQ', 'TF', 'Short', 'Code'] as const).map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Marks</label>
              <input type="number" min={1} max={20} value={marks} onChange={(e) => setMarks(Number(e.target.value) || 1)} className="w-full h-9 px-3 rounded-xl glass-input font-mono" />
            </div>
          </div>
          <div>
            <label className="block theme-text-soft font-medium mb-1">Prompt</label>
            <textarea rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Write the question prompt..." className="w-full p-3 rounded-xl glass-input" />
          </div>
        </div>
      </GlassModal>
    </div>
  );
}
