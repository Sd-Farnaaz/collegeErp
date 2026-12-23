import { useState } from 'react';
import { ExternalLink, FileText, GitBranch, MessageSquare, Plus, Users } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  FileUploadDemo,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Textarea,
  type SelectedDemoFile,
} from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentStudent, useErpStore } from '@/store/useErpStore';
import { formatDate, formatDateTime, isValidUrl } from '@/utils/format';

export function FinalYearProject() {
  const student = useCurrentStudent();
  const projects = useErpStore((s) => s.db.projects);
  const students = useErpStore((s) => s.db.students);
  const faculty = useErpStore((s) => s.db.faculty);
  const registerOrUpdateProject = useErpStore((s) => s.registerOrUpdateProject);
  const updateProjectProgress = useErpStore((s) => s.updateProjectProgress);
  const addProjectDocument = useErpStore((s) => s.addProjectDocument);
  const pushToast = useErpStore((s) => s.pushToast);

  const project = projects.find((p) => p.teamMemberIds.includes(student?.id ?? ''));

  const [editOpen, setEditOpen] = useState(false);
  const [title, setTitle] = useState(project?.title ?? '');
  const [abstract, setAbstract] = useState(project?.abstract ?? '');
  const [domain, setDomain] = useState(project?.domain ?? 'Web Engineering');
  const [techInput, setTechInput] = useState(project?.techStack.join(', ') ?? 'React, TypeScript, ASP.NET Core');
  const [githubUrl, setGithubUrl] = useState(project?.githubUrl ?? 'https://github.com/demo-maca/new-project');

  const [docOpen, setDocOpen] = useState(false);
  const [docLabel, setDocLabel] = useState('Progress Presentation');
  const [docFile, setDocFile] = useState<SelectedDemoFile | null>(null);

  if (!student) return null;

  const guide = project?.guideFacultyId ? faculty.find((f) => f.id === project.guideFacultyId) : null;

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !abstract.trim()) return;
    if (githubUrl && !isValidUrl(githubUrl)) {
      pushToast({ title: 'Enter a valid GitHub URL', variant: 'error' });
      return;
    }
    registerOrUpdateProject({
      id: project?.id,
      title: title.trim(),
      abstract: abstract.trim(),
      domain: domain.trim(),
      programme: student.programme,
      semester: student.semester,
      techStack: techInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      teamMemberIds: project?.teamMemberIds ?? [student.id],
      leaderId: project?.leaderId ?? student.id,
      guideFacultyId: project?.guideFacultyId,
      githubUrl: githubUrl.trim(),
      progressPercent: project?.progressPercent ?? 10,
      milestones: project?.milestones ?? [
        { id: 'ms_init', title: 'Synopsis & Problem Statement', dueDate: '2027-01-10', status: 'Pending' },
      ],
    });
    setEditOpen(false);
    pushToast({
      title: project ? 'Project details updated' : 'Project registered for HOD approval',
      variant: 'success',
    });
  };

  const handleUploadDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !docFile) return;
    addProjectDocument(project.id, docLabel, docFile.name, docFile.size);
    setDocOpen(false);
    setDocFile(null);
    pushToast({ title: 'Document attached (simulated upload)', variant: 'success' });
  };

  const openEditor = () => {
    setTitle(project?.title ?? '');
    setAbstract(project?.abstract ?? '');
    setDomain(project?.domain ?? 'Web Engineering');
    setTechInput(project?.techStack.join(', ') ?? '');
    setGithubUrl(project?.githubUrl ?? '');
    setEditOpen(true);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Practical & Career"
        title="Final-Year Project"
        subtitle="Manage team registration, milestones, repository link, document submissions, and guide feedback."
        actions={
          <div className="flex gap-2">
            {project && (
              <Button variant="outline" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setDocOpen(true)}>
                Upload Document
              </Button>
            )}
            <Button onClick={openEditor}>{project ? 'Edit Project' : 'Register Project'}</Button>
          </div>
        }
      />

      {!project ? (
        <Card className="text-center py-10">
          <h3 className="text-base font-semibold text-ink font-heading">No Project Registered Yet</h3>
          <p className="text-xs text-muted mt-1 max-w-md mx-auto">
            Register your synopsis, domain, technology stack, and repository link. It will appear immediately in the HOD Project Approval Queue.
          </p>
          <Button className="mt-4" onClick={openEditor}>
            Register Project Now
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="forest">{project.programme} · Sem {project.semester}</Badge>
                  <Badge tone="sage">{project.domain}</Badge>
                </div>
                <StatusBadge status={project.status} />
              </div>
              <h2 className="text-xl font-bold font-heading text-ink">{project.title}</h2>
              <p className="text-sm text-muted mt-2 leading-relaxed">{project.abstract}</p>

              <div className="flex flex-wrap gap-1.5 mt-4">
                {project.techStack.map((tech) => (
                  <Badge key={tech} tone="neutral">
                    {tech}
                  </Badge>
                ))}
              </div>

              <div className="mt-5 pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs">
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-secondary hover:underline"
                >
                  <GitBranch className="h-3.5 w-3.5" /> {project.githubUrl}
                  <ExternalLink className="h-3 w-3" />
                </a>
                <span className="text-muted">Submitted {formatDate(project.submittedAt)}</span>
              </div>

              {project.hodRemarks && (
                <div className="mt-4 p-3 rounded-lg bg-sage-soft/60 border border-sage text-xs text-forest">
                  <strong>HOD Remarks:</strong> {project.hodRemarks}
                </div>
              )}
            </Card>

            {/* Milestones & Progress */}
            <Card>
              <CardHeader
                title="Milestones & Progress"
                subtitle="Adjust completion percentage to share updates with your project guide."
                action={
                  <span className="text-sm font-bold text-forest tabular-nums">
                    {project.progressPercent}%
                  </span>
                }
              />
              <ProgressBar value={project.progressPercent} tone="forest" className="mb-3" />
              <div className="flex items-center gap-3 mb-5">
                <label htmlFor="proj-progress" className="text-xs text-muted shrink-0">
                  Update Progress:
                </label>
                <input
                  id="proj-progress"
                  type="range"
                  min={0}
                  max={100}
                  step={2}
                  value={project.progressPercent}
                  onChange={(e) => updateProjectProgress(project.id, Number(e.target.value))}
                  className="flex-1 accent-forest"
                />
              </div>

              <div className="space-y-2.5">
                {project.milestones.map((ms) => (
                  <div
                    key={ms.id}
                    className="p-3 rounded-lg border border-border bg-ivory/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-semibold text-ink">{ms.title}</p>
                      <p className="text-[11px] text-muted">
                        Due {formatDate(ms.dueDate)}
                        {ms.notes ? ` · ${ms.notes}` : ''}
                      </p>
                    </div>
                    <select
                      aria-label={`Milestone status for ${ms.title}`}
                      value={ms.status}
                      onChange={(e) =>
                        updateProjectProgress(
                          project.id,
                          project.progressPercent,
                          ms.id,
                          e.target.value as 'Pending' | 'In Progress' | 'Completed',
                        )
                      }
                      className="h-8 rounded-md border border-border-strong bg-surface px-2 text-xs"
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="space-y-5">
            {/* Guide & Team */}
            <Card>
              <CardHeader title="Guide & Team" action={<Users className="h-4 w-4 text-secondary" />} />
              <div className="p-3 rounded-lg bg-sage-soft/50 border border-sage mb-3 text-xs">
                <p className="text-muted">Assigned Faculty Guide</p>
                <p className="font-semibold text-forest mt-0.5">
                  {guide ? guide.name : 'Pending HOD allocation'}
                </p>
                {guide && <p className="text-[11px] text-muted">{guide.designation}</p>}
              </div>
              <ul className="space-y-2 text-xs">
                {project.teamMemberIds.map((sid) => {
                  const st = students.find((s) => s.id === sid);
                  return (
                    <li key={sid} className="flex items-center justify-between p-2 rounded-md border border-border">
                      <div>
                        <p className="font-medium text-ink">{st?.name ?? sid}</p>
                        <p className="text-[10.5px] font-mono text-muted">{st?.rollNo}</p>
                      </div>
                      {sid === project.leaderId && <Badge tone="gold">Lead</Badge>}
                    </li>
                  );
                })}
              </ul>
            </Card>

            {/* Documents */}
            <Card>
              <CardHeader title="Submitted Documents" action={<FileText className="h-4 w-4 text-secondary" />} />
              <ul className="space-y-2 text-xs">
                {project.documents.map((doc) => (
                  <li key={doc.id} className="p-2.5 rounded-lg bg-ivory border border-border">
                    <p className="font-semibold text-ink">{doc.label}</p>
                    <p className="text-[11px] text-muted truncate mt-0.5">
                      {doc.fileName} · {doc.fileSize}
                    </p>
                    <p className="text-[10.5px] text-slate-400">{formatDate(doc.uploadedAt)}</p>
                  </li>
                ))}
              </ul>
            </Card>

            {/* Faculty Feedback */}
            <Card>
              <CardHeader title="Faculty Feedback" action={<MessageSquare className="h-4 w-4 text-secondary" />} />
              {project.feedback.length === 0 ? (
                <p className="text-xs text-muted">No feedback posted yet.</p>
              ) : (
                <div className="space-y-3">
                  {project.feedback.map((fb) => (
                    <div key={fb.id} className="p-3 rounded-lg border border-border bg-ivory/60 text-xs">
                      <p className="font-semibold text-forest">{fb.authorName}</p>
                      <p className="text-ink mt-1 leading-relaxed">{fb.comment}</p>
                      <p className="text-[10.5px] text-slate-400 mt-1">{formatDateTime(fb.createdAt)}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={project ? 'Edit Project Details' : 'Register Final-Year Project'}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="fyp-form">
              Save Project
            </Button>
          </>
        }
      >
        <form id="fyp-form" onSubmit={handleSaveProject} className="space-y-4">
          <Input id="fyp-title" label="Project Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <Textarea id="fyp-abs" label="Abstract" required rows={4} value={abstract} onChange={(e) => setAbstract(e.target.value)} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input id="fyp-dom" label="Domain" required value={domain} onChange={(e) => setDomain(e.target.value)} />
            <Input id="fyp-git" label="GitHub Repository URL" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} />
          </div>
          <Input
            id="fyp-tech"
            label="Technology Stack (comma separated)"
            value={techInput}
            onChange={(e) => setTechInput(e.target.value)}
          />
        </form>
      </Modal>

      <Modal
        open={docOpen}
        onClose={() => setDocOpen(false)}
        title="Submit Project Document"
        footer={
          <>
            <Button variant="outline" onClick={() => setDocOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="fyp-doc-form" disabled={!docFile}>
              Attach Document
            </Button>
          </>
        }
      >
        <form id="fyp-doc-form" onSubmit={handleUploadDoc} className="space-y-4">
          <Input id="doc-lbl" label="Document Label" required value={docLabel} onChange={(e) => setDocLabel(e.target.value)} />
          <FileUploadDemo label="Select PDF / PPTX / DOCX" value={docFile} onChange={setDocFile} />
        </form>
      </Modal>
    </div>
  );
}
