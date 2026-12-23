import { useState } from 'react';
import { Download, Eye, FileText, Folder, Search } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Select } from '@/components/ui';
import { useCurrentStudent, useErpStore } from '@/store/useErpStore';
import { triggerSimulatedDownload } from '@/services/mockApi';
import { formatDate } from '@/utils/format';
import type { MaterialCategory, StudyMaterial } from '@/types/erp';

const CATEGORIES: Array<'All' | MaterialCategory> = [
  'All',
  'Lecture Notes',
  'Syllabus',
  'Practical Manual',
  'Previous Year Paper',
  'Presentation',
];

export function StudyMaterials() {
  const student = useCurrentStudent();
  const materials = useErpStore((s) => s.db.materials);
  const subjects = useErpStore((s) => s.db.subjects);
  const faculty = useErpStore((s) => s.db.faculty);
  const incrementDownload = useErpStore((s) => s.incrementMaterialDownload);
  const pushToast = useErpStore((s) => s.pushToast);

  const [subjectId, setSubjectId] = useState<string>('all');
  const [category, setCategory] = useState<'All' | MaterialCategory>('All');
  const [query, setQuery] = useState('');
  const [previewItem, setPreviewItem] = useState<StudyMaterial | null>(null);

  if (!student) return null;

  const mySubjects = subjects.filter(
    (s) => s.programme === student.programme && s.semester === student.semester,
  );

  const filtered = materials.filter((m) => {
    if (m.programme !== student.programme || m.semester !== student.semester) return false;
    if (subjectId !== 'all' && m.subjectId !== subjectId) return false;
    if (category !== 'All' && m.category !== category) return false;
    const q = query.trim().toLowerCase();
    if (q && !`${m.title} ${m.description} ${m.fileName}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const handleDownload = (m: StudyMaterial) => {
    incrementDownload(m.id);
    const content = [
      'MACA ERP — Simulated Document Download',
      `Title: ${m.title}`,
      `Category: ${m.category}`,
      `File: ${m.fileName}`,
      `Uploaded: ${m.uploadedAt}`,
      '',
      'Summary:',
      m.previewSummary,
      '',
      'Note: In production, this serves the actual PDF/PPTX/DOCX from college cloud storage via ASP.NET Core.',
    ].join('\n');
    triggerSimulatedDownload(`${m.fileName}.txt`, content);
    pushToast({ title: 'Sample document downloaded', description: m.fileName, variant: 'success' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Digital Learning"
        title="Study Materials"
        subtitle="Subject-wise folders, unit notes, practical manuals, syllabi, and previous-year question papers."
      />

      {/* Subject Folder Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() => setSubjectId('all')}
          className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
            subjectId === 'all'
              ? 'bg-forest text-white border-forest'
              : 'bg-surface border-border hover:border-secondary/50'
          }`}
        >
          <Folder className={`h-4.5 w-4.5 mb-2 ${subjectId === 'all' ? 'text-gold' : 'text-secondary'}`} />
          <p className="text-xs font-semibold truncate">All Subjects</p>
          <p className={`text-[11px] mt-0.5 ${subjectId === 'all' ? 'text-white/75' : 'text-muted'}`}>
            {materials.filter((m) => m.programme === student.programme && m.semester === student.semester).length} files
          </p>
        </button>
        {mySubjects.map((sub) => {
          const count = materials.filter((m) => m.subjectId === sub.id).length;
          const active = subjectId === sub.id;
          return (
            <button
              key={sub.id}
              type="button"
              onClick={() => setSubjectId(sub.id)}
              className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                active
                  ? 'bg-forest text-white border-forest'
                  : 'bg-surface border-border hover:border-secondary/50'
              }`}
            >
              <Folder className={`h-4.5 w-4.5 mb-2 ${active ? 'text-gold' : 'text-secondary'}`} />
              <p className="text-xs font-semibold truncate">{sub.shortName}</p>
              <p className={`text-[11px] mt-0.5 ${active ? 'text-white/75' : 'text-muted'}`}>
                {sub.code} · {count} files
              </p>
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <Card padding="sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              placeholder="Search notes, manuals, or filenames…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value as 'All' | MaterialCategory)}
            className="sm:w-52"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {/* Materials Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No materials found"
          description="Try selecting another subject folder or clearing your filters."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((m) => {
            const sub = subjects.find((s) => s.id === m.subjectId);
            const fac = faculty.find((f) => f.id === m.uploadedBy);
            return (
              <Card key={m.id} className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="h-8.5 w-8.5 rounded-lg bg-sage-soft text-forest flex items-center justify-center shrink-0">
                        <FileText className="h-4 w-4" />
                      </div>
                      <Badge tone="sage">{m.category}</Badge>
                    </div>
                    <span className="text-[11px] font-mono text-muted">Unit {m.unitNumber}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-ink font-heading mt-3 leading-snug">
                    {m.title}
                  </h3>
                  <p className="text-xs text-muted mt-1 line-clamp-2">{m.description}</p>
                  <div className="mt-3 text-[11px] text-muted space-y-0.5">
                    <p>
                      <strong className="text-ink font-medium">{sub?.code}</strong> · {fac?.name}
                    </p>
                    <p>
                      {m.fileType} · {m.fileSize} · {formatDate(m.uploadedAt)} · {m.downloads} downloads
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-3 border-t border-border">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    leftIcon={<Eye className="h-3.5 w-3.5" />}
                    onClick={() => setPreviewItem(m)}
                  >
                    Preview
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    className="flex-1"
                    leftIcon={<Download className="h-3.5 w-3.5" />}
                    onClick={() => handleDownload(m)}
                  >
                    Download
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.title ?? 'Document Preview'}
        subtitle={`${previewItem?.fileName ?? ''} · ${previewItem?.fileSize ?? ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setPreviewItem(null)}>
              Close
            </Button>
            {previewItem && (
              <Button
                leftIcon={<Download className="h-4 w-4" />}
                onClick={() => handleDownload(previewItem)}
              >
                Download Sample
              </Button>
            )}
          </>
        }
      >
        {previewItem && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge tone="forest">{previewItem.category}</Badge>
              <Badge tone="sage">Unit {previewItem.unitNumber}</Badge>
              <Badge tone="neutral">{previewItem.fileType}</Badge>
            </div>
            <p className="text-sm text-ink leading-relaxed">{previewItem.description}</p>
            <div className="p-4 rounded-xl bg-ivory border border-border">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary mb-2">
                Preview Digest
              </p>
              <p className="text-xs text-ink leading-relaxed">{previewItem.previewSummary}</p>
            </div>
            <p className="text-[11px] text-muted">
              Note: This frontend prototype displays structured document previews instead of hosting large binary PDFs.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
