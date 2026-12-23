import { useState } from 'react';
import { Badge, Button, Card, Modal, PageHeader, Select, TableEmpty, TableWrapper, Td, Th, Textarea } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentFaculty, useErpStore } from '@/store/useErpStore';
import { formatDateTime } from '@/utils/format';
import type { ApplicationRecord } from '@/types/erp';

export function StaffApplications() {
  const fac = useCurrentFaculty();
  const applications = useErpStore((s) => s.db.applications);
  const students = useErpStore((s) => s.db.students);
  const reviewApplication = useErpStore((s) => s.reviewApplication);
  const pushToast = useErpStore((s) => s.pushToast);

  const [reviewing, setReviewing] = useState<ApplicationRecord | null>(null);
  const [decision, setDecision] = useState<ApplicationRecord['status']>('Approved');
  const [remarks, setRemarks] = useState('');

  if (!fac) return null;

  const list = applications
    .filter((a) => a.routedTo === 'staff')
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewing) return;
    reviewApplication(reviewing.id, decision, fac.id, remarks.trim() || `Marked ${decision} by faculty.`);
    setReviewing(null);
    setRemarks('');
    pushToast({
      title: `Application ${decision}`,
      description: `${reviewing.referenceId} status updated for student.`,
      variant: decision === 'Approved' ? 'success' : 'info',
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Department Services"
        title="Student Applications (Faculty Review)"
        subtitle="Review attendance correction requests submitted by students and update approval status."
      />
      <Card padding="none">
        <TableWrapper className="border-0">
          <thead>
            <tr>
              <Th>Ref ID</Th>
              <Th>Student</Th>
              <Th>Type</Th>
              <Th>Request Details</Th>
              <Th>Status</Th>
              <Th>Action</Th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <TableEmpty colSpan={6} title="No faculty-routed applications" description="Attendance correction requests appear here." />
            ) : (
              list.map((app) => {
                const stu = students.find((s) => s.id === app.studentId);
                return (
                  <tr key={app.id}>
                    <Td className="font-mono text-xs font-semibold text-forest">{app.referenceId}</Td>
                    <Td>
                      <p className="font-semibold text-ink text-xs">{stu?.name}</p>
                      <p className="font-mono text-[10.5px] text-muted">{stu?.rollNo}</p>
                    </Td>
                    <Td><Badge tone="sage">{app.type}</Badge></Td>
                    <Td className="text-xs max-w-sm">
                      <p className="font-semibold text-ink">{app.subject}</p>
                      <p className="text-muted mt-0.5">{app.reason}</p>
                      <p className="text-[10.5px] text-slate-400 mt-1">{formatDateTime(app.submittedAt)}</p>
                    </Td>
                    <Td><StatusBadge status={app.status} /></Td>
                    <Td>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setReviewing(app);
                          setDecision(app.status === 'Pending' ? 'Approved' : app.status);
                          setRemarks(app.reviewerRemarks ?? '');
                        }}
                      >
                        Review
                      </Button>
                    </Td>
                  </tr>
                );
              })
            )}
          </tbody>
        </TableWrapper>
      </Card>

      <Modal
        open={Boolean(reviewing)}
        onClose={() => setReviewing(null)}
        title={`Review ${reviewing?.referenceId ?? ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setReviewing(null)}>Cancel</Button>
            <Button type="submit" form="rev-app-form">Save Decision</Button>
          </>
        }
      >
        <form id="rev-app-form" onSubmit={handleSave} className="space-y-4">
          <Select label="Decision" value={decision} onChange={(e) => setDecision(e.target.value as ApplicationRecord['status'])}>
            <option value="Approved">Approved</option>
            <option value="Under Review">Under Review</option>
            <option value="Rejected">Rejected</option>
          </Select>
          <Textarea label="Remarks" required value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Provide verification note shown to the student." />
        </form>
      </Modal>
    </div>
  );
}
