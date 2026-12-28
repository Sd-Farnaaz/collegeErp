import { useCallback, useEffect, useState } from 'react';
import { BellRing, Download, ExternalLink, FileUp, RefreshCw, Trash2, Upload } from 'lucide-react';
import {
  EmptyState,
  GlassButton,
  GlassCard,
  SectionHeader,
  StatusPill,
} from '@/components/glass';
import { parseProblemDetails } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';
import { useFacultyPortalStore, type FacultyMaterialItem } from '@/store/useFacultyPortalStore';
import { useToastStore } from '@/store/useToastStore';

export function StaffMaterialsPage() {
  const { materials, addMaterial, toggleMaterialPublish, removeMaterial } = useFacultyPortalStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [items, setItems] = useState<FacultyMaterialItem[]>(() => (endpoints.isApiMode() ? [] : materials));
  const [loading, setLoading] = useState(() => endpoints.isApiMode());
  const [liveConnected, setLiveConnected] = useState(false);
  const [saving, setSaving] = useState(false);

  const [subjectCode, setSubjectCode] = useState('BCA502');
  const [subjectName, setSubjectName] = useState('Web Technology (Full Stack)');
  const [unit, setUnit] = useState('Unit 4 · React & APIs');
  const [category, setCategory] = useState<FacultyMaterialItem['category']>('Notes');
  const [fileType, setFileType] = useState<FacultyMaterialItem['fileType']>('PDF');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('https://www.maca.ac.in/');
  const [version, setVersion] = useState('v1');
  const [publishNow, setPublishNow] = useState(true);
  const [notifyCohort, setNotifyCohort] = useState(true);
  const [formError, setFormError] = useState('');

  const loadMaterials = useCallback(async () => {
    if (!endpoints.isApiMode()) {
      setItems(materials);
      setLiveConnected(false);
      return;
    }

    setLoading(true);
    try {
      const res = await endpoints.materials.list();
      const raw = Array.isArray(res.data) ? res.data : [];
      setItems(
        raw.map((m: Record<string, unknown>, idx: number) => ({
          id: String(m.id ?? `mat-${idx}`),
          subjectCode: String(m.subjectCode ?? 'SUB'),
          subjectName: String(m.subjectName ?? 'Department Subject'),
          unit: String(m.unit ?? `Unit ${m.unitNo ?? 1}`),
          category: (m.category as FacultyMaterialItem['category']) ?? 'Notes',
          title: String(m.title ?? 'Study Resource'),
          fileType: (m.fileType as FacultyMaterialItem['fileType']) ?? 'PDF',
          url: String(m.fileUrl ?? m.url ?? '#'),
          version: String(m.version ?? 'v1'),
          status: m.isPublished === false ? 'Draft' : 'Published',
          notifyCohort: true,
          downloads: Number(m.downloadCount ?? m.downloads ?? 0),
          uploadedAt: m.createdAt ? new Date(String(m.createdAt)).toLocaleDateString('en-IN') : 'Recent',
        })),
      );
      setLiveConnected(true);
    } catch (err) {
      const problem = parseProblemDetails(err);
      setLiveConnected(false);
      pushToast({ title: 'Could not load study materials', description: problem.detail, variant: 'error' });
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pushToast]);

  useEffect(() => {
    void loadMaterials();
  }, [loadMaterials]);

  const handleUpload = async () => {
    setFormError('');
    if (title.trim().length < 4) {
      setFormError('Enter a resource title (at least 4 characters).');
      return;
    }
    if (!url.trim().startsWith('https://')) {
      setFormError('Resource link must start with https://');
      return;
    }

    const newItem: FacultyMaterialItem = {
      id: `fm-${Date.now()}`,
      subjectCode: subjectCode.trim().toUpperCase(),
      subjectName: subjectName.trim(),
      unit: unit.trim(),
      category,
      title: title.trim(),
      fileType,
      url: url.trim(),
      version: version.trim() || 'v1',
      status: publishNow ? 'Published' : 'Draft',
      notifyCohort,
      downloads: 0,
      uploadedAt: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    };

    setSaving(true);
    try {
      if (endpoints.isApiMode()) {
        await endpoints.materials.create({
          title: newItem.title,
          category: newItem.category,
          unit: newItem.unit,
          fileUrl: newItem.url,
          fileType: newItem.fileType,
          isPublished: publishNow,
        });
        await loadMaterials();
      } else {
        addMaterial(newItem);
      }
      setTitle('');
      pushToast({
        title: publishNow ? 'Material published to students' : 'Saved as Draft',
        description: publishNow && notifyCohort ? 'Cohort alert queued' : undefined,
        variant: 'success',
      });
    } catch (err) {
      const problem = parseProblemDetails(err);
      setFormError(problem.detail);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: FacultyMaterialItem) => {
    try {
      if (endpoints.isApiMode()) {
        await endpoints.materials.remove(item.id);
        setItems((prev) => prev.filter((m) => m.id !== item.id));
      } else {
        removeMaterial(item.id);
      }
      pushToast({ title: `Removed "${item.title}"`, variant: 'info' });
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    }
  };

  const displayItems = endpoints.isApiMode() ? items : materials;

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Learning Resources"
        title="Study Materials Upload & Stats"
        subtitle="Upload PDFs, slides, lab sheets, or HTTPS video/Drive links mapped to syllabus units and track student downloads."
        actions={
          <>
            <StatusPill tone={liveConnected ? 'green' : 'gold'}>
              {liveConnected ? 'Connected' : endpoints.isApiMode() ? (loading ? 'Syncing…' : 'Offline / Retrying') : 'Preview Mode'}
            </StatusPill>
            <GlassButton variant="ghost" size="sm" loading={loading} icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => void loadMaterials()}>
              Refresh
            </GlassButton>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Upload Form */}
        <GlassCard className="lg:col-span-5 space-y-3.5 h-fit text-xs">
          <div className="flex items-center gap-2">
            <FileUp className="w-4 h-4 theme-gold" />
            <h2 className="text-base font-bold theme-text">Add Study Material</h2>
          </div>

          {formError && (
            <div role="alert" className="rounded-xl border border-status-red/50 bg-status-red/15 px-3 py-2 text-[#FCA5A5]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Subject Code</span>
              <input value={subjectCode} onChange={(e) => setSubjectCode(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input uppercase" />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">File Type</span>
              <select value={fileType} onChange={(e) => setFileType(e.target.value as FacultyMaterialItem['fileType'])} className="w-full h-10 px-3 rounded-xl glass-input">
                <option>PDF</option>
                <option>PPTX</option>
                <option>DOCX</option>
                <option>ZIP</option>
                <option>Link</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Subject Name</span>
            <input value={subjectName} onChange={(e) => setSubjectName(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input" />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Category</span>
              <select value={category} onChange={(e) => setCategory(e.target.value as FacultyMaterialItem['category'])} className="w-full h-10 px-3 rounded-xl glass-input">
                <option>Notes</option>
                <option>Slides</option>
                <option>Lab Sheet</option>
                <option>Reference</option>
                <option>Video Link</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Version</span>
              <input value={version} onChange={(e) => setVersion(e.target.value)} placeholder="v1" className="w-full h-10 px-3 rounded-xl glass-input" />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Unit Tag</span>
            <input value={unit} onChange={(e) => setUnit(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input" />
          </label>

          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Resource Title *</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Unit 4 State Management Notes" className="w-full h-10 px-3 rounded-xl glass-input" />
          </label>

          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Resource URL (HTTPS only) *</span>
            <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input" />
          </label>

          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2 cursor-pointer theme-text-soft">
              <input type="checkbox" checked={publishNow} onChange={(e) => setPublishNow(e.target.checked)} className="w-4 h-4 accent-[#C7A56A]" />
              Publish immediately to students
            </label>
            <label className="flex items-center gap-2 cursor-pointer theme-text-soft">
              <input type="checkbox" checked={notifyCohort} onChange={(e) => setNotifyCohort(e.target.checked)} className="w-4 h-4 accent-[#C7A56A]" />
              <BellRing className="w-3.5 h-3.5 theme-gold" /> Notify assigned cohort
            </label>
          </div>

          <GlassButton variant="primary" loading={saving} icon={<Upload className="w-4 h-4" />} onClick={() => void handleUpload()} className="w-full">
            Save Material
          </GlassButton>
        </GlassCard>

        {/* Material List */}
        <div className="lg:col-span-7 space-y-3">
          {displayItems.length === 0 ? (
            <EmptyState
              icon={<FileUp className="w-5 h-5" />}
              title="No materials uploaded yet"
              description="Upload your first PDF, slide deck, or reference link using the form."
            />
          ) : (
            displayItems.map((m) => (
              <GlassCard key={m.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusPill tone="gold">{m.subjectCode}</StatusPill>
                    <StatusPill tone="neutral">{m.fileType} · {m.version}</StatusPill>
                    <StatusPill tone={m.status === 'Published' ? 'green' : 'amber'}>{m.status}</StatusPill>
                  </div>
                  <h3 className="text-sm font-bold theme-text truncate">{m.title}</h3>
                  <p className="text-[11px] theme-text-muted">{m.unit} · {m.category} · {m.uploadedAt}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold theme-gold tabular-nums">
                    <Download className="w-3.5 h-3.5" /> {m.downloads}
                  </span>
                  <a
                    href={m.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${m.title}`}
                    className="w-8 h-8 rounded-lg theme-chip flex items-center justify-center theme-text-soft hover:theme-gold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  {!endpoints.isApiMode() && (
                    <GlassButton variant="ghost" size="sm" onClick={() => toggleMaterialPublish(m.id)}>
                      {m.status === 'Published' ? 'Draft' : 'Publish'}
                    </GlassButton>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDelete(m)}
                    aria-label={`Delete ${m.title}`}
                    className="w-8 h-8 rounded-lg theme-chip flex items-center justify-center theme-text-muted hover:text-[#FCA5A5] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </GlassCard>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
