import { Badge, Button, Card, CardHeader, PageHeader, TableWrapper, Td, Th } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useErpStore } from '@/store/useErpStore';
import { semesterLabel } from '@/utils/format';

export function HodStructure() {
  const structures = useErpStore((s) => s.db.academicStructures);
  const faculty = useErpStore((s) => s.db.faculty);
  const toggleActive = useErpStore((s) => s.toggleAcademicStructureActive);
  const pushToast = useErpStore((s) => s.pushToast);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Academics"
        title="Academic Structure Management"
        subtitle="Manage active BCA and BCS cohorts, divisions, practical batches, and intake capacity. Designed to scale for additional departments."
      />
      <Card>
        <CardHeader
          title="Pilot Cohort Matrix (BCA & BCS)"
          subtitle="Toggle cohort activation status or inspect class coordinators."
        />
        <TableWrapper>
          <thead>
            <tr>
              <Th>Programme</Th>
              <Th>Year / Semester</Th>
              <Th>Divisions</Th>
              <Th>Practical Batches</Th>
              <Th>Enrollment</Th>
              <Th>Coordinator</Th>
              <Th>Status</Th>
              <Th>Action</Th>
            </tr>
          </thead>
          <tbody>
            {structures.map((item) => {
              const coord = faculty.find((f) => f.id === item.classCoordinatorId);
              return (
                <tr key={item.id}>
                  <Td><Badge tone={item.programme === 'BCA' ? 'forest' : 'gold'}>{item.programme}</Badge></Td>
                  <Td className="font-semibold">{item.year} · {semesterLabel(item.semester)}</Td>
                  <Td>{item.divisions.join(', ')}</Td>
                  <Td>{item.batches.join(', ')}</Td>
                  <Td className="tabular-nums">{item.enrolledCount} / {item.intakeCapacity}</Td>
                  <Td className="text-xs">{coord?.name ?? 'TBA'}</Td>
                  <Td><StatusBadge status={item.active ? 'Active' : 'Closed'} /></Td>
                  <Td>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        toggleActive(item.id);
                        pushToast({ title: 'Cohort status updated', variant: 'info' });
                      }}
                    >
                      {item.active ? 'Pause' : 'Activate'}
                    </Button>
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
