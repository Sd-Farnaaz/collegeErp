import { Monitor, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Badge, Card, CardHeader, PageHeader, ProgressBar, StatCard } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useErpStore } from '@/store/useErpStore';

export function HodLabs() {
  const labs = useErpStore((s) => s.db.labs);
  const issues = useErpStore((s) => s.db.labIssues);
  const faculty = useErpStore((s) => s.db.faculty);

  const totalPcs = labs.reduce((s, l) => s + l.pcs.length, 0);
  const operational = labs.reduce((s, l) => s + l.pcs.filter((p) => p.status === 'Operational').length, 0);
  const openTickets = issues.filter((i) => i.status !== 'Resolved').length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Practical & Career"
        title="Laboratory Management"
        subtitle="Department workstation readiness, software stacks, and active maintenance tickets."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Workstations" value={totalPcs} sublabel={`${labs.length} active labs`} icon={<Monitor className="h-4.5 w-4.5" />} tone="forest" />
        <StatCard label="Operational Systems" value={operational} sublabel={`${Math.round((operational / totalPcs) * 100)}% uptime`} icon={<CheckCircle2 className="h-4.5 w-4.5" />} tone="success" />
        <StatCard label="Open Maintenance Tickets" value={openTickets} sublabel="Tracked by lab staff" icon={<AlertTriangle className="h-4.5 w-4.5" />} tone={openTickets > 0 ? 'warning' : 'success'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {labs.map((lab) => {
          const ok = lab.pcs.filter((p) => p.status === 'Operational').length;
          const pct = Math.round((ok / lab.pcs.length) * 100);
          const inCharge = faculty.find((f) => f.id === lab.inChargeFacultyId);
          return (
            <Card key={lab.id} className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold font-heading text-ink">{lab.name}</h3>
                  <p className="text-xs text-muted">{lab.room} · In-charge: {inCharge?.name}</p>
                </div>
                <Badge tone="sage">{lab.batches.join(', ')}</Badge>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted">Operational Health</span>
                  <span className="font-semibold text-forest tabular-nums">{ok}/{lab.pcs.length} ({pct}%)</span>
                </div>
                <ProgressBar value={pct} tone={pct >= 90 ? 'success' : 'warning'} />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {lab.softwareStack.map((sw) => <Badge key={sw} tone="neutral">{sw}</Badge>)}
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader title="Recent Lab Tickets" />
        <div className="space-y-2.5">
          {issues.map((i) => (
            <div key={i.id} className="p-3 rounded-lg border border-border bg-ivory/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-semibold text-ink">
                  <span className="font-mono text-forest mr-2">{i.referenceId}</span>
                  {i.pcCode} · {i.category}
                </p>
                <p className="text-muted mt-0.5">{i.description}</p>
              </div>
              <StatusBadge status={i.status} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
