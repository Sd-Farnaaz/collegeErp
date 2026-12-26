import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BellRing, Download, KeyRound, MonitorSmartphone, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { FormField, GlassButton, GlassCard, ReceiptBanner, SectionHeader, StatusPill, formatNowTimestamp, formatReceiptId } from '@/components/glass';
import { parseProblemDetails } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';
import { useAuthStore } from '@/store/useAuthStore';
import { useStudentPortalStore } from '@/store/useStudentPortalStore';
import { useToastStore } from '@/store/useToastStore';

const pwSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.'),
    newPassword: z.string().min(8, 'Minimum 8 characters.').regex(/[A-Z]/, 'Include 1 uppercase letter.').regex(/[0-9]/, 'Include 1 number.'),
    confirmPassword: z.string().min(1, 'Confirm your new password.'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, { message: 'Passwords do not match.', path: ['confirmPassword'] });

type PwValues = z.infer<typeof pwSchema>;

function scorePw(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  if (s <= 1) return { s, label: 'Weak', cls: 'bg-status-red' };
  if (s === 2) return { s, label: 'Fair', cls: 'bg-status-amber' };
  if (s === 3) return { s, label: 'Good', cls: 'bg-gold' };
  return { s, label: 'Strong', cls: 'bg-status-green' };
}

export function StudentSettingsPage() {
  const user = useAuthStore((s) => s.user);
  const { prefs, updatePrefs, applications, tickets } = useStudentPortalStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<{ refId: string; timestamp: string } | null>(null);

  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm<PwValues>({
    resolver: zodResolver(pwSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const strength = useMemo(() => scorePw(watch('newPassword') ?? ''), [watch('newPassword')]);

  const onSubmitPw = async (values: PwValues) => {
    setSubmitting(true);
    try {
      if (endpoints.isApiMode()) {
        await endpoints.auth.resetPassword({ currentPassword: values.currentPassword, newPassword: values.newPassword });
      }
      const refId = formatReceiptId('PWD');
      const timestamp = formatNowTimestamp();
      setReceipt({ refId, timestamp });
      reset();
      pushToast({ title: 'Password updated successfully', description: `Ref ${refId}`, variant: 'success' });
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      account: { name: user?.name, loginId: user?.loginId, email: user?.email, role: user?.role },
      preferences: prefs,
      applicationsCount: applications.length,
      ticketsCount: tickets.length,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maca-my-data-${user?.loginId ?? 'student'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: 'Personal data exported (JSON)', variant: 'info' });
  };

  const prefItems: { key: keyof typeof prefs; label: string; desc: string }[] = [
    { key: 'pushAttendance', label: 'Attendance Shortage Alerts', desc: 'Weekly warning when any subject drops below 75%.' },
    { key: 'pushAssignments', label: 'Assignment & Exam Reminders', desc: 'Deadline notifications before submissions.' },
    { key: 'pushNotices', label: 'Department Circulars', desc: 'Alerts for pinned HOD announcements.' },
    { key: 'emailDigest', label: 'Weekly Email Summary', desc: 'Digest of attendance and upcoming tasks.' },
    { key: 'inAppSound', label: 'In-App Toast Alerts', desc: 'Confirmation popups on actions.' },
    { key: 'compactView', label: 'Compact Density Mode', desc: 'Tighter spacing for smaller screens.' },
  ];

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Account Preferences & Security"
        title="Settings & Notification Matrix"
        subtitle="Manage password strength, notification preferences, active devices, and export your personal data."
        actions={
          <>
            <Link to="/profile"><GlassButton variant="ghost" size="sm">Edit Profile</GlassButton></Link>
            <Link to="/auth/sessions"><GlassButton variant="gold" size="sm" icon={<MonitorSmartphone className="w-3.5 h-3.5" />}>Active Sessions</GlassButton></Link>
          </>
        }
      />

      {receipt && <ReceiptBanner title="Password updated" refId={receipt.refId} timestamp={receipt.timestamp} onDismiss={() => setReceipt(null)} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard className="lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2"><KeyRound className="w-4 h-4 theme-gold" /><h2 className="text-base font-bold theme-text">Change Password</h2></div>
          <form onSubmit={handleSubmit(onSubmitPw)} noValidate className="space-y-3.5">
            <FormField label="Current Password" htmlFor="cpw" required error={errors.currentPassword?.message}>
              <input id="cpw" type="password" {...register('currentPassword')} className="w-full h-10 px-3.5 rounded-xl glass-input text-xs" />
            </FormField>
            <FormField label="New Password" htmlFor="npw" required error={errors.newPassword?.message}>
              <input id="npw" type="password" {...register('newPassword')} className="w-full h-10 px-3.5 rounded-xl glass-input text-xs" />
              {watch('newPassword') && (
                <div className="pt-1.5 space-y-1">
                  <div className="grid grid-cols-4 gap-1.5">{[1, 2, 3, 4].map((i) => <span key={i} className={`h-1.5 rounded-full ${strength.s >= i ? strength.cls : 'bg-white/10'}`} />)}</div>
                  <span className="text-[11px] theme-text-muted">Strength: <strong className="theme-text">{strength.label}</strong></span>
                </div>
              )}
            </FormField>
            <FormField label="Confirm Password" htmlFor="rpw" required error={errors.confirmPassword?.message}>
              <input id="rpw" type="password" {...register('confirmPassword')} className="w-full h-10 px-3.5 rounded-xl glass-input text-xs" />
            </FormField>
            <GlassButton type="submit" variant="primary" loading={submitting} icon={<ShieldCheck className="w-4 h-4" />}>Update Password</GlassButton>
          </form>
        </GlassCard>

        <GlassCard className="lg:col-span-6 space-y-3.5">
          <div className="flex items-center gap-2"><BellRing className="w-4 h-4 theme-gold" /><h2 className="text-base font-bold theme-text">Notification &amp; View Matrix</h2></div>
          {prefItems.map((item) => (
            <label key={item.key} className="flex items-center justify-between gap-3 p-3 rounded-xl theme-sub border theme-border cursor-pointer text-xs">
              <div>
                <div className="font-semibold theme-text">{item.label}</div>
                <div className="text-[11px] theme-text-muted">{item.desc}</div>
              </div>
              <input type="checkbox" checked={prefs[item.key]} onChange={(e) => { updatePrefs({ [item.key]: e.target.checked }); pushToast({ title: `${item.label} updated`, variant: 'info' }); }} className="w-4 h-4 accent-[#C7A56A]" />
            </label>
          ))}
        </GlassCard>
      </div>

      <GlassCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <SlidersHorizontal className="w-5 h-5 theme-gold shrink-0" />
          <div>
            <div className="flex items-center gap-2"><strong className="text-sm theme-text">Privacy &amp; Data Export</strong><StatusPill tone="gold">JSON Export</StatusPill></div>
            <p className="text-xs theme-text-muted">Download a copy of your account profile &amp; preferences anytime.</p>
          </div>
        </div>
        <GlassButton variant="gold" size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={handleExportData}>Export My Data</GlassButton>
      </GlassCard>
    </div>
  );
}
