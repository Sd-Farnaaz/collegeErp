import { useState } from 'react';
import { Badge, Button, Card, Modal, PageHeader, Select, TableWrapper, Tabs, Td, Th, Textarea } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentFaculty, useErpStore } from '@/store/useErpStore';
import { formatDate, formatDateTime } from '@/utils/format';
import type { ApplicationRecord, StaffLeaveRecord } from '@/types/erp';

export function HodApprovals() {
  const hod = useCurrentFaculty();
  const applications = useErpStore((s) => s.db.applications);
  const leaves = useErpStore((s) => s.db.staffLeaves);
  const students = useErpStore((s) => s.db.students);
  const faculty = useErpStore((s) => s.db.faculty);
  const reviewApplication = useErpStore((s) => s.reviewApplication);
  const reviewStaffLeave = useErpStore((s) => s.reviewStaffLeave);
  const pushToast = useErpStore((s) => s.pushToast);

  const [tab, setTab] = useState<'students' | 'staff'>('students');
  const [appTarget, setAppTarget] = useState<ApplicationRecord | null>(null);
  const [appStatus, setAppStatus] = useState<ApplicationRecord['status']>('Approved');
  const [appRemarks, setAppRemarks] = useState('');

  const [leaveTarget, setLeaveTarget] = useState<StaffLeaveRecord | null>(null);
  const [leaveStatus, setLeaveStatus] = useState<'Approved' | 'Rejected'>('Approved');
  const [leaveRemarks, setLeaveRemarks] = useState('');

  const handleAppSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!appTarget) return;
    reviewApplication(appTarget.id, appStatus, hod?.id ?? 'f2', appRemarks.trim() || `${appStatus} by HOD.`);
    setAppTarget(null);
    pushToast({ title: `Student application ${appStatus}`, variant: appStatus === 'Approved' ? 'success' : 'info' });
  };

  const handleLeaveSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveTarget) return;
    reviewStaffLeave(leaveTarget.id, leaveStatus, leaveRemarks.trim() || `${leaveStatus} by HOD.`);
    setLeaveTarget(null);
    pushToast({ title: `Faculty leave ${leaveStatus}`, variant: leaveStatus === 'Approved' ? 'success' : 'info' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Department Services"
        title="HOD Approval Queue"
        subtitle="Central review desk for student digital applications and faculty leave/proxy coverage requests."
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'students', label: 'Student Applications', count: applications.filter((a) => a.status === 'Pending' || a.status === 'Under Review').length },
          { value: 'staff', label: 'Staff Leave & Proxy', count: leaves.filter((l) => l.status === 'Pending').length },
        ]}
      />

      {tab === 'students' ? (
        <Card padding="none">
          <TableWrapper className="border-0">
            <thead>
              <tr>
                <Th>Ref ID</Th>
                <Th>Student</Th>
                <Th>Type</Th>
                <Th>Request</Th>
                <Th>Status</Th>
                <Th>Action</Th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app) => {
                const stu = students.find((s) => s.id === app.studentId);
                return (
                  <tr key={app.id}>
                    <Td className="font-mono text-xs font-semibold text-forest">{app.referenceId}</Td>
                    <Td className="text-xs">
                      <p className="font-semibold text-ink">{stu?.name}</p>
                      <p className="text-muted font-mono">{stu?.rollNo}</p>
                    </Td>
                    <Td><Badge tone="sage">{app.type}</Badge></Td>
                    <Td className="text-xs max-w-sm">
                      <p className="font-semibold text-ink">{app.subject}</p>
                      <p className="text-muted mt-0.5 line-clamp-2">{app.reason}</p>
                      <p className="text-[10.5px] text-slate-400 mt-0.5">{formatDateTime(app.submittedAt)}</p>
                    </Td>
                    <Td><StatusBadge status={app.status} /></Td>
                    <Td>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setAppTarget(app);
                          setAppStatus(app.status === 'Pending' ? 'Approved' : app.status);
                          setAppRemarks(app.reviewerRemarks ?? '');
                        }}
                      >
                        Review
                      </Button>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrapper>
        </Card>
      ) : (
        <Card padding="none">
          <TableWrapper className="border-0">
            <thead>
              <tr>
                <Th>Ref ID</Th>
                <Th>Faculty</Th>
                <Th>Type &amp; Dates</Th>
                <Th>Proxy Arrangement</Th>
                <Th>Status</Th>
                <Th>Action</Th>
              </tr>
            </thead>
            <tbody>
              {leaves.map((l) => {
                const fac = faculty.find((f) => f.id === l.facultyId);
                const proxy = faculty.find((f) => f.id === l.proxyFacultyId);
                return (
                  <tr key={l.id}>
                    <Td className="font-mono text-xs font-semibold text-forest">{l.referenceId}</Td>
                    <Td className="font-semibold text-ink text-xs">{fac?.name}</Td>
                    <Td className="text-xs">
                      <Badge tone="gold">{l.leaveType}</Badge>
                      <p className="text-muted mt-1">{formatDate(l.fromDate)}</p>
                    </Td>
                    <Td className="text-xs max-w-sm">
                      <p className="font-semibold text-ink">Proxy: {proxy?.name}</p>
                      <p className="text-muted mt-0.5">{l.proxySlotsNote}</p>
                    </Td>
                    <Td><StatusBadge status={l.status} /></Td>
                    <Td>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setLeaveTarget(l);
                          setLeaveStatus(l.status === 'Rejected' ? 'Rejected' : 'Approved');
                          setLeaveRemarks(l.hodRemarks ?? '');
                        }}
                      >
                        Decide
                      </Button>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrapper>
        </Card>
      )}

      <Modal
        open={Boolean(appTarget)}
        onClose={() => setAppTarget(null)}
        title={`Review ${appTarget?.referenceId ?? ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setAppTarget(null)}>Cancel</Button>
            <Button type="submit" form="hod-app-form">Save Decision</Button>
          </>
        }
      >
        <form id="hod-app-form" onSubmit={handleAppSave} className="space-y-4">
          <Select label="Decision" value={appStatus} onChange={(e) => setAppStatus(e.target.value as ApplicationRecord['status'])}>
            <option value="Approved">Approved</option>
            <option value="Under Review">Under Review</option>
            <option value="Rejected">Rejected</option>
          </Select>
          <Textarea label="HOD Remarks" required value={appRemarks} onChange={(e) => setAppRemarks(e.target.value)} />
        </form>
      </Modal>

      <Modal
        open={Boolean(leaveTarget)}
        onClose={() => setLeaveTarget(null)}
        title={`Leave Decision — ${leaveTarget?.referenceId ?? ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setLeaveTarget(null)}>Cancel</Button>
            <Button type="submit" form="hod-lv-form">Save Decision</Button>
          </>
        }
      >
        <form id="hod-lv-form" onSubmit={handleLeaveSave} className="space-y-4">
          <Select label="Decision" value={leaveStatus} onChange={(e) => setLeaveStatus(e.target.value as 'Approved' | 'Rejected')}>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </Select>
          <Textarea label="HOD Remarks" value={leaveRemarks} onChange={(e) => setLeaveRemarks(e.target.value)} />
        </form>
      </Modal>
    </div>
  );
}
