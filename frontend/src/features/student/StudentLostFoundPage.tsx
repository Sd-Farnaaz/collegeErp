import { useMemo, useState } from 'react';
import { Image as ImageIcon, MapPin, Plus, Search, ShieldCheck } from 'lucide-react';
import { EmptyState, FormField, GlassButton, GlassCard, GlassModal, SectionHeader, StatusPill, TabsBar } from '@/components/glass';
import { useAuthStore } from '@/store/useAuthStore';
import { useStudentPortalStore, type StudentLostFoundRecord } from '@/store/useStudentPortalStore';
import { useToastStore } from '@/store/useToastStore';

export function StudentLostFoundPage() {
  const user = useAuthStore((s) => s.user);
  const { lostFound, addLostFound, claimLostFound } = useStudentPortalStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [tab, setTab] = useState<'All' | 'Lost' | 'Found'>('All');
  const [search, setSearch] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [claimItem, setClaimItem] = useState<StudentLostFoundRecord | null>(null);
  const [claimProof, setClaimProof] = useState('');

  const [kind, setKind] = useState<'Lost' | 'Found'>('Found');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [desc, setDesc] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lostFound.filter((item) => {
      if (tab !== 'All' && item.kind !== tab) return false;
      if (!q) return true;
      return `${item.title} ${item.location} ${item.description}`.toLowerCase().includes(q);
    });
  }, [lostFound, tab, search]);

  const handleReport = () => {
    if (title.trim().length < 3 || location.trim().length < 3) {
      pushToast({ title: 'Enter item name and campus location', variant: 'error' });
      return;
    }
    addLostFound({
      id: `lf-${Date.now()}`,
      kind,
      title: title.trim(),
      location: location.trim(),
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      description: desc.trim() || 'Posted via Campus Lost & Found.',
      postedBy: user?.name ?? 'Student',
      contactMasked: '+91 ••••• ••900',
      status: 'Open',
      imageLabel: `${kind} Item Photo`,
    });
    setTitle(''); setLocation(''); setDesc(''); setReportOpen(false);
    pushToast({ title: 'Item posted for moderation', variant: 'success' });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Moderated Campus Board"
        title="Lost & Found"
        subtitle="Contact numbers stay masked until ownership is verified by a moderator."
        actions={<GlassButton variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setReportOpen(true)}>Report Item</GlassButton>}
      />

      <GlassCard className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <TabsBar active={tab} onChange={setTab} tabs={[{ value: 'All', label: 'All', count: lostFound.length }, { value: 'Lost', label: 'Lost' }, { value: 'Found', label: 'Found' }]} />
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 theme-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search item or location…" className="w-full h-9 pl-9 pr-3 rounded-xl glass-input text-xs" />
        </div>
      </GlassCard>

      {filtered.length === 0 ? (
        <EmptyState icon={<ImageIcon className="w-5 h-5" />} title="No listings found" description="Try clearing filters or post a lost/found item." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <GlassCard key={item.id} className="flex flex-col justify-between gap-3">
              <div className="space-y-3">
                <div className="h-28 rounded-xl theme-sub border border-dashed border-gold/30 flex flex-col items-center justify-center gap-1 text-[10px] theme-text-muted">
                  <ImageIcon className="w-6 h-6 theme-gold opacity-70" />
                  <span>{item.imageLabel}</span>
                </div>
                <div className="flex items-center justify-between">
                  <StatusPill tone={item.kind === 'Lost' ? 'amber' : 'green'}>{item.kind}</StatusPill>
                  <StatusPill tone={item.status === 'Claim Pending' ? 'gold' : 'neutral'}>{item.status}</StatusPill>
                </div>
                <div>
                  <h3 className="text-sm font-bold theme-text">{item.title}</h3>
                  <p className="text-xs theme-text-muted mt-1">{item.description}</p>
                </div>
                <div className="text-[11px] theme-text-soft space-y-1">
                  <div className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 theme-gold" /> {item.location} · {item.date}</div>
                  <div className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 theme-gold" /> {item.contactMasked} (Masked)</div>
                </div>
              </div>
              <GlassButton variant={item.status === 'Open' ? 'gold' : 'ghost'} size="sm" disabled={item.status !== 'Open'} onClick={() => setClaimItem(item)}>
                {item.status === 'Open' ? 'Submit Claim Proof' : 'Claim Under Review'}
              </GlassButton>
            </GlassCard>
          ))}
        </div>
      )}

      <GlassModal open={reportOpen} onClose={() => setReportOpen(false)} title="Report Lost or Found Item" footer={<GlassButton variant="primary" size="sm" onClick={handleReport}>Post Listing</GlassButton>}>
        <div className="space-y-3">
          <FormField label="Type"><select value={kind} onChange={(e) => setKind(e.target.value as 'Lost' | 'Found')} className="w-full h-10 px-3 rounded-xl glass-input text-xs"><option value="Found">Found Item</option><option value="Lost">Lost Item</option></select></FormField>
          <FormField label="Item Name" required><input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input text-xs" /></FormField>
          <FormField label="Location" required><input value={location} onChange={(e) => setLocation(e.target.value)} className="w-full h-10 px-3 rounded-xl glass-input text-xs" /></FormField>
          <FormField label="Description"><textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} className="w-full p-3 rounded-xl glass-input text-xs resize-none" /></FormField>
        </div>
      </GlassModal>

      <GlassModal open={Boolean(claimItem)} onClose={() => setClaimItem(null)} title="Submit Ownership Claim" subtitle={claimItem?.title} footer={claimItem && <GlassButton variant="primary" size="sm" onClick={() => { if (!claimProof.trim()) return; claimLostFound(claimItem.id, claimProof.trim()); setClaimProof(''); setClaimItem(null); pushToast({ title: 'Claim submitted for review', variant: 'success' }); }}>Submit Claim</GlassButton>}>
        <FormField label="Describe unique identifying marks" required><textarea rows={3} value={claimProof} onChange={(e) => setClaimProof(e.target.value)} placeholder="Sticker, colour, contents, or serial details…" className="w-full p-3 rounded-xl glass-input text-xs resize-none" /></FormField>
      </GlassModal>
    </div>
  );
}
