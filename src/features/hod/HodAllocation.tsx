import { Badge, Card, PageHeader, Select, TableWrapper, Td, Th } from '@/components/ui';
import { useErpStore } from '@/store/useErpStore';
import { semesterLabel } from '@/utils/format';

export function HodAllocation() {
  const subjects = useErpStore((s) => s.db.subjects);
  const faculty = useErpStore((s) => s.db.faculty);
  const updateSubjectFaculty = useErpStore((s) => s.updateSubjectFaculty);
  const pushToast = useErpStore((s) => s.pushToast);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Academics"
        title="Subject Allocation"
        subtitle="Assign theory and practical faculty across BCA & BCS subjects. Workload charts update automatically."
      />
      <Card padding="none">
        <TableWrapper className="border-0">
          <thead>
            <tr>
              <Th>Code</Th>
              <Th>Subject</Th>
              <Th>Cohort</Th>
              <Th>Hours / wk</Th>
              <Th>Theory Faculty</Th>
              <Th>Lab Faculty</Th>
            </tr>
          </thead>
          <tbody>
            {subjects.map((sub) => (
              <tr key={sub.id}>
                <Td className="font-mono text-xs font-semibold text-forest">{sub.code}</Td>
                <Td className="font-medium text-ink">{sub.name}</Td>
                <Td>
                  <Badge tone="sage">{sub.programme} · {semesterLabel(sub.semester)}</Badge>
                </Td>
                <Td className="text-xs tabular-nums">
                  {sub.theoryHoursPerWeek}h T{sub.practicalHoursPerWeek > 0 ? ` + ${sub.practicalHoursPerWeek}h P` : ''}
                </Td>
                <Td>
                  <Select
                    aria-label={`Theory faculty for ${sub.code}`}
                    value={sub.facultyId}
                    onChange={(e) => {
                      updateSubjectFaculty(sub.id, e.target.value);
                      pushToast({ title: 'Faculty allocation updated', description: sub.code, variant: 'success' });
                    }}
                    className="w-52 h-8.5 text-xs"
                  >
                    {faculty.map((f) => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </Select>
                </Td>
                <Td>
                  {sub.practicalHoursPerWeek > 0 ? (
                    <Select
                      aria-label={`Lab faculty for ${sub.code}`}
                      value={sub.labFacultyId ?? sub.facultyId}
                      onChange={(e) => {
                        updateSubjectFaculty(sub.id, sub.facultyId, e.target.value);
                        pushToast({ title: 'Lab faculty updated', description: sub.code, variant: 'success' });
                      }}
                      className="w-52 h-8.5 text-xs"
                    >
                      {faculty.map((f) => (
                        <option key={f.id} value={f.id}>{f.name}</option>
                      ))}
                    </Select>
                  ) : (
                    <span className="text-xs text-muted">Theory only</span>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      </Card>
    </div>
  );
}
