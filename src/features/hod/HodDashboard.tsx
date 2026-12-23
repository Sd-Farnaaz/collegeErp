import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  CheckSquare,
  GraduationCap,
  Rocket,
  Users,
  ArrowRight,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from 'recharts';
import { Badge, Button, Card, CardHeader, Select, StatCard } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useErpStore } from '@/store/useErpStore';
import { getDepartmentAttendanceAverage, getStudentAttendanceSummary } from '@/utils/attendance';
import { formatPercent } from '@/utils/format';

export function HodDashboard() {
  const navigate = useNavigate();
  const db = useErpStore((s) => s.db);
  const [progFilter, setProgFilter] = useState<'All' | 'BCA' | 'BCS'>('All');
  const [semFilter, setSemFilter] = useState<'All' | '1' | '3' | '5'>('All');

  const filteredStudents = useMemo(
    () =>
      db.students.filter(
        (st) =>
          (progFilter === 'All' || st.programme === progFilter) &&
          (semFilter === 'All' || String(st.semester) === semFilter),
      ),
    [db.students, progFilter, semFilter],
  );

  const attStats = useMemo(
    () =>
      getDepartmentAttendanceAverage(
        filteredStudents,
        db.subjects,
        db.attendanceRecords,
        db.settings.attendanceThreshold,
      ),
    [filteredStudents, db.subjects, db.attendanceRecords, db.settings.attendanceThreshold],
  );

  const classAttendanceChart = useMemo(() => {
    const groups = [
      { key: 'BCA Sem V', programme: 'BCA', semester: 5 },
      { key: 'BCA Sem III', programme: 'BCA', semester: 3 },
      { key: 'BCA Sem I', programme: 'BCA', semester: 1 },
      { key: 'BCS Sem V', programme: 'BCS', semester: 5 },
      { key: 'BCS Sem III', programme: 'BCS', semester: 3 },
      { key: 'BCS Sem I', programme: 'BCS', semester: 1 },
    ];
    return groups
      .filter((g) => progFilter === 'All' || g.programme === progFilter)
      .map((g) => {
        const list = db.students.filter((s) => s.programme === g.programme && s.semester === g.semester);
        const avg = getDepartmentAttendanceAverage(list, db.subjects, db.attendanceRecords, db.settings.attendanceThreshold);
        return {
          name: g.key,
          attendance: Number(avg.overallPercentage.toFixed(1)),
        };
      });
  }, [db.students, db.subjects, db.attendanceRecords, db.settings.attendanceThreshold, progFilter]);

  const facultyWorkloadChart = useMemo(() => {
    return db.faculty.map((f) => {
      const assignedHrs = db.subjects
        .filter((s) => s.facultyId === f.id)
        .reduce((sum, s) => sum + s.theoryHoursPerWeek + s.practicalHoursPerWeek, 0);
      return {
        name: f.name.replace(/^(Dr\.|Prof\.)\s*/i, '').split(' ')[0],
        assigned: assignedHrs,
        capacity: f.maxWeeklyLoad,
      };
    });
  }, [db.faculty, db.subjects]);

  const pendingApps = db.applications.filter((a) => a.status === 'Pending' || a.status === 'Under Review');
  const pendingLeaves = db.staffLeaves.filter((l) => l.status === 'Pending');
  const pendingProjects = db.projects.filter((p) => p.status === 'Pending Approval');

  const topShortage = useMemo(() => {
    return filteredStudents
      .map((st) => ({
        student: st,
        summary: getStudentAttendanceSummary(st, db.subjects, db.attendanceRecords, db.settings.attendanceThreshold),
      }))
      .filter((x) => x.summary.total > 0 && x.summary.percentage < db.settings.attendanceThreshold)
      .sort((a, b) => a.summary.percentage - b.summary.percentage)
      .slice(0, 4);
  }, [filteredStudents, db.subjects, db.attendanceRecords, db.settings.attendanceThreshold]);

  return (
    <div className="space-y-5">
      {/* Header with Programme & Semester Filters */}
      <div className="bg-surface border border-border rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-(--shadow-card)">
        <div>
          <p className="text-xs font-medium text-secondary">Department of Computer Science &amp; Applications</p>
          <h1 className="text-xl sm:text-2xl font-bold font-heading text-ink mt-0.5">
            HOD Governance Overview
          </h1>
          <p className="text-xs text-muted mt-1">
            Live analytics across BCA &amp; BCS pilot programmes · Session {db.settings.academicSession}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Select aria-label="Filter programme" value={progFilter} onChange={(e) => setProgFilter(e.target.value as typeof progFilter)} className="w-36">
            <option value="All">All Programmes</option>
            <option value="BCA">BCA Only</option>
            <option value="BCS">BCS Only</option>
          </Select>
          <Select aria-label="Filter semester" value={semFilter} onChange={(e) => setSemFilter(e.target.value as typeof semFilter)} className="w-36">
            <option value="All">All Semesters</option>
            <option value="1">Semester I (FY)</option>
            <option value="3">Semester III (SY)</option>
            <option value="5">Semester V (TY)</option>
          </Select>
          <Link to="/hod/reports">
            <Button size="sm">Export Reports</Button>
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Students in Scope"
          value={filteredStudents.length}
          sublabel={`${db.academicStructures.reduce((s, a) => s + a.enrolledCount, 0)} department intake`}
          icon={<GraduationCap className="h-4.5 w-4.5" />}
          tone="forest"
          onClick={() => navigate('/hod/students')}
        />
        <StatCard
          label="Avg. Attendance"
          value={formatPercent(attStats.overallPercentage)}
          sublabel={`${attStats.totalLecturesMarked} sessions logged`}
          icon={<BarChart3 className="h-4.5 w-4.5" />}
          tone={attStats.overallPercentage < db.settings.attendanceThreshold ? 'danger' : 'success'}
          onClick={() => navigate('/hod/attendance')}
        />
        <StatCard
          label="Shortage Alerts"
          value={attStats.shortageCount}
          sublabel={`Below ${db.settings.attendanceThreshold}% threshold`}
          icon={<AlertTriangle className="h-4.5 w-4.5" />}
          tone={attStats.shortageCount > 0 ? 'danger' : 'success'}
          onClick={() => navigate('/hod/attendance')}
        />
        <StatCard
          label="Pending Approvals"
          value={pendingApps.length + pendingLeaves.length + pendingProjects.length}
          sublabel={`${pendingApps.length} apps · ${pendingLeaves.length} leave · ${pendingProjects.length} FYP`}
          icon={<CheckSquare className="h-4.5 w-4.5" />}
          tone="warning"
          onClick={() => navigate('/hod/approvals')}
        />
      </div>

      {/* Compact Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader
            title="Attendance by Programme & Semester"
            subtitle={`Derived dynamically from attendance records · Threshold ${db.settings.attendanceThreshold}%`}
          />
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classAttendanceChart} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E7E3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v: number) => [`${v}%`, 'Attendance']}
                  contentStyle={{ borderRadius: 8, border: '1px solid #E2E7E3', fontSize: 12 }}
                />
                <Bar dataKey="attendance" radius={[6, 6, 0, 0]} maxBarSize={42}>
                  {classAttendanceChart.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.attendance < db.settings.attendanceThreshold ? '#DC2626' : '#287667'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Faculty Weekly Teaching Load (hrs)"
            subtitle="Allocated theory + practical hours per week"
            action={
              <Link to="/hod/faculty" className="text-xs font-medium text-secondary hover:underline inline-flex items-center gap-1">
                Directory <Users className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={facultyWorkloadChart} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E7E3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E7E3', fontSize: 12 }} />
                <Bar dataKey="assigned" name="Assigned hrs" fill="#123B35" radius={[6, 6, 0, 0]} maxBarSize={32} />
                <Bar dataKey="capacity" name="Max capacity" fill="#DDEBE5" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Pending Queues & Shortage Watchlist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader
            title="Pending Approval Queue"
            subtitle="Applications, faculty leaves, and final-year projects"
            action={
              <Link to="/hod/approvals" className="text-xs font-medium text-secondary hover:underline inline-flex items-center gap-1">
                Manage <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="space-y-2.5">
            {pendingApps.slice(0, 2).map((a) => (
              <Link key={a.id} to="/hod/approvals" className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border hover:bg-sage-soft/40 transition-colors">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink truncate">{a.subject}</p>
                  <p className="text-[11px] text-muted">{a.type} · {a.referenceId}</p>
                </div>
                <StatusBadge status={a.status} />
              </Link>
            ))}
            {pendingLeaves.slice(0, 2).map((l) => {
              const fac = db.faculty.find((f) => f.id === l.facultyId);
              return (
                <Link key={l.id} to="/hod/approvals" className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border hover:bg-sage-soft/40 transition-colors">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink truncate">{fac?.name} — {l.leaveType}</p>
                    <p className="text-[11px] text-muted">{l.referenceId} · {l.fromDate}</p>
                  </div>
                  <StatusBadge status={l.status} />
                </Link>
              );
            })}
            {pendingProjects.slice(0, 2).map((p) => (
              <Link key={p.id} to="/hod/projects" className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border hover:bg-sage-soft/40 transition-colors">
                <div className="min-w-0 flex items-center gap-2">
                  <Rocket className="h-4 w-4 text-secondary shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink truncate">{p.title}</p>
                    <p className="text-[11px] text-muted">{p.programme} FYP · Needs guide</p>
                  </div>
                </div>
                <StatusBadge status={p.status} />
              </Link>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Attendance Shortage Watchlist"
            subtitle={`Students below ${db.settings.attendanceThreshold}%`}
            action={
              <Link to="/hod/attendance" className="text-xs font-medium text-secondary hover:underline inline-flex items-center gap-1">
                Full report <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {topShortage.length === 0 ? (
            <p className="text-xs text-muted py-6 text-center">No students currently below the threshold.</p>
          ) : (
            <div className="space-y-2.5">
              {topShortage.map(({ student, summary }) => (
                <div key={student.id} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-red-100 bg-danger-soft/40">
                  <div>
                    <p className="text-xs font-semibold text-ink">{student.name}</p>
                    <p className="text-[11px] text-muted font-mono">
                      {student.rollNo} · {student.programme} Sem {student.semester}
                    </p>
                  </div>
                  <Badge tone="danger" dot>
                    {formatPercent(summary.percentage)}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
