import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  ClipboardCheck,
  FileText,
  Megaphone,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useNotificationStore, type NotifCategory } from '@/store/useNotificationStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import { cn } from '@/utils/cn';
import { GlassButton, StatusPill } from './GlassPrimitives';

const FILTERS: ('All' | 'Unread' | NotifCategory)[] = ['All', 'Unread', 'Tasks', 'Attendance', 'Circulars'];

function categoryIcon(cat: NotifCategory) {
  switch (cat) {
    case 'Attendance':
      return <ClipboardCheck className="w-4 h-4 text-[#E7CE99]" />;
    case 'Tasks':
      return <FileText className="w-4 h-4 text-[#FCD48B]" />;
    case 'Circulars':
      return <Megaphone className="w-4 h-4 text-[#9EE8C6]" />;
    default:
      return <ShieldCheck className="w-4 h-4 text-[#C7A56A]" />;
  }
}

export function NotificationDrawer() {
  const { items, drawerOpen, closeDrawer, markRead, markAllRead, removeOne, clearRead } = useNotificationStore();
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.pushToast);
  const navigate = useNavigate();
  const [filter, setFilter] = useState<'All' | 'Unread' | NotifCategory>('All');

  const roleKey = user ? user.role : 'public';

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen, closeDrawer]);

  const roleItems = useMemo(() => items.filter((n) => n.roles.includes(roleKey)), [items, roleKey]);
  const unread = useMemo(() => roleItems.filter((n) => !n.read).length, [roleItems]);
  const filtered = useMemo(() => {
    if (filter === 'All') return roleItems;
    if (filter === 'Unread') return roleItems.filter((n) => !n.read);
    return roleItems.filter((n) => n.category === filter);
  }, [roleItems, filter]);

  if (!drawerOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs transition-opacity"
        onClick={closeDrawer}
      />

      {/* Frosted Glass Drawer */}
      <aside className="relative z-10 w-full max-w-md h-full glass-surface-strong rounded-none rounded-l-3xl border-y-0 border-r-0 flex flex-col animate-fade-up shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b theme-border flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl btn-burgundy flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold theme-text">Notifications</h2>
                {unread > 0 && <StatusPill tone="gold">{unread} Unread</StatusPill>}
              </div>
              <p className="text-[11px] theme-text-muted">
                {user ? `${user.name} · ${user.role.toUpperCase()} Alerts` : 'Department Circulars & Updates'}
              </p>
            </div>
          </div>
          <button
            onClick={closeDrawer}
            aria-label="Close notifications"
            className="w-8 h-8 rounded-full theme-chip flex items-center justify-center theme-text-muted hover:theme-text cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Chips */}
        <div className="px-5 py-3 border-b theme-border flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                'px-3 py-1.5 rounded-full text-[11px] font-semibold transition cursor-pointer whitespace-nowrap',
                filter === f ? 'btn-burgundy' : 'theme-chip theme-text-muted hover:theme-text',
              )}
            >
              {f}
            </button>
          ))}
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-12 h-12 rounded-2xl theme-chip flex items-center justify-center mx-auto mb-3 theme-gold">
                <Bell className="w-5 h-5" />
              </div>
              <div className="text-sm font-semibold theme-text">All caught up!</div>
              <p className="text-xs theme-text-muted mt-1">No notifications match this filter.</p>
            </div>
          ) : (
            filtered.map((n) => (
              <div
                key={n.id}
                onClick={() => {
                  if (!n.read) markRead(n.id);
                  if (n.linkTo) {
                    closeDrawer();
                    navigate(n.linkTo);
                  }
                }}
                className={cn(
                  'rounded-2xl p-3.5 border transition cursor-pointer group relative',
                  n.read
                    ? 'theme-sub theme-border opacity-80 hover:opacity-100'
                    : 'glass-kpi-gold hover:translate-x-[-2px]',
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#4A111A] border border-[#C7A56A]/40 flex items-center justify-center shrink-0 mt-0.5">
                    {categoryIcon(n.category)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-semibold theme-text leading-snug">
                        {!n.read && (
                          <span className="inline-block w-2 h-2 rounded-full bg-[#C7A56A] mr-1.5 align-middle" />
                        )}
                        {n.title}
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeOne(n.id);
                        }}
                        aria-label="Remove notification"
                        className="opacity-0 group-hover:opacity-100 theme-text-muted hover:text-[#DC2626] p-0.5 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] theme-text-muted mt-1 leading-relaxed">{n.message}</p>
                    <div className="flex items-center justify-between mt-2 text-[10px]">
                      <span className="theme-gold font-medium">{n.category}</span>
                      <span className="theme-text-muted">{n.timeLabel}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t theme-border flex items-center justify-between gap-2">
          <GlassButton
            variant="ghost"
            size="sm"
            icon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={() => {
              clearRead(roleKey);
              pushToast({ title: 'Cleared read notifications', variant: 'info' });
            }}
          >
            Clear Read
          </GlassButton>
          <GlassButton
            variant="primary"
            size="sm"
            disabled={unread === 0}
            icon={<CheckCheck className="w-3.5 h-3.5" />}
            onClick={() => {
              markAllRead(roleKey);
              pushToast({ title: 'All notifications marked as read', variant: 'success' });
            }}
          >
            Mark All Read
          </GlassButton>
        </div>
      </aside>
    </div>
  );
}
