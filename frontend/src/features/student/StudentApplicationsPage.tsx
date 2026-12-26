import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2, ExternalLink, FilePlus2, Paperclip, QrCode, Send } from 'lucide-react';
import {
  EmptyState,
  FormField,
  GlassButton,
  GlassCard,
  GlassModal,
  ReceiptBanner,
  SectionHeader,
  StatusPill,
  TabsBar,
  formatNowTimestamp,
  formatReceiptId,
} from '@/components/glass';
import { useAuthStore } from '@/store/useAuthStore';
import {
  useStudentPortalStore,
  type StudentApplicationRecord,
  type StudentAppType,
} from '@/store/useStudentPortalStore';
import { useToastStore } from '@/store/useToastStore';

const APP_TYPES: StudentAppType[] = [
  'Duty Leave',
  'Undertaking',
  'Attendance Correction',
  'Subject Change',
  'Profile Correction',
  'Lab Clearance',
];

const appSchema = z.object({
  type: z.enum([
    'Duty Leave',
    'Undertaking',
    'Attendance Correction',
    'Subject Change',
    'Profile Correction',
    'Lab Clearance',
  ]),
  subjectLine: z.string().trim().min(5, 'Enter a concise subject (min 5 chars).').max(100),
  details: z.string().trim().min(15, 'Explain your request clearly (min 15 chars).').max(600),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  declaration: z.literal(true, {
    errorMap: () => ({ message: 'Accept the declaration before submitting.' }),
  }),
});

type AppFormValues = z.infer<typeof appSchema>;

const STEPS: StudentApplicationRecord['status'][] = ['Pending', 'Verified', 'Recommended', 'Approved'];

export function StudentApplicationsPage() {
  const user = useAuthStore((s) => s.user);
  const { applications, addApplication } = useStudentPortalStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [tab, setTab] = useState<'new' | 'tracker'>('new');
  const [proofName, setProofName] = useState('');
  const [receipt, setReceipt] = useState<{ refId: string; timestamp: string } | null>(null);
  const [qrItem, setQrItem] = useState<StudentApplicationRecord | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AppFormValues>({
    resolver: zodResolver(appSchema),
    defaultValues: { type: 'Duty Leave', subjectLine: '', details: '', fromDate: '', toDate: '' },
  });

  const onSubmit = (values: AppFormValues) => {
    const prefix = values.type === 'Duty Leave' ? 'DL' : values.type === 'Attendance Correction' ? 'AC' : 'APP';
    const refId = formatReceiptId(prefix);
    const timestamp = formatNowTimestamp();

    addApplication({
      id: `sa-${Date.now()}`,
      refId,
      studentName: user?.name ?? 'Student',
      studentPrn: user?.loginId ?? 'MACA24BCA001',
      type: values.type,
      subjectLine: values.subjectLine,
      details: values.details,
      fromDate: values.fromDate || undefined,
      toDate: values.toDate || undefined,
      proofFileName: proofName || undefined,
      submittedAt: timestamp,
      status: 'Pending',
    });

    setReceipt({ refId, timestamp });
    setProofName('');
    reset({ type: 'Duty Leave', subjectLine: '', details: '', fromDate: '', toDate: '' });
    setTab('tracker');
    pushToast({ title: 'Application submitted', description: `Ref ${refId}`, variant: 'success' });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Paperless Requests & QR Slips"
        title="Digital Applications"
        subtitle="Apply for Duty Leave, Undertakings, Attendance Corrections, or Lab Clearance with proof and track approval live."
      />

      {receipt && (
        <ReceiptBanner
          title="Application submitted successfully"
          refId={receipt.refId}
          timestamp={receipt.timestamp}
          description="Your request is queued for faculty verification and HOD approval."
          onDismiss={() => setReceipt(null)}
        />
      )}

      <GlassCard className="p-4">
        <TabsBar
          active={tab}
          onChange={setTab}
          tabs={[
            { value: 'new', label: 'New Application', icon: <FilePlus2 className="w-3.5 h-3.5" /> },
            { value: 'tracker', label: 'Status Tracker & QR Slips', count: applications.length },
          ]}
        />
      </GlassCard>

      {tab === 'new' ? (
        <GlassCard className="max-w-3xl">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <FormField label="Application Type" htmlFor="app-type" required error={errors.type?.message}>
              <select id="app-type" {...register('type')} className="w-full h-10 px-3 rounded-xl glass-input text-xs">
                {APP_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </FormField>

            <FormField label="Subject Line" htmlFor="app-subject" required error={errors.subjectLine?.message}>
              <input id="app-subject" {...register('subjectLine')} placeholder="e.g., Inter-collegiate tech event duty leave" className="w-full h-10 px-3.5 rounded-xl glass-input text-xs" />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="From Date (optional)" htmlFor="app-from">
                <input id="app-from" type="date" {...register('fromDate')} className="w-full h-10 px-3 rounded-xl glass-input text-xs" />
              </FormField>
              <FormField label="To Date (optional)" htmlFor="app-to">
                <input id="app-to" type="date" {...register('toDate')} className="w-full h-10 px-3 rounded-xl glass-input text-xs" />
              </FormField>
            </div>

            <FormField label="Details & Reason" htmlFor="app-details" required error={errors.details?.message}>
              <textarea id="app-details" rows={4} {...register('details')} placeholder="Include affected dates and subject details…" className="w-full p-3 rounded-xl glass-input text-xs resize-none" />
            </FormField>

            <FormField label="Supporting Proof (PDF / Image)" htmlFor="app-proof" hint="Max 10 MB · Invite letter, certificate, or photo.">
              <label htmlFor="app-proof" className="flex items-center justify-between gap-2 px-4 py-3 rounded-xl border border-dashed border-gold/40 theme-sub cursor-pointer text-xs">
                <span className="inline-flex items-center gap-2 theme-text-soft truncate">
                  <Paperclip className="w-4 h-4 theme-gold shrink-0" />
                  {proofName || 'Attach proof file…'}
                </span>
                <span className="theme-gold font-semibold shrink-0">Browse</span>
                <input id="app-proof" type="file" accept=".pdf,image/*" className="sr-only" onChange={(e) => setProofName(e.target.files?.[0]?.name ?? '')} />
              </label>
            </FormField>

            <div className="space-y-1.5">
              <label className="flex items-start gap-2.5 p-3 rounded-xl theme-sub border theme-border text-xs cursor-pointer">
                <input type="checkbox" {...register('declaration')} className="w-4 h-4 mt-0.5 accent-[#C7A56A] shrink-0" />
                <span className="theme-text-soft">
                  <strong>Declaration:</strong> I confirm the information and attached proof are genuine and accurate.
                </span>
              </label>
              {errors.declaration && <p role="alert" className="text-[11px] font-medium text-[#FCA5A5]">{errors.declaration.message}</p>}
            </div>

            <div className="flex justify-end">
              <GlassButton type="submit" variant="primary" icon={<Send className="w-4 h-4" />}>
                Submit Application
              </GlassButton>
            </div>
          </form>
        </GlassCard>
      ) : applications.length === 0 ? (
        <EmptyState icon={<QrCode className="w-5 h-5" />} title="No applications yet" description="Submit your first request in the New Application tab." />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const idxNow = app.status === 'Rejected' ? -1 : STEPS.indexOf(app.status);
            return (
              <GlassCard key={app.id} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-semibold theme-gold">{app.refId}</span>
                      <StatusPill tone="neutral">{app.type}</StatusPill>
                      <StatusPill tone={app.status === 'Approved' ? 'green' : app.status === 'Rejected' ? 'red' : app.status === 'Pending' ? 'amber' : 'gold'}>
                        {app.status}
                      </StatusPill>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold theme-text">{app.subjectLine}</h3>
                    <p className="text-xs theme-text-muted">{app.details}</p>
                    <p className="text-[11px] theme-text-muted">Submitted {app.submittedAt}{app.proofFileName ? ` · ${app.proofFileName}` : ''}</p>
                  </div>
                  {app.status === 'Approved' && (
                    <GlassButton variant="gold" size="sm" icon={<QrCode className="w-3.5 h-3.5" />} onClick={() => setQrItem(app)}>
                      View QR Slip
                    </GlassButton>
                  )}
                </div>

                {app.status !== 'Rejected' && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t theme-border">
                    {STEPS.map((step, idx) => (
                      <div key={step} className="flex items-center gap-1.5 text-[11px]">
                        <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${idx <= idxNow ? 'text-[#9EE8C6]' : 'theme-text-muted opacity-40'}`} />
                        <span className={idx <= idxNow ? 'theme-text font-semibold' : 'theme-text-muted'}>{step}</span>
                      </div>
                    ))}
                  </div>
                )}

                {app.remark && (
                  <div className="rounded-xl theme-sub border theme-border px-3 py-2 text-xs theme-text-soft">
                    <strong className="theme-gold">Remark:</strong> {app.remark}
                  </div>
                )}
              </GlassCard>
            );
          })}
        </div>
      )}

      <GlassModal
        open={Boolean(qrItem)}
        onClose={() => setQrItem(null)}
        title="Verified Digital QR Slip"
        subtitle={qrItem ? `${qrItem.refId} · ${qrItem.type}` : undefined}
        footer={
          qrItem && (
            <Link to={`/verify/${encodeURIComponent(qrItem.refId.split('/').pop() ?? 'DL-0042')}`} className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-semibold btn-gold">
              Open Verify Page <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )
        }
      >
        {qrItem && (
          <div className="flex flex-col items-center text-center gap-4">
            <div className="p-4 rounded-2xl bg-white">
              <QRCodeSVG value={`${window.location.origin}/verify/${encodeURIComponent(qrItem.refId)}`} size={168} />
            </div>
            <div className="text-xs theme-text-soft space-y-1">
              <div className="font-mono font-bold theme-gold">{qrItem.refId}</div>
              <div>{qrItem.studentName} ({qrItem.studentPrn})</div>
              <div className="text-[10px] font-mono theme-text-muted break-all">Digest: {qrItem.qrHash ?? 'verified'}</div>
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  );
}
