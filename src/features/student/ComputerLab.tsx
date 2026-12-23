import { useState } from 'react';
import { Monitor, AlertTriangle, CheckCircle2, Wrench } from 'lucide-react';
import computerLabImg from '@/assets/computer-lab.jpg';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Modal,
  PageHeader,
  Select,
  TableWrapper,
  Td,
  Th,
  Textarea,
} from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentStudent, useErpStore } from '@/store/useErpStore';
import { formatDateTime } from '@/utils/format';

export function ComputerLab() {
  const student = useCurrentStudent();
  const labs = useErpStore((s) => s.db.labs);
  const labIssues = useErpStore((s) => s.db.labIssues);
  const faculty = useErpStore((s) => s.db.faculty);
  const reportLabIssue = useErpStore((s) => s.reportLabIssue);
  const pushToast = useErpStore((s) => s.pushToast);

  const [selectedLabId, setSelectedLabId] = useState('lab_204');
  const [reportOpen, setReportOpen] = useState(false);
  const [pcCode, setPcCode] = useState('L2-07');
  const [category, setCategory] = useState<'Hardware' | 'Software' | 'Network' | 'Peripherals'>('Hardware');
  const [severity, setSeverity] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [description, setDescription] = useState('');

  if (!student) return null;

  const assignedLab = labs.find((l) => l.pcs.some((p) => p.assignedStudentId === student.id)) ?? labs[1];
  const assignedPc = assignedLab?.pcs.find((p) => p.assignedStudentId === student.id);
  const currentLab = labs.find((l) => l.id === selectedLabId) ?? labs[0];
  const inCharge = faculty.find((f) => f.id === currentLab.inChargeFacultyId);
  const myIssues = labIssues.filter((i) => i.reportedBy === student.id || i.labId === assignedLab?.id);

  const handleReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;
    const created = reportLabIssue({
      labId: currentLab.id,
      pcCode,
      reportedBy: student.id,
      reporterRole: 'student',
      reporterName: student.name,
      category,
      severity,
      description: description.trim(),
    });
    setReportOpen(false);
    setDescription('');
    pushToast({
      title: 'Issue logged with lab staff',
      description: `Ticket ${created.referenceId} created for ${pcCode}.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Practical & Career"
        title="Computer Lab & Workstations"
        subtitle="View your assigned lab PC, inspect live workstation health, and report hardware or software issues."
        actions={
          <Button
            leftIcon={<AlertTriangle className="h-4 w-4" />}
            onClick={() => {
              setPcCode(assignedPc?.code ?? currentLab.pcs[0]?.code ?? '');
              setReportOpen(true);
            }}
          >
            Report Lab Issue
          </Button>
        }
      />

      {/* Realistic Lab Hero Banner + Allocation */}
      <Card padding="none" className="overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-5">
          <div className="lg:col-span-2 relative min-h-[180px] bg-forest">
            <img
              src={computerLabImg}
              alt="MACA Computer Science Laboratory workstations"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-3 p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="forest">Assigned Lab</Badge>
                <Badge tone="gold">Batch {student.batch}</Badge>
              </div>
              <h2 className="text-lg font-bold font-heading text-ink mt-2">
                {assignedLab?.name}
              </h2>
              <p className="text-xs text-muted mt-0.5">
                {assignedLab?.room} · {assignedLab?.building}
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-ivory border border-border">
                <p className="text-muted">Assigned PC</p>
                <p className="text-base font-bold font-mono text-forest mt-0.5">
                  {assignedPc?.code ?? 'Unassigned'}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-ivory border border-border">
                <p className="text-muted">PC Status</p>
                <div className="mt-1">
                  <StatusBadge status={assignedPc?.status ?? 'Operational'} />
                </div>
              </div>
              <div className="p-3 rounded-lg bg-ivory border border-border col-span-2 sm:col-span-1">
                <p className="text-muted">Specs</p>
                <p className="font-medium text-ink mt-0.5 line-clamp-2">
                  {assignedPc?.specs ?? 'Standard Dual Boot'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Interactive Lab Layout */}
      <Card>
        <CardHeader
          title="Visual Workstation Layout"
          subtitle={`Lab In-charge: ${inCharge?.name ?? 'TBA'} · Click any workstation to report an issue`}
          action={
            <Select
              aria-label="Select computer lab"
              value={selectedLabId}
              onChange={(e) => setSelectedLabId(e.target.value)}
              className="w-56"
            >
              {labs.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
          }
        />

        <div className="flex flex-wrap items-center gap-4 text-[11.5px] text-muted mb-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-sage border border-secondary/40" /> Operational
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-forest border border-gold" /> Your Assigned PC
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-danger-soft border border-red-300" /> Issue Reported
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-slate-200 border border-slate-300" /> Maintenance
          </span>
        </div>

        <div className="p-3 rounded-lg bg-ivory border border-border text-center text-[11px] font-semibold uppercase tracking-widest text-muted mb-4">
          Faculty Console &amp; Projector Screen
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {currentLab.pcs.map((pc) => {
            const isMine = pc.assignedStudentId === student.id;
            const statusClass = isMine
              ? 'bg-forest text-white border-gold ring-2 ring-gold/40'
              : pc.status === 'Issue Reported'
                ? 'bg-danger-soft text-danger border-red-300'
                : pc.status === 'Maintenance'
                  ? 'bg-slate-100 text-muted border-slate-300'
                  : 'bg-sage-soft/80 text-forest border-sage hover:border-secondary';
            return (
              <button
                key={pc.id}
                type="button"
                onClick={() => {
                  setPcCode(pc.code);
                  setReportOpen(true);
                }}
                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${statusClass}`}
                title={`${pc.code} — ${pc.status} (${pc.specs})`}
              >
                <div className="flex items-center justify-between gap-1">
                  <Monitor className="h-4 w-4 shrink-0" />
                  {pc.status === 'Operational' && !isMine && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                  )}
                  {pc.status === 'Issue Reported' && <AlertTriangle className="h-3.5 w-3.5" />}
                  {pc.status === 'Maintenance' && <Wrench className="h-3.5 w-3.5" />}
                </div>
                <p className="text-xs font-bold font-mono mt-1.5">{pc.code}</p>
                <p className={`text-[10px] mt-0.5 truncate ${isMine ? 'text-gold-soft' : 'opacity-80'}`}>
                  {isMine ? 'Assigned to You' : pc.status}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-border flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-muted mr-1">Installed Software:</span>
          {currentLab.softwareStack.map((sw) => (
            <Badge key={sw} tone="neutral">
              {sw}
            </Badge>
          ))}
        </div>
      </Card>

      {/* Issue History */}
      <Card>
        <CardHeader
          title="Issue Resolution Tracker"
          subtitle="Live tickets shared with lab staff and HOD."
        />
        <TableWrapper>
          <thead>
            <tr>
              <Th>Ticket ID</Th>
              <Th>Workstation</Th>
              <Th>Category &amp; Severity</Th>
              <Th>Description</Th>
              <Th>Status</Th>
              <Th>Updated</Th>
            </tr>
          </thead>
          <tbody>
            {myIssues.map((issue) => (
              <tr key={issue.id}>
                <Td className="font-mono text-xs font-semibold text-forest">{issue.referenceId}</Td>
                <Td className="font-mono text-xs">{issue.pcCode}</Td>
                <Td>
                  <div className="flex items-center gap-1.5">
                    <Badge tone="neutral">{issue.category}</Badge>
                    <StatusBadge status={issue.severity} dot={false} />
                  </div>
                </Td>
                <Td className="text-xs">
                  <p className="text-ink">{issue.description}</p>
                  {issue.resolutionNote && (
                    <p className="text-secondary mt-0.5">Note: {issue.resolutionNote}</p>
                  )}
                </Td>
                <Td>
                  <StatusBadge status={issue.status} />
                </Td>
                <Td className="text-xs text-muted whitespace-nowrap">
                  {formatDateTime(issue.updatedAt)}
                </Td>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      </Card>

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title={`Report Issue — ${pcCode}`}
        subtitle={`Lab: ${currentLab.name}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="lab-issue-form">
              Submit Ticket
            </Button>
          </>
        }
      >
        <form id="lab-issue-form" onSubmit={handleReport} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select id="li-pc" label="Workstation" value={pcCode} onChange={(e) => setPcCode(e.target.value)}>
              {currentLab.pcs.map((p) => (
                <option key={p.id} value={p.code}>
                  {p.code}
                </option>
              ))}
            </Select>
            <Select
              id="li-cat"
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value as typeof category)}
            >
              <option>Hardware</option>
              <option>Software</option>
              <option>Network</option>
              <option>Peripherals</option>
            </Select>
            <Select
              id="li-sev"
              label="Severity"
              value={severity}
              onChange={(e) => setSeverity(e.target.value as typeof severity)}
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </Select>
          </div>
          <Textarea
            id="li-desc"
            label="Issue Description"
            required
            placeholder="Describe what happened so lab staff can diagnose quickly."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </form>
      </Modal>
    </div>
  );
}
