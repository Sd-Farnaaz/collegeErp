import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Eye, FileText, RefreshCw, XCircle } from 'lucide-react';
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
import { useAuthStore } from '@/store/useAuthStore';
import { useFacultyPortalStore, type FacultyStudentAppItem } from '@/store/useFacultyPortalStore';
import { useToastStore } from '@/store/useToastStore';

function appTone(status: FacultyStudentAppItem['status']) {
  if (status === 'Approved') return 'green';
  if (status === 'Rejected') return 'red';
  if (status === 'Verified' || status === 'Recommended') return 'gold';
  return 'amber';
}

export function StaffApplicationsPage() {
  const user = useAuthStore((s) => s.user);
  const { applications, setApplicationStatus } = useFacultyPortalStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [liveItems, setLiveItems] = useState<FacultyStudentAppItem[]>([]);
  const [loading, setLoading] = useState(() => endpoints.isApiMode());
  const [liveConnected, setLiveConnected] = useState(false);

  const [previewApp, setPreviewApp] = useState<FacultyStudentAppItem | null>(null);
  const [rejecting, setRejecting] = useState<FacultyStudentAppItem | null>(null);
  const [rejectRemark, setRejectRemark] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadInbox = useCallback(async () => {
    if (!endpoints.isApiMode() || user?.role !== 'hod') {
      setLiveConnected(false);
      return;
    }

    setLoading(true);
    try {
      const res = await endpoints.approvals.list();
      const data = res.data as { studentApplications?: Record<string, unknown>[]; applications?: Record<string, unknown>[] } | Record<string, unknown>[];
      const rawList = Array.isArray(data)
        ? data
        : Array.isArray(data?.studentApplications)
          ? data.studentApplications
          : Array.isArray(data?.applications)
            ? data.applications
            : [];
      setLiveItems(
        rawList.map((a: Record<string, unknown>, idx: number) => ({
          id: String(a.id ?? `app-${idx}`),
          refId: String(a.refId ?? `APP-${idx + 1}`),
          studentName: String(a.studentName ?? a.fullName ?? 'Student'),
          prn: String(a.collegePrn ?? a.prn ?? '—'),
          cohort: String(a.cohortLabel ?? 'BCA / BCS'),
          type: (a.type as FacultyStudentAppItem['type']) ?? 'Duty Leave',
          subjectLine: String(a.subjectLine ?? a.reason ?? 'Student Application'),
          details: String(a.details ?? a.reason ?? ''),
          proofFile: a.proofFileName ? String(a.proofFileName) : undefined,
          submittedAt: a.createdAt ? new Date(String(a.createdAt)).toLocaleDateString('en-IN') : 'Recent',
          status: (a.status as FacultyStudentAppItem['status']) ?? 'Pending',
          remark: a.remarks ? String(a.remarks) : undefined,
        })),
      );
      setLiveConnected(true);
    } catch (err) {
      const problem = parseProblemDetails(err);
      setLiveConnected(false);
      pushToast({ title: 'Could not load verification inbox', description: problem.detail, variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [pushToast, user?.role]);

  useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  const displayed = endpoints.isApiMode() ? liveItems : applications;

  const handleAction = async (
    app: FacultyStudentAppItem,
    nextStatus: FacultyStudentAppItem['status'],
    remark?: string,
  ) => {
    setBusyId(app.id);
    try {
      if (endpoints.isApiMode()) {
        await endpoints.approvals.reviewApplication(app.id, {
          approve: nextStatus !== 'Rejected',
          hodRemarks: remark,
        });
        setLiveItems((prev) =>
          prev.map((item) => (item.id === app.id ? { ...item, status: nextStatus, remark } : item)),
        );
      } else {
        setApplicationStatus(app.id, nextStatus, remark);
      }
      pushToast({
        title: `${app.refId} marked ${nextStatus}`,
        variant: nextStatus === 'Rejected' ? 'warning' : 'success',
      });
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Routed Verification Inbox"
        title="Student Applications Verification"
        subtitle="Preview attached proofs and Verify, Recommend, Approve, or Reject student requests with a mandatory rejection remark."
        actions={
          <>
            <StatusPill tone={liveConnected ? 'green' : user?.role !== 'hod' ? 'neutral' : 'gold'}>
              {liveConnected ? 'Connected' : user?.role !== 'hod' ? 'HOD Approval Queue' : endpoints.isApiMode() ? 'Offline / Retrying' : 'Preview Mode'}
            </StatusPill>
            <GlassButton variant="ghost" size="sm" loading={loading} icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => void loadInbox()}>
              Refresh
            </GlassButton>
          </>
        }
      />

      {displayed.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-5 h-5" />}
          title="Verification inbox is clear"
          description="No pending student applications right now."
        />
      ) : (
        <div className="space-y-4">
          {displayed.map((app) => (
            <GlassCard key={app.id} className="space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-semibold theme-gold">{app.refId}</span>
                    <StatusPill tone="neutral">{app.type}</StatusPill>
                    <StatusPill tone={appTone(app.status)}>{app.status}</StatusPill>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold theme-text">{app.subjectLine}</h3>
                  <p className="text-xs theme-text-soft">
                    <strong>{app.studentName}</strong> ({app.prn}) · {app.cohort}
                  </p>
                  {app.details && <p className="text-xs theme-text-muted leading-relaxed">{app.details}</p>}
                  <p className="text-[11px] theme-text-muted">
                    Submitted {app.submittedAt}
                    {app.dateRange ? ` · ${app.dateRange}` : ''}
                  </p>
                </div>

                {app.proofFile && (
                  <GlassButton variant="ghost" size="sm" icon={<Eye className="w-3.5 h-3.5" />} onClick={() => setPreviewApp(app)}>
                    View Proof
                  </GlassButton>
                )}
              </div>

              {app.remark && (
                <div className="rounded-xl theme-sub border theme-border px-3 py-2 text-xs theme-text-soft">
                  <strong className="theme-gold">Remark:</strong> {app.remark}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t theme-border">
                <GlassButton
                  variant="ghost"
                  size="sm"
                  loading={busyId === app.id}
                  onClick={() => void handleAction(app, 'Verified', 'Proof verified by faculty coordinator.')}
                >
                  Verify
                </GlassButton>
                <GlassButton
                  variant="gold"
                  size="sm"
                  loading={busyId === app.id}
                  onClick={() => void handleAction(app, 'Recommended', 'Recommended for final HOD approval.')}
                >
                  Recommend
                </GlassButton>
                <GlassButton
                  variant="success"
                  size="sm"
                  loading={busyId === app.id}
                  icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                  onClick={() => void handleAction(app, 'Approved', 'Approved by authorized officer.')}
                >
                  Approve
                </GlassButton>
                <GlassButton
                  variant="danger"
                  size="sm"
                  loading={busyId === app.id}
                  icon={<XCircle className="w-3.5 h-3.5" />}
                  onClick={() => {
                    setRejectRemark('');
                    setRejecting(app);
                  }}
                >
                  Reject
                </GlassButton>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Proof Preview Modal */}
      <GlassModal
        open={Boolean(previewApp)}
        onClose={() => setPreviewApp(null)}
        title={`Attached Proof — ${previewApp?.proofFile ?? ''}`}
        subtitle={previewApp ? `${previewApp.studentName} · ${previewApp.refId}` : undefined}
      >
        <div className="rounded-2xl border border-dashed border-gold/40 theme-sub p-10 text-center space-y-2">
          <FileText className="w-10 h-10 theme-gold mx-auto" />
          <div className="text-sm font-semibold theme-text">{previewApp?.proofFile}</div>
          <p className="text-xs theme-text-muted">Private signed preview rendered from the secure document vault.</p>
        </div>
      </GlassModal>

      {/* Mandatory Rejection Remark Modal */}
      <GlassModal
        open={Boolean(rejecting)}
        onClose={() => setRejecting(null)}
        title="Reject Application"
        subtitle={rejecting?.refId}
        size="sm"
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setRejecting(null)}>
              Cancel
            </GlassButton>
            <GlassButton
              variant="danger"
              size="sm"
              onClick={() => {
                if (!rejecting) return;
                if (rejectRemark.trim().length < 6) {
                  pushToast({ title: 'Enter a clear rejection remark (min 6 chars)', variant: 'error' });
                  return;
                }
                const target = rejecting;
                setRejecting(null);
                void handleAction(target, 'Rejected', rejectRemark.trim());
              }}
            >
              Confirm Rejection
            </GlassButton>
          </>
        }
      >
        <label className="block space-y-1.5 text-xs">
          <span className="font-semibold theme-text-soft">Mandatory Rejection Remark *</span>
          <textarea
            rows={3}
            value={rejectRemark}
            onChange={(e) => setRejectRemark(e.target.value)}
            placeholder="Explain clearly so the student knows what needs to be fixed…"
            className="w-full p-3 rounded-xl glass-input resize-none"
          />
        </label>
      </GlassModal>
    </div>
  );
}
