import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ClipboardCheck,
  FileCheck2,
  FileText,
  Monitor,
  MapPin,
  Plus,
  CalendarDays,
} from 'lucide-react';
import { Badge, Button, Card, CardHeader, StatCard } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentFaculty, useErpStore } from '@/store/useErpStore';
import { formatTime12, getGreeting, getWeekdayName, semesterLabel } from '@/utils/format';

export function StaffDashboard() {
  const navigate = useNavigate();
  const fac = useCurrentFaculty();
  const db = useErpStore((s) => s.db);

  if (!fac) return null;

  const weekday = getWeekdayName();
  const todaySlots = db.timetable
    .filter((t) => (t.facultyId === fac.id || t.substituteFacultyId === fac.id) && t.day === weekday)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const mySubjects = db.subjects.filter((s) => s.facultyId === fac.id || s.labFacultyId === fac.id);
  const mySubjectIds = new Set(mySubjects.map((s) => s.id));

  const pendingSubmissions = db.submissions.filter((subm) => {
    const asg = db.assignments.find((a) => a.id === subm.assignmentId);
    return asg && mySubjectIds.has(asg.subjectId) && subm.marks === undefined;
  });

  const pendingApps = db.applications.filter(
    (a) => a.routedTo === 'staff' && (a.status === 'Pending' || a.status === 'Under Review'),
  );

  const openLabIssues = db.labIssues.filter((i) => i.status !== 'Resolved');

  return (
    <div className="space-y-5">
      {/* Daily Teaching Header */}
      <div className="bg-surface border border-border rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-(--shadow-card)">
        <div>
          <p className="text-xs font-medium text-secondary">
            {getGreeting()}, {fac.name}
          </p>
          <h1 className="text-xl sm:text-2xl font-bold font-heading text-ink mt-0.5">
            Faculty Teaching Workspace
          </h1>
          <p className="text-xs text-muted mt-1">
            {fac.designation} · {fac.department} · {fac.officeRoom}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/staff/attendance">
            <Button size="sm" leftIcon={<ClipboardCheck className="h-3.5 w-3.5" />}>
              Mark Attendance
            </Button>
          </Link>
          <Link to="/staff/assignments">
            <Button variant="outline" size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />}>
              New Assignment
            </Button>
          </Link>
        </div>
      </div>

      {/* Actionable Queue Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Today's Lectures & Labs"
          value={todaySlots.length}
          sublabel={weekday}
          icon={<CalendarDays className="h-4.5 w-4.5" />}
          tone="forest"
          onClick={() => navigate('/staff/timetable')}
        />
        <StatCard
          label="Submissions to Review"
          value={pendingSubmissions.length}
          sublabel="Pending marks & feedback"
          icon={<FileCheck2 className="h-4.5 w-4.5" />}
          tone={pendingSubmissions.length > 0 ? 'warning' : 'success'}
          onClick={() => navigate('/staff/assignments')}
        />
        <StatCard
          label="Student Applications"
          value={pendingApps.length}
          sublabel="Attendance corrections & requests"
          icon={<FileText className="h-4.5 w-4.5" />}
          tone={pendingApps.length > 0 ? 'warning' : 'success'}
          onClick={() => navigate('/staff/applications')}
        />
        <StatCard
          label="Open Lab Tickets"
          value={openLabIssues.length}
          sublabel="Hardware & software issues"
          icon={<Monitor className="h-4.5 w-4.5" />}
          tone={openLabIssues.length > 0 ? 'danger' : 'success'}
          onClick={() => navigate('/staff/labs')}
        />
      </div>

      {/* Action Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader
            title={`Today's Teaching Schedule (${weekday})`}
            subtitle="Direct entry to mark lecture-wise attendance."
            action={
              <Link to="/staff/timetable" className="text-xs font-medium text-secondary hover:underline inline-flex items-center gap-1">
                Full timetable <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {todaySlots.length === 0 ? (
            <p className="text-xs text-muted py-6 text-center">No lectures assigned for {weekday}.</p>
          ) : (
            <div className="divide-y divide-border/80">
              {todaySlots.map((slot) => {
                const sub = db.subjects.find((s) => s.id === slot.subjectId);
                return (
                  <div
                    key={slot.id}
                    className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-24 shrink-0 text-xs font-semibold text-forest tabular-nums">
                        {formatTime12(slot.startTime)}
                        <div className="text-[11px] font-normal text-muted">{formatTime12(slot.endTime)}</div>
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-ink">{sub?.name}</p>
                          <Badge tone={slot.sessionType === 'Practical' ? 'gold' : 'sage'}>
                            {slot.sessionType}
                            {slot.batch ? ` · ${slot.batch}` : ''}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted mt-0.5 flex flex-wrap gap-x-3">
                          <span>
                            {slot.programme} {semesterLabel(slot.semester)} · Div {slot.division}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {slot.room}
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={slot.status} />
                      <Link to="/staff/attendance">
                        <Button variant="outline" size="sm">
                          Attendance
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Actionable Tasks */}
        <Card>
          <CardHeader title="Priority Action Items" subtitle="Items needing your review" />
          <div className="space-y-2.5">
            {pendingSubmissions.slice(0, 3).map((subm) => {
              const stu = db.students.find((s) => s.id === subm.studentId);
              const asg = db.assignments.find((a) => a.id === subm.assignmentId);
              return (
                <Link
                  key={subm.id}
                  to="/staff/assignments"
                  className="block p-3 rounded-lg border border-border hover:border-secondary/50 hover:bg-sage-soft/40 transition-colors"
                >
                  <Badge tone="warning">Grade Submission</Badge>
                  <p className="text-xs font-semibold text-ink mt-1.5">{asg?.title}</p>
                  <p className="text-[11px] text-muted">{stu?.name} · {stu?.rollNo}</p>
                </Link>
              );
            })}
            {pendingApps.slice(0, 2).map((app) => {
              const stu = db.students.find((s) => s.id === app.studentId);
              return (
                <Link
                  key={app.id}
                  to="/staff/applications"
                  className="block p-3 rounded-lg border border-border hover:border-secondary/50 hover:bg-sage-soft/40 transition-colors"
                >
                  <Badge tone="info">{app.type}</Badge>
                  <p className="text-xs font-semibold text-ink mt-1.5">{app.subject}</p>
                  <p className="text-[11px] text-muted">{stu?.name} · {app.referenceId}</p>
                </Link>
              );
            })}
            {pendingSubmissions.length === 0 && pendingApps.length === 0 && (
              <p className="text-xs text-muted text-center py-6">All caught up on pending reviews.</p>
            )}
          </div>
        </Card>
      </div>

      {/* Assigned Subjects Strip */}
      <Card>
        <CardHeader
          title="My Assigned Subjects"
          subtitle="Current Odd Semester teaching load"
          action={
            <Link to="/staff/classes" className="text-xs font-medium text-secondary hover:underline">
              View details →
            </Link>
          }
        />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {mySubjects.map((sub) => (
            <div key={sub.id} className="p-3.5 rounded-lg border border-border bg-ivory/60">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-semibold text-secondary">{sub.code}</span>
                <Badge tone="sage">{sub.programme} {semesterLabel(sub.semester)}</Badge>
              </div>
              <p className="text-sm font-semibold text-ink mt-1.5">{sub.name}</p>
              <p className="text-[11px] text-muted mt-1">
                Divisions: {sub.divisions.join(', ')} · {sub.theoryHoursPerWeek}h T
                {sub.practicalHoursPerWeek > 0 ? ` + ${sub.practicalHoursPerWeek}h P` : ''}
              </p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
