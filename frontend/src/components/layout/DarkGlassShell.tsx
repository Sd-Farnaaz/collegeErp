import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Briefcase,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  ClipboardCheck,
  FileCheck2,
  FileText,
  FolderOpen,
  GitBranch,
  History,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  Monitor,
  PlaneTakeoff,
  Rocket,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Upload,
  User,
  Users,
  Video,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import { COLLEGE_INFO, NAV_BY_ROLE, type NavItemConfig } from '@/config/constants';
import { useAuthStore } from '@/store/useAuthStore';
import { useErpStore } from '@/store/useErpStore';
import { useNotificationStore } from '@/store/useNotificationStore';
import { useThemeStore, type AccentPalette } from '@/store/useThemeStore';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { endpoints } from '@/services/endpoints';
import { hydrateFromLiveApi } from '@/services/liveSync';
import { cn } from '@/utils/cn';
import { StatusPill, ThemeToggle } from '@/components/glass';

function renderIcon(key: NavItemConfig['iconKey'], className = 'w-4 h-4') {
  switch (key) {
    case 'dashboard': return <LayoutDashboard className={className} />;
    case 'calendar': return <CalendarDays className={className} />;
    case 'clipboard': return <ClipboardCheck className={className} />;
    case 'book': return <BookOpen className={className} />;
    case 'fileCheck': return <FileCheck2 className={className} />;
    case 'timer': return <Timer className={className} />;
    case 'monitor': return <Monitor className={className} />;
    case 'upload': return <Upload className={className} />;
    case 'gitBranch': return <GitBranch className={className} />;
    case 'grid': return <LayoutGrid className={className} />;
    case 'checkSquare': return <CheckSquare className={className} />;
    case 'rocket': return <Rocket className={className} />;
    case 'shield': return <ShieldCheck className={className} />;
    case 'leave': return <PlaneTakeoff className={className} />;
    case 'history': return <History className={className} />;
    case 'users': return <Users className={className} />;
    case 'sliders': return <SlidersHorizontal className={className} />;
    case 'bell': return <Bell className={className} />;
    case 'wrench': return <Wrench className={className} />;
    case 'briefcase': return <Briefcase className={className} />;
    case 'fileText': return <FileText className={className} />;
    case 'folder': return <FolderOpen className={className} />;
    case 'sparkles': return <Sparkles className={className} />;
    case 'video': return <Video className={className} />;
    default: return <Settings className={className} />;
  }
}

let hydratedUserId: string | null = null;

export function DarkGlassShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuthStore();

  useEffect(() => {
    if (!user || !endpoints.isApiMode()) {
      hydratedUserId = null;
      return;
    }
    if (hydratedUserId === user.id) return;
    hydratedUserId = user.id;
    void hydrateFromLiveApi(user.role);
  }, [user]);
  const { db } = useErpStore();
  const { openDrawer, unreadCount } = useNotificationStore();
  const { accent, setAccent } = useThemeStore();
  const online = useOnlineStatus();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingRegCount, setPendingRegCount] = useState(0);

  // Live notification badge for HOD whenever new student registrations arrive
  useEffect(() => {
    if (!user || user.role !== 'hod' || !endpoints.isApiMode()) {
      setPendingRegCount(0);
      return;
    }
    let alive = true;
    const fetchPending = () => {
      void endpoints.auth
        .listRegistrations('Pending')
        .then((res) => {
          if (alive && Array.isArray(res.data)) setPendingRegCount(res.data.length);
        })
        .catch(() => undefined);
    };
    fetchPending();
    const timer = window.setInterval(fetchPending, 30000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [user]);

  const searchResults = useMemo(() => {
    if (!user) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { id: string; title: string; subtitle: string; path: string }[] = [];

    for (const item of NAV_BY_ROLE[user.role]) {
      if (item.label.toLowerCase().includes(q) || item.path.toLowerCase().includes(q)) {
        results.push({ id: `nav-${item.path}`, title: item.label, subtitle: 'Portal Page', path: item.path });
      }
    }

    for (const sub of db.subjects) {
      if (`${sub.code} ${sub.name} ${sub.programme} sem ${sub.semester}`.toLowerCase().includes(q)) {
        results.push({
          id: `sub-${sub.id}`,
          title: `${sub.code} · ${sub.name}`,
          subtitle: `${sub.programme} Sem ${sub.semester} · Subject`,
          path: user.role === 'student' ? '/student/academics' : user.role === 'staff' ? '/staff/teaching-plan' : '/hod/onboarding',
        });
      }
    }

    if (user.role !== 'student') {
      for (const f of db.faculty) {
        if (`${f.name} ${f.employeeId} ${f.email}`.toLowerCase().includes(q)) {
          results.push({
            id: `fac-${f.id}`,
            title: f.name,
            subtitle: `${f.employeeId} · Faculty`,
            path: user.role === 'hod' ? '/hod/onboarding' : '/staff/dashboard',
          });
        }
      }
      for (const st of db.students) {
        if (`${st.name} ${st.prn} ${st.rollNo}`.toLowerCase().includes(q)) {
          results.push({
            id: `stu-${st.id}`,
            title: st.name,
            subtitle: `${st.prn} · ${st.programme} Sem ${st.semester}`,
            path: user.role === 'hod' ? '/hod/onboarding' : '/staff/attendance',
          });
        }
      }
    }

    return results.slice(0, 8);
  }, [searchQuery, user, db.subjects, db.faculty, db.students]);

  if (!user) return null;

  const navItems = NAV_BY_ROLE[user.role];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Clean Deep Burgundy sidebar matching Showcase Sheets 5, 6, 8, 9, 11
  const sidebarContent = (
    <div className="flex flex-col h-full text-[#F7EFE6]">
      <Link to="/" className="flex flex-col items-center text-center px-5 pt-7 pb-5">
        <img
          src={COLLEGE_INFO.logoUrl}
          alt="Maulana Azad College Official Crest"
          className="w-[70px] h-[70px] rounded-full object-cover ring-2 ring-[#C7A56A]/75 shadow-[0_8px_24px_rgba(0,0,0,0.45)] bg-white"
        />
        <div className="mt-3 text-[13.5px] font-semibold text-[#F7EFE6] tracking-tight">
          {COLLEGE_INFO.shortName}
        </div>
        <div className="text-[10.5px] font-medium text-[#E5D9CE]/80 tracking-wide mt-0.5">
          BCA &amp; BCS ERP
        </div>
      </Link>

      <nav className="flex-1 overflow-y-auto px-3.5 py-2 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={`${item.id}-${item.path}`}
            to={item.path}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150 relative',
                isActive
                  ? 'bg-[#641B25] text-[#F7EFE6] border border-[#C7A56A]/35 shadow-[0_8px_20px_-6px_rgba(0,0,0,0.45)]'
                  : 'text-[#E5D9CE]/78 hover:text-[#F7EFE6] hover:bg-white/7 border border-transparent',
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-[#C7A56A]" />
                )}
                <span className={cn(isActive ? 'text-[#E7CE99]' : 'text-[#E5D9CE]/65')}>
                  {renderIcon(item.iconKey)}
                </span>
                <span className="flex-1 truncate">{item.label}</span>
                {user.role === 'hod' && item.path === '/hod/approvals' && pendingRegCount > 0 && (
                  <span
                    className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#C7A56A] text-[#171416] text-[10px] font-bold flex items-center justify-center shrink-0"
                    title={`${pendingRegCount} new student registration(s)`}
                  >
                    {pendingRegCount}
                  </span>
                )}
                {!item.built && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C7A56A]/45 shrink-0" title={`Scheduled for ${item.phase}`} />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="px-3.5 py-4 border-t border-[#C7A56A]/15 space-y-1">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium text-[#E5D9CE]/80 hover:text-[#FCA5A5] hover:bg-[#A33A3A]/22 transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen campus-bg-layer flex">
      {/* Desktop Deep Burgundy Left Rail */}
      <aside className="hidden lg:block w-[256px] shrink-0 glass-rail fixed inset-y-0 left-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/65 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-68 max-w-[82vw] glass-rail h-full z-10 shadow-2xl">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-3 right-3 w-8 h-8 rounded-lg flex items-center justify-center text-[#E5D9CE] hover:bg-white/10"
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-[256px] flex flex-col min-w-0">
        {/* Seamless Glass Topbar matching Showcase Sheets 5, 6, 8, 9, 11 */}
        <header className="sticky top-0 z-20 px-4 sm:px-7 py-3.5 theme-topbar">
          <div className="flex items-center justify-between gap-3 max-w-[1440px] mx-auto">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden w-9 h-9 rounded-xl glass-surface flex items-center justify-center theme-text"
                aria-label="Open navigation"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="relative flex-1 max-w-lg hidden sm:block">
                <Search className="w-4 h-4 theme-text-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setSearchQuery('');
                    if (e.key === 'Enter' && searchResults.length > 0) {
                      navigate(searchResults[0].path);
                      setSearchQuery('');
                    }
                  }}
                  placeholder="Search pages, subjects, teachers or students..."
                  className="w-full h-10 pl-11 pr-4 rounded-full glass-input text-xs"
                />
                {searchQuery.trim().length > 0 && (
                  <div className="absolute left-0 right-0 top-12 rounded-2xl glass-surface-strong border border-gold/35 shadow-2xl overflow-hidden z-50">
                    {searchResults.length === 0 ? (
                      <div className="px-4 py-3 text-xs theme-text-muted">
                        No matches for &ldquo;{searchQuery}&rdquo;
                      </div>
                    ) : (
                      <div className="divide-y divide-white/5 max-h-72 overflow-y-auto">
                        {searchResults.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => {
                              navigate(r.path);
                              setSearchQuery('');
                            }}
                            className="w-full text-left px-4 py-2.5 hover:bg-white/8 transition flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span className="text-xs font-semibold theme-text truncate">{r.title}</span>
                            <span className="text-[10.5px] theme-gold shrink-0">{r.subtitle}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {!online && (
                <StatusPill tone="amber">
                  <WifiOff className="w-3 h-3" /> Offline
                </StatusPill>
              )}

              <button
                onClick={() => {
                  if (user.role === 'hod' && pendingRegCount > 0) {
                    navigate('/hod/approvals');
                  } else {
                    openDrawer();
                  }
                }}
                title={user.role === 'hod' && pendingRegCount > 0 ? `${pendingRegCount} New Student Registration(s) Waiting` : 'Notifications'}
                className="relative w-9 h-9 rounded-full glass-surface flex items-center justify-center theme-text-soft hover:theme-text transition cursor-pointer"
                aria-label="Open notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount(user.role) + (user.role === 'hod' ? pendingRegCount : 0) > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#C7A56A] text-[#171416] text-[9.5px] font-bold flex items-center justify-center ring-2 ring-[#171416]">
                    {unreadCount(user.role) + (user.role === 'hod' ? pendingRegCount : 0)}
                  </span>
                )}
              </button>

              {/* Global Color Accent Palette — Works on Student, Staff & HOD Dashboards in Dark & Light Mode */}
              <div
                className="hidden sm:flex items-center gap-1.5 h-9 px-2.5 rounded-full glass-surface"
                title="Change Dashboard Color Palette"
              >
                {([
                  ['champagne', '#C7A56A', 'Champagne Gold'],
                  ['burgundy', '#A33042', 'Royal Burgundy'],
                  ['emerald', '#39745B', 'Heritage Emerald'],
                ] as [AccentPalette, string, string][]).map(([key, color, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setAccent(key)}
                    title={label}
                    aria-label={label}
                    className={cn(
                      'w-4 h-4 rounded-full cursor-pointer transition-transform border border-white/40',
                      accent === key ? 'scale-125 ring-2 ring-white/75' : 'opacity-65 hover:opacity-100',
                    )}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>

              <ThemeToggle />

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((v) => !v)}
                  className="flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-full glass-surface hover:border-gold/55 transition cursor-pointer"
                  title="Account Menu"
                  aria-expanded={profileMenuOpen}
                >
                  {user.profilePhotoUrl ? (
                    <img
                      src={user.profilePhotoUrl}
                      alt={user.name}
                      className="w-7 h-7 rounded-full object-cover border border-[#C7A56A]/75"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-[#641B25] border border-[#C7A56A]/65 flex items-center justify-center text-[11px] font-bold text-[#F7EFE6]">
                      {user.avatarInitials}
                    </div>
                  )}
                  <div className="hidden sm:block text-left leading-tight">
                    <div className="text-xs font-semibold theme-text truncate max-w-[125px]">{user.name}</div>
                    <div className="text-[10px] theme-gold capitalize">{user.role}</div>
                  </div>
                  <ChevronDown className={cn('w-3.5 h-3.5 theme-text-muted transition-transform', profileMenuOpen && 'rotate-180')} />
                </button>

                {profileMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setProfileMenuOpen(false)}
                      aria-hidden="true"
                    />
                    <div className="absolute right-0 mt-2 w-52 rounded-2xl glass-surface-strong border border-gold/35 shadow-2xl overflow-hidden z-50 p-1.5 space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/profile');
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium theme-text hover:bg-white/10 transition cursor-pointer"
                      >
                        <User className="w-3.5 h-3.5 theme-gold" />
                        Profile &amp; Settings
                      </button>
                      <div className="my-1 border-t theme-border" />
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          handleLogout();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#FCA5A5] hover:bg-[#A33A3A]/25 transition cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Logout
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-7 py-6 max-w-[1440px] w-full mx-auto animate-fade-up">
          {children}
        </main>

        <footer className="px-7 py-3.5 text-[11px] theme-text-muted theme-footer flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            © {new Date().getFullYear()} {COLLEGE_INFO.shortName} ·{' '}
            <span className="theme-gold font-medium">{COLLEGE_INFO.departmentName}</span>
          </span>
          <span className="text-[10px]">{COLLEGE_INFO.campus}, {COLLEGE_INFO.cityShort}</span>
        </footer>
      </div>
    </div>
  );
}
