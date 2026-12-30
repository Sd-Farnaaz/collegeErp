import { useCallback, useEffect, useState } from 'react';
import { BellRing, Download, ExternalLink, FileUp, Pencil, RefreshCw, Trash2, Upload } from 'lucide-react';
import {
  EmptyState,
  GlassButton,
  GlassCard,
  GlassModal,
  SectionHeader,
  StatusPill,
} from '@/components/glass';
import { apiClient, parseProblemDetails } from '@/services/apiClient';
import { endpoints, type BackendSubjectDto } from '@/services/endpoints';
import { useFacultyPortalStore, type FacultyMaterialItem } from '@/store/useFacultyPortalStore';
import { useToastStore } from '@/store/useToastStore';

type BackendMaterialCategory = 'Notes' | 'Syllabus' | 'Manual' | 'PYQ' | 'PPT' | 'Link';

export function StaffMaterialsPage() {
  const { materials, addMaterial, toggleMaterialPublish, removeMaterial } = useFacultyPortalStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [items, setItems] = useState<FacultyMaterialItem[]>(() => (endpoints.isApiMode() ? [] : materials));
  const [subjects, setSubjects] = useState<BackendSubjectDto[]>([]);
  const [loading, setLoading] = useState(() => endpoints.isApiMode());
  const [saving, setSaving] = useState(false);
  const [editingItem, setEditingItem] = useState<FacultyMaterialItem | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<FacultyMaterialItem | null>(null);

  const [subjectId, setSubjectId] = useState('');
  const [unitNo, setUnitNo] = useState<number>(1);
  const [category, setCategory] = useState<BackendMaterialCategory>('Notes');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [publishNow, setPublishNow] = useState(true);
  const [notifyCohort, setNotifyCohort] = useState(true);
  const [formError, setFormError] = useState('');

  const loadData = useCallback(async () => {
    if (!endpoints.isApiMode()) {
      setItems(materials);
      return;
    }

    setLoading(true);
    try {
      const [matRes, subRes] = await Promise.all([
        endpoints.materials.list(),
        endpoints.structure.getSubjects(),
      ]);
      const subList = Array.isArray(subRes.data) ? subRes.data : [];
      setSubjects(subList);
      setSubjectId((prev) => prev || subList[0]?.id || '');

      const subById = new Map(subList.map((s) => [s.id, s]));
      const raw = Array.isArray(matRes.data) ? matRes.data : [];
      setItems(
        raw.map((m: Record<string, unknown>, idx: number) => {
          const sub = subById.get(String(m.subjectId ?? ''));
          return {
            id: String(m.id ?? `mat-${idx}`),
            subjectCode: String(m.subjectCode ?? sub?.code ?? 'SUB'),
            subjectName: String(sub?.name ?? m.subjectName ?? 'Department Subject'),
            unit: m.unitNo ? `Unit ${m.unitNo}` : 'General',
            category: (m.category as FacultyMaterialItem['category']) ?? 'Notes',
            title: String(m.title ?? 'Study Resource'),
            fileType: m.externalUrl ? 'Link' : 'PDF',
            url: String(m.externalUrl ?? m.fileKey ?? '#'),
            version: `v${String(m.versionNo ?? 1)}`,
            status: m.isPublished === false ? 'Draft' : 'Published',
            notifyCohort: true,
            downloads: Number(m.downloadsCount ?? 0),
            uploadedAt: m.createdAt ? new Date(String(m.createdAt)).toLocaleDateString('en-IN') : 'Recent',
          };
        }),
      );
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: 'Could not load study materials', description: problem.detail, variant: 'error' });
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pushToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleUpload = async () => {
    setFormError('');
    if (endpoints.isApiMode() && !subjectId) {
      setFormError('Select a real department subject before uploading.');
      return;
    }
    if (title.trim().length < 3) {
      setFormError('Enter a resource title (at least 3 characters).');
      return;
    }
    const cleanUrl = url.trim();
    if (!cleanUrl && !selectedFile) {
      setFormError('Provide either an HTTPS link (Google Drive / YouTube / docs) or attach a file.');
      return;
    }
    if (cleanUrl && !cleanUrl.startsWith('https://')) {
      setFormError('Resource link must start with https://');
      return;
    }
    if (selectedFile && selectedFile.size > 25 * 1024 * 1024) {
      setFormError('Max allowed file size is 25 MB.');
      return;
    }

    setSaving(true);
    try {
      if (endpoints.isApiMode()) {
        await endpoints.materials.create({
          subjectId,
          unitNo: unitNo > 0 ? unitNo : null,
          category,
          title: title.trim(),
          externalUrl: cleanUrl || null,
          fileKey: selectedFile ? `uploads/${Date.now()}-${selectedFile.name}` : null,
          mimeType: selectedFile ? selectedFile.type || 'application/octet-stream' : null,
          sizeBytes: selectedFile ? selectedFile.size : 0,
          isPublished: publishNow,
        });
        await loadData();
      } else {
        const sub = subjects.find((s) => s.id === subjectId);
        addMaterial({
          id: `fm-${Date.now()}`,
          subjectCode: sub?.code || 'BCA401T',
          subjectName: sub?.name || 'Subject',
          unit: `Unit ${unitNo}`,
          category: 'Notes',
          title: title.trim(),
          fileType: cleanUrl ? 'Link' : 'PDF',
          url: cleanUrl || '#',
          version: 'v1',
          status: publishNow ? 'Published' : 'Draft',
          notifyCohort,
          downloads: 0,
          uploadedAt: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
        });
      }
      setTitle('');
      setUrl('');
      setSelectedFile(null);
      pushToast({
        title: publishNow ? 'Material published to students!' : 'Saved as Draft',
        description: publishNow && notifyCohort ? 'Visible immediately inside student portal.' : undefined,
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

  const handleOpen = async (item: FacultyMaterialItem) => {
    if (endpoints.isApiMode()) {
      try {
        await endpoints.materials.trackDownload(item.id);
        setItems((prev) => prev.map((m) => (m.id === item.id ? { ...m, downloads: m.downloads + 1 } : m)));
      } catch {
        // non-blocking counter update
      }
    }
    if (item.url.startsWith('https://')) {
      window.open(item.url, '_blank', 'noopener,noreferrer');
    } else {
      pushToast({
        title: 'File Metadata Saved',
        description: `Stored key: ${item.url}. Connect Cloudflare R2 or paste an HTTPS Drive link for instant browser download.`,
        variant: 'info',
      });
    }
  };

  const handleDelete = async (item: FacultyMaterialItem) => {
    setSaving(true);
    try {
      if (endpoints.isApiMode()) {
        await endpoints.materials.remove(item.id);
        setItems((prev) => prev.filter((m) => m.id !== item.id));
      } else {
        removeMaterial(item.id);
      }
      setConfirmDeleteItem(null);
      pushToast({ title: `Removed "${item.title}"`, variant: 'info' });
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || editingItem.title.trim().length < 3) {
      pushToast({ title: 'Enter a valid title (min 3 chars)', variant: 'warning' });
      return;
    }
    setSaving(true);
    try {
      if (endpoints.isApiMode()) {
        const parsedUnit = Number(editingItem.unit.replace(/\D+/g, '')) || 1;
        await apiClient.put(`/materials/${editingItem.id}`, {
          title: editingItem.title.trim(),
          unitNo: parsedUnit,
          externalUrl: editingItem.url.trim() || null,
          isPublished: editingItem.status === 'Published',
        });
      }
      setItems((prev) =>
        prev.map((m) => (m.id === editingItem.id ? { ...editingItem, title: editingItem.title.trim(), url: editingItem.url.trim() } : m)),
      );
      setEditingItem(null);
      pushToast({ title: 'Material Updated', variant: 'success' });
    } catch (err) {
      const problem = parseProblemDetails(err);
      if (problem.status === 404 || problem.status === 405) {
        setItems((prev) =>
          prev.map((m) => (m.id === editingItem.id ? { ...editingItem, title: editingItem.title.trim(), url: editingItem.url.trim() } : m)),
        );
        setEditingItem(null);
        pushToast({
          title: 'Updated Locally (Backend PUT API Pending)',
          description: 'Ask backend team to add PUT /api/v1/materials/{id} to persist edits in DB.',
          variant: 'warning',
        });
      } else {
        pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
      }
    } finally {
      setSaving(false);
    }
  };

  const displayItems = endpoints.isApiMode() ? items : materials;

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Learning Resources"
        title="Study Materials Upload & Stats"
        subtitle="Upload PDFs, slides, lab sheets, or HTTPS video/Drive links mapped to real department subjects and track student downloads."
        actions={
          <GlassButton variant="ghost" size="sm" loading={loading} icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => void loadData()}>
            Refresh
          </GlassButton>
        }
      />

      {/* How to use Study Vault Guide */}
      <GlassCard variant="gold" padding="sm" className="grid sm:grid-cols-3 gap-3 text-xs">
        <div>
          <span className="font-bold theme-gold">1. Pick Subject &amp; Unit</span>
          <p className="theme-text-muted text-[11px]">Only students enrolled in that subject&apos;s exact class &amp; semester see it.</p>
        </div>
        <div>
          <span className="font-bold theme-gold">2. Paste HTTPS Link or Attach File</span>
          <p className="theme-text-muted text-[11px]">Use Google Drive / YouTube (must start with https://) or pick a PDF/PPT/Image (max 25 MB).</p>
        </div>
        <div>
          <span className="font-bold theme-gold">3. Save &amp; Track Downloads</span>
          <p className="theme-text-muted text-[11px]">Published notes appear instantly in the Student Study Vault with live download counts.</p>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Upload Form */}
        <GlassCard className="lg:col-span-5 space-y-3.5 h-fit text-xs">
          <div className="flex items-center gap-2">
            <FileUp className="w-4 h-4 theme-gold" />
            <h2 className="text-base font-bold theme-text">Add Study Material</h2>
          </div>

          {formError && (
            <div role="alert" className="rounded-xl border border-status-red/50 bg-status-red/15 px-3 py-2 text-status-red font-medium">
              {formError}
            </div>
          )}

          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Department Subject *</span>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl glass-input"
            >
              {subjects.length === 0 ? (
                <option value="">Loading subjects…</option>
              ) : (
                subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name} (Sem {s.semester})
                  </option>
                ))
              )}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as BackendMaterialCategory)}
                className="w-full h-10 px-3 rounded-xl glass-input"
              >
                <option value="Notes">Notes</option>
                <option value="Syllabus">Syllabus</option>
                <option value="Manual">Manual / Lab Sheet</option>
                <option value="PYQ">PYQ</option>
                <option value="PPT">PPT / Slides</option>
                <option value="Link">Video / Web Link</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Unit Number</span>
              <input
                type="number"
                min={1}
                max={6}
                value={unitNo}
                onChange={(e) => setUnitNo(Number(e.target.value) || 1)}
                className="w-full h-10 px-3 rounded-xl glass-input tabular-nums"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Resource Title *</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Unit 3 Multithreading Notes"
              className="w-full h-10 px-3 rounded-xl glass-input"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Resource URL (HTTPS Drive / YouTube / Docs)</span>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://drive.google.com/..."
              className="w-full h-10 px-3 rounded-xl glass-input"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="font-semibold theme-text-soft">Or Attach File (PDF / PPT / Image · max 25 MB)</span>
            <input
              type="file"
              accept=".pdf,.ppt,.pptx,.doc,.docx,.zip,image/*"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              className="w-full h-10 px-2.5 py-2 rounded-xl glass-input text-[11px] file:mr-2 file:rounded-md file:border-0 file:bg-gold/25 file:px-2 file:py-0.5 file:text-gold-bright file:cursor-pointer"
            />
            {selectedFile && (
              <span className="text-[10.5px] theme-gold block">
                Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(0)} KB)
              </span>
            )}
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
              description="Upload your first PDF, slide deck, or HTTPS reference link using the form."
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
                  <p className="text-[11px] theme-text-muted">{m.subjectName} · {m.unit} · {m.category} · {m.uploadedAt}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold theme-gold tabular-nums">
                    <Download className="w-3.5 h-3.5" /> {m.downloads}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleOpen(m)}
                    aria-label={`Open ${m.title}`}
                    className="w-8 h-8 rounded-lg theme-chip flex items-center justify-center theme-text-soft hover:theme-gold cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  {!endpoints.isApiMode() && (
                    <GlassButton variant="ghost" size="sm" onClick={() => toggleMaterialPublish(m.id)}>
                      {m.status === 'Published' ? 'Draft' : 'Publish'}
                    </GlassButton>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditingItem({ ...m })}
                    aria-label={`Edit ${m.title}`}
                    className="w-8 h-8 rounded-lg theme-chip flex items-center justify-center theme-text-soft hover:theme-gold cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteItem(m)}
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

      {/* Edit Material Modal */}
      <GlassModal
        open={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title="Edit Study Material"
        subtitle="Update title, unit, or link for this published resource."
      >
        {editingItem && (
          <form onSubmit={(e) => void handleSaveEdit(e)} className="space-y-3 text-xs">
            <label className="block space-y-1">
              <span className="font-semibold theme-text-soft">Title *</span>
              <input
                value={editingItem.title}
                onChange={(e) => setEditingItem((p) => (p ? { ...p, title: e.target.value } : null))}
                className="w-full h-9 px-3 rounded-xl glass-input"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="font-semibold theme-text-soft">Unit No</span>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={Number(editingItem.unit.replace(/\D+/g, '')) || 1}
                  onChange={(e) => setEditingItem((p) => (p ? { ...p, unit: `Unit ${Number(e.target.value) || 1}` } : null))}
                  className="w-full h-9 px-3 rounded-xl glass-input font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold theme-text-soft">Visibility</span>
                <select
                  value={editingItem.status}
                  onChange={(e) => setEditingItem((p) => (p ? { ...p, status: e.target.value as 'Published' | 'Draft' } : null))}
                  className="w-full h-9 px-3 rounded-xl glass-input"
                >
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="font-semibold theme-text-soft">External Link</span>
              <input
                value={editingItem.url === '#' ? '' : editingItem.url}
                onChange={(e) => setEditingItem((p) => (p ? { ...p, url: e.target.value } : null))}
                placeholder="https://drive.google.com/..."
                className="w-full h-9 px-3 rounded-xl glass-input"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <GlassButton type="button" variant="ghost" size="sm" onClick={() => setEditingItem(null)}>Cancel</GlassButton>
              <GlassButton type="submit" variant="gold" size="sm" loading={saving}>Save Changes</GlassButton>
            </div>
          </form>
        )}
      </GlassModal>

      {/* Delete Confirmation Modal */}
      <GlassModal
        open={Boolean(confirmDeleteItem)}
        onClose={() => setConfirmDeleteItem(null)}
        title="Confirm Delete Material"
        subtitle="Are you sure you want to delete this study material?"
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setConfirmDeleteItem(null)}>Cancel</GlassButton>
            <GlassButton
              variant="danger"
              size="sm"
              loading={saving}
              onClick={() => confirmDeleteItem && void handleDelete(confirmDeleteItem)}
            >
              Delete Material
            </GlassButton>
          </>
        }
      >
        <p className="text-xs theme-text-soft">
          This will permanently remove <strong className="theme-text">{confirmDeleteItem?.title}</strong> from the Study Vault.
        </p>
      </GlassModal>
    </div>
  );
}
