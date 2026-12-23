import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RotateCcw, Save, ShieldCheck, LogOut } from 'lucide-react';
import { Badge, Button, Card, CardHeader, Input, PageHeader } from '@/components/ui';
import { useCurrentFaculty, useCurrentUser, useErpStore } from '@/store/useErpStore';

export function AccountSettings({ isHod = false }: { isHod?: boolean }) {
  const navigate = useNavigate();
  const user = useCurrentUser();
  const fac = useCurrentFaculty();
  const settings = useErpStore((s) => s.db.settings);
  const updateSettings = useErpStore((s) => s.updateSettings);
  const resetDemoData = useErpStore((s) => s.resetDemoData);
  const logout = useErpStore((s) => s.logout);
  const pushToast = useErpStore((s) => s.pushToast);

  const [threshold, setThreshold] = useState(settings.attendanceThreshold);
  const [allowLab, setAllowLab] = useState(settings.allowStudentLabReports);
  const [allowLate, setAllowLate] = useState(settings.allowLateSubmissions);
  const [autoNotify, setAutoNotify] = useState(settings.autoNotifyShortage);

  if (!user) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      attendanceThreshold: Math.min(95, Math.max(50, Number(threshold) || 75)),
      allowStudentLabReports: allowLab,
      allowLateSubmissions: allowLate,
      autoNotifyShortage: autoNotify,
    });
    pushToast({
      title: 'Department settings updated',
      description: `Minimum attendance threshold is now ${threshold}%.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Account"
        title={isHod ? 'Department & Portal Settings' : 'Account Settings'}
        subtitle="Review your demo session profile, preferences, and LocalStorage persistence controls."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader title="Signed-in Account" action={<Badge tone="forest">{user.role.toUpperCase()}</Badge>} />
          <dl className="space-y-2.5 text-xs">
            <div className="flex justify-between py-1.5 border-b border-border/70">
              <dt className="text-muted">Full Name</dt>
              <dd className="font-semibold text-ink">{user.name}</dd>
            </div>
            <div className="flex justify-between py-1.5 border-b border-border/70">
              <dt className="text-muted">Email</dt>
              <dd className="font-mono text-ink">{user.email}</dd>
            </div>
            <div className="flex justify-between py-1.5 border-b border-border/70">
              <dt className="text-muted">Department</dt>
              <dd className="text-ink">{user.department}</dd>
            </div>
            {fac && (
              <>
                <div className="flex justify-between py-1.5 border-b border-border/70">
                  <dt className="text-muted">Employee ID</dt>
                  <dd className="font-mono text-ink">{fac.employeeId}</dd>
                </div>
                <div className="flex justify-between py-1.5 border-b border-border/70">
                  <dt className="text-muted">Qualification</dt>
                  <dd className="text-ink">{fac.qualification}</dd>
                </div>
                <div className="flex justify-between py-1.5">
                  <dt className="text-muted">Office</dt>
                  <dd className="text-ink">{fac.officeRoom}</dd>
                </div>
              </>
            )}
          </dl>
          <div className="mt-5 pt-4 border-t border-border flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<LogOut className="h-3.5 w-3.5" />}
              onClick={() => {
                logout();
                navigate('/login');
              }}
            >
              Sign Out
            </Button>
            <Button
              variant="danger"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={() => {
                resetDemoData();
                pushToast({ title: 'Demo database reset to defaults', variant: 'info' });
                navigate('/login');
              }}
            >
              Reset All Demo Data
            </Button>
          </div>
        </Card>

        {isHod ? (
          <Card>
            <CardHeader
              title="Departmental ERP Policy"
              subtitle="Configurable rules reflected immediately across Student & Staff portals."
            />
            <form onSubmit={handleSave} className="space-y-4">
              <Input
                id="set-threshold"
                type="number"
                min={50}
                max={95}
                label="Minimum Attendance Threshold (%)"
                hint="Default is 75%. Updating this recalculates shortage alerts across all portals."
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
              />
              <label className="flex items-center gap-2.5 text-xs text-ink cursor-pointer">
                <input type="checkbox" className="accent-forest" checked={allowLab} onChange={(e) => setAllowLab(e.target.checked)} />
                Allow students to submit computer lab issue reports
              </label>
              <label className="flex items-center gap-2.5 text-xs text-ink cursor-pointer">
                <input type="checkbox" className="accent-forest" checked={allowLate} onChange={(e) => setAllowLate(e.target.checked)} />
                Permit late assignment resubmissions when enabled per task
              </label>
              <label className="flex items-center gap-2.5 text-xs text-ink cursor-pointer">
                <input type="checkbox" className="accent-forest" checked={autoNotify} onChange={(e) => setAutoNotify(e.target.checked)} />
                Show automated shortage alerts on Student Dashboard
              </label>
              <Button type="submit" leftIcon={<Save className="h-4 w-4" />}>
                Save Department Settings
              </Button>
            </form>
          </Card>
        ) : (
          <Card>
            <CardHeader
              title="Prototype Security & Storage Notice"
              action={<ShieldCheck className="h-4.5 w-4.5 text-secondary" />}
            />
            <div className="space-y-2.5 text-xs text-muted leading-relaxed">
              <p>
                This demonstration uses <strong className="text-ink">simulated client-side authentication</strong> and stores all academic records in browser <code className="px-1 py-0.5 rounded bg-ivory text-ink">localStorage</code>.
              </p>
              <p>
                Before production rollout, the service layer (<code className="px-1 py-0.5 rounded bg-ivory text-ink">src/services/mockApi.ts</code>) will be replaced with authenticated ASP.NET Core Web API endpoints, server-side RBAC policies, and SQL Server/PostgreSQL storage.
              </p>
              <p>
                Current academic session: <strong className="text-ink">{settings.academicSession}</strong> · Minimum attendance threshold: <strong className="text-ink">{settings.attendanceThreshold}%</strong>.
              </p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
