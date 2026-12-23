import { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, User } from 'lucide-react';
import { Badge, Card, CardHeader, PageHeader, ProgressBar, TableWrapper, Td, Th } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentStudent, useErpStore } from '@/store/useErpStore';
import { semesterLabel } from '@/utils/format';

export function MyAcademics() {
  const student = useCurrentStudent();
  const subjects = useErpStore((s) => s.db.subjects);
  const faculty = useErpStore((s) => s.db.faculty);

  const mySubjects = subjects.filter(
    (sub) => sub.programme === student?.programme && sub.semester === student?.semester,
  );
  const [expandedId, setExpandedId] = useState<string | null>(mySubjects[0]?.id ?? null);

  if (!student) return null;

  const totalCredits = mySubjects.reduce((acc, s) => acc + s.credits, 0);
  const history = mySubjects.find((s) => s.semesterHistory?.length)?.semesterHistory ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Academics"
        title="My Academics & Syllabus"
        subtitle={`${student.programme} ${student.year} · ${semesterLabel(student.semester)} · Division ${student.division} (${totalCredits} Credits)`}
      />

      {/* Subject Cards with Expandable Syllabus */}
      <div className="space-y-3">
        {mySubjects.map((sub) => {
          const fac = faculty.find((f) => f.id === sub.facultyId);
          const totalHrs = sub.syllabus.reduce((sum, u) => sum + u.hours, 0);
          const doneHrs = sub.syllabus.reduce((sum, u) => sum + u.completedHours, 0);
          const pct = totalHrs > 0 ? Math.round((doneHrs / totalHrs) * 100) : 0;
          const expanded = expandedId === sub.id;

          return (
            <Card key={sub.id} padding="none" className="overflow-hidden">
              <button
                type="button"
                onClick={() => setExpandedId(expanded ? null : sub.id)}
                className="w-full p-5 text-left flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-ivory/60 transition-colors cursor-pointer"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="h-10 w-10 rounded-lg bg-sage-soft text-forest flex items-center justify-center shrink-0">
                    <BookOpen className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-secondary">
                        {sub.code}
                      </span>
                      <Badge tone={sub.type === 'Both' ? 'gold' : sub.type === 'Practical' ? 'info' : 'sage'}>
                        {sub.type === 'Both' ? 'Theory + Practical' : sub.type}
                      </Badge>
                      <Badge tone="neutral">{sub.credits} Credits</Badge>
                    </div>
                    <h3 className="text-base font-semibold text-ink font-heading mt-1">
                      {sub.name}
                    </h3>
                    <p className="text-xs text-muted mt-0.5 flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5" />
                      {fac?.name ?? 'Faculty TBA'} · {sub.theoryHoursPerWeek}h Theory
                      {sub.practicalHoursPerWeek > 0 ? ` + ${sub.practicalHoursPerWeek}h Practical / wk` : ' / wk'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-5 shrink-0">
                  <div className="w-36">
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-muted">Syllabus Done</span>
                      <span className="font-semibold text-forest tabular-nums">{pct}%</span>
                    </div>
                    <ProgressBar value={pct} tone={pct >= 75 ? 'success' : 'forest'} />
                  </div>
                  {expanded ? (
                    <ChevronUp className="h-4 w-4 text-muted" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-muted" />
                  )}
                </div>
              </button>

              {expanded && (
                <div className="px-5 pb-5 pt-2 border-t border-border bg-ivory/40">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">
                    Unit-wise Syllabus Progress
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {sub.syllabus.map((unit) => {
                      const upct = unit.hours > 0 ? Math.round((unit.completedHours / unit.hours) * 100) : 0;
                      return (
                        <div
                          key={unit.unitNumber}
                          className="p-3.5 rounded-lg bg-surface border border-border"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-ink">
                              Unit {unit.unitNumber}: {unit.title}
                            </p>
                            <span className="text-[11px] font-semibold text-secondary tabular-nums shrink-0">
                              {unit.completedHours}/{unit.hours} hrs
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {unit.topics.map((t) => (
                              <span
                                key={t}
                                className="px-2 py-0.5 rounded bg-sage-soft text-forest text-[11px]"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                          <ProgressBar
                            value={upct}
                            tone={upct === 100 ? 'success' : 'forest'}
                            className="mt-3 h-1.5"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Semester History */}
      {history.length > 0 && (
        <Card>
          <CardHeader
            title="Academic Progression History"
            subtitle="Summary of completed departmental semesters (official exam results are managed outside this pilot)."
          />
          <TableWrapper>
            <thead>
              <tr>
                <Th>Semester</Th>
                <Th>Session</Th>
                <Th>Credits Earned</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {history.map((row) => (
                <tr key={row.semester}>
                  <Td className="font-semibold">{semesterLabel(row.semester)}</Td>
                  <Td>{row.label}</Td>
                  <Td className="tabular-nums">{row.credits}</Td>
                  <Td>
                    <StatusBadge status={row.status} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrapper>
        </Card>
      )}
    </div>
  );
}
