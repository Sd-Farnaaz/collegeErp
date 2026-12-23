import { useState } from 'react';
import { ExternalLink, MessageSquare } from 'lucide-react';
import { Badge, Button, Card, Modal, PageHeader, ProgressBar, Textarea } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentFaculty, useErpStore } from '@/store/useErpStore';
import { formatDateTime } from '@/utils/format';
import type { ProjectRecord } from '@/types/erp';

export function StaffProjects() {
  const fac = useCurrentFaculty();
  const projects = useErpStore((s) => s.db.projects);
  const students = useErpStore((s) => s.db.students);
  const addFeedback = useErpStore((s) => s.addProjectFeedback);
  const pushToast = useErpStore((s) => s.pushToast);

  const [selected, setSelected] = useState<ProjectRecord | null>(null);
  const [comment, setComment] = useState('');

  if (!fac) return null;

  const myProjects = projects.filter((p) => p.guideFacultyId === fac.id || !p.guideFacultyId);

  const handleFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !comment.trim()) return;
    addFeedback(selected.id, fac.id, fac.name, comment.trim());
    setSelected(null);
    setComment('');
    pushToast({ title: 'Feedback posted to student team', variant: 'success' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Practical & Career"
        title="Final-Year Project Guidance"
        subtitle="Review assigned project groups, track milestones, and post structured guide feedback."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {myProjects.map((proj) => (
          <Card key={proj.id} className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge tone="forest">{proj.programme} · Sem {proj.semester}</Badge>
                  <Badge tone="sage">{proj.domain}</Badge>
                </div>
                <h3 className="text-base font-semibold font-heading text-ink">{proj.title}</h3>
              </div>
              <StatusBadge status={proj.status} />
            </div>

            <p className="text-xs text-muted leading-relaxed">{proj.abstract}</p>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted">Reported Progress</span>
                <span className="font-semibold text-forest tabular-nums">{proj.progressPercent}%</span>
              </div>
              <ProgressBar value={proj.progressPercent} tone="forest" />
            </div>

            <div className="text-xs text-muted">
              <strong className="text-ink">Team:</strong>{' '}
              {proj.teamMemberIds.map((id) => students.find((s) => s.id === id)?.name ?? id).join(', ')}
            </div>

            {proj.feedback[0] && (
              <div className="p-3 rounded-lg bg-ivory border border-border text-xs">
                <p className="font-semibold text-forest">{proj.feedback[0].authorName}</p>
                <p className="text-ink mt-0.5">{proj.feedback[0].comment}</p>
                <p className="text-[10.5px] text-slate-400 mt-1">{formatDateTime(proj.feedback[0].createdAt)}</p>
              </div>
            )}

            <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
              <a href={proj.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:underline">
                Repository <ExternalLink className="h-3 w-3" />
              </a>
              <Button size="sm" leftIcon={<MessageSquare className="h-3.5 w-3.5" />} onClick={() => setSelected(proj)}>
                Post Feedback
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Feedback — ${selected?.title ?? ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
            <Button type="submit" form="pf-form">Post Feedback</Button>
          </>
        }
      >
        <form id="pf-form" onSubmit={handleFeedback} className="space-y-3">
          <Textarea
            label="Guide Comments"
            required
            rows={4}
            placeholder="Share architecture feedback, milestone reminders, or review notes…"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </form>
      </Modal>
    </div>
  );
}
