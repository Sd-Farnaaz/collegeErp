import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  EmptyState,
  GlassButton,
  GlassCard,
  GlassModal,
  SectionHeader,
  StatusPill,
  TabsBar,
} from '@/components/glass';
import { parseProblemDetails } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';
import { useStudentPortalStore, type StudentMaterialItem } from '@/store/useStudentPortalStore';
import { useToastStore } from '@/store/useToastStore';

export function StudentMaterialsPage() {
  const { materials: localMaterials, toggleBookmark } = useStudentPortalStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [apiMaterials, setApiMaterials] = useState<StudentMaterialItem[]>([]);
  const [loading, setLoading] = useState(() => endpoints.isApiMode());

  const [tab, setTab] = useState<'all' | 'bookmarked' | 'PDF' | 'PPTX'>('all');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [subjectDropdownOpen, setSubjectDropdownOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [previewItem, setPreviewItem] = useState<StudentMaterialItem | null>(null);

  const loadMaterials = useCallback(async () => {
    if (!endpoints.isApiMode()) {
      return;
    }

    setLoading(true);
    try {
      const res = await endpoints.materials.list();
      const raw = Array.isArray(res.data) ? res.data : [];
      setApiMaterials(
        raw.map((m: Record<string, unknown>, idx: number) => ({
          id: String(m.id ?? `mat-${idx}`),
          subjectCode: String(m.subjectCode ?? 'SUB'),
          subjectName: String(m.subjectName ?? 'Department Subject'),
          unit: String(m.unit ?? `Unit ${m.unitNo ?? 1}`),
          category: String(m.category ?? 'Notes'),
          title: String(m.title ?? 'Study Material'),
          fileType: ((m.fileType as StudentMaterialItem['fileType']) || 'PDF'),
          url: String(m.fileUrl ?? m.externalUrl ?? m.url ?? '#'),
          uploadedBy: String(m.uploadedByName ?? 'Department Faculty'),
          uploadedAt: m.createdAt ? new Date(String(m.createdAt)).toLocaleDateString('en-IN') : 'Recent',
          sizeLabel: String(m.sizeLabel ?? 'Vault File'),
          version: String(m.version ?? 'v1'),
          downloads: Number(m.downloadCount ?? m.downloads ?? 0),
        })),
      );
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: 'Could not load study materials', description: problem.detail, variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void loadMaterials();
  }, [loadMaterials]);

  const items = endpoints.isApiMode() ? apiMaterials : localMaterials;
  const subjectCodes = useMemo(() => Array.from(new Set(items.map((m) => m.subjectCode))), [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((m) => {
      if (tab === 'bookmarked' && !m.bookmarked) return false;
      if ((tab === 'PDF' || tab === 'PPTX') && m.fileType !== tab) return false;
      if (subjectFilter !== 'ALL' && m.subjectCode !== subjectFilter) return false;
      if (!q) return true;
      return `${m.title} ${m.subjectName} ${m.unit} ${m.category}`.toLowerCase().includes(q);
    });
  }, [items, tab, subjectFilter, search]);

  const handleDownload = async (item: StudentMaterialItem) => {
    try {
      if (endpoints.isApiMode()) {
        await endpoints.materials.trackDownload(item.id);
      }
      if (item.url && item.url !== '#') {
        window.open(item.url, '_blank', 'noopener,noreferrer');
      }
      pushToast({ title: 'Opening study material', description: `${item.title} (${item.version})`, variant: 'success' });
    } catch {
      pushToast({ title: 'Opened resource link', description: item.title, variant: 'info' });
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Learning Resources"
        title="Study Materials Vault"
        subtitle="Browse subject folders, unit notes, slides, and practical sheets uploaded strictly for your enrolled class."
        actions={
          <GlassButton variant="ghost" size="sm" loading={loading} icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => void loadMaterials()}>
            Refresh
          </GlassButton>
        }
      />

      {/* How to use Study Vault Guide */}
      <GlassCard padding="sm" className="grid sm:grid-cols-3 gap-3 text-xs">
        <div>
          <span className="font-bold theme-gold">1. Filter by Subject Folder</span>
          <p className="theme-text-muted text-[11px]">Tap any subject card below to see only its notes, PPTs, manuals, or PYQs.</p>
        </div>
        <div>
          <span className="font-bold theme-gold">2. Preview or Search</span>
          <p className="theme-text-muted text-[11px]">Search by unit number or title and tap Preview for quick details.</p>
        </div>
        <div>
          <span className="font-bold theme-gold">3. Download / Open Link</span>
          <p className="theme-text-muted text-[11px]">Open Google Drive PDFs or reference links shared by your professor in one click.</p>
        </div>
      </GlassCard>

      {items.length > 0 && (
        <GlassCard variant="gold" padding="sm" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 text-xs theme-text">
            <Sparkles className="w-4 h-4 theme-gold shrink-0" />
            <span className="truncate">
              <strong>Latest Upload:</strong> {items[0].title} ({items[0].subjectCode} · {items[0].uploadedAt})
            </span>
          </div>
          <GlassButton variant="gold" size="sm" onClick={() => setPreviewItem(items[0])}>
            Quick Preview
          </GlassButton>
        </GlassCard>
      )}

      {/* Subject Folder Cards */}
      <div className="space-y-3">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => setSubjectDropdownOpen((prev) => !prev)}
            className={`text-left rounded-2xl p-3.5 border transition cursor-pointer ${
              subjectFilter === 'ALL' || subjectDropdownOpen ? 'glass-kpi-gold' : 'glass-surface hover:border-gold/45'
            }`}
          >
            <FolderOpen className="w-4 h-4 theme-gold mb-2" />
            <div className="text-xs font-bold theme-text flex items-center justify-between gap-2">
              <span>All Subjects</span>
              <span className="text-[10px] theme-gold">{subjectDropdownOpen ? '▲' : '▼'}</span>
            </div>
            <div className="text-[11px] theme-text-muted">
              {subjectFilter === 'ALL' ? `${items.length} files · Click to choose` : `Filtered: ${subjectFilter}`}
            </div>
          </button>
        {subjectCodes.map((code) => {
          const sample = items.find((m) => m.subjectCode === code);
          const count = items.filter((m) => m.subjectCode === code).length;
          return (
            <button
              key={code}
              type="button"
              onClick={() => setSubjectFilter(code)}
              className={`text-left rounded-2xl p-3.5 border transition cursor-pointer min-w-0 ${
                subjectFilter === code ? 'glass-kpi-gold' : 'glass-surface hover:border-gold/45'
              }`}
            >
              <FolderOpen className="w-4 h-4 theme-gold mb-2" />
              <div className="text-xs font-bold theme-text truncate">{code}</div>
              <div className="text-[11px] theme-text-muted truncate">
                {count} file{count === 1 ? '' : 's'} · {sample?.subjectName}
              </div>
            </button>
          );
        })}
        </div>

        {subjectDropdownOpen && (
          <GlassCard className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold theme-text">Select Subject Notes</div>
              <div className="text-[11px] theme-text-muted">Choose a subject from the dropdown to filter its uploaded notes and study materials.</div>
            </div>
            <select
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value);
                setSubjectDropdownOpen(false);
              }}
              aria-label="Select subject"
              className="rounded-xl px-3.5 py-2 text-xs glass-input min-w-[240px]"
            >
              <option value="ALL">All Subjects ({items.length} files)</option>
              {subjectCodes.map((code) => {
                const sample = items.find((m) => m.subjectCode === code);
                const count = items.filter((m) => m.subjectCode === code).length;
                return (
                  <option key={code} value={code}>
                    {code} — {sample?.subjectName ?? 'Department Subject'} ({count})
                  </option>
                );
              })}
            </select>
          </GlassCard>
        )}
      </div>

      <GlassCard className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <TabsBar
          active={tab}
          onChange={setTab}
          tabs={[
            { value: 'all', label: 'All Files', count: items.length },
            { value: 'bookmarked', label: 'Bookmarked', count: items.filter((m) => m.bookmarked).length },
            { value: 'PDF', label: 'PDFs' },
            { value: 'PPTX', label: 'Slides' },
          ]}
        />
        <div className="relative w-full md:w-64">
          <Search className="w-3.5 h-3.5 theme-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes, unit or subject…"
            className="w-full h-9 pl-9 pr-3 rounded-xl glass-input text-xs"
          />
        </div>
      </GlassCard>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-5 h-5" />}
          title="No study materials found"
          description="Try clearing your search or switching back to All Subjects."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <GlassCard key={item.id} className="flex flex-col justify-between gap-4 hover:border-gold/50 transition">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusPill tone="gold">{item.subjectCode}</StatusPill>
                    <StatusPill tone="neutral">{item.fileType}</StatusPill>
                    <StatusPill tone="green">{item.version}</StatusPill>
                  </div>
                  {!endpoints.isApiMode() && (
                    <button
                      type="button"
                      onClick={() => {
                        toggleBookmark(item.id);
                        pushToast({ title: item.bookmarked ? 'Bookmark removed' : 'Bookmarked', variant: 'info' });
                      }}
                      aria-label="Toggle bookmark"
                      className={`p-1.5 rounded-lg theme-chip cursor-pointer ${
                        item.bookmarked ? 'theme-gold border-gold/50' : 'theme-text-muted'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" fill={item.bookmarked ? 'currentColor' : 'none'} />
                    </button>
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-bold theme-text">{item.title}</h3>
                  <p className="text-xs theme-text-muted mt-0.5">{item.subjectName} · {item.unit}</p>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] theme-text-muted">
                  <span>{item.uploadedBy}</span>
                  <span>{item.uploadedAt}</span>
                  <span>{item.sizeLabel}</span>
                  <span>{item.downloads} downloads</span>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-3 border-t theme-border">
                <GlassButton variant="ghost" size="sm" icon={<Eye className="w-3.5 h-3.5" />} onClick={() => setPreviewItem(item)}>
                  Preview
                </GlassButton>
                <GlassButton variant="primary" size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={() => void handleDownload(item)}>
                  Download
                </GlassButton>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <GlassModal
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.title ?? 'Preview Material'}
        subtitle={previewItem ? `${previewItem.subjectCode} · ${previewItem.unit}` : undefined}
        size="lg"
        footer={
          previewItem && (
            <>
              <a
                href={previewItem.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-semibold theme-chip theme-text-soft hover:theme-gold"
              >
                Open Source <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <GlassButton variant="primary" size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={() => void handleDownload(previewItem)}>
                Download
              </GlassButton>
            </>
          )
        }
      >
        {previewItem && (
          <div className="rounded-2xl border border-dashed border-gold/40 theme-sub p-10 text-center space-y-2">
            <FileText className="w-10 h-10 theme-gold mx-auto" />
            <div className="text-sm font-semibold theme-text">{previewItem.fileType} Document Preview</div>
            <p className="text-xs theme-text-muted">Private signed document preview from the department resource vault.</p>
          </div>
        )}
      </GlassModal>
    </div>
  );
}
