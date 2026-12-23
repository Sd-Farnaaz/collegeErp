import { useState } from 'react';
import { Bell, Plus, Pin, Search, Trash2, CheckCheck } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  Tabs,
  Textarea,
} from '@/components/ui';
import { useCurrentFaculty, useCurrentUser, useErpStore } from '@/store/useErpStore';
import { formatDateTime } from '@/utils/format';
import type { NoticeCategory, Programme } from '@/types/erp';

const CATEGORIES: Array<'All' | NoticeCategory> = [
  'All',
  'Departmental',
  'Academic',
  'Attendance',
  'Timetable',
  'Assignment',
  'Event',
];

export function NoticeBoard({ canPublish = false }: { canPublish?: boolean }) {
  const user = useCurrentUser();
  const currentFaculty = useCurrentFaculty();
  const notices = useErpStore((s) => s.db.notices);
  const notifications = useErpStore((s) => s.db.notifications);
  const publishNotice = useErpStore((s) => s.publishNotice);
  const deleteNotice = useErpStore((s) => s.deleteNotice);
  const markRead = useErpStore((s) => s.markNotificationRead);
  const markAllRead = useErpStore((s) => s.markAllNotificationsRead);
  const pushToast = useErpStore((s) => s.pushToast);

  const [tab, setTab] = useState<'notices' | 'notifications'>('notices');
  const [category, setCategory] = useState<'All' | NoticeCategory>('All');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [nCat, setNCat] = useState<NoticeCategory>('Departmental');
  const [audience, setAudience] = useState<'All' | 'Students' | 'Staff'>('All');
  const [programmeFilter, setProgrammeFilter] = useState<'All' | Programme>('All');
  const [pinned, setPinned] = useState(false);

  if (!user) return null;

  const visibleNotices = notices
    .filter((n) => {
      if (user.role === 'student' && n.audience === 'Staff') return false;
      if (user.role === 'staff' && n.audience === 'Students' && !canPublish) return false;
      if (category !== 'All' && n.category !== category) return false;
      const q = query.trim().toLowerCase();
      if (q && !`${n.title} ${n.content} ${n.publisherName}`.toLowerCase().includes(q)) return false;
      return true;
    })
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.publishedAt.localeCompare(a.publishedAt));

  const myNotifs = notifications.filter(
    (n) => n.targetRoles.includes(user.role) && (!n.targetUserId || n.targetUserId === user.id),
  );

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    publishNotice({
      title: title.trim(),
      content: content.trim(),
      category: nCat,
      audience,
      programmeFilter,
      pinned,
      publishedBy: currentFaculty?.id ?? 'f2',
      publisherName: user.name,
    });
    setOpen(false);
    setTitle('');
    setContent('');
    setPinned(false);
    pushToast({
      title: 'Notice published',
      description: `Delivered to ${audience} portal notifications.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Department Services"
        title="Notice Board & Notifications"
        subtitle="Departmental circulars, attendance reminders, timetable changes, and real-time role notifications."
        actions={
          canPublish ? (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
              Publish Notice
            </Button>
          ) : undefined
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'notices', label: 'Department Notices', count: visibleNotices.length },
          {
            value: 'notifications',
            label: 'My Notifications',
            count: myNotifs.filter((n) => !n.readBy.includes(user.id)).length,
          },
        ]}
      />

      {tab === 'notices' ? (
        <>
          <Card padding="sm">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  placeholder="Search notices or announcements…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select
                aria-label="Filter by notice category"
                value={category}
                onChange={(e) => setCategory(e.target.value as 'All' | NoticeCategory)}
                className="sm:w-48"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
          </Card>

          {visibleNotices.length === 0 ? (
            <EmptyState title="No notices match your filter" description="Try clearing the search or selecting All categories." />
          ) : (
            <div className="space-y-3">
              {visibleNotices.map((notice) => (
                <Card key={notice.id} className={notice.pinned ? 'border-gold/70 bg-gold-soft/15' : ''}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        {notice.pinned && (
                          <Badge tone="gold">
                            <Pin className="h-3 w-3" /> Pinned
                          </Badge>
                        )}
                        <Badge tone="sage">{notice.category}</Badge>
                        <Badge tone="neutral">Audience: {notice.audience}</Badge>
                        {notice.programmeFilter !== 'All' && (
                          <Badge tone="forest">{notice.programmeFilter}</Badge>
                        )}
                      </div>
                      <h3 className="text-base font-semibold font-heading text-ink">
                        {notice.title}
                      </h3>
                      <p className="text-xs text-ink/85 mt-1.5 leading-relaxed">{notice.content}</p>
                      <p className="text-[11px] text-muted mt-2.5">
                        Published by <strong className="text-ink">{notice.publisherName}</strong> ·{' '}
                        {formatDateTime(notice.publishedAt)}
                      </p>
                    </div>
                    {canPublish && user.role === 'hod' && (
                      <button
                        type="button"
                        onClick={() => {
                          deleteNotice(notice.id);
                          pushToast({ title: 'Notice removed', variant: 'info' });
                        }}
                        aria-label="Delete notice"
                        className="p-2 rounded-lg text-muted hover:text-danger hover:bg-danger-soft cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      ) : (
        <Card>
          <CardHeader
            title="Notification Inbox"
            subtitle="Read/unread activity triggered across roles"
            action={
              <Button
                variant="outline"
                size="sm"
                leftIcon={<CheckCheck className="h-3.5 w-3.5" />}
                onClick={() => markAllRead(user.id)}
              >
                Mark all read
              </Button>
            }
          />
          {myNotifs.length === 0 ? (
            <EmptyState title="No notifications" description="Updates from academic workflows appear here." />
          ) : (
            <div className="divide-y divide-border">
              {myNotifs.map((n) => {
                const isRead = n.readBy.includes(user.id);
                return (
                  <div
                    key={n.id}
                    className={`py-3 px-2 rounded-lg flex items-start justify-between gap-3 ${!isRead ? 'bg-sage-soft/40' : ''}`}
                  >
                    <div className="flex items-start gap-2.5">
                      <Bell className={`h-4 w-4 mt-0.5 shrink-0 ${isRead ? 'text-muted' : 'text-gold-dark'}`} />
                      <div>
                        <p className="text-xs font-semibold text-ink">{n.title}</p>
                        <p className="text-xs text-muted mt-0.5">{n.message}</p>
                        <p className="text-[10.5px] text-slate-400 mt-1">{formatDateTime(n.createdAt)}</p>
                      </div>
                    </div>
                    {!isRead && (
                      <Button variant="ghost" size="sm" onClick={() => markRead(n.id, user.id)}>
                        Mark read
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Publish Departmental Notice"
        subtitle="Immediately notifies targeted roles across the prototype."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="pub-notice-form">
              Publish Notice
            </Button>
          </>
        }
      >
        <form id="pub-notice-form" onSubmit={handlePublish} className="space-y-4">
          <Input label="Notice Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select label="Category" value={nCat} onChange={(e) => setNCat(e.target.value as NoticeCategory)}>
              {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Select label="Audience" value={audience} onChange={(e) => setAudience(e.target.value as typeof audience)}>
              <option value="All">All (Students &amp; Staff)</option>
              <option value="Students">Students Only</option>
              <option value="Staff">Staff Only</option>
            </Select>
            <Select
              label="Programme"
              value={programmeFilter}
              onChange={(e) => setProgrammeFilter(e.target.value as typeof programmeFilter)}
            >
              <option value="All">Both BCA &amp; BCS</option>
              <option value="BCA">BCA Only</option>
              <option value="BCS">BCS Only</option>
            </Select>
          </div>
          <Textarea
            label="Notice Content"
            required
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write the official departmental announcement…"
          />
          <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
            <input
              type="checkbox"
              className="accent-forest"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
            />
            Pin this notice to the top of the board
          </label>
        </form>
      </Modal>
    </div>
  );
}
