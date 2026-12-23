import { useState } from 'react';
import { Plus, Trash2, FileText } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  FileUploadDemo,
  Input,
  Modal,
  PageHeader,
  Select,
  Textarea,
  type SelectedDemoFile,
} from '@/components/ui';
import { useCurrentFaculty, useErpStore } from '@/store/useErpStore';
import { formatDate } from '@/utils/format';
import type { MaterialCategory } from '@/types/erp';

export function StaffMaterials() {
  const fac = useCurrentFaculty();
  const materials = useErpStore((s) => s.db.materials);
  const subjects = useErpStore((s) => s.db.subjects);
  const addMaterial = useErpStore((s) => s.addMaterial);
  const deleteMaterial = useErpStore((s) => s.deleteMaterial);
  const pushToast = useErpStore((s) => s.pushToast);

  const mySubjects = subjects.filter((s) => s.facultyId === fac?.id || s.labFacultyId === fac?.id);

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(mySubjects[0]?.id ?? 'sub_bca_501');
  const [unitNumber, setUnitNumber] = useState(1);
  const [category, setCategory] = useState<MaterialCategory>('Lecture Notes');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<SelectedDemoFile | null>(null);

  if (!fac) return null;

  const myMaterials = materials.filter((m) => m.uploadedBy === fac.id);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const sub = subjects.find((s) => s.id === subjectId);
    if (!title.trim() || !sub) return;
    addMaterial({
      subjectId,
      unitNumber,
      title: title.trim(),
      category,
      fileName: file?.name ?? `${sub.code}_Unit${unitNumber}_Notes.pdf`,
      fileType: 'PDF',
      fileSize: file?.size ?? '1.2 MB',
      uploadedBy: fac.id,
      description: description.trim() || 'Uploaded by course faculty for student reference.',
      programme: sub.programme,
      semester: sub.semester,
      previewSummary: description.trim() || `${title.trim()} — Course material for ${sub.code}.`,
    });
    setOpen(false);
    setTitle('');
    setDescription('');
    setFile(null);
    pushToast({ title: 'Study material published', variant: 'success' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Digital Learning"
        title="Study Material Management"
        subtitle="Upload notes, practical manuals, and syllabi directly to the student repository."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            Upload Material
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {myMaterials.map((m) => {
          const sub = subjects.find((s) => s.id === m.subjectId);
          return (
            <Card key={m.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="h-8.5 w-8.5 rounded-lg bg-sage-soft text-forest flex items-center justify-center">
                    <FileText className="h-4 w-4" />
                  </div>
                  <Badge tone="sage">{m.category}</Badge>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    deleteMaterial(m.id);
                    pushToast({ title: 'Material removed', variant: 'info' });
                  }}
                  aria-label="Delete material"
                  className="p-1.5 rounded-md text-muted hover:text-danger hover:bg-danger-soft cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-ink font-heading">{m.title}</h3>
                <p className="text-xs text-muted mt-1 line-clamp-2">{m.description}</p>
              </div>
              <p className="text-[11px] text-muted pt-2 border-t border-border">
                <strong className="text-ink">{sub?.code}</strong> · Unit {m.unitNumber} · {m.fileSize} · {formatDate(m.uploadedAt)} · {m.downloads} downloads
              </p>
            </Card>
          );
        })}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Upload Study Material"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="mat-form">
              Publish Material
            </Button>
          </>
        }
      >
        <form id="mat-form" onSubmit={handleAdd} className="space-y-4">
          <Input label="Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select label="Subject" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              {mySubjects.map((s) => (
                <option key={s.id} value={s.id}>{s.code}</option>
              ))}
            </Select>
            <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value as MaterialCategory)}>
              <option>Lecture Notes</option>
              <option>Syllabus</option>
              <option>Practical Manual</option>
              <option>Previous Year Paper</option>
              <option>Presentation</option>
            </Select>
            <Input label="Unit #" type="number" min={1} max={6} value={unitNumber} onChange={(e) => setUnitNumber(Number(e.target.value))} />
          </div>
          <Textarea label="Description / Summary" value={description} onChange={(e) => setDescription(e.target.value)} />
          <FileUploadDemo label="Select Document File" value={file} onChange={setFile} />
        </form>
      </Modal>
    </div>
  );
}
