import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, IdCard, Layers, XCircle } from 'lucide-react';
import { endpoints } from '@/services/endpoints';
import { usePhase4Store, type ApprovalItem, type ApprovalKind } from '@/store/usePhase4Store';
import { useToastStore } from '@/store/useToastStore';
import { GlassButton, GlassCard, GlassModal, KpiTile, StatusPill } from '@/components/glass';
import { cn } from '@/utils/cn';

const KINDS: ('ALL' | ApprovalKind)[] = ['ALL', 'Registration', 'Student App', 'Post-Lock Edit', 'Staff Leave', 'FYP Title', 'Lab Repair'];

/**
 * HD-08 — Unified 6-Entity Approval & Side-by-Side Diff Queue (including Student Self-Registration w/ ID Card)
 */
export function HodApprovalsPage() {
  const { approvals, decideApproval, bulkApproveSafe } = usePhase4Store();
  const pushToast = useToastStore((s) => s.pushToast);

  const [kindFilter, setKindFilter] = useState<'ALL' | ApprovalKind>('ALL');
  const [slaFilter, setSlaFilter] = useState<'ALL' | 'OVERDUE'>('ALL');
  const [pageSize, setPageSize] = useState<number>(10);
  const [rejectTarget, setRejectTarget] = useState<ApprovalItem | null>(null);
  const [photoTarget, setPhotoTarget] = useState<ApprovalItem | null>(null);
  const [remarks, setRemarks] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadQueue = () => {
    if (!endpoints.isApiMode()) return;
    void endpoints.approvals
      .list()
      .then((res) => {
        const data = (res.data ?? {}) as Record<string, unknown[]>;
        const mapped: ApprovalItem[] = [];

        const regs = Array.isArray(data.studentRegistrations) ? data.studentRegistrations : [];
        for (const raw of regs) {
          const r = raw as Record<string, unknown>;
          const createdMs = r.createdAt ? new Date(String(r.createdAt)).getTime() : Date.now();
          const ageHrs = Math.max(0, Math.round((Date.now() - createdMs) / 3600000));
          mapped.push({
            id: String(r.id),
            kind: 'Registration',
            refId: String(r.collegePrn ?? `REG-${String(r.id).slice(0, 6).toUpperCase()}`),
            title: `${String(r.fullName ?? 'Student')} — ${String(r.cohortLabel ?? '')} (Batch ${String(r.batch ?? 'P1')})`,
            requester: `${String(r.email ?? '')} · Roll ${String(r.rollNo ?? '')}`,
            summary: `Phone: ${String(r.phone ?? '')} · DOB: ${String(r.dob ?? '')} · Guardian: ${String(r.guardianName ?? '')} (${String(r.parentPhone ?? '')})`,
            slaHours: ageHrs,
            status: 'Pending',
            idCardPhotoDataUrl: r.idCardPhotoDataUrl ? String(r.idCardPhotoDataUrl) : null,
          });
        }

        const editReqs = Array.isArray(data.attendanceEditRequests) ? data.attendanceEditRequests : [];
        for (const raw of editReqs) {
          const r = raw as Record<string, unknown>;
          mapped.push({
            id: String(r.id),
            kind: 'Post-Lock Edit',
            refId: `ATT-${String(r.id).slice(0, 6).toUpperCase()}`,
            title: `Post-Lock Edit · ${String(r.studentName ?? 'Student')}`,
            requester: String(r.studentName ?? 'Faculty'),
            summary: String(r.reason ?? 'Post-48h attendance correction'),
            slaHours: 48,
            status: 'Pending',
            beforeDiff: { status: String(r.oldStatus ?? 'Absent') },
            afterDiff: { status: String(r.newStatus ?? 'Present') },
          });
        }

        const studentApps = Array.isArray(data.studentApplications) ? data.studentApplications : [];
        for (const raw of studentApps) {
          const a = raw as Record<string, unknown>;
          mapped.push({
            id: String(a.id),
            kind: 'Student App',
            refId: String(a.refId ?? `APP-${String(a.id).slice(0, 6).toUpperCase()}`),
            title: `${String(a.type ?? 'Application')}: ${String(a.subject ?? '')}`,
            requester: `${String(a.studentName ?? 'Student')} (${String(a.collegePrn ?? '')})`,
            summary: String(a.reason ?? ''),
            slaHours: 12,
            status: 'Pending',
          });
        }

        const leaves = Array.isArray(data.staffLeaves) ? data.staffLeaves : [];
        for (const raw of leaves) {
          const l = raw as Record<string, unknown>;
          mapped.push({
            id: String(l.id),
            kind: 'Staff Leave',
            refId: `LV-${String(l.id).slice(0, 6).toUpperCase()}`,
            title: `${String(l.leaveType ?? 'Leave')} (${String(l.fromDate ?? '')} to ${String(l.toDate ?? '')})`,
            requester: String(l.facultyName ?? 'Faculty'),
            summary: `${String(l.reason ?? '')}${l.proxyName ? ` · Proxy: ${String(l.proxyName)} (${String(l.proxyStatus ?? '')})` : ''}`,
            slaHours: 24,
            status: 'Pending',
          });
        }

        const fyps = Array.isArray(data.fypTitles) ? data.fypTitles : [];
        for (const raw of fyps) {
          const f = raw as Record<string, unknown>;
          mapped.push({
            id: String(f.id),
            kind: 'FYP Title',
            refId: `FYP-${String(f.id).slice(0, 6).toUpperCase()}`,
            title: String(f.title ?? 'FYP Proposal'),
            requester: String(f.cohortLabel ?? 'TY'),
            summary: `${String(f.domain ?? 'General')} · Similarity ${String(f.similarityScore ?? 0)}%${f.similarToTitle ? ` (near "${String(f.similarToTitle)}")` : ''}`,
            slaHours: 24,
            status: 'Pending',
          });
        }

        const labs = Array.isArray(data.labRepairs) ? data.labRepairs : [];
        for (const raw of labs) {
          const p = raw as Record<string, unknown>;
          mapped.push({
            id: String(p.id),
            kind: 'Lab Repair',
            refId: `${String(p.labCode ?? 'LAB')}-${String(p.label ?? '')}`,
            title: `${String(p.labCode ?? 'Lab')} ${String(p.label ?? '')} (${String(p.status ?? 'Faulty')})`,
            requester: 'Lab Incharge',
            summary: String(p.faultSummary ?? 'Hardware fault reported'),
            slaHours: 36,
            status: 'Pending',
          });
        }

        usePhase4Store.setState({ approvals: mapped });
      })
      .catch(() => undefined);
  };

  useEffect(() => {
    loadQueue();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(
    () =>
      approvals.filter((a) => {
        if (kindFilter !== 'ALL' && a.kind !== kindFilter) return false;
        if (slaFilter === 'OVERDUE' && a.slaHours < 48) return false;
        return true;
      }),
    [approvals, kindFilter, slaFilter],
  );

  const pendingCount = approvals.filter((a) => a.status === 'Pending').length;
  const overdueCount = approvals.filter((a) => a.status === 'Pending' && a.slaHours >= 48).length;

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    if (remarks.trim().length < 6) {
      pushToast({ title: 'Rejection remarks are mandatory (min 6 chars)', variant: 'warning' });
      return;
    }
    const rem = remarks.trim();
    if (endpoints.isApiMode()) {
      setBusyId(rejectTarget.id);
      try {
        if (rejectTarget.kind === 'Registration') {
          await endpoints.auth.reviewRegistration(rejectTarget.id, { approve: false, hodRemarks: rem });
        } else if (rejectTarget.kind === 'Post-Lock Edit') {
          await endpoints.attendance.reviewEditRequest(rejectTarget.id, { approve: false, hodRemarks: rem });
        } else if (rejectTarget.kind === 'Student App') {
          await endpoints.approvals.reviewApplication(rejectTarget.id, { approve: false, hodRemarks: rem });
        } else if (rejectTarget.kind === 'FYP Title') {
          await endpoints.approvals.reviewFyp(rejectTarget.id, { approve: false, hodRemarks: rem });
        } else if (rejectTarget.kind === 'Staff Leave') {
          await endpoints.leaves.hodReview(rejectTarget.id, { approve: false, hodRemarks: rem });
        }
      } catch (err) {
        const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Could not reject item.';
        pushToast({ title: 'Reject failed', description: msg, variant: 'error' });
        setBusyId(null);
        return;
      } finally {
        setBusyId(null);
      }
    }
    decideApproval(rejectTarget.id, 'Rejected', rem);
    setRejectTarget(null);
    setRemarks('');
    pushToast({ title: 'Rejected & Audited', variant: 'info' });
  };

  return (
    <div className="space-y-5">
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-6 py-5">
        <img src="/images/hod-campus.jpg" alt="Heritage Facade" className="absolute inset-0 w-full h-full object-cover opacity-26" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] theme-gold">
              5-Type Unified Queue
            </div>
            <h1 className="text-2xl font-bold theme-text">Approval &amp; Diff Queue</h1>
            <p className="text-xs theme-text-muted mt-0.5">
              Student Apps, Post-Lock Attendance Diffs, Staff Leave/Proxy, FYP Titles &amp; Major Lab Repairs.
            </p>
          </div>
          <GlassButton
            variant="gold"
            size="sm"
            icon={<CheckCircle2 className="w-3.5 h-3.5" />}
            onClick={() => {
              const count = bulkApproveSafe();
              pushToast({
                title: count > 0 ? `Bulk Approved ${count} Safe Item(s)` : 'No safe pending items',
                description: 'Post-lock edits & Lab repairs stay manual for audit review.',
                variant: count > 0 ? 'success' : 'info',
              });
            }}
          >
            Bulk Approve Safe
          </GlassButton>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile value={pendingCount} label="Pending Actions" hint="Across 5 entity queues" icon={<Layers className="w-4 h-4" />} variant="gold" />
        <KpiTile value={overdueCount} label="SLA Overdue (≥48h)" hint="Requires priority review" icon={<Clock className="w-4 h-4" />} variant={overdueCount > 0 ? 'warn' : 'default'} />
        <KpiTile value={approvals.filter((a) => a.status === 'Approved').length} label="Approved" hint="Signed & audit-logged" icon={<CheckCircle2 className="w-4 h-4" />} />
        <KpiTile value={approvals.filter((a) => a.status === 'Rejected').length} label="Rejected" hint="With mandatory remarks" icon={<XCircle className="w-4 h-4" />} />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl glass-surface">
          {KINDS.map((k) => (
            <button
              key={k}
              onClick={() => setKindFilter(k)}
              className={cn(
                'h-8 px-3 rounded-lg text-[11px] font-semibold cursor-pointer transition',
                kindFilter === k ? 'btn-burgundy' : 'theme-text-muted hover:theme-text',
              )}
            >
              {k}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <select
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            className="h-8 px-2.5 rounded-full glass-input text-[11px] font-semibold"
            aria-label="Rows to show"
          >
            <option value={5}>Show 5</option>
            <option value={10}>Show 10</option>
            <option value={25}>Show 25</option>
            <option value={999}>Show All</option>
          </select>
          <button
            onClick={() => setSlaFilter((s) => (s === 'ALL' ? 'OVERDUE' : 'ALL'))}
            className={cn(
              'h-8 px-3 rounded-full text-[11px] font-semibold border cursor-pointer',
              slaFilter === 'OVERDUE' ? 'bg-status-red/30 border-status-red/60 text-[#FCA5A5]' : 'theme-chip theme-text-muted',
            )}
          >
            {slaFilter === 'OVERDUE' ? 'Showing SLA ≥48h Only' : 'Filter SLA ≥48h'}
          </button>
        </div>
      </div>

      {/* Approval Cards w/ Side-by-Side Before/After Diff */}
      <div className="space-y-4">
        {filtered.slice(0, pageSize).map((item) => (
          <GlassCard key={item.id} className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <StatusPill tone="gold">{item.kind}</StatusPill>
                  <span className="font-mono text-[10.5px] theme-text-muted">{item.refId}</span>
                  <StatusPill tone={item.slaHours >= 48 ? 'red' : 'neutral'}>
                    <Clock className="w-3 h-3" /> {item.slaHours}h old
                  </StatusPill>
                </div>
                <h3 className="text-sm font-bold theme-text">{item.title}</h3>
                <p className="text-xs theme-text-muted mt-0.5">
                  <strong>{item.requester}</strong> — {item.summary}
                </p>
              </div>
              <StatusPill tone={item.status === 'Approved' ? 'green' : item.status === 'Rejected' ? 'red' : 'amber'}>
                {item.status}
              </StatusPill>
            </div>

            {item.beforeDiff && item.afterDiff && (
              <div className="grid sm:grid-cols-2 gap-3 text-[11px] font-mono">
                <div className="rounded-xl bg-status-red/12 border border-status-red/35 p-3">
                  <div className="text-[10px] font-sans font-bold uppercase text-[#FCA5A5] mb-1">Before (Current DB)</div>
                  <pre className="whitespace-pre-wrap text-[#FFD9D9]">{JSON.stringify(item.beforeDiff, null, 2)}</pre>
                </div>
                <div className="rounded-xl bg-status-green/12 border border-status-green/35 p-3">
                  <div className="text-[10px] font-sans font-bold uppercase text-[#9EE8C6] mb-1">After (Proposed)</div>
                  <pre className="whitespace-pre-wrap text-[#DCFCE7]">{JSON.stringify(item.afterDiff, null, 2)}</pre>
                </div>
              </div>
            )}

            {item.idCardPhotoDataUrl && (
              <div className="flex items-center gap-3 rounded-xl bg-white/5 border border-gold/25 p-2.5">
                <img
                  src={item.idCardPhotoDataUrl}
                  alt={`ID Card for ${item.title}`}
                  className="w-24 h-16 object-cover rounded-lg border border-gold/30 cursor-pointer"
                  onClick={() => setPhotoTarget(item)}
                />
                <div className="flex-1 text-xs">
                  <div className="font-semibold text-gold-soft">Uploaded College ID Card Photo</div>
                  <div className="text-[11px] theme-text-muted">Inspect carefully before accepting student login access.</div>
                </div>
                <GlassButton variant="gold" size="sm" icon={<IdCard className="w-3.5 h-3.5" />} onClick={() => setPhotoTarget(item)}>
                  Open Full Screen
                </GlassButton>
              </div>
            )}

            {item.remarks && (
              <div className="text-[11px] theme-text-muted italic">Remarks: {item.remarks}</div>
            )}

            {item.status === 'Pending' && (
              <div className="flex justify-end gap-2 pt-2 border-t theme-border">
                <GlassButton
                  variant="danger"
                  size="sm"
                  disabled={busyId === item.id}
                  icon={<XCircle className="w-3.5 h-3.5" />}
                  onClick={() => { setRejectTarget(item); setRemarks(''); }}
                >
                  Reject
                </GlassButton>
                <GlassButton
                  variant="success"
                  size="sm"
                  loading={busyId === item.id}
                  icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                  onClick={async () => {
                    if (endpoints.isApiMode()) {
                      setBusyId(item.id);
                      try {
                        if (item.kind === 'Registration') {
                          await endpoints.auth.reviewRegistration(item.id, { approve: true, hodRemarks: 'ID verified and approved by HOD.' });
                        } else if (item.kind === 'Post-Lock Edit') {
                          await endpoints.attendance.reviewEditRequest(item.id, { approve: true, hodRemarks: 'Approved by HOD.' });
                        } else if (item.kind === 'Student App') {
                          await endpoints.approvals.reviewApplication(item.id, { approve: true, hodRemarks: 'Approved by HOD.' });
                        } else if (item.kind === 'FYP Title') {
                          await endpoints.approvals.reviewFyp(item.id, { approve: true, hodRemarks: 'Approved by HOD.' });
                        } else if (item.kind === 'Staff Leave') {
                          await endpoints.leaves.hodReview(item.id, { approve: true, hodRemarks: 'Approved by HOD.' });
                        }
                      } catch (err) {
                        const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Approval failed.';
                        pushToast({ title: 'Approval Failed', description: msg, variant: 'error' });
                        setBusyId(null);
                        return;
                      } finally {
                        setBusyId(null);
                      }
                    }
                    decideApproval(item.id, 'Approved', 'Approved by HOD.');
                    pushToast({
                      title: `Approved ${item.refId}`,
                      description: item.kind === 'Registration' ? 'Student login activated & enrolled in selected class.' : 'Atomic side-effect & audit diff logged.',
                      variant: 'success',
                    });
                  }}
                >
                  Approve
                </GlassButton>
              </div>
            )}
          </GlassCard>
        ))}
      </div>

      {/* Full-Screen Student Registration Verification Overlay */}
      {photoTarget && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col p-4 sm:p-6 overflow-y-auto">
          <div className="max-w-6xl w-full mx-auto flex-1 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gold/30">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-gold-soft">
                  Full-Screen Registration Verification
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-ivory">{photoTarget.title}</h2>
                <p className="text-xs text-ivory-muted">{photoTarget.requester} · PRN: {photoTarget.refId}</p>
              </div>
              <GlassButton variant="ghost" size="sm" onClick={() => setPhotoTarget(null)}>
                ✕ Close Full Screen
              </GlassButton>
            </div>

            <div className="grid lg:grid-cols-12 gap-5 items-start flex-1">
              <div className="lg:col-span-7 bg-black/50 rounded-2xl border border-gold/30 p-3 flex items-center justify-center min-h-[340px]">
                {photoTarget.idCardPhotoDataUrl ? (
                  <img
                    src={photoTarget.idCardPhotoDataUrl}
                    alt="Full-Screen Student College ID Card"
                    className="w-full max-h-[72vh] object-contain rounded-xl"
                  />
                ) : (
                  <span className="text-xs text-ivory-muted">No ID Card image attached</span>
                )}
              </div>
              <div className="lg:col-span-5 glass-surface-strong rounded-2xl p-5 space-y-4 text-xs">
                <div className="space-y-2">
                  <div className="font-bold text-gold-soft text-sm">Applicant Details</div>
                  <p className="text-ivory-soft leading-relaxed">{photoTarget.summary}</p>
                  <div className="pt-2 border-t border-gold/20 text-[11px] text-ivory-muted">
                    Verify that the Name, College PRN, Roll No, and Class match the uploaded College ID Card before approving login access.
                  </div>
                </div>
                {photoTarget.status === 'Pending' && (
                  <div className="flex flex-wrap gap-2.5 pt-3 border-t border-gold/20">
                    <GlassButton
                      variant="danger"
                      size="md"
                      className="flex-1"
                      disabled={busyId === photoTarget.id}
                      onClick={() => {
                        setRejectTarget(photoTarget);
                        setPhotoTarget(null);
                        setRemarks('');
                      }}
                    >
                      Reject
                    </GlassButton>
                    <GlassButton
                      variant="success"
                      size="md"
                      className="flex-1"
                      loading={busyId === photoTarget.id}
                      onClick={async () => {
                        setBusyId(photoTarget.id);
                        try {
                          await endpoints.auth.reviewRegistration(photoTarget.id, { approve: true, hodRemarks: 'ID verified full-screen and approved by HOD.' });
                          decideApproval(photoTarget.id, 'Approved', 'Approved by HOD.');
                          pushToast({ title: `Approved ${photoTarget.refId}`, description: 'Student login activated & enrolled in selected class.', variant: 'success' });
                          setPhotoTarget(null);
                        } catch (err) {
                          const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Approval failed.';
                          pushToast({ title: 'Approval Failed', description: msg, variant: 'error' });
                        } finally {
                          setBusyId(null);
                        }
                      }}
                    >
                      Accept &amp; Activate
                    </GlassButton>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <GlassModal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject ${rejectTarget?.refId || ''}`}
        subtitle="Rejection remarks are mandatory for transparency & audit trail."
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setRejectTarget(null)}>Cancel</GlassButton>
            <GlassButton variant="danger" size="sm" loading={Boolean(rejectTarget && busyId === rejectTarget.id)} onClick={() => void handleConfirmReject()}>Confirm Reject</GlassButton>
          </>
        }
      >
        <textarea
          rows={3}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="State clearly why this request is rejected..."
          className="w-full p-3 rounded-xl glass-input text-xs"
        />
      </GlassModal>
    </div>
  );
}
