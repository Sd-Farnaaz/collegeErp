import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Monitor, Wrench } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { usePhase4Store, type LabPc } from '@/store/usePhase4Store';
import { useToastStore } from '@/store/useToastStore';
import { GlassButton, GlassCard, GlassModal, KpiTile, StatusPill } from '@/components/glass';
import { cn } from '@/utils/cn';

/**
 * ST-12 — Interactive Computer Lab Allocation Grid
 */
export function StudentLabGridPage() {
  const user = useAuthStore((s) => s.user);
  const { labPcs, reportLabIssue, resolveLabPc } = usePhase4Store();
  const pushToast = useToastStore((s) => s.pushToast);

  const [selected, setSelected] = useState<LabPc | null>(null);
  const [issueStatus, setIssueStatus] = useState<'Issue' | 'Fault'>('Issue');
  const [note, setNote] = useState('');

  const operational = labPcs.filter((p) => p.status === 'Operational').length;
  const issues = labPcs.filter((p) => p.status === 'Issue').length;
  const faults = labPcs.filter((p) => p.status === 'Fault').length;
  const myPc = labPcs.find((p) => p.assignedTo === 'usr-student-1');

  const handleReport = () => {
    if (!selected || note.trim().length < 5) {
      pushToast({ title: 'Describe the issue (min 5 chars)', variant: 'warning' });
      return;
    }
    reportLabIssue(selected.id, issueStatus, note.trim());
    setSelected(null);
    setNote('');
    pushToast({
      title: `Ticket Raised for ${selected.code}`,
      description: `Workstation marked ${issueStatus}. Lab In-Charge notified.`,
      variant: 'warning',
    });
  };

  return (
    <div className="space-y-5">
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-6 py-5">
        <img src="/images/faculty-lab.jpg" alt="Computer Lab 1" className="absolute inset-0 w-full h-full object-cover opacity-26" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] theme-gold">
              ST-12 · Workstation Health &amp; Fault Tickets
            </div>
            <h1 className="text-2xl font-bold theme-text">Computer Lab 1 — Seat Matrix</h1>
            <p className="text-xs theme-text-muted mt-0.5">
              Click any workstation to inspect specs, report hardware/software faults, or track ticket resolution.
            </p>
          </div>
          {myPc && <StatusPill tone="gold">Your Assigned Seat: {myPc.code}</StatusPill>}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile value={labPcs.length} label="Total Workstations" hint="4 rows × 6 columns" icon={<Monitor className="w-4 h-4" />} />
        <KpiTile value={operational} label="Operational" hint="Ready for practicals" icon={<CheckCircle2 className="w-4 h-4" />} />
        <KpiTile value={issues} label="Issue Reported" hint="Software / minor LAN" icon={<Wrench className="w-4 h-4" />} variant="gold" />
        <KpiTile value={faults} label="Fault / Offline" hint="Hardware ticket open" icon={<AlertTriangle className="w-4 h-4" />} variant={faults > 0 ? 'warn' : 'default'} />
      </div>

      <GlassCard>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h2 className="text-sm font-semibold theme-text">Live Workstation Layout (Row × Column)</h2>
          <div className="flex items-center gap-3 text-[11px] theme-text-muted">
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-[#39745B]" /> Operational</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-[#B77A28]" /> Issue</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-[#A33A3A]" /> Fault</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded ring-2 ring-[#C7A56A]" /> Assigned to You</span>
          </div>
        </div>

        {/* Instructor podium */}
        <div className="max-w-xs mx-auto mb-5 py-1.5 rounded-full theme-sub border theme-border text-center text-[10px] font-semibold uppercase tracking-widest theme-gold">
          Faculty Desk &amp; Projector Screen
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {labPcs.map((pc) => {
            const isMine = pc.assignedTo === 'usr-student-1';
            const colorCls =
              pc.status === 'Operational'
                ? 'bg-[#39745B]/25 border-[#39745B]/65 text-[#9EE8C6]'
                : pc.status === 'Issue'
                  ? 'bg-[#B77A28]/25 border-[#B77A28]/65 text-[#FCD48B]'
                  : 'bg-[#A33A3A]/30 border-[#A33A3A]/75 text-[#FCA5A5]';
            return (
              <button
                key={pc.id}
                onClick={() => { setSelected(pc); setNote(pc.issueNote || ''); }}
                className={cn(
                  'rounded-2xl border p-3.5 flex flex-col items-center gap-1.5 transition hover:-translate-y-0.5 cursor-pointer',
                  colorCls,
                  isMine && 'ring-2 ring-[#C7A56A]',
                )}
              >
                <Monitor className="w-5 h-5" />
                <span className="font-mono text-xs font-bold">{pc.code}</span>
                <span className="text-[9.5px] opacity-85">R{pc.row}·C{pc.col}</span>
              </button>
            );
          })}
        </div>
      </GlassCard>

      <GlassModal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Workstation ${selected?.code || ''}`}
        subtitle={selected?.specs}
        footer={
          <>
            {selected && selected.status !== 'Operational' && user?.role !== 'student' && (
              <GlassButton
                variant="success"
                size="sm"
                onClick={() => {
                  resolveLabPc(selected.id);
                  setSelected(null);
                  pushToast({ title: `${selected.code} marked Operational`, variant: 'success' });
                }}
              >
                Mark Resolved
              </GlassButton>
            )}
            <GlassButton variant="ghost" size="sm" onClick={() => setSelected(null)}>Cancel</GlassButton>
            <GlassButton variant="primary" size="sm" onClick={handleReport}>Report Issue</GlassButton>
          </>
        }
      >
        {selected && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-2">
              <StatusPill tone={selected.status === 'Operational' ? 'green' : selected.status === 'Issue' ? 'amber' : 'red'}>
                {selected.status}
              </StatusPill>
              {selected.assignedTo && <StatusPill tone="gold">Assigned Seat</StatusPill>}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['Issue', 'Fault'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setIssueStatus(st)}
                  className={cn(
                    'h-9 rounded-xl font-semibold border cursor-pointer',
                    issueStatus === st ? 'btn-burgundy' : 'theme-chip theme-text-muted',
                  )}
                >
                  {st === 'Issue' ? 'Minor Issue (Amber)' : 'Hardware Fault (Red)'}
                </button>
              ))}
            </div>
            <div>
              <label className="block theme-text-soft font-medium mb-1">Issue Description</label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g., Keyboard Enter key stuck or missing VS Code extension..."
                className="w-full p-3 rounded-xl glass-input"
              />
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  );
}
