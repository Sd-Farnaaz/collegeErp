import { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, FileSpreadsheet, Plus, Sparkles } from 'lucide-react';
import { usePhase4Store, type LleQuestion, type LleQuestionType } from '@/store/usePhase4Store';
import { useToastStore } from '@/store/useToastStore';
import { EmptyState, GlassButton, GlassCard, GlassModal, KpiTile, StatusPill } from '@/components/glass';

const SAMPLE_25_LINES = Array.from({ length: 25 }, (_, i) => {
  const n = i + 1;
  return `Question ${n}: Sample BCA/BCS topic check #${n}? | Option A | Option B | Option C | Option D | 1 | 2`;
}).join('\n');

/**
 * SF-09 — LLE Question Bank, 25+ Question Authoring Studio & Grading Queue
 */
export function StaffLleStudioPage() {
  const {
    assessments,
    attempts,
    createLleAssessment,
    addLleQuestion,
    bulkAddLleQuestions,
    togglePublishLle,
    gradeLleAttempt,
  } = usePhase4Store();
  const pushToast = useToastStore((s) => s.pushToast);

  const [selectedId, setSelectedId] = useState<string>('');
  const assessment = assessments.find((a) => a.id === selectedId) ?? assessments[0];

  // Create Assessment Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('LLE Unit Test — 25 Questions');
  const [newSubject, setNewSubject] = useState('BCA-502');
  const [newDuration, setNewDuration] = useState(30);

  // Single Question Modal
  const [addOpen, setAddOpen] = useState(false);
  const [qType, setQType] = useState<LleQuestionType>('MCQ');
  const [prompt, setPrompt] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIdx, setCorrectIdx] = useState(0);
  const [marks, setMarks] = useState(2);

  // Bulk 25-Question Import Modal
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');

  const [manualInput, setManualInput] = useState<Record<string, number>>({});

  const handleCreateAssessment = () => {
    if (newTitle.trim().length < 4) {
      pushToast({ title: 'Enter an assessment title', variant: 'warning' });
      return;
    }
    const closeAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
    const created = createLleAssessment({
      title: newTitle.trim(),
      subjectCode: newSubject.trim() || 'BCA-502',
      durationMinutes: Math.max(5, newDuration),
      closeAt,
    });
    setSelectedId(created.id);
    setCreateOpen(false);
    pushToast({ title: 'LLE Assessment Created', description: 'Now add or bulk-import 25 questions.', variant: 'success' });
  };

  const handleAddQuestion = () => {
    if (!assessment) return;
    if (prompt.trim().length < 6) {
      pushToast({ title: 'Enter a valid question prompt', variant: 'warning' });
      return;
    }
    const options =
      qType === 'TF'
        ? ['True', 'False']
        : qType === 'MCQ' || qType === 'MSQ'
          ? [optA.trim() || 'Option A', optB.trim() || 'Option B', optC.trim() || 'Option C', optD.trim() || 'Option D']
          : undefined;
    addLleQuestion(assessment.id, {
      subjectCode: assessment.subjectCode,
      unitNumber: 1,
      type: qType,
      prompt: prompt.trim(),
      options,
      correctAnswer: qType === 'MCQ' || qType === 'TF' ? correctIdx : qType === 'MSQ' ? [correctIdx] : undefined,
      marks,
    });
    setAddOpen(false);
    setPrompt('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setCorrectIdx(0);
    pushToast({ title: 'Question added to LLE Studio', variant: 'success' });
  };

  const handleBulkImport = () => {
    if (!assessment) return;
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      pushToast({ title: 'Paste at least 1 question line', variant: 'warning' });
      return;
    }
    const parsed: Omit<LleQuestion, 'id'>[] = lines.map((line) => {
      const parts = line.split('|').map((p) => p.trim());
      const qPrompt = parts[0] || 'Question';
      const opts = [parts[1] || 'Option A', parts[2] || 'Option B', parts[3] || 'Option C', parts[4] || 'Option D'];
      const ans = Math.max(0, Math.min(3, (Number(parts[5]) || 1) - 1));
      const qMarks = Math.max(1, Number(parts[6]) || 2);
      return {
        subjectCode: assessment.subjectCode,
        unitNumber: 1,
        type: 'MCQ',
        prompt: qPrompt,
        options: opts,
        correctAnswer: ans,
        marks: qMarks,
      };
    });
    bulkAddLleQuestions(assessment.id, parsed);
    setBulkOpen(false);
    setBulkText('');
    pushToast({
      title: `Imported ${parsed.length} Question(s)`,
      description: `Total bank size: ${assessment.questions.length + parsed.length} questions.`,
      variant: 'success',
    });
  };

  const quizAttempts = assessment ? attempts.filter((a) => a.assessmentId === assessment.id) : [];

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
            <p className="text-xs theme-text-muted mt-0.5">
              {assessment ? assessment.title : 'Create a 25-question LLE test for your class'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <GlassButton variant="gold" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setCreateOpen(true)}>
              New Assessment
            </GlassButton>
            {assessment && (
              <>
                <GlassButton
                  variant={assessment.resultsPublished ? 'success' : 'ghost'}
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
                <GlassButton variant="primary" size="sm" icon={<FileSpreadsheet className="w-3.5 h-3.5" />} onClick={() => setBulkOpen(true)}>
                  Bulk Import 25 Qs
                </GlassButton>
                <GlassButton variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setAddOpen(true)}>
                  Add 1 Question
                </GlassButton>
              </>
            )}
          </div>
        </div>
      </div>

      {!assessment ? (
        <GlassCard className="p-8">
          <EmptyState
            icon={<Sparkles className="w-9 h-9" />}
            title="No LLE Assessments Created Yet"
            description="Click 'New Assessment' above to create a 25-question test and bulk-import or add questions."
            action={
              <GlassButton variant="gold" size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="w-4 h-4" /> Create First LLE Assessment
              </GlassButton>
            }
          />
        </GlassCard>
      ) : (
        <>
          {assessments.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {assessments.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSelectedId(a.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    a.id === assessment.id ? 'btn-burgundy text-[#F7EFE6]' : 'glass-subtle theme-text-muted'
                  }`}
                >
                  {a.subjectCode} · {a.title} ({a.questions.length} Qs)
                </button>
              ))}
            </div>
          )}

          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiTile value={assessment.questions.length} label="Bank Questions" hint="Target: 25+ questions" variant={assessment.questions.length >= 25 ? 'gold' : 'default'} />
            <KpiTile value={assessment.totalMarks} label="Total Marks" hint={`${assessment.durationMinutes} min timer`} variant="gold" />
            <KpiTile value={quizAttempts.length} label="Student Attempts" hint={`${quizAttempts.filter((a) => !a.graded).length} awaiting manual grade`} />
            <KpiTile value={assessment.resultsPublished ? 'LIVE' : 'HIDDEN'} label="Results Visibility" hint="Explicit publish gate" />
          </div>

          <div className="grid lg:grid-cols-12 gap-4 items-start">
            <GlassCard className="lg:col-span-6 space-y-3 max-h-[540px] overflow-y-auto">
              <h2 className="text-sm font-semibold theme-text">Question Bank ({assessment.questions.length})</h2>
              {assessment.questions.length === 0 ? (
                <p className="text-xs theme-text-muted">No questions yet. Use "Bulk Import 25 Qs" or "Add 1 Question".</p>
              ) : (
                assessment.questions.map((q, idx) => (
                  <div key={q.id} className="rounded-xl theme-sub border theme-border p-3.5 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <StatusPill tone="gold">Q{idx + 1} · {q.type}</StatusPill>
                      <span className="font-mono font-bold theme-gold">{q.marks}m</span>
                    </div>
                    <p className="theme-text font-medium pt-1">{q.prompt}</p>
                    {q.options && (
                      <div className="text-[11px] theme-text-muted pt-1">
                        Options: {q.options.join(' · ')}
                      </div>
                    )}
                  </div>
                ))
              )}
            </GlassCard>

            <GlassCard className="lg:col-span-6 space-y-3">
              <h2 className="text-sm font-semibold theme-text">Manual Grading Queue (Short / Code)</h2>
              {quizAttempts.length === 0 ? (
                <p className="text-xs theme-text-muted">No student attempts submitted yet.</p>
              ) : (
                quizAttempts.map((att) => (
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
                        max={20}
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
                ))
              )}
            </GlassCard>
          </div>
        </>
      )}

      {/* Create Assessment Modal */}
      <GlassModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New LLE Assessment"
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>Cancel</GlassButton>
            <GlassButton variant="gold" size="sm" onClick={handleCreateAssessment}>Create Assessment</GlassButton>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block theme-text-soft font-medium mb-1">Assessment Title</label>
            <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="w-full h-9 px-3 rounded-xl glass-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block theme-text-soft font-medium mb-1">Subject Code</label>
              <input value={newSubject} onChange={(e) => setNewSubject(e.target.value)} className="w-full h-9 px-3 rounded-xl glass-input" />
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Duration (Minutes)</label>
              <input type="number" min={5} max={180} value={newDuration} onChange={(e) => setNewDuration(Number(e.target.value) || 30)} className="w-full h-9 px-3 rounded-xl glass-input font-mono" />
            </div>
          </div>
        </div>
      </GlassModal>

      {/* Add Single Question Modal (Editable Options & Answer!) */}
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
            <label className="block theme-text-soft font-medium mb-1">Question Prompt</label>
            <textarea rows={2} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Enter question text…" className="w-full p-2.5 rounded-xl glass-input" />
          </div>
          {(qType === 'MCQ' || qType === 'MSQ') && (
            <div className="grid grid-cols-2 gap-2">
              <input value={optA} onChange={(e) => setOptA(e.target.value)} placeholder="Option 1" className="h-9 px-3 rounded-xl glass-input" />
              <input value={optB} onChange={(e) => setOptB(e.target.value)} placeholder="Option 2" className="h-9 px-3 rounded-xl glass-input" />
              <input value={optC} onChange={(e) => setOptC(e.target.value)} placeholder="Option 3" className="h-9 px-3 rounded-xl glass-input" />
              <input value={optD} onChange={(e) => setOptD(e.target.value)} placeholder="Option 4" className="h-9 px-3 rounded-xl glass-input" />
            </div>
          )}
          {(qType === 'MCQ' || qType === 'MSQ' || qType === 'TF') && (
            <div>
              <label className="block theme-text-soft font-medium mb-1">Correct Option</label>
              <select value={correctIdx} onChange={(e) => setCorrectIdx(Number(e.target.value))} className="w-full h-9 px-3 rounded-xl glass-input">
                {qType === 'TF' ? (
                  <>
                    <option value={0}>True</option>
                    <option value={1}>False</option>
                  </>
                ) : (
                  <>
                    <option value={0}>Option 1</option>
                    <option value={1}>Option 2</option>
                    <option value={2}>Option 3</option>
                    <option value={3}>Option 4</option>
                  </>
                )}
              </select>
            </div>
          )}
        </div>
      </GlassModal>

      {/* Bulk 25-Question Import Modal */}
      <GlassModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Bulk Import 25+ Questions"
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setBulkText(SAMPLE_25_LINES)}>Fill 25-Q Template</GlassButton>
            <GlassButton variant="gold" size="sm" onClick={handleBulkImport}>Import Questions</GlassButton>
          </>
        }
      >
        <div className="space-y-2 text-xs">
          <p className="theme-text-muted">
            One question per line: <code className="text-gold-soft">Prompt | Opt1 | Opt2 | Opt3 | Opt4 | CorrectNo(1-4) | Marks</code>
          </p>
          <textarea
            rows={10}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder="What is React Virtual DOM? | Copy of DOM | Real DOM | CSS Engine | SQL View | 1 | 2"
            className="w-full p-2.5 rounded-xl glass-input font-mono text-[11px]"
          />
        </div>
      </GlassModal>
    </div>
  );
}
