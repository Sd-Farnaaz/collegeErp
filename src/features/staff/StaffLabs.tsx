import { useState } from 'react';
import { Monitor } from 'lucide-react';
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
import { useErpStore } from '@/store/useErpStore';
import { formatDateTime } from '@/utils/format';
import type { LabIssueRecord } from '@/types/erp';

export function StaffLabs() {
  const labs = useErpStore((s) => s.db.labs);
  const labIssues = useErpStore((s) => s.db.labIssues);
  const updateIssue = useErpStore((s) => s.updateLabIssueStatus);
  const pushToast = useErpStore((s) => s.pushToast);

  const [editing, setEditing] = useState<LabIssueRecord | null>(null);
  const [status, setStatus] = useState<LabIssueRecord['status']>('In Progress');
  const [note, setNote] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    updateIssue(editing.id, status, note.trim() || undefined);
    setEditing(null);
    pushToast({
      title: `Issue updated to ${status}`,
      description: `${editing.pcCode} lab status synced across portals.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Practical & Career"
        title="Lab Issue Management"
        subtitle="Track workstation tickets reported by students and update live lab PC operational status."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {labs.map((lab) => {
          const ok = lab.pcs.filter((p) => p.status === 'Operational').length;
          const issues = lab.pcs.filter((p) => p.status === 'Issue Reported').length;
          return (
            <Card key={lab.id} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-sage-soft text-forest flex items-center justify-center">
                  <Monitor className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-ink font-heading">{lab.name}</h3>
                  <p className="text-xs text-muted">{lab.room}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="success">{ok} OK</Badge>
                <Badge tone={issues > 0 ? 'danger' : 'neutral'}>{issues} Issue</Badge>
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader title="Reported Hardware & Software Tickets" />
        <TableWrapper>
          <thead>
            <tr>
              <Th>Ticket</Th>
              <Th>PC / Lab</Th>
              <Th>Reported By</Th>
              <Th>Issue</Th>
              <Th>Status</Th>
              <Th>Action</Th>
            </tr>
          </thead>
          <tbody>
            {labIssues.map((issue) => {
              const lab = labs.find((l) => l.id === issue.labId);
              return (
                <tr key={issue.id}>
                  <Td className="font-mono text-xs font-semibold text-forest">{issue.referenceId}</Td>
                  <Td className="text-xs">
                    <p className="font-mono font-semibold text-ink">{issue.pcCode}</p>
                    <p className="text-muted">{lab?.name}</p>
                  </Td>
                  <Td className="text-xs">
                    <p className="font-medium text-ink">{issue.reporterName}</p>
                    <p className="text-muted">{formatDateTime(issue.reportedAt)}</p>
                  </Td>
                  <Td className="text-xs max-w-xs">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Badge tone="neutral">{issue.category}</Badge>
                      <StatusBadge status={issue.severity} dot={false} />
                    </div>
                    <p className="text-ink">{issue.description}</p>
                    {issue.resolutionNote && <p className="text-secondary mt-0.5">Note: {issue.resolutionNote}</p>}
                  </Td>
                  <Td><StatusBadge status={issue.status} /></Td>
                  <Td>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditing(issue);
                        setStatus(issue.status);
                        setNote(issue.resolutionNote ?? '');
                      }}
                    >
                      Update
                    </Button>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </TableWrapper>
      </Card>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Update Ticket ${editing?.referenceId ?? ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" form="upd-li-form">Save Update</Button>
          </>
        }
      >
        <form id="upd-li-form" onSubmit={handleSave} className="space-y-4">
          <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as LabIssueRecord['status'])}>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </Select>
          <Textarea label="Resolution Note" placeholder="Describe troubleshooting steps or part replacement…" value={note} onChange={(e) => setNote(e.target.value)} />
        </form>
      </Modal>
    </div>
  );
}
