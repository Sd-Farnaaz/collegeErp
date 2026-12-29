import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, BellRing, CheckCheck, ExternalLink, Megaphone, Pin, RefreshCw, Search } from 'lucide-react';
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
import { endpoints, type BackendNoticeDto } from '@/services/endpoints';
import { useNotificationStore } from '@/store/useNotificationStore';
import { useStudentPortalStore, type StudentNoticeItem } from '@/store/useStudentPortalStore';
import { useToastStore } from '@/store/useToastStore';

type FilterKey = 'All' | 'Pinned' | 'Academic' | 'Attendance' | 'Exam' | 'Event';

export function StudentNoticesPage() {
  const { notices: localNotices, markNoticeReadLocal, prefs, updatePrefs } = useStudentPortalStore();
  const openDrawer = useNotificationStore((s) => s.openDrawer);
  const pushToast = useToastStore((s) => s.pushToast);

  const [apiNotices, setApiNotices] = useState<StudentNoticeItem[]>([]);
  const [loading, setLoading] = useState(() => endpoints.isApiMode());
  const [liveConnected, setLiveConnected] = useState(false);

  const [filter, setFilter] = useState<FilterKey>('All');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<StudentNoticeItem | null>(null);

  const loadNotices = useCallback(async () => {
    if (!endpoints.isApiMode()) {
      setLiveConnected(false);
      return;
    }

    setLoading(true);
    try {
      const res = await endpoints.notices.list();
      const raw = Array.isArray(res.data) ? res.data : [];
      setApiNotices(
        raw.map((n: BackendNoticeDto) => ({
          id: n.id,
          title: n.title,
          category: n.category,
          postedBy: n.publishedByName
            ? `Notice from ${n.publishedByName}${n.publishedByRole ? ` (${n.publishedByRole})` : ''}`
            : 'Department Office',
          postedAt: (n.publishedAt || n.createdAt)
            ? new Date(String(n.publishedAt || n.createdAt)).toLocaleDateString('en-IN')
            : 'Recent',
          body: n.body,
          pinned: n.pinned,
          isRead: n.isRead,
          attachmentUrl: n.attachmentUrl,
        })),
      );
      setLiveConnected(true);
    } catch (err) {
      const problem = parseProblemDetails(err);
      setLiveConnected(false);
      pushToast({ title: 'Could not load notices', description: problem.detail, variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void loadNotices();
  }, [loadNotices]);

  const items = endpoints.isApiMode() ? apiNotices : localNotices;
  const unreadCount = useMemo(() => items.filter((n) => !n.isRead).length, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((n) => {
      if (filter === 'Pinned' && !n.pinned) return false;
      if (filter !== 'All' && filter !== 'Pinned' && n.category !== filter) return false;
      if (!q) return true;
      return `${n.title} ${n.body}`.toLowerCase().includes(q);
    });
  }, [items, filter, search]);

  const handleMarkRead = async (item: StudentNoticeItem) => {
    try {
      if (endpoints.isApiMode()) {
        await endpoints.notices.markRead(item.id);
        setApiNotices((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
      } else {
        markNoticeReadLocal(item.id);
      }
      if (selected?.id === item.id) setSelected({ ...item, isRead: true });
      pushToast({ title: 'Read-receipt recorded', variant: 'success' });
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Circulars & Alerts"
        title="Notices, Inbox & Push Alerts"
        subtitle="Stay updated with official department notices, exam schedules, and read-receipt acknowledgements."
        actions={
          <>
            <StatusPill tone={liveConnected ? 'green' : 'gold'}>
              {liveConnected ? 'Connected' : endpoints.isApiMode() ? (loading ? 'Syncing…' : 'Offline / Retrying') : 'Preview Mode'}
            </StatusPill>
            <GlassButton variant="ghost" size="sm" loading={loading} icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => void loadNotices()}>
              Refresh
            </GlassButton>
            <GlassButton variant="ghost" size="sm" icon={<Bell className="w-3.5 h-3.5" />} onClick={openDrawer}>
              Bell Drawer
            </GlassButton>
            <GlassButton
              variant={prefs.pushNotices ? 'gold' : 'primary'}
              size="sm"
              icon={<BellRing className="w-3.5 h-3.5" />}
              onClick={() => {
                const next = !prefs.pushNotices;
                updatePrefs({ pushNotices: next });
                pushToast({ title: next ? 'Notice alerts turned on' : 'Notice alerts muted', variant: 'info' });
              }}
            >
              {prefs.pushNotices ? 'Alerts On' : 'Enable Alerts'}
            </GlassButton>
          </>
        }
      />

      <GlassCard className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <TabsBar<FilterKey>
          active={filter}
          onChange={setFilter}
          tabs={[
            { value: 'All', label: 'All', count: items.length },
            { value: 'Pinned', label: 'Pinned', count: items.filter((n) => n.pinned).length },
            { value: 'Academic', label: 'Academic' },
            { value: 'Attendance', label: 'Attendance' },
            { value: 'Exam', label: 'Exam' },
            { value: 'Event', label: 'Event' },
          ]}
        />
        <div className="relative w-full lg:w-64">
          <Search className="w-3.5 h-3.5 theme-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search circulars…"
            className="w-full h-9 pl-9 pr-3 rounded-xl glass-input text-xs"
          />
        </div>
      </GlassCard>

      {unreadCount > 0 && (
        <p className="text-xs theme-text-muted">
          You have <strong className="theme-gold">{unreadCount}</strong> unread notice{unreadCount === 1 ? '' : 's'}.
        </p>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="w-5 h-5" />}
          title="No notices found"
          description="Official circulars published by the HOD will appear here."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => (
            <GlassCard key={n.id} variant={!n.isRead ? 'gold' : 'default'} className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  {n.pinned && (
                    <StatusPill tone="burgundy">
                      <Pin className="w-3 h-3" /> Pinned
                    </StatusPill>
                  )}
                  <StatusPill tone={n.category === 'Attendance' ? 'amber' : n.category === 'Exam' ? 'red' : 'gold'}>
                    {n.category}
                  </StatusPill>
                  {!n.isRead && <StatusPill tone="green">Unread</StatusPill>}
                  <span className="text-[11px] font-semibold theme-gold">{n.postedBy}</span>
                  <span className="text-[11px] theme-text-muted">· {n.postedAt}</span>
                </div>
                <h3 className="text-sm sm:text-base font-bold theme-text">{n.title}</h3>
                <p className="text-xs theme-text-soft leading-relaxed">{n.body}</p>
                {n.attachmentUrl && (
                  <div className="pt-1">
                    <a
                      href={n.attachmentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {n.attachmentUrl.includes('meet.google.com') ? 'Join Google Meet' : 'Open Attached Link'}
                    </a>
                  </div>
                )}
              </div>
              <div className="flex sm:flex-col gap-2 shrink-0">
                {n.attachmentUrl && (
                  <a href={n.attachmentUrl} target="_blank" rel="noopener noreferrer">
                    <GlassButton variant="gold" size="sm" icon={<ExternalLink className="w-3.5 h-3.5" />}>
                      {n.attachmentUrl.includes('meet.google.com') ? 'Join Meet' : 'Open Link'}
                    </GlassButton>
                  </a>
                )}
                <GlassButton variant="ghost" size="sm" onClick={() => setSelected(n)}>
                  Open
                </GlassButton>
                <GlassButton
                  variant={n.isRead ? 'ghost' : 'primary'}
                  size="sm"
                  disabled={Boolean(n.isRead)}
                  icon={<CheckCheck className="w-3.5 h-3.5" />}
                  onClick={() => void handleMarkRead(n)}
                >
                  {n.isRead ? 'Read' : 'Mark Read'}
                </GlassButton>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <GlassModal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title ?? 'Notice'}
        subtitle={selected ? `${selected.postedBy} · ${selected.postedAt}` : undefined}
        footer={
          selected && (
            <div className="flex items-center gap-2">
              {selected.attachmentUrl && (
                <a href={selected.attachmentUrl} target="_blank" rel="noopener noreferrer">
                  <GlassButton variant="gold" size="sm" icon={<ExternalLink className="w-3.5 h-3.5" />}>
                    {selected.attachmentUrl.includes('meet.google.com') ? 'Join Google Meet' : 'Open Link'}
                  </GlassButton>
                </a>
              )}
              <GlassButton
                variant="primary"
                size="sm"
                disabled={Boolean(selected.isRead)}
                onClick={() => void handleMarkRead(selected)}
              >
                {selected.isRead ? 'Acknowledged' : 'Acknowledge & Mark Read'}
              </GlassButton>
            </div>
          )
        }
      >
        {selected && <p className="text-xs theme-text-soft leading-relaxed whitespace-pre-line">{selected.body}</p>}
      </GlassModal>
    </div>
  );
}
