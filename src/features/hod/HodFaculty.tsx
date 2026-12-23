import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Badge, Button, Card, Input, Modal, PageHeader, ProgressBar, TableWrapper, Td, Th } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useErpStore } from '@/store/useErpStore';

export function HodFaculty() {
  const faculty = useErpStore((s) => s.db.faculty);
  const subjects = useErpStore((s) => s.db.subjects);
  const addFaculty = useErpStore((s) => s.addFaculty);
  const pushToast = useErpStore((s) => s.pushToast);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('Assistant Professor');
  const [email, setEmail] = useState('');
  const [specialization, setSpecialization] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    addFaculty({
      employeeId: `MACA-CS-0${Math.floor(30 + Math.random() * 60)}`,
      name: name.trim(),
      designation,
      email: email.trim(),
      phone: '+91 98230 00000',
      qualification: 'M.Sc. (CS)',
      specialization: specialization.trim() || 'Computer Applications',
      department: 'Computer Science & Applications',
      joiningDate: '2026-12-23',
      role: 'staff',
      officeRoom: 'Faculty Cabin 205',
      maxWeeklyLoad: 18,
      status: 'Active',
    });
    setOpen(false);
    setName('');
    setEmail('');
    setSpecialization('');
    pushToast({ title: 'Faculty record added', variant: 'success' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Academics"
        title="Faculty Management & Workload"
        subtitle="Directory of BCA & BCS faculty with live weekly teaching load derived from subject allocations."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            Add Faculty
          </Button>
        }
      />

      <Card padding="none">
        <TableWrapper className="border-0">
          <thead>
            <tr>
              <Th>Employee ID</Th>
              <Th>Name &amp; Designation</Th>
              <Th>Specialization</Th>
              <Th>Weekly Load</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {faculty.map((f) => {
              const assignedHrs = subjects
                .filter((s) => s.facultyId === f.id)
                .reduce((sum, s) => sum + s.theoryHoursPerWeek + s.practicalHoursPerWeek, 0);
              const pct = Math.round((assignedHrs / f.maxWeeklyLoad) * 100);
              return (
                <tr key={f.id}>
                  <Td className="font-mono text-xs font-semibold text-forest">{f.employeeId}</Td>
                  <Td>
                    <p className="font-semibold text-ink">{f.name}</p>
                    <p className="text-[11px] text-muted">{f.designation} · {f.email}</p>
                  </Td>
                  <Td className="text-xs">
                    <p className="text-ink">{f.specialization}</p>
                    <p className="text-muted">{f.qualification}</p>
                  </Td>
                  <Td>
                    <div className="w-36">
                      <div className="flex justify-between text-[11px] mb-1 tabular-nums">
                        <span className="font-medium text-ink">{assignedHrs} / {f.maxWeeklyLoad} hrs</span>
                        <Badge tone={pct > 95 ? 'danger' : pct > 75 ? 'warning' : 'sage'}>{pct}%</Badge>
                      </div>
                      <ProgressBar value={pct} tone={pct > 95 ? 'danger' : 'forest'} className="h-1.5" />
                    </div>
                  </Td>
                  <Td><StatusBadge status={f.status} /></Td>
                </tr>
              );
            })}
          </tbody>
        </TableWrapper>
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Faculty Member"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" form="add-fac-form">Save Faculty</Button>
          </>
        }
      >
        <form id="add-fac-form" onSubmit={handleAdd} className="space-y-4">
          <Input label="Full Name" required value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Designation" required value={designation} onChange={(e) => setDesignation(e.target.value)} />
          <Input label="Institutional Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input label="Specialization" value={specialization} onChange={(e) => setSpecialization(e.target.value)} />
        </form>
      </Modal>
    </div>
  );
}
