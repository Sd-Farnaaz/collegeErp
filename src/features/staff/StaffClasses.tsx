import { BookOpen } from 'lucide-react';
import { Badge, Card, PageHeader, ProgressBar } from '@/components/ui';
import { useCurrentFaculty, useErpStore } from '@/store/useErpStore';
import { semesterLabel } from '@/utils/format';

export function StaffClasses() {
  const fac = useCurrentFaculty();
  const subjects = useErpStore((s) => s.db.subjects);
  const students = useErpStore((s) => s.db.students);

  if (!fac) return null;

  const mySubjects = subjects.filter((s) => s.facultyId === fac.id || s.labFacultyId === fac.id);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Academics"
        title="Assigned Subjects & Classes"
        subtitle="Overview of your allocated theory and practical courses, divisions, and syllabus completion."
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {mySubjects.map((sub) => {
          const totalHrs = sub.syllabus.reduce((s, u) => s + u.hours, 0);
          const doneHrs = sub.syllabus.reduce((s, u) => s + u.completedHours, 0);
          const pct = totalHrs > 0 ? Math.round((doneHrs / totalHrs) * 100) : 0;
          const enrolled = students.filter(
            (st) => st.programme === sub.programme && st.semester === sub.semester,
          ).length;

          return (
            <Card key={sub.id} className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-lg bg-sage-soft text-forest flex items-center justify-center shrink-0">
                    <BookOpen className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-secondary">{sub.code}</span>
                      <Badge tone="forest">{sub.programme} · {semesterLabel(sub.semester)}</Badge>
                      <Badge tone="neutral">{sub.credits} Credits</Badge>
                    </div>
                    <h3 className="text-base font-semibold font-heading text-ink mt-1">{sub.name}</h3>
                    <p className="text-xs text-muted mt-0.5">
                      Divisions: {sub.divisions.join(', ')} · {enrolled} demo students listed
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted">Syllabus Coverage</span>
                  <span className="font-semibold text-forest tabular-nums">{doneHrs}/{totalHrs} hrs ({pct}%)</span>
                </div>
                <ProgressBar value={pct} tone={pct >= 75 ? 'success' : 'forest'} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {sub.syllabus.map((u) => (
                  <div key={u.unitNumber} className="p-2.5 rounded-lg bg-ivory border border-border">
                    <p className="font-semibold text-ink truncate">Unit {u.unitNumber}: {u.title}</p>
                    <p className="text-[11px] text-muted mt-0.5">{u.completedHours}/{u.hours} hrs completed</p>
                  </div>
                ))}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
