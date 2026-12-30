import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  List,
  Megaphone,
  Pin,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  EmptyState,
  GlassButton,
  GlassCard,
  GlassModal,
  SectionHeader,
  StatusPill,
} from '@/components/glass';
import { parseProblemDetails } from '@/services/apiClient';
import {
  endpoints,
  type BackendHolidayDto,
  type BackendNoticeDto,
} from '@/services/endpoints';
import { useToastStore } from '@/store/useToastStore';
import { cn } from '@/utils/cn';

const NOTICE_CATEGORIES: BackendNoticeDto['category'][] = [
  'Pinned',
  'Academic',
  'Attendance',
  'Timetable',
  'Assignment',
  'Exam',
  'Event',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function HodNoticesCalendarPage() {
  const pushToast = useToastStore((s) => s.pushToast);

  const [tab, setTab] = useState<'notices' | 'calendar'>('notices');
  const [loading, setLoading] = useState(() => endpoints.isApiMode());
  const [liveConnected, setLiveConnected] = useState(false);

  const [notices, setNotices] = useState<BackendNoticeDto[]>([]);
  const [holidays, setHolidays] = useState<BackendHolidayDto[]>([]);
  const [receiptCounts, setReceiptCounts] = useState<Record<string, number>>({});
  const [receiptModal, setReceiptModal] = useState<{
    notice: BackendNoticeDto;
    readCount: number;
    totalDeptUsers: number;
  } | null>(null);

  // Notice composer state
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeCategory, setNoticeCategory] = useState<BackendNoticeDto['category']>('Pinned');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticePinned, setNoticePinned] = useState(true);
  const [postingNotice, setPostingNotice] = useState(false);
  const [noticeError, setNoticeError] = useState('');

  // Holiday composer & view state
  const [calendarView, setCalendarView] = useState<'list' | 'month'>('month');
  const [activeMonth, setActiveMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [hDate, setHDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [hLabel, setHLabel] = useState('');
  const [hType, setHType] = useState<BackendHolidayDto['eventType']>('Holiday');
  const [holidayError, setHolidayError] = useState('');
  const [savingHoliday, setSavingHoliday] = useState(false);

  // Confirmations
  const [pendingHoliday, setPendingHoliday] = useState<{
    holidayDate: string;
    label: string;
    eventType: BackendHolidayDto['eventType'];
    blocksLectures: boolean;
  } | null>(null);
  const [deletingHoliday, setDeletingHoliday] = useState<BackendHolidayDto | null>(null);
  const [deletingNotice, setDeletingNotice] = useState<BackendNoticeDto | null>(null);

  const loadData = useCallback(async () => {
    if (!endpoints.isApiMode()) {
      setLiveConnected(false);
      return;
    }

    setLoading(true);
    try {
      const [nRes, hRes] = await Promise.all([
        endpoints.notices.list(),
        endpoints.holidays.list(activeMonth.getFullYear()),
      ]);
      const noticeList = Array.isArray(nRes.data) ? nRes.data : [];
      const holidayList = Array.isArray(hRes.data) ? hRes.data : [];
      setNotices(noticeList);
      setHolidays(holidayList);
      setLiveConnected(true);
    } catch (err) {
      const problem = parseProblemDetails(err);
      setLiveConnected(false);
      pushToast({
        title: 'Could not load notices or calendar',
        description: problem.detail,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [activeMonth, pushToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleLoadReceiptCount = async (notice: BackendNoticeDto) => {
    try {
      const res = await endpoints.notices.getReceipts(notice.id);
      const data = res.data as { count?: number; readCount?: number; totalDeptUsers?: number; receipts?: unknown[] } | unknown[];
      const count = Array.isArray(data)
        ? data.length
        : Number(data?.readCount ?? data?.count ?? data?.receipts?.length ?? 0);
      const totalUsers = Array.isArray(data) ? count : Number(data?.totalDeptUsers ?? count);
      setReceiptCounts((prev) => ({ ...prev, [notice.id]: count }));
      setReceiptModal({ notice, readCount: count, totalDeptUsers: totalUsers });
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    }
  };

  const handlePostNotice = async () => {
    setNoticeError('');
    if (noticeTitle.trim().length < 4) {
      setNoticeError('Enter a notice headline (at least 4 characters).');
      return;
    }
    if (noticeBody.trim().length < 10) {
      setNoticeError('Write the notice message (at least 10 characters).');
      return;
    }

    const payload = {
      title: noticeTitle.trim(),
      body: noticeBody.trim(),
      category: noticeCategory,
      pinned: noticePinned,
    };

    setPostingNotice(true);
    try {
      if (endpoints.isApiMode()) {
        const res = await endpoints.notices.create(payload);
        setNotices((prev) => [res.data, ...prev]);
      } else {
        setNotices((prev) => [
          {
            id: `nt-${Date.now()}`,
            ...payload,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      setNoticeTitle('');
      setNoticeBody('');
      pushToast({ title: 'Department notice published', variant: 'success' });
    } catch (err) {
      const problem = parseProblemDetails(err);
      setNoticeError(problem.detail);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    } finally {
      setPostingNotice(false);
    }
  };

  const handleDeleteNotice = async () => {
    if (!deletingNotice) return;
    try {
      if (endpoints.isApiMode()) {
        await endpoints.notices.remove(deletingNotice.id);
      }
      setNotices((prev) => prev.filter((n) => n.id !== deletingNotice.id));
      pushToast({ title: 'Notice deleted', variant: 'info' });
      setDeletingNotice(null);
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    }
  };

  const commitHoliday = async (payload: {
    holidayDate: string;
    label: string;
    eventType: BackendHolidayDto['eventType'];
    blocksLectures: boolean;
  }) => {
    setSavingHoliday(true);
    try {
      if (endpoints.isApiMode()) {
        const res = await endpoints.holidays.create(payload);
        setHolidays((prev) => [...prev, res.data].sort((a, b) => a.holidayDate.localeCompare(b.holidayDate)));
      } else {
        setHolidays((prev) =>
          [...prev, { id: `hol-${Date.now()}`, ...payload }].sort((a, b) =>
            a.holidayDate.localeCompare(b.holidayDate),
          ),
        );
      }
      setHLabel('');
      setPendingHoliday(null);
      pushToast({
        title: `${payload.label} added`,
        description: payload.blocksLectures ? 'Lectures & attendance are blocked on this date.' : undefined,
        variant: payload.blocksLectures ? 'warning' : 'success',
      });
    } catch (err) {
      const problem = parseProblemDetails(err);
      setHolidayError(problem.detail);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    } finally {
      setSavingHoliday(false);
    }
  };

  const handleRequestAddHoliday = () => {
    setHolidayError('');
    if (!hDate || !hLabel.trim()) {
      setHolidayError('Choose a date and enter a holiday or event name.');
      return;
    }
    const payload = {
      holidayDate: hDate,
      label: hLabel.trim(),
      eventType: hType,
      blocksLectures: hType === 'Holiday',
    };
    if (hType === 'Holiday') {
      setPendingHoliday(payload);
    } else {
      void commitHoliday(payload);
    }
  };

  const handleDeleteHoliday = async () => {
    if (!deletingHoliday) return;
    try {
      if (endpoints.isApiMode()) {
        await endpoints.holidays.remove(deletingHoliday.id);
      }
      setHolidays((prev) => prev.filter((h) => h.id !== deletingHoliday.id));
      pushToast({ title: `Removed ${deletingHoliday.label}`, variant: 'info' });
      setDeletingHoliday(null);
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    }
  };

  // Month grid calculation
  const monthGrid = useMemo(() => {
    const year = activeMonth.getFullYear();
    const month = activeMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < firstDay; i++) cells.push({ day: null, iso: null });
    for (let d = 1; d <= totalDays; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso });
    }
    return cells;
  }, [activeMonth]);

  const holidayByDate = useMemo(() => {
    const map = new Map<string, BackendHolidayDto[]>();
    for (const h of holidays) {
      const key = h.holidayDate.slice(0, 10);
      map.set(key, [...(map.get(key) ?? []), h]);
    }
    return map;
  }, [holidays]);

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Broadcast & Calendar"
        title="Notices, Holidays & Academic Calendar"
        subtitle="Publish pinned department circulars with read receipts, and manage official holidays that automatically block scheduled lectures."
        actions={
          <>
            <StatusPill tone={liveConnected ? 'green' : 'gold'}>
              {liveConnected ? 'Connected' : endpoints.isApiMode() ? 'Offline / Retrying' : 'Preview Mode'}
            </StatusPill>
            <GlassButton
              variant="ghost"
              size="sm"
              loading={loading}
              icon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={() => void loadData()}
            >
              Refresh
            </GlassButton>
          </>
        }
      />

      {/* Tabs */}
      <GlassCard className="p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTab('notices')}
            className={cn(
              'inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition',
              tab === 'notices' ? 'btn-burgundy border border-gold/45' : 'theme-chip theme-text-muted hover:theme-text',
            )}
          >
            <Megaphone className="w-3.5 h-3.5" /> Department Notices ({notices.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('calendar')}
            className={cn(
              'inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition',
              tab === 'calendar' ? 'btn-burgundy border border-gold/45' : 'theme-chip theme-text-muted hover:theme-text',
            )}
          >
            <CalendarDays className="w-3.5 h-3.5" /> Holidays &amp; Calendar ({holidays.length})
          </button>
        </div>
      </GlassCard>

      {tab === 'notices' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Composer */}
          <GlassCard className="lg:col-span-5 space-y-3.5 h-fit">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 theme-gold" />
              <h2 className="text-base font-bold theme-text">Publish Department Notice</h2>
            </div>

            {noticeError && (
              <div role="alert" className="rounded-xl border border-status-red/50 bg-status-red/15 px-3 py-2 text-xs text-[#FCA5A5]">
                {noticeError}
              </div>
            )}

            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold theme-text-soft">Headline *</span>
              <input
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                placeholder="e.g., Practical Exam Schedule Published"
                className="w-full h-10 px-3 rounded-xl glass-input"
              />
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold theme-text-soft">Category</span>
              <select
                value={noticeCategory}
                onChange={(e) => setNoticeCategory(e.target.value as BackendNoticeDto['category'])}
                className="w-full h-10 px-3 rounded-xl glass-input"
              >
                {NOTICE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold theme-text-soft">Message *</span>
              <textarea
                rows={4}
                value={noticeBody}
                onChange={(e) => setNoticeBody(e.target.value)}
                placeholder="Write clear instructions for students and faculty…"
                className="w-full p-3 rounded-xl glass-input resize-none"
              />
            </label>

            <div className="flex items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-2 text-xs theme-text-soft cursor-pointer">
                <input
                  type="checkbox"
                  checked={noticePinned}
                  onChange={(e) => setNoticePinned(e.target.checked)}
                  className="w-4 h-4 accent-[#C7A56A]"
                />
                <Pin className="w-3.5 h-3.5 theme-gold" /> Pin to top
              </label>
              <GlassButton variant="primary" size="sm" loading={postingNotice} onClick={() => void handlePostNotice()}>
                Publish Notice
              </GlassButton>
            </div>
          </GlassCard>

          {/* Published Notices */}
          <div className="lg:col-span-7 space-y-3">
            {notices.length === 0 ? (
              <EmptyState
                icon={<Megaphone className="w-5 h-5" />}
                title="No department notices published"
                description="Use the composer on the left to publish your first announcement."
              />
            ) : (
              notices.map((n) => (
                <GlassCard key={n.id} variant={n.pinned ? 'gold' : 'default'} className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      {n.pinned && (
                        <StatusPill tone="burgundy">
                          <Pin className="w-3 h-3" /> Pinned
                        </StatusPill>
                      )}
                      <StatusPill tone="gold">{n.category}</StatusPill>
                      {n.createdAt && (
                        <span className="text-[11px] theme-text-muted">
                          {new Date(n.createdAt).toLocaleDateString('en-IN')}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeletingNotice(n)}
                      aria-label={`Delete ${n.title}`}
                      className="w-8 h-8 rounded-lg theme-chip flex items-center justify-center theme-text-muted hover:text-[#FCA5A5] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <h3 className="text-sm font-bold theme-text">{n.title}</h3>
                  <p className="text-xs theme-text-soft leading-relaxed">{n.body}</p>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t theme-border text-[11px]">
                    <span className="theme-text-muted">
                      Read Receipts:{' '}
                      <strong className="theme-gold">
                        {receiptCounts[n.id] !== undefined ? `${receiptCounts[n.id]} read` : 'Click to check'}
                      </strong>
                    </span>
                    {endpoints.isApiMode() && (
                      <GlassButton variant="ghost" size="sm" onClick={() => void handleLoadReceiptCount(n)}>
                        Check Receipts
                      </GlassButton>
                    )}
                  </div>
                </GlassCard>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Add Holiday Bar */}
          <GlassCard className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-sm font-bold theme-text">Add Holiday, Exam, or Event</h2>
              <div className="inline-flex rounded-xl theme-chip p-0.5">
                <button
                  type="button"
                  onClick={() => setCalendarView('month')}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer',
                    calendarView === 'month' ? 'bg-burgundy text-[#F7EFE6]' : 'theme-text-muted',
                  )}
                >
                  <CalendarDays className="w-3.5 h-3.5" /> Month
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarView('list')}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer',
                    calendarView === 'list' ? 'bg-burgundy text-[#F7EFE6]' : 'theme-text-muted',
                  )}
                >
                  <List className="w-3.5 h-3.5" /> List
                </button>
              </div>
            </div>

            {holidayError && (
              <div role="alert" className="rounded-xl border border-status-red/50 bg-status-red/15 px-3 py-2 text-xs text-[#FCA5A5]">
                {holidayError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs">
              <input
                type="date"
                value={hDate}
                onChange={(e) => setHDate(e.target.value)}
                className="sm:col-span-3 h-10 px-3 rounded-xl glass-input"
              />
              <input
                value={hLabel}
                onChange={(e) => setHLabel(e.target.value)}
                placeholder="Holiday / Exam / Event title"
                className="sm:col-span-5 h-10 px-3 rounded-xl glass-input"
              />
              <select
                value={hType}
                onChange={(e) => setHType(e.target.value as BackendHolidayDto['eventType'])}
                className="sm:col-span-2 h-10 px-3 rounded-xl glass-input"
              >
                <option value="Holiday">Holiday</option>
                <option value="Exam">Exam</option>
                <option value="Event">Event</option>
              </select>
              <GlassButton
                variant="primary"
                size="md"
                loading={savingHoliday}
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={handleRequestAddHoliday}
                className="sm:col-span-2"
              >
                Add
              </GlassButton>
            </div>
          </GlassCard>

          {/* Month Grid or List */}
          {calendarView === 'month' ? (
            <GlassCard className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <GlassButton
                  variant="ghost"
                  size="sm"
                  icon={<ChevronLeft className="w-4 h-4" />}
                  onClick={() =>
                    setActiveMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))
                  }
                >
                  Prev
                </GlassButton>
                <h3 className="text-base font-bold theme-text">
                  {activeMonth.toLocaleString('en-IN', { month: 'long', year: 'numeric' })}
                </h3>
                <GlassButton
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setActiveMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))
                  }
                >
                  Next <ChevronRight className="w-4 h-4" />
                </GlassButton>
              </div>

              <div className="overflow-x-auto">
                <div className="grid grid-cols-7 gap-1.5 min-w-[540px]">
                  {WEEKDAYS.map((day) => (
                    <div key={day} className="text-center text-[10.5px] font-semibold uppercase tracking-wider theme-gold py-1">
                      {day}
                    </div>
                  ))}
                  {monthGrid.map((cell, idx) => {
                    const items = cell.iso ? holidayByDate.get(cell.iso) ?? [] : [];
                    return (
                      <div
                        key={cell.iso ?? `empty-${idx}`}
                        className={cn(
                          'min-h-[76px] rounded-xl p-2 border text-xs flex flex-col gap-1',
                          cell.day ? 'theme-sub theme-border' : 'border-transparent opacity-30',
                          items.some((i) => i.blocksLectures) && 'border-status-red/50 bg-status-red/10',
                        )}
                      >
                        {cell.day && (
                          <span className="font-semibold theme-text tabular-nums">{cell.day}</span>
                        )}
                        {items.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setDeletingHoliday(item)}
                            title="Click to remove"
                            className={cn(
                              'text-left text-[10px] font-medium px-1.5 py-0.5 rounded-md truncate cursor-pointer',
                              item.blocksLectures
                                ? 'bg-status-red/25 text-[#FCA5A5]'
                                : 'bg-gold/20 text-gold-bright',
                            )}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>
            </GlassCard>
          ) : holidays.length === 0 ? (
            <EmptyState
              icon={<CalendarDays className="w-5 h-5" />}
              title="No calendar entries yet"
              description="Add official college holidays, exam windows, or events above."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {holidays.map((h) => (
                <GlassCard key={h.id} padding="sm" className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <StatusPill tone={h.blocksLectures ? 'red' : h.eventType === 'Exam' ? 'amber' : 'gold'}>
                        {h.blocksLectures ? 'Blocks Lectures' : h.eventType}
                      </StatusPill>
                      <span className="text-[11px] font-mono theme-text-muted">{h.holidayDate.slice(0, 10)}</span>
                    </div>
                    <div className="text-sm font-semibold theme-text mt-1 truncate">{h.label}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeletingHoliday(h)}
                    aria-label={`Remove ${h.label}`}
                    className="w-8 h-8 rounded-lg theme-chip flex items-center justify-center theme-text-muted hover:text-[#FCA5A5] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </GlassCard>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Confirm Sudden Holiday */}
      <GlassModal
        open={Boolean(pendingHoliday)}
        onClose={() => setPendingHoliday(null)}
        title="Confirm Official Holiday"
        subtitle={pendingHoliday?.label}
        size="sm"
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setPendingHoliday(null)}>
              Cancel
            </GlassButton>
            <GlassButton
              variant="danger"
              size="sm"
              loading={savingHoliday}
              onClick={() => pendingHoliday && void commitHoliday(pendingHoliday)}
            >
              Confirm &amp; Block Lectures
            </GlassButton>
          </>
        }
      >
        <p className="text-xs theme-text-soft leading-relaxed">
          Marking <strong>{pendingHoliday?.holidayDate}</strong> as an official holiday automatically hides scheduled classes and blocks attendance marking for that date.
        </p>
      </GlassModal>

      {/* Confirm Delete Holiday */}
      <GlassModal
        open={Boolean(deletingHoliday)}
        onClose={() => setDeletingHoliday(null)}
        title="Remove Calendar Entry?"
        subtitle={deletingHoliday ? `${deletingHoliday.label} · ${deletingHoliday.holidayDate.slice(0, 10)}` : undefined}
        size="sm"
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setDeletingHoliday(null)}>
              Cancel
            </GlassButton>
            <GlassButton variant="danger" size="sm" onClick={() => void handleDeleteHoliday()}>
              Remove
            </GlassButton>
          </>
        }
      >
        <p className="text-xs theme-text-soft">
          This removes the calendar entry immediately. Scheduled lectures on that date will no longer be blocked.
        </p>
      </GlassModal>

      {/* Confirm Delete Notice */}
      <GlassModal
        open={Boolean(deletingNotice)}
        onClose={() => setDeletingNotice(null)}
        title="Delete Department Notice?"
        subtitle={deletingNotice?.title}
        size="sm"
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setDeletingNotice(null)}>
              Cancel
            </GlassButton>
            <GlassButton variant="danger" size="sm" onClick={() => void handleDeleteNotice()}>
              Delete Notice
            </GlassButton>
          </>
        }
      >
        <p className="text-xs theme-text-soft">
          Students and faculty will no longer see this circular once deleted.
        </p>
      </GlassModal>

      {/* Notice Read Receipts Modal */}
      <GlassModal
        open={Boolean(receiptModal)}
        onClose={() => setReceiptModal(null)}
        title="Notice Read Receipts"
        subtitle={receiptModal?.notice.title}
        size="sm"
        footer={
          <GlassButton variant="gold" size="sm" onClick={() => setReceiptModal(null)}>
            Close
          </GlassButton>
        }
      >
        {receiptModal && (() => {
          const total = Math.max(receiptModal.totalDeptUsers, receiptModal.readCount, 1);
          const pct = Math.round((receiptModal.readCount / total) * 100);
          const unread = Math.max(0, receiptModal.totalDeptUsers - receiptModal.readCount);
          return (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl theme-sub border theme-border p-3">
                  <div className="text-lg font-bold theme-gold tabular-nums">{receiptModal.readCount}</div>
                  <div className="text-[10px] theme-text-muted mt-0.5">Read</div>
                </div>
                <div className="rounded-xl theme-sub border theme-border p-3">
                  <div className="text-lg font-bold theme-text tabular-nums">{unread}</div>
                  <div className="text-[10px] theme-text-muted mt-0.5">Unread</div>
                </div>
                <div className="rounded-xl theme-sub border theme-border p-3">
                  <div className="text-lg font-bold theme-text tabular-nums">{receiptModal.totalDeptUsers}</div>
                  <div className="text-[10px] theme-text-muted mt-0.5">Dept Total</div>
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] theme-text-muted">
                  <span>Acknowledgement Rate</span>
                  <strong className="theme-text">{pct}%</strong>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full bg-[#C7A56A]" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <p className="text-[11px] theme-text-muted leading-relaxed">
                {receiptModal.notice.body}
              </p>
            </div>
          );
        })()}
      </GlassModal>
    </div>
  );
}
