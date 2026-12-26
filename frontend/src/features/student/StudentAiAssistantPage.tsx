import { useState } from 'react';
import { AlertTriangle, BookOpen, CheckCircle2, Sparkles } from 'lucide-react';
import { GlassButton, GlassCard, SectionHeader, StatusPill } from '@/components/glass';
import { useStudentPortalStore } from '@/store/useStudentPortalStore';
import { useToastStore } from '@/store/useToastStore';

const SAMPLE_MCQS = [
  {
    q: 'Which formula correctly computes overall ERP attendance percentage?',
    options: ['Average of subject percentages', '(Present + Approved Duty Leave) ÷ Total Conducted Lectures', 'Only theory lectures divided by semester days'],
    answer: 1,
  },
  {
    q: 'What prevents duplicate attendance entries for the same lecture slot and date?',
    options: ['Disabling the button in CSS', 'UNIQUE(slot_id, session_date) composite database constraint', 'Browser cookies'],
    answer: 1,
  },
];

export function StudentAiAssistantPage() {
  const { aiFeatureEnabled, toggleAiPreview, materials } = useStudentPortalStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [selectedId, setSelectedId] = useState(materials[0]?.id ?? '');
  const [answers, setAnswers] = useState<Record<number, number>>({});

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Optional Preview"
        title="AI Study Assistant"
        subtitle="Generate concise revision cards and practice MCQs strictly from uploaded study materials."
        actions={<GlassButton variant="ghost" size="sm" onClick={toggleAiPreview}>Preview Flag: {aiFeatureEnabled ? 'On' : 'Off'}</GlassButton>}
      />

      <div className="rounded-2xl border border-status-amber/55 bg-status-amber/15 p-4 flex items-start gap-3 text-xs">
        <AlertTriangle className="w-5 h-5 text-[#FCD48B] shrink-0 mt-0.5" />
        <div>
          <strong className="text-[#FCD48B]">Disclaimer:</strong>{' '}
          <span className="theme-text-soft">Generated summaries and MCQs are practice aids only and do not predict university exam questions.</span>
        </div>
      </div>

      {!aiFeatureEnabled ? (
        <GlassCard className="p-10 text-center space-y-2">
          <Sparkles className="w-8 h-8 theme-gold mx-auto opacity-70" />
          <div className="text-base font-bold theme-text">AI Study Helper is currently disabled</div>
          <p className="text-xs theme-text-muted">Toggle the Preview Flag button above to inspect the feature-gated UI.</p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <GlassCard className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-2"><BookOpen className="w-4 h-4 theme-gold" /><h2 className="text-sm font-bold theme-text">Source Material</h2></div>
            <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input text-xs">
              {materials.map((m) => <option key={m.id} value={m.id}>{m.subjectCode} — {m.title}</option>)}
            </select>
            <div className="rounded-xl theme-sub border theme-border p-4 space-y-2 text-xs">
              <StatusPill tone="gold">Quick Revision Card</StatusPill>
              <ul className="space-y-1.5 theme-text-soft list-disc pl-4 pt-1">
                <li>Review core definitions and time/space complexity notes.</li>
                <li>Re-read solved diagrams and practical lab examples.</li>
                <li>Attempt the practice MCQs before your next assessment.</li>
              </ul>
            </div>
            <GlassButton variant="gold" size="sm" icon={<Sparkles className="w-3.5 h-3.5" />} onClick={() => pushToast({ title: 'Revision summary refreshed', variant: 'info' })}>
              Regenerate Summary
            </GlassButton>
          </GlassCard>

          <GlassCard className="lg:col-span-7 space-y-4">
            <h2 className="text-sm font-bold theme-text">Practice MCQs</h2>
            {SAMPLE_MCQS.map((mcq, qIdx) => (
              <div key={mcq.q} className="p-4 rounded-xl theme-sub border theme-border space-y-2.5 text-xs">
                <div className="font-semibold theme-text">Q{qIdx + 1}. {mcq.q}</div>
                <div className="space-y-1.5">
                  {mcq.options.map((opt, oIdx) => {
                    const picked = answers[qIdx] === oIdx;
                    const right = picked && oIdx === mcq.answer;
                    const wrong = picked && oIdx !== mcq.answer;
                    return (
                      <button key={opt} type="button" onClick={() => setAnswers((p) => ({ ...p, [qIdx]: oIdx }))} className={`w-full text-left px-3 py-2 rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition ${right ? 'border-status-green/60 bg-status-green/20 theme-text' : wrong ? 'border-status-red/60 bg-status-red/20 theme-text' : 'theme-border hover:border-gold/45 theme-text-soft'}`}>
                        <span>{opt}</span>
                        {right && <CheckCircle2 className="w-4 h-4 text-[#9EE8C6] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </GlassCard>
        </div>
      )}
    </div>
  );
}
