import { useState } from 'react';
import { Badge, Button, Card, Modal, PageHeader, Select, Textarea } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentFaculty, useErpStore } from '@/store/useErpStore';
import { formatDate } from '@/utils/format';
import type { InternshipRecord } from '@/types/erp';

export function StaffInternships() {
  const fac = useCurrentFaculty();
  const internships = useErpStore((s) => s.db.internships);
  const students = useErpStore((s) => s.db.students);
  const verifyInternship = useErpStore((s) => s.verifyInternship);
  const pushToast = useErpStore((s) => s.pushToast);

  const [target, setTarget] = useState<InternshipRecord | null>(null);
  const [status, setStatus] = useState<InternshipRecord['status']>('Verified');
  const [remarks, setRemarks] = useState('');

  if (!fac) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    verifyInternship(target.id, status, fac.id, remarks.trim());
    setTarget(null);
    pushToast({ title: `Internship marked ${status}`, variant: 'success' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Practical & Career"
        title="Internship & OJT Verification"
        subtitle="Inspect student offer letters, weekly diary logs, and record departmental verification."
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {internships.map((item) => {
          const stu = students.find((s) => s.id === item.studentId);
          return (
            <Card key={item.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-secondary">
                    {stu?.name} · {stu?.rollNo}
                  </p>
                  <h3 className="text-base font-semibold font-heading text-ink mt-0.5">{item.companyName}</h3>
                  <p className="text-xs text-muted">{item.roleTitle} · {item.mode}</p>
                </div>
                <StatusBadge status={item.status} />
              </div>
              <div className="text-xs text-muted space-y-1">
                <p>Duration: {formatDate(item.startDate)} – {formatDate(item.endDate)}</p>
                <p>Mentor: {item.mentorName} ({item.mentorEmail})</p>
                <p>Offer Letter: <span className="text-ink font-medium">{item.offerLetterFile ?? 'Missing'}</span></p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-border">
                <Badge tone="neutral">{item.diaryEntries.length} diary entries</Badge>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setTarget(item);
                    setStatus(item.status === 'Pending Verification' ? 'Verified' : item.status);
                    setRemarks(item.remarks ?? '');
                  }}
                >
                  Verify / Update
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title="Verify Student Internship"
        footer={
          <>
            <Button variant="outline" onClick={() => setTarget(null)}>Cancel</Button>
            <Button type="submit" form="ver-int-form">Save Verification</Button>
          </>
        }
      >
        <form id="ver-int-form" onSubmit={handleSave} className="space-y-4">
          <Select label="Verification Status" value={status} onChange={(e) => setStatus(e.target.value as InternshipRecord['status'])}>
            <option value="Verified">Verified</option>
            <option value="Pending Verification">Pending Verification</option>
            <option value="Revision Needed">Revision Needed</option>
          </Select>
          <Textarea label="Remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Optional notes regarding offer letter or mentor confirmation." />
        </form>
      </Modal>
    </div>
  );
}
