import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Github, Plus, Rocket, Upload, Users } from 'lucide-react';
import {
  FormField,
  GlassButton,
  GlassCard,
  ReceiptBanner,
  SectionHeader,
  StatusPill,
  formatNowTimestamp,
  formatReceiptId,
} from '@/components/glass';
import { useStudentPortalStore } from '@/store/useStudentPortalStore';
import { useToastStore } from '@/store/useToastStore';

export function StudentFypPage() {
  const { fyp, updateFyp } = useStudentPortalStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [titleDraft, setTitleDraft] = useState(fyp.title);
  const [githubDraft, setGithubDraft] = useState(fyp.githubUrl ?? '');
  const [invitePrn, setInvitePrn] = useState('');
  const [receipt, setReceipt] = useState<{ refId: string; timestamp: string } | null>(null);

  const dupeFlagged = titleDraft.toLowerCase().includes('library management');

  const handleSave = () => {
    if (titleDraft.trim().length < 8) {
      pushToast({ title: 'Enter a project title (min 8 chars)', variant: 'error' });
      return;
    }
    const warning = dupeFlagged
      ? 'High similarity (>70%) detected against archived project "Smart Library Management System".'
      : undefined;
    updateFyp({ title: titleDraft.trim(), githubUrl: githubDraft.trim() || undefined, dupeWarning: warning });
    const refId = formatReceiptId('FYP');
    const timestamp = formatNowTimestamp();
    setReceipt({ refId, timestamp });
    pushToast({
      title: warning ? 'Saved with similarity alert' : 'Project synopsis updated',
      description: `Ref ${refId}`,
      variant: warning ? 'warning' : 'success',
    });
  };

  const doneCount = fyp.milestones.filter((m) => m.done).length;
  const pct = Math.round((doneCount / Math.max(1, fyp.milestones.length)) * 100);

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Final-Year Project"
        title="Final-Year Project Portal"
        subtitle="Manage your team, submit synopsis & SRS/ER/PPT documents, link GitHub, and track guide milestones."
        actions={<StatusPill tone="gold">Team Code: {fyp.teamCode}</StatusPill>}
      />

      {receipt && <ReceiptBanner title="Project synopsis saved" refId={receipt.refId} timestamp={receipt.timestamp} onDismiss={() => setReceipt(null)} />}

      {(fyp.dupeWarning || dupeFlagged) && (
        <div className="rounded-2xl border border-status-amber/60 bg-status-amber/15 p-4 flex items-start gap-3 text-xs">
          <AlertTriangle className="w-5 h-5 text-[#FCD48B] shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-[#FCD48B]">Similarity Alert (&gt;70%)</div>
            <p className="theme-text-soft mt-0.5">
              {fyp.dupeWarning ?? 'This title resembles an archived project from recent years. Consider refining your scope.'}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2">
            <Rocket className="w-4 h-4 theme-gold" />
            <h2 className="text-base font-bold theme-text">Project Title &amp; Synopsis</h2>
          </div>
          <FormField label="Project Title" htmlFor="fyp-title" required>
            <input id="fyp-title" value={titleDraft} onChange={(e) => setTitleDraft(e.target.value)} className="w-full h-10 px-3.5 rounded-xl glass-input text-xs" />
          </FormField>
          <FormField label="GitHub Repository URL" htmlFor="fyp-git">
            <div className="relative">
              <Github className="w-4 h-4 theme-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input id="fyp-git" type="url" value={githubDraft} onChange={(e) => setGithubDraft(e.target.value)} placeholder="https://github.com/username/project" className="w-full h-10 pl-10 pr-3 rounded-xl glass-input text-xs" />
            </div>
          </FormField>
          <div className="rounded-xl theme-sub border theme-border p-3.5 text-xs theme-text-soft leading-relaxed">
            <strong className="theme-gold block mb-1">Abstract</strong>
            {fyp.abstract}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl theme-chip text-xs font-semibold theme-text-soft cursor-pointer hover:theme-gold">
              <Upload className="w-3.5 h-3.5" /> Upload SRS / ER / PPT
              <input type="file" accept=".pdf,.ppt,.pptx,.doc,.docx" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) pushToast({ title: `Attached ${f.name}`, variant: 'success' }); }} />
            </label>
            <GlassButton variant="primary" size="sm" onClick={handleSave}>Save Synopsis</GlassButton>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2"><Users className="w-4 h-4 theme-gold" /><h2 className="text-base font-bold theme-text">Team &amp; Guide</h2></div>
            <StatusPill tone="green">{fyp.members.length} Members</StatusPill>
          </div>
          <div className="space-y-2">
            {fyp.members.map((m) => (
              <div key={m} className="px-3 py-2 rounded-xl theme-sub border theme-border text-xs font-medium theme-text">{m}</div>
            ))}
          </div>
          <div className="text-xs theme-text-muted pt-2 border-t theme-border">Guide: <strong className="theme-gold">{fyp.guideName}</strong></div>
          <div className="flex gap-2">
            <input value={invitePrn} onChange={(e) => setInvitePrn(e.target.value)} placeholder="Invite member by PRN" className="flex-1 h-9 px-3 rounded-xl glass-input text-xs" />
            <GlassButton variant="gold" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => { if (!invitePrn.trim()) return; pushToast({ title: 'Team invite sent', description: invitePrn.trim(), variant: 'success' }); setInvitePrn(''); }}>
              Invite
            </GlassButton>
          </div>
        </GlassCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <GlassCard className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold theme-text">Milestone Checklist</h3>
            <StatusPill tone="gold">{pct}% Complete</StatusPill>
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[#641B25] to-[#C7A56A] transition-all" style={{ width: `${pct}%` }} />
          </div>
          {fyp.milestones.map((m, idx) => (
            <label key={m.label} className="flex items-center justify-between gap-3 p-3 rounded-xl theme-sub border theme-border cursor-pointer">
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={m.done}
                  onChange={() => updateFyp({ milestones: fyp.milestones.map((x, i) => (i === idx ? { ...x, done: !x.done } : x)) })}
                  className="w-4 h-4 accent-[#C7A56A]"
                />
                <span className={`text-xs ${m.done ? 'theme-text line-through opacity-75' : 'theme-text font-medium'}`}>{m.label}</span>
              </div>
              {m.done && <CheckCircle2 className="w-4 h-4 text-[#9EE8C6] shrink-0" />}
            </label>
          ))}
        </GlassCard>

        <GlassCard className="space-y-3">
          <h3 className="text-sm font-bold theme-text">Guide Feedback</h3>
          {fyp.feedback.map((f) => (
            <div key={f.id} className="p-3 rounded-xl bg-burgundy/25 border border-gold/30 text-xs space-y-1">
              <div className="flex justify-between text-[10px]"><strong className="theme-gold">{f.author}</strong><span className="theme-text-muted">{f.at}</span></div>
              <p className="theme-text-soft">{f.text}</p>
            </div>
          ))}
        </GlassCard>
      </div>
    </div>
  );
}
