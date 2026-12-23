import { useMemo, useRef, useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  RotateCcw,
  Search,
  Settings,
  User,
  X,
  CheckCheck,
} from 'lucide-react';
import { useCurrentUser, useErpStore } from '@/store/useErpStore';
import { findNavMeta, NAVIGATION_BY_ROLE, ROLE_LABEL } from '@/routes/navigation';
import { BrandMark } from '@/components/shared/BrandMark';
import { cn } from '@/utils/cn';
import { formatDateTime } from '@/utils/format';

export function DashboardLayout() {
  const user = useCurrentUser();
  const location = useLocation();
  const navigate = useNavigate();

  const sidebarCollapsed = useErpStore((s) => s.sidebarCollapsed);
  const setSidebarCollapsed = useErpStore((s) => s.setSidebarCollapsed);
  const mobileNavOpen = useErpStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useErpStore((s) => s.setMobileNavOpen);
  const notifications = useErpStore((s) => s.db.notifications);
  const settings = useErpStore((s) => s.db.settings);
  const logout = useErpStore((s) => s.logout);
  const resetDemoData = useErpStore((s) => s.resetDemoData);
  const markNotificationRead = useErpStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useErpStore((s) => s.markAllNotificationsRead);
  const pushToast = useErpStore((s) => s.pushToast);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileNavOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
    setSearchOpen(false);
  }, [location.pathname, setMobileNavOpen]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navGroups = useMemo(() => (user ? NAVIGATION_BY_ROLE[user.role] : []), [user]);
  const allNavItems = useMemo(
    () => navGroups.flatMap((g) => g.items.map((item) => ({ ...item, group: g.group }))),
    [navGroups],
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allNavItems.slice(0, 6);
    return allNavItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.keywords ?? '').toLowerCase().includes(q),
    );
  }, [allNavItems, searchQuery]);

  const roleNotifications = useMemo(() => {
    if (!user) return [];
    return notifications.filter(
      (n) =>
        n.targetRoles.includes(user.role) &&
        (!n.targetUserId || n.targetUserId === user.id),
    );
  }, [notifications, user]);

  const unreadCount = useMemo(
    () => (user ? roleNotifications.filter((n) => !n.readBy.includes(user.id)).length : 0),
    [roleNotifications, user],
  );

  const breadcrumb = useMemo(
    () => (user ? findNavMeta(user.role, location.pathname) : { label: 'Overview' }),
    [user, location.pathname],
  );

  if (!user) return null;

  const handleLogout = () => {
    logout();
    pushToast({ title: 'Signed out', description: 'Demo session cleared.', variant: 'info' });
    navigate('/login');
  };

  const handleReset = () => {
    resetDemoData();
    pushToast({ title: 'Demo data reset', description: 'All sample records restored to defaults.', variant: 'success' });
    navigate('/login');
  };

  const settingsPath =
    user.role === 'student'
      ? '/student/settings'
      : user.role === 'staff'
        ? '/staff/settings'
        : '/hod/settings';

  const profilePath = user.role === 'student' ? '/student/profile' : settingsPath;

  const SidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-forest text-white">
      {/* Brand Header */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-white/10 shrink-0">
        <Link to={allNavItems[0]?.path ?? '/'} className="min-w-0">
          <BrandMark collapsed={!isMobile && sidebarCollapsed} light />
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation"
            className="p-1.5 rounded-md text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1 rounded-md text-white/65 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Role tag */}
      {(isMobile || !sidebarCollapsed) && (
        <div className="px-4 py-2.5 border-b border-white/8 shrink-0">
          <p className="text-[10.5px] uppercase tracking-wider text-gold font-semibold">
            {ROLE_LABEL[user.role]}
          </p>
          <p className="text-[11px] text-white/70 truncate mt-0.5">Session {settings.academicSession}</p>
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4" aria-label="Primary navigation">
        {navGroups.map((group) => (
          <div key={group.group}>
            {(isMobile || !sidebarCollapsed) && (
              <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-white/45">
                {group.group}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      title={!isMobile && sidebarCollapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'relative flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors duration-150',
                          !isMobile && sidebarCollapsed && 'justify-center px-2',
                          isActive
                            ? 'bg-forest-light text-white before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-r before:bg-gold'
                            : 'text-white/78 hover:text-white hover:bg-white/8',
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {(isMobile || !sidebarCollapsed) && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer note */}
      <div className="p-3 border-t border-white/10 shrink-0">
        {isMobile || !sidebarCollapsed ? (
          <div className="rounded-lg bg-white/6 px-3 py-2 text-[11px] text-white/75 leading-relaxed">
            <p className="font-medium text-white/90">Simulated Demo Mode</p>
            <p className="mt-0.5">Changes persist in browser LocalStorage only.</p>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className="w-full flex items-center justify-center p-2 rounded-lg text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-ivory">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block sticky top-0 h-screen shrink-0 transition-[width] duration-200 border-r border-forest-dark z-30',
          sidebarCollapsed ? 'w-[70px]' : 'w-[252px]',
        )}
      >
        {SidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-forest-dark/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-[268px] max-w-[85vw] h-full shadow-2xl z-10">
            {SidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-surface border-b border-border px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-border text-ink hover:bg-sage-soft cursor-pointer"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <div className="min-w-0">
              <div className="hidden sm:flex items-center gap-1.5 text-[11.5px] text-muted">
                <span>{ROLE_LABEL[user.role]}</span>
                {breadcrumb.group && (
                  <>
                    <span>/</span>
                    <span>{breadcrumb.group}</span>
                  </>
                )}
              </div>
              <p className="text-sm font-semibold text-ink font-heading truncate">
                {breadcrumb.label}
              </p>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Global Search */}
            <div ref={searchRef} className="relative hidden md:block">
              <Search className="h-3.5 w-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search modules…"
                aria-label="Search accessible modules"
                className="h-9 w-52 lg:w-64 pl-8.5 pr-3 rounded-lg border border-border bg-ivory/70 text-xs text-ink placeholder:text-muted focus:bg-surface focus:border-secondary focus:outline-none transition-colors"
              />
              {searchOpen && (
                <div className="absolute right-0 mt-1.5 w-72 bg-surface border border-border rounded-xl shadow-(--shadow-elevated) py-1.5 z-40">
                  <p className="px-3 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                    Quick Navigate
                  </p>
                  {searchResults.length === 0 ? (
                    <p className="px-3 py-3 text-xs text-muted">No matching modules found.</p>
                  ) : (
                    searchResults.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.path}
                          type="button"
                          onClick={() => {
                            navigate(item.path);
                            setSearchQuery('');
                            setSearchOpen(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-xs hover:bg-sage-soft transition-colors cursor-pointer"
                        >
                          <Icon className="h-3.5 w-3.5 text-forest shrink-0" />
                          <span className="font-medium text-ink truncate">{item.label}</span>
                          <span className="ml-auto text-[10.5px] text-muted shrink-0">{item.group}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Notifications */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="relative h-9 w-9 rounded-lg border border-border bg-surface hover:bg-sage-soft flex items-center justify-center text-ink transition-colors cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4.5 min-w-[18px] px-1 rounded-full bg-danger text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-surface border border-border rounded-xl shadow-(--shadow-elevated) z-40 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-ivory/70">
                    <div>
                      <p className="text-xs font-semibold text-ink font-heading">Notifications</p>
                      <p className="text-[11px] text-muted">{unreadCount} unread updates</p>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllNotificationsRead(user.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-secondary hover:underline cursor-pointer"
                      >
                        <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-border/70">
                    {roleNotifications.length === 0 ? (
                      <p className="p-4 text-xs text-muted text-center">No notifications right now.</p>
                    ) : (
                      roleNotifications.slice(0, 8).map((n) => {
                        const isRead = n.readBy.includes(user.id);
                        return (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              markNotificationRead(n.id, user.id);
                              setNotifOpen(false);
                              if (n.linkTo) navigate(n.linkTo);
                            }}
                            className={cn(
                              'w-full text-left px-4 py-3 hover:bg-sage-soft/60 transition-colors cursor-pointer flex gap-2.5',
                              !isRead && 'bg-sage-soft/35',
                            )}
                          >
                            <span
                              className={cn(
                                'h-2 w-2 rounded-full mt-1.5 shrink-0',
                                isRead ? 'bg-transparent' : 'bg-gold',
                              )}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-ink truncate">{n.title}</p>
                              <p className="text-[11.5px] text-muted mt-0.5 line-clamp-2">{n.message}</p>
                              <p className="text-[10.5px] text-slate-400 mt-1">{formatDateTime(n.createdAt)}</p>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-lg border border-border bg-surface hover:bg-sage-soft transition-colors cursor-pointer"
              >
                <div className="h-7 w-7 rounded-md bg-forest text-gold text-[11px] font-bold flex items-center justify-center shrink-0">
                  {user.avatarInitials}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-xs font-semibold text-ink truncate max-w-[130px]">{user.name}</p>
                  <p className="text-[10.5px] text-muted capitalize">{user.role}</p>
                </div>
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-surface border border-border rounded-xl shadow-(--shadow-elevated) py-1.5 z-40">
                  <div className="px-3.5 py-2.5 border-b border-border">
                    <p className="text-xs font-semibold text-ink truncate">{user.name}</p>
                    <p className="text-[11px] text-muted truncate">{user.email}</p>
                    <p className="text-[10.5px] text-secondary mt-0.5 font-medium">{user.department}</p>
                  </div>
                  <Link
                    to={profilePath}
                    className="flex items-center gap-2 px-3.5 py-2 text-xs text-ink hover:bg-sage-soft"
                  >
                    <User className="h-3.5 w-3.5 text-muted" /> Profile
                  </Link>
                  <Link
                    to={settingsPath}
                    className="flex items-center gap-2 px-3.5 py-2 text-xs text-ink hover:bg-sage-soft"
                  >
                    <Settings className="h-3.5 w-3.5 text-muted" /> Settings
                  </Link>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-ink hover:bg-sage-soft cursor-pointer text-left"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-muted" /> Reset Demo Data
                  </button>
                  <div className="border-t border-border mt-1 pt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-danger hover:bg-danger-soft cursor-pointer text-left font-medium"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-5 lg:p-6 max-w-[1440px] w-full mx-auto animate-fade-in">
          <Outlet />
        </main>

        {/* Subtle Institutional Footer */}
        <footer className="px-4 lg:px-6 py-3 border-t border-border text-[11px] text-muted flex flex-wrap items-center justify-between gap-2 no-print">
          <span>
            {settings.collegeName}, {settings.city} · {settings.departmentName}
          </span>
          <span>Frontend Prototype · Simulated Client-Side Data (ASP.NET Core Ready)</span>
        </footer>
      </div>
    </div>
  );
}
