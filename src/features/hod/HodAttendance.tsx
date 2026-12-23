import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Badge, Button, Card, CardHeader, PageHeader, ProgressBar, Select, TableWrapper, Td, Th } from '@/components/ui';
import { useErpStore } from '@/store/useErpStore';
import { getAttendanceTone, getStudentAttendanceSummary } from '@/utils/attendance';
import { exportToCsv } from '@/services/csvExport';
import { formatPercent, semesterLabel } from '@/utils/format';

export function HodAttendance() {
  const db = useErpStore((s) => s.db);
  const pushToast = useErpStore((s) => s.pushToast);

  const [prog, setProg] = useState<'All' | 'BCA' | 'BCS'>('All');
  const [onlyShortage, setOnlyShortage] = useState(false);

  const rows = useMemo(() => {
    return db.students
      .filter((s) => prog === 'All' || s.programme === prog)
      .map((student) => ({
        student,
        summary: getStudentAttendanceSummary(student, db.subjects, db.attendanceRecords, db.settings.attendanceThreshold),
      }))
      .filter((r) => !onlyShortage || (r.summary.total > 0 && r.summary.percentage < db.settings.attendanceThreshold))
      .sort((a, b) => a.summary.percentage - b.summary.percentage);
  }, [db.students, db.subjects, db.attendanceRecords, db.settings.attendanceThreshold, prog, onlyShortage]);

  const handleExport = () => {
    exportToCsv(
      `MACA_Attendance_Report_${prog}`,
      ['PRN', 'Roll No', 'Name', 'Programme', 'Semester', 'Division', 'Present', 'Absent', 'Duty Leave', 'Total', 'Percentage', 'Status'],
      rows.map(({ student, summary }) => [
        student.prn,
        student.rollNo,
        student.name,
        student.programme,
        student.semester,
        student.division,
        summary.present,
        summary.absent,
        summary.dutyLeave,
        summary.total,
        summary.percentage.toFixed(1),
        summary.percentage < db.settings.attendanceThreshold ? 'Shortage' : 'Eligible',
      ]),
    );
    pushToast({ title: 'Attendance CSV exported', variant: 'success' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Attendance"
        title="Department Attendance Monitoring"
        subtitle={`Real-time compliance monitoring against configurable threshold (${db.settings.attendanceThreshold}%).`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select aria-label="Programme filter" value={prog} onChange={(e) => setProg(e.target.value as typeof prog)} className="w-36">
              <option value="All">All Programmes</option>
              <option value="BCA">BCA</option>
              <option value="BCS">BCS</option>
            </Select>
            <Button
              variant={onlyShortage ? 'danger' : 'outline'}
              size="sm"
              onClick={() => setOnlyShortage((v) => !v)}
            >
              {onlyShortage ? 'Showing Shortage Only' : 'Filter Shortage'}
            </Button>
            <Button size="sm" leftIcon={<Download className="h-3.5 w-3.5" />} onClick={handleExport}>
              Export CSV
            </Button>
          </div>
        }
      />

      <Card>
        <CardHeader
          title="Student Compliance Table"
          subtitle={`${rows.length} student(s) listed · sorted lowest attendance first`}
        />
        <TableWrapper>
          <thead>
            <tr>
              <Th>Roll No</Th>
              <Th>Student Name</Th>
              <Th>Cohort</Th>
              <Th>P / A / DL</Th>
              <Th>Overall %</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ student, summary }) => {
              const tone = getAttendanceTone(summary.percentage, db.settings.attendanceThreshold);
              const isShort = summary.total > 0 && summary.percentage < db.settings.attendanceThreshold;
              return (
                <tr key={student.id}>
                  <Td className="font-mono text-xs font-semibold text-forest">{student.rollNo}</Td>
                  <Td className="font-semibold text-ink">{student.name}</Td>
                  <Td className="text-xs">
                    {student.programme} {semesterLabel(student.semester)} · Div {student.division}
                  </Td>
                  <Td className="text-xs tabular-nums">
                    <span className="text-success font-medium">{summary.present}P</span> /{' '}
                    <span className="text-danger font-medium">{summary.absent}A</span> /{' '}
                    <span className="text-warning font-medium">{summary.dutyLeave}DL</span>
                  </Td>
                  <Td>
                    <div className="w-28">
                      <span className="text-xs font-semibold tabular-nums">{formatPercent(summary.percentage)}</span>
                      <ProgressBar value={summary.percentage} tone={tone} className="mt-1 h-1.5" />
                    </div>
                  </Td>
                  <Td>
                    <Badge tone={isShort ? 'danger' : 'success'} dot>
                      {isShort ? 'Shortage' : 'Compliant'}
                    </Badge>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </TableWrapper>
      </Card>
    </div>
  );
}
