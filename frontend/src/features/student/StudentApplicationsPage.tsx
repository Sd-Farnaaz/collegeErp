import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, FileCheck2, QrCode, Send, XCircle } from 'lucide-react';
import { endpoints } from '@/services/endpoints';
import { useToastStore } from '@/store/useToastStore';
import type { StudentApplicationDto, StudentApplicationType } from '@/types/erp';
import {
  GlassButton,
  GlassCard,
  KpiTile,
  StatusPill,
} from '@/components/glass';

const APP_TYPE_LABEL: Record<string, string> = {
  Bonafide: 'Bonafide Certificate',
  DutyLeave: 'Duty Leave (Event / NSS / Sports)',
  Leave: 'Personal / Medical Leave',
};

export function StudentApplicationsPage() {
  const pushToast = useToastStore((s) => s.pushToast);

  const [applications, setApplications] = useState<StudentApplicationDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [type, setType] = useState<StudentApplicationType>('Bonafide');
  const [subject, setSubject] = useState('');
  const [reason, setReason] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const loadApplications = useCallback(async () => {
    if (!endpoints.isApiMode()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await endpoints.applications.myList();
      const list = Array.isArray(res.data) ? (res.data as StudentApplicationDto[]) : [];
      setApplications(list);
    } catch {
      pushToast({ title: 'Could not load applications', variant: 'warning' });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (subject.trim().length < 3 || reason.trim().length < 8) {
      pushToast({
        title: 'Please complete subject and reason',
        description: 'Reason should be at least 8 characters.',
        variant: 'warning',
      });
      return;
    }
    setSubmitting(true);
    try {
      const res = await endpoints.applications.submit({
        type,
        subject: subject.trim(),
        reason: reason.trim(),
        fromDate: fromDate || null,
        toDate: toDate || null,
      });
      const created = res.data as StudentApplicationDto;
      setApplications((prev) => [created, ...prev]);
      setSubject('');
      setReason('');
      setFromDate('');
      setToDate('');
      pushToast({
        title: 'Application submitted',
        description: `Reference ID ${created.refId} generated for HOD approval.`,
        variant: 'success',
      });
    } catch {
      pushToast({ title: 'Submission failed', description: 'Please retry in a moment.', variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const approvedCount = applications.filter((a) => a.status === 'Approved').length;
  const pendingCount = applications.filter((a) => a.status === 'Pending').length;

  return (
    <div className="space-y-5">
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-6 py-5">
        <img
          src="/images/student-campus.jpg"
          alt="Maulana Azad College Campus"
          className="absolute inset-0 w-full h-full object-cover opacity-26"
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <StatusPill tone="gold">Paperless Department Desk</StatusPill>
            <h1 className="text-2xl font-bold theme-text mt-2">Applications & Certificates</h1>
            <p className="text-xs theme-text-muted mt-0.5">
              Apply for Bonafide Certificates, Duty Leave, or Medical Leave. Each submission gets a QR-verifiable reference ID.
            </p>
          </div>
          <div className="text-xs theme-text-muted">
            HOD-approved slips become instantly authentic on <span className="text-gold font-medium">/verify/:refId</span>.
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <KpiTile
          value={applications.length}
          label="Total Submitted"
          hint="All department requests"
          icon={<FileCheck2 className="w-4 h-4" />}
        />
        <KpiTile
          value={pendingCount}
          label="Pending Review"
          hint="Awaiting HOD approval"
          icon={<Clock className="w-4 h-4" />}
        />
        <KpiTile
          value={approvedCount}
          label="Approved & Verifiable"
          hint="QR slip ready"
          icon={<CheckCircle2 className="w-4 h-4" />}
        />
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <GlassCard variant="strong" padding="md" className="lg:col-span-5">
          <h2 className="text-sm font-semibold theme-text mb-1">New Application</h2>
          <p className="text-xs theme-text-muted mb-4">
            Submit directly to Dr. Syed Abeduddin (HOD) with automatic reference tracking.
          </p>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-medium theme-text-muted mb-1.5">Application Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as StudentApplicationType)}
                className="glass-input w-full rounded-xl px-3 py-2 text-xs theme-text"
              >
                <option value="Bonafide">Bonafide Certificate</option>
                <option value="DutyLeave">Duty Leave (NSS / Event / Sports)</option>
                <option value="Leave">Personal / Medical Leave</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium theme-text-muted mb-1.5">Subject / Purpose</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={
                  type === 'Bonafide'
                    ? 'e.g., Bonafide for Scholarship / Bank Account'
                    : 'e.g., Inter-college Tech Fest Duty Leave'
                }
                className="glass-input w-full rounded-xl px-3 py-2 text-xs theme-text"
                required
              />
            </div>

            {type !== 'Bonafide' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium theme-text-muted mb-1.5">From Date</label>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="glass-input w-full rounded-xl px-3 py-2 text-xs theme-text"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium theme-text-muted mb-1.5">To Date</label>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="glass-input w-full rounded-xl px-3 py-2 text-xs theme-text"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-medium theme-text-muted mb-1.5">Detailed Reason</label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Write a clear, concise explanation for department verification..."
                className="glass-input w-full rounded-xl px-3 py-2 text-xs theme-text"
                required
              />
            </div>

            <div className="pt-1 flex justify-end">
              <GlassButton
                type="submit"
                variant="gold"
                icon={<Send className="w-4 h-4" />}
                disabled={submitting}
              >
                {submitting ? 'Submitting…' : 'Submit Application'}
              </GlassButton>
            </div>
          </form>
        </GlassCard>

        <GlassCard variant="default" padding="md" className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold theme-text">My Applications</h2>
              <p className="text-xs theme-text-muted">Track approval status and open public QR verification slips.</p>
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-xs theme-text-muted">Loading your applications…</div>
          ) : applications.length === 0 ? (
            <div className="py-10 text-center border border-dashed theme-border rounded-xl">
              <FileCheck2 className="w-8 h-8 text-gold/70 mx-auto mb-2" />
              <div className="text-sm font-medium theme-text">No applications submitted yet</div>
              <p className="text-xs theme-text-muted mt-1">
                Use the form on the left to request a Bonafide Certificate or Leave slip.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => {
                const tone =
                  app.status === 'Approved' ? 'green' : app.status === 'Rejected' ? 'red' : 'amber';
                return (
                  <div
                    key={app.id}
                    className="rounded-xl border theme-border theme-chip p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusPill tone={tone}>
                            {app.status === 'Approved' ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : app.status === 'Rejected' ? (
                              <XCircle className="w-3 h-3" />
                            ) : (
                              <Clock className="w-3 h-3" />
                            )}
                            {app.status}
                          </StatusPill>
                          <span className="font-mono text-xs font-semibold text-gold">{app.refId}</span>
                          <span className="text-[11px] theme-text-muted">
                            · {APP_TYPE_LABEL[app.type] ?? app.type}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold theme-text mt-1.5">{app.subject}</h3>
                      </div>

                      <Link to={`/verify/${encodeURIComponent(app.refId)}`}>
                        <GlassButton variant="gold" size="sm" icon={<QrCode className="w-3.5 h-3.5" />}>
                          Verify QR
                        </GlassButton>
                      </Link>
                    </div>

                    <p className="text-xs theme-text-muted leading-relaxed">{app.reason}</p>

                    {(app.fromDate || app.toDate) && (
                      <div className="text-[11px] theme-text-muted">
                        Dates: {app.fromDate ?? '—'} to {app.toDate ?? app.fromDate ?? '—'}
                      </div>
                    )}

                    {app.hodRemarks && (
                      <div className="rounded-lg border theme-border bg-black/15 px-3 py-2 text-xs theme-text">
                        <span className="font-semibold text-gold">HOD Remarks:</span> {app.hodRemarks}
                      </div>
                    )}

                    <div className="text-[10px] theme-text-muted">
                      Submitted {new Date(app.createdAt).toLocaleString()}
                      {app.reviewedAt ? ` · Reviewed ${new Date(app.reviewedAt).toLocaleString()}` : ''}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
