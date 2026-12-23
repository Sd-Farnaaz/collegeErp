import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Badge, Button, Card, Input, Modal, PageHeader, Select, TableEmpty, TableWrapper, Td, Th } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useErpStore } from '@/store/useErpStore';
import { getAttendanceTone, getStudentAttendanceSummary } from '@/utils/attendance';
import { formatPercent, semesterLabel } from '@/utils/format';
import type { Division, PracticalBatch, Programme, Semester } from '@/types/erp';

export function HodStudents() {
  const db = useErpStore((s) => s.db);
  const addStudent = useErpStore((s) => s.addStudent);
  const pushToast = useErpStore((s) => s.pushToast);

  const [query, setQuery] = useState('');
  const [prog, setProg] = useState<'All' | Programme>('All');
  const [sem, setSem] = useState<'All' | '1' | '3' | '5'>('All');
  const [open, setOpen] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [programme, setProgramme] = useState<Programme>('BCA');
  const [semester, setSemester] = useState<Semester>(5);
  const [division, setDivision] = useState<Division>('A');
  const [batch, setBatch] = useState<PracticalBatch>('P1');

  const filtered = db.students.filter((st) => {
    if (prog !== 'All' && st.programme !== prog) return false;
    if (sem !== 'All' && String(st.semester) !== sem) return false;
    const q = query.trim().toLowerCase();
    if (q && !`${st.name} ${st.rollNo} ${st.prn}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    const year = semester <= 2 ? 'FY' : semester <= 4 ? 'SY' : 'TY';
    addStudent({
      prn: `20260154${Math.floor(10000 + Math.random() * 89999)}`,
      rollNo: `${programme}-${year}-${division}-${Math.floor(30 + Math.random() * 60)}`,
      name: name.trim(),
      email: email.trim(),
      phone: '+91 98230 00001',
      parentPhone: '+91 98230 00002',
      address: 'Aurangabad',
      city: 'Aurangabad',
      dateOfBirth: '2005-05-01',
      gender: 'Male',
      bloodGroup: 'O+',
      programme,
      year,
      semester,
      division,
      batch,
      admissionYear: '2026',
      status: 'Active',
      guardianName: 'Guardian',
    });
    setOpen(false);
    setName('');
    setEmail('');
    pushToast({ title: 'Student enrolled in pilot directory', variant: 'success' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Academics"
        title="Student Management"
        subtitle="Department-wide directory across BCA & BCS cohorts with live attendance calculation."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            Add Student
          </Button>
        }
      />

      <Card padding="sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input placeholder="Search student name, roll number, or PRN…" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
          </div>
          <Select aria-label="Programme" value={prog} onChange={(e) => setProg(e.target.value as typeof prog)} className="sm:w-36">
            <option value="All">All Programmes</option>
            <option value="BCA">BCA</option>
            <option value="BCS">BCS</option>
          </Select>
          <Select aria-label="Semester" value={sem} onChange={(e) => setSem(e.target.value as typeof sem)} className="sm:w-36">
            <option value="All">All Semesters</option>
            <option value="1">Sem I</option>
            <option value="3">Sem III</option>
            <option value="5">Sem V</option>
          </Select>
        </div>
      </Card>

      <Card padding="none">
        <TableWrapper className="border-0">
          <thead>
            <tr>
              <Th>Roll No / PRN</Th>
              <Th>Student Name</Th>
              <Th>Programme &amp; Cohort</Th>
              <Th>Attendance</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <TableEmpty colSpan={5} />
            ) : (
              filtered.map((st) => {
                const summary = getStudentAttendanceSummary(st, db.subjects, db.attendanceRecords, db.settings.attendanceThreshold);
                const tone = getAttendanceTone(summary.percentage, db.settings.attendanceThreshold);
                return (
                  <tr key={st.id}>
                    <Td>
                      <p className="font-mono text-xs font-semibold text-forest">{st.rollNo}</p>
                      <p className="font-mono text-[10.5px] text-muted">{st.prn}</p>
                    </Td>
                    <Td>
                      <p className="font-semibold text-ink">{st.name}</p>
                      <p className="text-[11px] text-muted">{st.email}</p>
                    </Td>
                    <Td className="text-xs">
                      <Badge tone={st.programme === 'BCA' ? 'forest' : 'gold'}>{st.programme}</Badge>{' '}
                      {st.year} · {semesterLabel(st.semester)} · Div {st.division} ({st.batch})
                    </Td>
                    <Td>
                      <Badge tone={tone} dot>
                        {formatPercent(summary.percentage)}
                      </Badge>
                    </Td>
                    <Td><StatusBadge status={st.status} /></Td>
                  </tr>
                );
              })
            )}
          </tbody>
        </TableWrapper>
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Demo Student"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" form="add-stu-form">Add Student</Button>
          </>
        }
      >
        <form id="add-stu-form" onSubmit={handleAdd} className="space-y-4">
          <Input label="Full Name" required value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Select label="Programme" value={programme} onChange={(e) => setProgramme(e.target.value as Programme)}>
              <option value="BCA">BCA</option>
              <option value="BCS">BCS</option>
            </Select>
            <Select label="Semester" value={String(semester)} onChange={(e) => setSemester(Number(e.target.value) as Semester)}>
              <option value="1">Sem I</option>
              <option value="3">Sem III</option>
              <option value="5">Sem V</option>
            </Select>
            <Select label="Div" value={division} onChange={(e) => setDivision(e.target.value as Division)}>
              <option value="A">A</option>
              <option value="B">B</option>
            </Select>
            <Select label="Batch" value={batch} onChange={(e) => setBatch(e.target.value as PracticalBatch)}>
              <option value="P1">P1</option>
              <option value="P2">P2</option>
              <option value="P3">P3</option>
            </Select>
          </div>
        </form>
      </Modal>
    </div>
  );
}
