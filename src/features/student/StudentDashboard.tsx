import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  FileCheck2,
  MapPin,
  Rocket,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ProgressBar,
  StatCard,
} from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentStudent, useErpStore } from '@/store/useErpStore';
import { getAttendanceTone, getStudentAttendanceSummary } from '@/utils/attendance';
import {
  formatPercent,
  formatShortDate,
  formatTime12,
  getGreeting,
  getWeekdayName,
  semesterLabel,
  todayIso,
} from '@/utils/format';

export function StudentDashboard() {
  const navigate = useNavigate();
  const student = useCurrentStudent();
  const db = useErpStore((s) => s.db);

  const summary = useMemo(() => {
    if (!student) return null;
    return getStudentAttendanceSummary(
      student,
      db.subjects,
      db.attendanceRecords,
      db.settings.attendanceThreshold,
    );
  }, [student, db.subjects, db.attendanceRecords, db.settings.attendanceThreshold]);

  if (!student || !summary) return null;

  const weekday = getWeekdayName();
  const todaySlots = db.timetable
    .filter(
      (t) =>
        t.programme === student.programme &&
        t.semester === student.semester &&
        t.division === student.division &&
        t.day === weekday &&
        (!t.batch || t.batch === student.batch),
    )
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const studentAssignments = db.assignments.filter(
    (a) =>
      a.status === 'Published' &&
      a.programme === student.programme &&
      a.semester === student.semester &&
      a.division === student.division,
  );

  const pendingAssignments = studentAssignments.filter((a) => {
    const hasSub = db.submissions.some(
      (sub) => sub.assignmentId === a.id && sub.studentId === student.id,
    );
    return !hasSub;
  });

  const availableAssessments = db.assessments.filter(
    (a) =>
      a.status === 'Published' &&
      a.programme === student.programme &&
      a.semester === student.semester &&
      a.division === student.division &&
      !db.attempts.some((at) => at.assessmentId === a.id && at.studentId === student.id),
  );

  const studentNotices = db.notices
    .filter(
      (n) =>
        (n.audience === 'All' || n.audience === 'Students') &&
        (n.programmeFilter === 'All' || n.programmeFilter === student.programme),
    )
    .slice(0, 4);

  const studentProject = db.projects.find((p) => p.teamMemberIds.includes(student.id));
  const attTone = getAttendanceTone(summary.percentage, db.settings.attendanceThreshold);

  const upcomingDeadlines = [
    ...pendingAssignments.map((a) => ({
      id: a.id,
      title: a.title,
      type: 'Assignment',
      dueDate: a.dueDate,
      link: '/student/assignments',
      overdue: a.dueDate < todayIso(),
    })),
    ...availableAssessments.map((a) => ({
      id: a.id,
      title: a.title,
      type: 'LLE Quiz',
      dueDate: a.dueDate,
      link: '/student/assessments',
      overdue: a.dueDate < todayIso(),
    })),
  ]
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 4);

  return (
    <div className="space-y-5">
      {/* Compact Welcome Strip */}
      <div className="bg-surface border border-border rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-(--shadow-card)">
        <div>
          <p className="text-xs font-medium text-secondary">
            {getGreeting()}, {student.name.split(' ')[0]}
          </p>
          <h1 className="text-xl sm:text-2xl font-bold font-heading text-ink mt-0.5">
            {student.name}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-muted">
            <Badge tone="forest">
              {student.programme} · {student.year}
            </Badge>
            <Badge tone="sage">{semesterLabel(student.semester)}</Badge>
            <Badge tone="neutral">
              Division {student.division} · Batch {student.batch}
            </Badge>
            <span className="font-mono text-[11.5px] text-muted">Roll: {student.rollNo}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/student/timetable">
            <Button variant="outline" size="sm" leftIcon={<CalendarClock className="h-3.5 w-3.5" />}>
              Full Timetable
            </Button>
          </Link>
          <Link to="/student/applications">
            <Button variant="primary" size="sm">
              Submit Application
            </Button>
          </Link>
        </div>
      </div>

      {/* Shortage Alert Banner */}
      {summary.shortageSubjects.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-danger-soft border border-red-200">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-danger shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-danger">
                Attendance Shortage Alert ({summary.shortageSubjects.length}{' '}
                {summary.shortageSubjects.length === 1 ? 'subject' : 'subjects'} below{' '}
                {db.settings.attendanceThreshold}%)
              </p>
              <p className="text-xs text-red-900/80 mt-0.5">
                {summary.shortageSubjects
                  .map(
                    (s) =>
                      `${s.subject.code} ${s.subject.shortName} (${formatPercent(s.percentage)} — attend next ${s.classesNeededForThreshold})`,
                  )
                  .join(' · ')}
              </p>
            </div>
          </div>
          <Link to="/student/attendance" className="shrink-0">
            <Button variant="outline" size="sm" className="border-red-300 text-danger hover:bg-red-100/70">
              View Recovery Plan
            </Button>
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Overall Attendance"
          value={formatPercent(summary.percentage)}
          sublabel={`${summary.attended} of ${summary.total} sessions attended`}
          icon={<ClipboardCheck className="h-4.5 w-4.5" />}
          tone={attTone === 'danger' ? 'danger' : attTone === 'warning' ? 'warning' : 'success'}
          onClick={() => navigate('/student/attendance')}
          badge={
            <Badge tone={attTone === 'danger' ? 'danger' : attTone === 'warning' ? 'warning' : 'success'}>
              Min {db.settings.attendanceThreshold}%
            </Badge>
          }
        />
        <StatCard
          label="Pending Assignments"
          value={pendingAssignments.length}
          sublabel={`${studentAssignments.length - pendingAssignments.length} submitted / evaluated`}
          icon={<FileCheck2 className="h-4.5 w-4.5" />}
          tone={pendingAssignments.length > 0 ? 'warning' : 'success'}
          onClick={() => navigate('/student/assignments')}
        />
        <StatCard
          label="Available LLE Quizzes"
          value={availableAssessments.length}
          sublabel="MCQ & short-answer assessments"
          icon={<ClipboardList className="h-4.5 w-4.5" />}
          tone="forest"
          onClick={() => navigate('/student/assessments')}
        />
        <StatCard
          label="Final-Year Project"
          value={studentProject ? `${studentProject.progressPercent}%` : 'Not Registered'}
          sublabel={studentProject ? studentProject.status : 'Register team & synopsis'}
          icon={<Rocket className="h-4.5 w-4.5" />}
          tone="default"
          onClick={() => navigate('/student/project')}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Today's Schedule */}
        <Card className="lg:col-span-2">
          <CardHeader
            title={`Today's Schedule (${weekday})`}
            subtitle={`Showing classes for ${student.programme} ${semesterLabel(student.semester)} Div ${student.division} · Batch ${student.batch}`}
            action={
              <Link
                to="/student/timetable"
                className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:underline"
              >
                Weekly view <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {todaySlots.length === 0 ? (
            <p className="text-xs text-muted py-6 text-center">No scheduled lectures today.</p>
          ) : (
            <div className="divide-y divide-border/80">
              {todaySlots.map((slot) => {
                const sub = db.subjects.find((s) => s.id === slot.subjectId);
                const fac = db.faculty.find(
                  (f) => f.id === (slot.substituteFacultyId ?? slot.facultyId),
                );
                return (
                  <div
                    key={slot.id}
                    className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center gap-3 justify-between"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-24 shrink-0 text-xs font-semibold text-forest tabular-nums">
                        {formatTime12(slot.startTime)}
                        <div className="text-[11px] font-normal text-muted">
                          {formatTime12(slot.endTime)}
                        </div>
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-ink truncate">
                            {sub?.name ?? 'Subject'}
                          </p>
                          <Badge tone={slot.sessionType === 'Practical' ? 'gold' : 'sage'}>
                            {slot.sessionType}
                            {slot.batch ? ` · ${slot.batch}` : ''}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span>{fac?.name ?? 'Faculty'}</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {slot.room}
                          </span>
                        </p>
                        {slot.rescheduledNote && (
                          <p className="text-[11px] text-warning mt-1">{slot.rescheduledNote}</p>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0">
                      <StatusBadge status={slot.status} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Upcoming Deadlines */}
        <Card>
          <CardHeader
            title="Upcoming Deadlines"
            subtitle="Assignments & LLE quizzes"
          />
          {upcomingDeadlines.length === 0 ? (
            <p className="text-xs text-muted py-6 text-center">You are all caught up.</p>
          ) : (
            <ul className="space-y-3">
              {upcomingDeadlines.map((d) => (
                <li key={d.id}>
                  <Link
                    to={d.link}
                    className="block p-3 rounded-lg border border-border hover:border-secondary/50 hover:bg-sage-soft/40 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={d.overdue ? 'danger' : d.type === 'LLE Quiz' ? 'info' : 'gold'}>
                        {d.overdue ? 'Overdue' : d.type}
                      </Badge>
                      <span className="text-[11px] font-medium text-muted tabular-nums">
                        Due {formatShortDate(d.dueDate)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-ink mt-1.5 line-clamp-2">{d.title}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Bottom Row: Notices & FYP Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Latest Announcements"
            subtitle="Departmental notices & reminders"
            action={
              <Link
                to="/student/notices"
                className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:underline"
              >
                All notices <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="divide-y divide-border/80">
            {studentNotices.map((notice) => (
              <Link
                key={notice.id}
                to="/student/notices"
                className="block py-3 first:pt-0 last:pb-0 hover:bg-ivory/50 -mx-2 px-2 rounded-lg transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Bell className="h-3.5 w-3.5 text-secondary shrink-0" />
                  <p className="text-sm font-semibold text-ink truncate">{notice.title}</p>
                  {notice.pinned && <Badge tone="gold">Pinned</Badge>}
                </div>
                <p className="text-xs text-muted mt-1 line-clamp-2">{notice.content}</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {notice.publisherName} · {notice.category} · {formatShortDate(notice.publishedAt)}
                </p>
              </Link>
            ))}
          </div>
        </Card>

        {studentProject ? (
          <Card>
            <CardHeader
              title="Final-Year Project"
              subtitle={`TY ${studentProject.programme} · Phase II`}
              action={<StatusBadge status={studentProject.status} />}
            />
            <p className="text-sm font-semibold text-ink leading-snug">{studentProject.title}</p>
            <p className="text-xs text-muted mt-1.5 line-clamp-3">{studentProject.abstract}</p>
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-ink">Completion Progress</span>
                <span className="font-semibold text-forest tabular-nums">
                  {studentProject.progressPercent}%
                </span>
              </div>
              <ProgressBar value={studentProject.progressPercent} tone="forest" />
            </div>
            <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
              <span className="text-muted">
                Guide:{' '}
                <span className="font-medium text-ink">
                  {db.faculty.find((f) => f.id === studentProject.guideFacultyId)?.name ?? 'Pending'}
                </span>
              </span>
              <Link
                to="/student/project"
                className="font-medium text-secondary hover:underline"
              >
                Open →
              </Link>
            </div>
          </Card>
        ) : (
          <Card>
            <CardHeader title="Final-Year Project" subtitle="Registration open" />
            <p className="text-xs text-muted leading-relaxed">
              Register your team details, synopsis, technology stack, and repository link to request HOD approval and guide allocation.
            </p>
            <Link to="/student/project" className="block mt-4">
              <Button size="sm" className="w-full">
                Register Project
              </Button>
            </Link>
          </Card>
        )}
      </div>
    </div>
  );
}
