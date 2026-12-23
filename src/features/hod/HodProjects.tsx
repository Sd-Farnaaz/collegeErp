import { useState } from 'react';
import { ExternalLink, UserCheck } from 'lucide-react';
import { Badge, Button, Card, Modal, PageHeader, ProgressBar, Select, Textarea } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useErpStore } from '@/store/useErpStore';
import type { ProjectRecord } from '@/types/erp';

export function HodProjects() {
  const projects = useErpStore((s) => s.db.projects);
  const students = useErpStore((s) => s.db.students);
  const faculty = useErpStore((s) => s.db.faculty);
  const approveProject = useErpStore((s) => s.approveProjectAndAssignGuide);
  const pushToast = useErpStore((s) => s.pushToast);

  const [editing, setEditing] = useState<ProjectRecord | null>(null);
  const [status, setStatus] = useState<ProjectRecord['status']>('Approved');
  const [guideId, setGuideId] = useState('f1');
  const [remarks, setRemarks] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    approveProject(editing.id, status, guideId || undefined, remarks.trim());
    setEditing(null);
    pushToast({
      title: `Project ${status}`,
      description: 'Guide allocation and status synced to Student & Staff portals.',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Practical & Career"
        title="Final-Year Project Approvals & Guides"
        subtitle="Approve submitted synopses and allocate faculty guides."
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {projects.map((proj) => {
          const guide = proj.guideFacultyId ? faculty.find((f) => f.id === proj.guideFacultyId) : null;
          return (
            <Card key={proj.id} className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <Badge tone="forest">{proj.programme} · Sem {proj.semester}</Badge>
                    <Badge tone="sage">{proj.domain}</Badge>
                  </div>
                  <h3 className="text-base font-semibold font-heading text-ink">{proj.title}</h3>
                </div>
                <StatusBadge status={proj.status} />
              </div>
              <p className="text-xs text-muted leading-relaxed">{proj.abstract}</p>
              <div className="text-xs space-y-1">
                <p>
                  <strong className="text-ink">Team:</strong>{' '}
                  {proj.teamMemberIds.map((id) => students.find((s) => s.id === id)?.name ?? id).join(', ')}
                </p>
                <p>
                  <strong className="text-ink">Guide:</strong>{' '}
                  <span className={guide ? 'text-forest font-medium' : 'text-warning font-medium'}>
                    {guide ? guide.name : 'Not yet allocated'}
                  </span>
                </p>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted">Progress</span>
                  <span className="font-semibold text-forest tabular-nums">{proj.progressPercent}%</span>
                </div>
                <ProgressBar value={proj.progressPercent} tone="forest" />
              </div>
              <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
                <a href={proj.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:underline">
                  GitHub <ExternalLink className="h-3 w-3" />
                </a>
                <Button
                  size="sm"
                  leftIcon={<UserCheck className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setEditing(proj);
                    setStatus(proj.status === 'Pending Approval' ? 'Approved' : proj.status);
                    setGuideId(proj.guideFacultyId ?? 'f1');
                    setRemarks(proj.hodRemarks ?? '');
                  }}
                >
                  Approve / Assign Guide
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Approve & Assign Guide`}
        subtitle={editing?.title}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" form="hod-prj-form">Save Decision</Button>
          </>
        }
      >
        <form id="hod-prj-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select label="Approval Status" value={status} onChange={(e) => setStatus(e.target.value as ProjectRecord['status'])}>
              <option value="Approved">Approved</option>
              <option value="Revision Requested">Revision Requested</option>
              <option value="Pending Approval">Pending Approval</option>
            </Select>
            <Select label="Allocate Faculty Guide" value={guideId} onChange={(e) => setGuideId(e.target.value)}>
              {faculty.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </Select>
          </div>
          <Textarea label="HOD Remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
        </form>
      </Modal>
    </div>
  );
}
