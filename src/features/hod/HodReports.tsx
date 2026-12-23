import { Download, FileSpreadsheet } from 'lucide-react';
import { Button, Card, PageHeader } from '@/components/ui';
import { useErpStore } from '@/store/useErpStore';
import { exportToCsv } from '@/services/csvExport';
import { getStudentAttendanceSummary } from '@/utils/attendance';

export function HodReports() {
  const db = useErpStore((s) => s.db);
  const pushToast = useErpStore((s) => s.pushToast);

  const downloadAttendance = () => {
    exportToCsv(
      'MACA_Department_Attendance',
      ['PRN', 'Roll No', 'Student', 'Programme', 'Semester', 'Division', 'Present', 'Absent', 'Duty Leave', 'Total', 'Attendance %'],
      db.students.map((st) => {
        const s = getStudentAttendanceSummary(st, db.subjects, db.attendanceRecords, db.settings.attendanceThreshold);
        return [st.prn, st.rollNo, st.name, st.programme, st.semester, st.division, s.present, s.absent, s.dutyLeave, s.total, s.percentage.toFixed(1)];
      }),
    );
    pushToast({ title: 'Attendance report exported (CSV)', variant: 'success' });
  };

  const downloadShortage = () => {
    const shortageRows = db.students
      .map((st) => ({ st, s: getStudentAttendanceSummary(st, db.subjects, db.attendanceRecords, db.settings.attendanceThreshold) }))
      .filter(({ s }) => s.total > 0 && s.percentage < db.settings.attendanceThreshold);

    exportToCsv(
      'MACA_Attendance_Shortage_List',
      ['Roll No', 'Student', 'Programme', 'Semester', 'Attendance %', 'Shortage Subjects'],
      shortageRows.map(({ st, s }) => [
        st.rollNo,
        st.name,
        st.programme,
        st.semester,
        s.percentage.toFixed(1),
        s.shortageSubjects.map((x) => `${x.subject.code} (${x.percentage.toFixed(1)}%)`).join('; '),
      ]),
    );
    pushToast({ title: 'Shortage report exported (CSV)', variant: 'success' });
  };

  const downloadWorkload = () => {
    exportToCsv(
      'MACA_Faculty_Workload',
      ['Employee ID', 'Faculty Name', 'Designation', 'Assigned Hours/Wk', 'Max Capacity', 'Subjects'],
      db.faculty.map((f) => {
        const subs = db.subjects.filter((s) => s.facultyId === f.id);
        const hrs = subs.reduce((sum, s) => sum + s.theoryHoursPerWeek + s.practicalHoursPerWeek, 0);
        return [f.employeeId, f.name, f.designation, hrs, f.maxWeeklyLoad, subs.map((s) => s.code).join('; ')];
      }),
    );
    pushToast({ title: 'Faculty workload exported (CSV)', variant: 'success' });
  };

  const downloadApplications = () => {
    exportToCsv(
      'MACA_Student_Applications',
      ['Reference ID', 'Type', 'Student', 'Subject', 'Status', 'Submitted At', 'Remarks'],
      db.applications.map((a) => {
        const stu = db.students.find((s) => s.id === a.studentId);
        return [a.referenceId, a.type, stu?.name ?? '', a.subject, a.status, a.submittedAt, a.reviewerRemarks ?? ''];
      }),
    );
    pushToast({ title: 'Applications report exported (CSV)', variant: 'success' });
  };

  const reports = [
    {
      title: 'Overall Attendance Register',
      desc: 'Live attendance percentages, present, absent, and duty leave counts for all BCA & BCS students.',
      action: downloadAttendance,
    },
    {
      title: 'Attendance Shortage Report',
      desc: `Filtered list of students currently below the ${db.settings.attendanceThreshold}% departmental threshold with subject details.`,
      action: downloadShortage,
    },
    {
      title: 'Faculty Workload Summary',
      desc: 'Allocated theory and practical teaching hours compared against maximum weekly load capacity.',
      action: downloadWorkload,
    },
    {
      title: 'Digital Applications Log',
      desc: 'Complete export of Duty Leave, Attendance Undertaking, Correction, and change requests with statuses.',
      action: downloadApplications,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Reports"
        title="Reports & Excel/CSV Export"
        subtitle="Generate UTF-8 CSV reports formatted to open cleanly in Microsoft Excel, reflecting live demo state."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reports.map((rep) => (
          <Card key={rep.title} className="flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-lg bg-sage-soft text-forest flex items-center justify-center shrink-0">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold font-heading text-ink">{rep.title}</h3>
                <p className="text-xs text-muted mt-1 leading-relaxed">{rep.desc}</p>
              </div>
            </div>
            <div className="flex justify-end pt-3 border-t border-border">
              <Button size="sm" leftIcon={<Download className="h-3.5 w-3.5" />} onClick={rep.action}>
                Download CSV
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
