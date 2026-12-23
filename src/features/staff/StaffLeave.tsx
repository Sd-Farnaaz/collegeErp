import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Badge, Button, Card, CardHeader, Input, Modal, PageHeader, Select, TableWrapper, Td, Th, Textarea } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentFaculty, useErpStore } from '@/store/useErpStore';
import { formatDate } from '@/utils/format';
import type { StaffLeaveRecord } from '@/types/erp';

export function StaffLeave() {
  const fac = useCurrentFaculty();
  const leaves = useErpStore((s) => s.db.staffLeaves);
  const faculty = useErpStore((s) => s.db.faculty);
  const submitLeave = useErpStore((s) => s.submitStaffLeave);
  const pushToast = useErpStore((s) => s.pushToast);

  const otherFaculty = faculty.filter((f) => f.id !== fac?.id);
  const [open, setOpen] = useState(false);
  const [leaveType, setLeaveType] = useState<StaffLeaveRecord['leaveType']>('Casual Leave');
  const [fromDate, setFromDate] = useState('2027-01-06');
  const [toDate, setToDate] = useState('2027-01-06');
  const [proxyFacultyId, setProxyFacultyId] = useState(otherFaculty[0]?.id ?? 'f4');
  const [proxyNote, setProxyNote] = useState('');
  const [reason, setReason] = useState('');

  if (!fac) return null;

  const myLeaves = leaves.filter((l) => l.facultyId === fac.id);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    submitLeave({
      facultyId: fac.id,
      leaveType,
      fromDate,
      toDate,
      reason: reason.trim(),
      proxyFacultyId,
      proxySlotsNote: proxyNote.trim() || 'Proxy confirmed verbally with assigned faculty.',
    });
    setOpen(false);
    setReason('');
    setProxyNote('');
    pushToast({
      title: 'Leave request sent to HOD',
      description: 'Now visible in HOD Approval Queue.',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Department Services"
        title="Leave & Proxy Lecture Application"
        subtitle="Submit leave requests with substitute faculty coverage details for HOD approval."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            Apply for Leave
          </Button>
        }
      />

      <Card>
        <CardHeader title="My Leave History" />
        <TableWrapper>
          <thead>
            <tr>
              <Th>Ref ID</Th>
              <Th>Type</Th>
              <Th>Dates</Th>
              <Th>Proxy Faculty</Th>
              <Th>Status</Th>
              <Th>HOD Remarks</Th>
            </tr>
          </thead>
          <tbody>
            {myLeaves.map((l) => {
              const proxy = faculty.find((f) => f.id === l.proxyFacultyId);
              return (
                <tr key={l.id}>
                  <Td className="font-mono text-xs font-semibold text-forest">{l.referenceId}</Td>
                  <Td><Badge tone="sage">{l.leaveType}</Badge></Td>
                  <Td className="text-xs whitespace-nowrap">
                    {formatDate(l.fromDate)} {l.toDate !== l.fromDate ? `– ${formatDate(l.toDate)}` : ''}
                  </Td>
                  <Td className="text-xs">
                    <p className="font-medium text-ink">{proxy?.name}</p>
                    <p className="text-muted">{l.proxySlotsNote}</p>
                  </Td>
                  <Td><StatusBadge status={l.status} /></Td>
                  <Td className="text-xs text-muted">{l.hodRemarks ?? 'Awaiting HOD review'}</Td>
                </tr>
              );
            })}
          </tbody>
        </TableWrapper>
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Apply for Faculty Leave"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" form="sl-form">Submit to HOD</Button>
          </>
        }
      >
        <form id="sl-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select label="Leave Type" value={leaveType} onChange={(e) => setLeaveType(e.target.value as StaffLeaveRecord['leaveType'])}>
              <option>Casual Leave</option>
              <option>Medical Leave</option>
              <option>Academic Duty</option>
              <option>On-Duty (University)</option>
            </Select>
            <Select label="Proxy Faculty" value={proxyFacultyId} onChange={(e) => setProxyFacultyId(e.target.value)}>
              {otherFaculty.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </Select>
            <Input label="From Date" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <Input label="To Date" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          <Input label="Proxy Lecture Coverage Note" placeholder="e.g., BCA-502 morning slot covered by proxy" value={proxyNote} onChange={(e) => setProxyNote(e.target.value)} />
          <Textarea label="Reason" required value={reason} onChange={(e) => setReason(e.target.value)} />
        </form>
      </Modal>
    </div>
  );
}
