import { useState } from 'react';
import { Search } from 'lucide-react';
import { Badge, Card, Input, PageHeader, Select, TableEmpty, TableWrapper, Td, Th } from '@/components/ui';
import { useErpStore } from '@/store/useErpStore';
import { getAttendanceTone, getStudentAttendanceSummary } from '@/utils/attendance';
import { formatPercent, semesterLabel } from '@/utils/format';

export function StaffStudents() {
  const db = useErpStore((s) => s.db);
  const [query, setQuery] = useState('');
  const [prog, setProg] = useState<'All' | 'BCA' | 'BCS'>('All');
  const [div, setDiv] = useState<'All' | 'A' | 'B'>('All');

  const filtered = db.students.filter((st) => {
    if (prog !== 'All' && st.programme !== prog) return false;
    if (div !== 'All' && st.division !== div) return false;
    const q = query.trim().toLowerCase();
    if (q && !`${st.name} ${st.rollNo} ${st.prn} ${st.email}`.toLowerCase().includes(q)) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Academics"
        title="Student Directory"
        subtitle="Browse students across assigned BCA and BCS divisions with live attendance indicators."
      />
      <Card padding="sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input placeholder="Search by name, roll number, or PRN…" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
          </div>
          <Select aria-label="Programme" value={prog} onChange={(e) => setProg(e.target.value as typeof prog)} className="sm:w-36">
            <option value="All">All Programmes</option>
            <option value="BCA">BCA</option>
            <option value="BCS">BCS</option>
          </Select>
          <Select aria-label="Division" value={div} onChange={(e) => setDiv(e.target.value as typeof div)} className="sm:w-36">
            <option value="All">All Divisions</option>
            <option value="A">Div A</option>
            <option value="B">Div B</option>
          </Select>
        </div>
      </Card>

      <Card padding="none">
        <TableWrapper className="border-0">
          <thead>
            <tr>
              <Th>Roll No / PRN</Th>
              <Th>Student Name</Th>
              <Th>Class</Th>
              <Th>Contact</Th>
              <Th>Live Attendance</Th>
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
                    <Td className="font-semibold text-ink">{st.name}</Td>
                    <Td className="text-xs">
                      {st.programme} {st.year} · {semesterLabel(st.semester)} · Div {st.division} ({st.batch})
                    </Td>
                    <Td className="text-xs text-muted">
                      <p>{st.phone}</p>
                      <p>{st.email}</p>
                    </Td>
                    <Td>
                      <Badge tone={tone} dot>
                        {formatPercent(summary.percentage)} ({summary.attended}/{summary.total})
                      </Badge>
                    </Td>
                  </tr>
                );
              })
            )}
          </tbody>
        </TableWrapper>
      </Card>
    </div>
  );
}
