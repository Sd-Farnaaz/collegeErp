import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, MonitorCheck, RefreshCw, Upload, Wrench } from 'lucide-react';
import {
  EmptyState,
  GlassButton,
  GlassCard,
  GlassModal,
  SectionHeader,
  StatusPill,
} from '@/components/glass';
import { parseProblemDetails } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';
import { useFacultyPortalStore, type FacultyLabTicketItem } from '@/store/useFacultyPortalStore';
import { useToastStore } from '@/store/useToastStore';
import { cn } from '@/utils/cn';

const INSTALLED_SOFTWARE = [
  'VS Code + Node.js LTS 20',
  'PostgreSQL 16 + pgAdmin 4',
  '.NET 8 SDK + Web API Tools',
  'Python 3.12 + Jupyter Notebook',
  'GCC / MinGW C & C++ Compiler',
  'Git, Chrome & Postman',
];

export function StaffLabsPage() {
  const { labTickets, updateLabTicket, noDues, toggleNoDues } = useFacultyPortalStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [tab, setTab] = useState<'tickets' | 'nodues' | 'software'>('tickets');
  const [liveTickets, setLiveTickets] = useState<FacultyLabTicketItem[]>([]);
  const [workingPcs, setWorkingPcs] = useState<{ id: string; pcCode: string; labName: string }[]>([]);
  const [loading, setLoading] = useState(() => endpoints.isApiMode());
  const [liveConnected, setLiveConnected] = useState(false);

  const [reportingOpen, setReportingOpen] = useState(false);
  const [reportPcId, setReportPcId] = useState('');
  const [reportFault, setReportFault] = useState('');
  const [resolving, setResolving] = useState<FacultyLabTicketItem | null>(null);
  const [resNote, setResNote] = useState('');
  const [resPhoto, setResPhoto] = useState('');
  const [saving, setSaving] = useState(false);

  const loadLabs = useCallback(async () => {
    if (!endpoints.isApiMode()) {
      setLiveConnected(false);
      return;
    }

    setLoading(true);
    try {
      const res = await endpoints.labs.listPcs();
      const pcs = Array.isArray(res.data) ? res.data : [];
      const working = pcs
        .filter((pc: Record<string, unknown>) => pc.status === 'Working')
        .map((pc: Record<string, unknown>, idx: number) => ({
          id: String(pc.id ?? `pc-w-${idx}`),
          pcCode: String(pc.pcCode ?? pc.label ?? `PC-${idx + 1}`),
          labName: String(pc.labName ?? pc.labCode ?? 'Computer Lab'),
        }));
      setWorkingPcs(working);
      if (working.length > 0) setReportPcId((prev) => prev || working[0].id);

      const faulty = pcs.filter((pc: Record<string, unknown>) => pc.status !== 'Working');
      setLiveTickets(
        faulty.map((pc: Record<string, unknown>, idx: number) => ({
          id: String(pc.id ?? `pc-${idx}`),
          refId: String(pc.label ?? pc.pcCode ?? `LAB-PC-${idx + 1}`),
          labName: String(pc.labCode ?? pc.labName ?? 'Computer Lab'),
          pcCode: String(pc.label ?? pc.pcCode ?? `PC-${idx + 1}`),
          issue: String(pc.faultSummary ?? 'Hardware/software issue reported'),
          severity: pc.status === 'Faulty' ? 'Critical' : 'Medium',
          reportedBy: 'Faculty / Lab Staff',
          reportedAt: pc.reportedAt ? new Date(String(pc.reportedAt)).toLocaleDateString('en-IN') : 'Recent',
          status: pc.status === 'UnderRepair' ? 'In Progress' : 'Open',
        })),
      );
      setLiveConnected(true);
    } catch (err) {
      const problem = parseProblemDetails(err);
      setLiveConnected(false);
      pushToast({ title: 'Could not load lab tickets', description: problem.detail, variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void loadLabs();
  }, [loadLabs]);

  const displayedTickets = endpoints.isApiMode() ? liveTickets : labTickets;

  const handleReportFault = async () => {
    if (!reportPcId) {
      pushToast({ title: 'Select a PC to report', variant: 'error' });
      return;
    }
    if (reportFault.trim().length < 5) {
      pushToast({ title: 'Describe the PC issue (min 5 chars)', variant: 'error' });
      return;
    }
    setSaving(true);
    try {
      await endpoints.labs.reportFault(reportPcId, reportFault.trim());
      setReportingOpen(false);
      setReportFault('');
      pushToast({
        title: 'PC Fault Reported to HOD',
        description: 'Submitted to Repair Queue & visible in HOD Approval Queue.',
        variant: 'success',
      });
      await loadLabs();
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleResolve = async () => {
    if (!resolving) return;
    if (resNote.trim().length < 5) {
      pushToast({ title: 'Enter a clear resolution note (min 5 chars)', variant: 'error' });
      return;
    }

    setSaving(true);
    try {
      if (endpoints.isApiMode()) {
        await endpoints.labs.resolveFault(resolving.id, {
          resolutionNote: resNote.trim(),
          newStatus: 'Working',
        });
        setLiveTickets((prev) => prev.filter((t) => t.id !== resolving.id));
      } else {
        updateLabTicket(resolving.id, {
          status: 'Resolved',
          resolutionNote: resNote.trim(),
          resolutionPhotoName: resPhoto || undefined,
        });
      }
      setResolving(null);
      setResNote('');
      setResPhoto('');
      pushToast({ title: `${resolving.pcCode} marked Resolved`, variant: 'success' });
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Lab Operations & Clearance"
        title="Lab Tickets, Software & No-Dues"
        subtitle="Track Open → In Progress → Resolved PC issues, attach repair notes/photos, review lab software, and approve No-Dues clearance."
        actions={
          <>
            <StatusPill tone={liveConnected ? 'green' : 'gold'}>
              {liveConnected ? 'Connected' : endpoints.isApiMode() ? (loading ? 'Syncing…' : 'Offline / Retrying') : 'Preview Mode'}
            </StatusPill>
            <GlassButton variant="ghost" size="sm" loading={loading} icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => void loadLabs()}>
              Refresh
            </GlassButton>
            <GlassButton variant="gold" size="sm" icon={<AlertTriangle className="w-3.5 h-3.5" />} onClick={() => setReportingOpen(true)}>
              Report PC Issue
            </GlassButton>
          </>
        }
      />

      <GlassCard className="p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: 'tickets', label: 'Repair Ticket Queue', count: displayedTickets.length, icon: Wrench },
              { key: 'nodues', label: 'No-Dues Clearance', count: noDues.length, icon: CheckCircle2 },
              { key: 'software', label: 'Installed Software', count: INSTALLED_SOFTWARE.length, icon: MonitorCheck },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition',
                  tab === item.key ? 'btn-burgundy border border-gold/45' : 'theme-chip theme-text-muted hover:theme-text',
                )}
              >
                <Icon className="w-3.5 h-3.5" /> {item.label} ({item.count})
              </button>
            );
          })}
        </div>
      </GlassCard>

      {tab === 'tickets' &&
        (displayedTickets.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="w-5 h-5" />}
            title="All lab workstations are operational"
            description="No open repair tickets right now."
          />
        ) : (
          <div className="space-y-3">
            {displayedTickets.map((t) => (
              <GlassCard key={t.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-semibold theme-gold">{t.refId}</span>
                    <StatusPill tone="neutral">{t.labName} · {t.pcCode}</StatusPill>
                    <StatusPill tone={t.severity === 'Critical' ? 'red' : t.severity === 'Medium' ? 'amber' : 'gold'}>
                      {t.severity}
                    </StatusPill>
                    <StatusPill tone={t.status === 'Resolved' ? 'green' : t.status === 'In Progress' ? 'gold' : 'amber'}>
                      {t.status}
                    </StatusPill>
                  </div>
                  <h3 className="text-sm font-bold theme-text">{t.issue}</h3>
                  <p className="text-[11px] theme-text-muted">Reported by {t.reportedBy} · {t.reportedAt}</p>
                  {t.resolutionNote && (
                    <p className="text-xs text-[#9EE8C6]">
                      Resolved: {t.resolutionNote} {t.resolutionPhotoName ? `(${t.resolutionPhotoName})` : ''}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {t.status === 'Open' && !endpoints.isApiMode() && (
                    <GlassButton
                      variant="gold"
                      size="sm"
                      onClick={() => {
                        updateLabTicket(t.id, { status: 'In Progress' });
                        pushToast({ title: `${t.pcCode} moved to In Progress`, variant: 'info' });
                      }}
                    >
                      Start Fix
                    </GlassButton>
                  )}
                  {t.status !== 'Resolved' && (
                    <GlassButton variant="success" size="sm" onClick={() => setResolving(t)}>
                      Resolve Ticket
                    </GlassButton>
                  )}
                </div>
              </GlassCard>
            ))}
          </div>
        ))}

      {tab === 'nodues' && (
        <GlassCard padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="theme-table-head text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">PRN</th>
                  <th className="px-4 py-3">Cohort</th>
                  <th className="px-4 py-3">Pending Damage Tickets</th>
                  <th className="px-4 py-3">Clearance</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y theme-border">
                {noDues.map((row) => (
                  <tr key={row.id} className="theme-table-row transition">
                    <td className="px-4 py-3 font-semibold theme-text">{row.studentName}</td>
                    <td className="px-4 py-3 font-mono theme-gold whitespace-nowrap">{row.prn}</td>
                    <td className="px-4 py-3 theme-text-muted whitespace-nowrap">{row.cohort}</td>
                    <td className="px-4 py-3">
                      <StatusPill tone={row.pendingDamageTickets > 0 ? 'red' : 'green'}>
                        {row.pendingDamageTickets > 0 ? `${row.pendingDamageTickets} Blocked` : '0 Issues'}
                      </StatusPill>
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill tone={row.cleared ? 'green' : 'amber'}>
                        {row.cleared ? `Cleared (${row.clearedAt})` : 'Pending'}
                      </StatusPill>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <GlassButton
                        variant={row.cleared ? 'ghost' : 'primary'}
                        size="sm"
                        disabled={row.pendingDamageTickets > 0}
                        title={row.pendingDamageTickets > 0 ? 'Resolve open damage ticket first' : undefined}
                        onClick={() => {
                          toggleNoDues(row.id);
                          pushToast({ title: `No-Dues updated for ${row.studentName}`, variant: 'success' });
                        }}
                      >
                        {row.pendingDamageTickets > 0 ? 'Blocked' : row.cleared ? 'Revoke' : 'Approve'}
                      </GlassButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {tab === 'software' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {INSTALLED_SOFTWARE.map((sw) => (
            <GlassCard key={sw} padding="sm" className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium theme-text">{sw}</span>
              <StatusPill tone="green">Installed</StatusPill>
            </GlassCard>
          ))}
        </div>
      )}

      <GlassModal
        open={reportingOpen}
        onClose={() => setReportingOpen(false)}
        title="Report Lab PC Issue"
        subtitle="Submitted faults appear immediately in HOD's Approval Queue for action."
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setReportingOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton variant="gold" size="sm" loading={saving} onClick={() => void handleReportFault()}>
              Submit to HOD
            </GlassButton>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Select Lab PC *</span>
            <select
              value={reportPcId}
              onChange={(e) => setReportPcId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl glass-input"
            >
              {workingPcs.length === 0 ? (
                <option value="">No working PCs available</option>
              ) : (
                workingPcs.map((pc) => (
                  <option key={pc.id} value={pc.id}>
                    {pc.labName} · {pc.pcCode}
                  </option>
                ))
              )}
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Issue Description *</span>
            <textarea
              rows={3}
              value={reportFault}
              onChange={(e) => setReportFault(e.target.value)}
              placeholder="e.g. Keyboard keys not working / Monitor flickering / OS boot error…"
              className="w-full p-3 rounded-xl glass-input resize-none"
            />
          </label>
        </div>
      </GlassModal>

      <GlassModal
        open={Boolean(resolving)}
        onClose={() => setResolving(null)}
        title={`Resolve Ticket — ${resolving?.pcCode ?? ''}`}
        subtitle={resolving?.issue}
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setResolving(null)}>
              Cancel
            </GlassButton>
            <GlassButton variant="success" size="sm" loading={saving} onClick={() => void handleResolve()}>
              Mark Resolved
            </GlassButton>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Resolution Note *</span>
            <textarea
              rows={3}
              value={resNote}
              onChange={(e) => setResNote(e.target.value)}
              placeholder="Explain hardware repair or software fix applied…"
              className="w-full p-3 rounded-xl glass-input resize-none"
            />
          </label>
          <label className="flex items-center justify-between gap-2 px-4 py-3 rounded-xl border border-dashed border-gold/40 theme-sub cursor-pointer">
            <span className="inline-flex items-center gap-2 theme-text-soft">
              <Upload className="w-4 h-4 theme-gold" /> {resPhoto || 'Attach repair photo (optional)'}
            </span>
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => setResPhoto(e.target.files?.[0]?.name ?? '')} />
          </label>
        </div>
      </GlassModal>
    </div>
  );
}
