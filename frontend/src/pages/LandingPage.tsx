import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Bell,
  BookMarked,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronRight,
  Compass,
  Download,
  ExternalLink,
  FlaskConical,
  GraduationCap,
  Leaf,
  Lock,
  Mail,
  MapPin,
  Menu,
  Phone,
  Pin,
  QrCode,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { COLLEGE_INFO, ROLE_HOME } from '@/config/constants';
import { useErpStore } from '@/store/useErpStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useThemeStore } from '@/store/useThemeStore';
import { useNotificationStore } from '@/store/useNotificationStore';
import { useAdmissionPosterStore } from '@/store/useAdmissionPosterStore';
import { GlassCard, StatusPill, ThemeToggle } from '@/components/glass';
import type { UserRole } from '@/types/erp';

const ROLE_CARDS: {
  role: UserRole;
  title: string;
  subtitle: string;
  icon: typeof GraduationCap;
}[] = [
  { role: 'student', title: 'Student', subtitle: 'Access your dashboard', icon: GraduationCap },
  { role: 'staff', title: 'Faculty', subtitle: 'Manage your work', icon: Users },
  { role: 'hod', title: 'HOD', subtitle: 'Monitor department', icon: ShieldCheck },
];

const COLLEGE_HIGHLIGHTS = [
  {
    icon: BookMarked,
    tag: 'Library',
    title: 'Knowledge Resource Centre',
    description:
      'Houses over 70,000 volumes, national & international journals, competitive exam study corners, departmental libraries, and National Digital Library (NDL) e-resources.',
  },
  {
    icon: FlaskConical,
    tag: '28 Labs',
    title: 'Laboratories & Smart Classrooms',
    description:
      '28 well-equipped laboratories including dedicated Computer Science & IT labs, a language lab, ICT-enabled smart classrooms, and audio-visual seminar halls.',
  },
  {
    icon: Trophy,
    tag: '1.68 Hectares',
    title: 'Naval Tata Stadium & Sports',
    description:
      'Expansive 1.68-hectare playground hosting cricket, football, and athletics alongside indoor gaming infrastructure and a modern gymnasium.',
  },
  {
    icon: ShieldCheck,
    tag: 'Youth Wings',
    title: 'NCC & NSS Units',
    description:
      'Active NCC training cadets for B & C certificates and NSS units driving Swachh Bharat cleanliness drives, tree plantations, health check-ups & social camps.',
  },
  {
    icon: Leaf,
    tag: 'Eco Award',
    title: 'Green & Heritage Campus',
    description:
      'Honored with the District Green Champion Award, featuring heritage Indo-Saracenic architecture, botanical gardens, lawns, Wi-Fi, hostel & primary medical care.',
  },
  {
    icon: Compass,
    tag: 'Student Support',
    title: 'Scholarships & Placement Cell',
    description:
      'Facilitates National Scholarship Portal (NSP), State & Minority scholarships, plus a dedicated Career Counseling & Placement Cell connecting students to IT recruiters.',
  },
];

const ACCREDITATION_STRIP = [
  `Est. ${COLLEGE_INFO.established}`,
  COLLEGE_INFO.accreditation,
  COLLEGE_INFO.affiliation,
  'District Green Champion Awardee',
  'Recognized Minority Institution · Rauza Bagh',
];

export function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const mode = useThemeStore((s) => s.mode);
  const { openDrawer, unreadCount } = useNotificationStore();
  const notices = useErpStore((s) => s.db.publicNotices);
  const admissionPosters = useAdmissionPosterStore((s) => s.posters).filter((p) => p.published);
  const syncPublicPosters = useAdmissionPosterStore((s) => s.syncPublicPosters);
  const [mobileMenu, setMobileMenu] = useState(false);

  useEffect(() => {
    void syncPublicPosters();
  }, [syncPublicPosters]);

  const isLight = mode === 'light';
  const bellUnread = unreadCount(user ? user.role : 'public');

  const handleRoleSelect = (role: UserRole) => {
    if (user && user.role === role && !user.mustResetPassword) {
      navigate(ROLE_HOME[role]);
    } else {
      navigate(`/login?role=${role}`);
    }
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--app-bg)', color: 'var(--text-main)' }}>
      {/* ================= HERO — FAITHFUL TO SHOWCASE PDF SHEET 3 ================= */}
      <section id="home" className="relative min-h-[100svh] hero-campus-backdrop flex flex-col justify-between">
        {/* Sleek Floating Institutional Glass Header */}
        <header className="sticky top-0 z-30 w-full px-3 sm:px-6 pt-3">
          <div
            className={`max-w-7xl mx-auto px-4 sm:px-6 h-[74px] rounded-2xl border backdrop-blur-xl shadow-[0_12px_36px_-12px_rgba(0,0,0,0.45)] flex items-center justify-between gap-3 transition-all ${
              isLight
                ? 'bg-[#FFFDF9]/82 border-[#641B25]/18'
                : 'bg-[#1B1215]/72 border-[#C7A56A]/30'
            }`}
          >
            {/* Crest + Official Department Name */}
            <a href="#home" className="flex items-center gap-3 min-w-0">
              <img
                src={COLLEGE_INFO.logoUrl}
                alt="Maulana Azad College Official Emblem"
                className="w-11 h-11 sm:w-12 sm:h-12 rounded-full object-cover bg-white ring-2 ring-[#C7A56A]/85 shadow-[0_6px_18px_rgba(0,0,0,0.35)] shrink-0"
              />
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-sm sm:text-[16px] font-bold tracking-tight truncate ${
                      isLight ? 'text-[#241317]' : 'text-[#F7EFE6]'
                    }`}
                  >
                    {COLLEGE_INFO.shortName}
                  </span>
                  <span className="hidden xl:inline-flex px-2 py-0.5 rounded-full text-[9.5px] font-semibold bg-[#641B25] text-[#E7CE99] border border-[#C7A56A]/40">
                    NAAC &apos;A&apos;
                  </span>
                </div>
                <div
                  className={`text-[10px] sm:text-[11px] font-medium truncate max-w-[260px] sm:max-w-[330px] ${
                    isLight ? 'text-[#641B25]' : 'text-[#E7CE99]/90'
                  }`}
                >
                  {COLLEGE_INFO.departmentName}
                </div>
              </div>
            </a>

            {/* Centered Frosted Pill Navigation */}
            <nav
              className={`hidden lg:flex items-center gap-1 px-2 py-1.5 rounded-full border text-[12.5px] font-medium ${
                isLight
                  ? 'bg-[#641B25]/5 border-[#641B25]/12 text-[#3A1C22]'
                  : 'bg-white/5 border-[#C7A56A]/20 text-[#F7EFE6]/90'
              }`}
            >
              {[
                ['#home', 'Home'],
                ['#admissions', 'Admissions'],
                ['#campus', 'Campus'],
                ['#faculty', 'Faculty'],
                ['#about', 'About'],
                ['#notices', 'Notices'],
                ['#contact', 'Contact'],
              ].map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  className={`px-3 py-1 rounded-full transition-all ${
                    isLight
                      ? 'hover:bg-[#641B25] hover:text-[#F7EFE6]'
                      : 'hover:bg-[#641B25]/85 hover:text-[#E7CE99]'
                  }`}
                >
                  {label}
                </a>
              ))}
            </nav>

            {/* Right Controls: Theme Toggle + Bell + Portal Sign In Pill */}
            <div className="flex items-center gap-2 shrink-0">
              <ThemeToggle />

              <button
                onClick={openDrawer}
                aria-label="Open notifications"
                title="Open department notifications"
                className={`relative w-9 h-9 rounded-full flex items-center justify-center border backdrop-blur-md transition cursor-pointer ${
                  isLight
                    ? 'bg-white/80 border-[#641B25]/25 text-[#3E1018] hover:bg-white'
                    : 'bg-black/35 border-[#C7A56A]/40 text-[#F7EFE6] hover:bg-black/55'
                }`}
              >
                <Bell className="w-4 h-4" />
                {bellUnread > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#C7A56A] text-[#171416] text-[9px] font-bold flex items-center justify-center">
                    {bellUnread}
                  </span>
                )}
              </button>

              <button
                onClick={() => navigate(user ? ROLE_HOME[user.role] : '/login')}
                aria-label="Portal login"
                className="h-9 px-3.5 rounded-full bg-gradient-to-r from-[#641B25] to-[#832633] border border-[#C7A56A]/70 flex items-center gap-2 text-xs font-semibold text-[#F7EFE6] shadow-lg hover:brightness-110 transition cursor-pointer"
                title={user ? `Open ${user.name}'s workspace` : 'Sign in to ERP'}
              >
                {user ? (
                  <>
                    <span className="w-5 h-5 rounded-full bg-[#C7A56A] text-[#171416] text-[10px] font-bold flex items-center justify-center">
                      {user.avatarInitials}
                    </span>
                    <span className="hidden sm:inline">Workspace</span>
                  </>
                ) : (
                  <>
                    <UserRound className="w-3.5 h-3.5 text-[#E7CE99]" />
                    <span className="hidden sm:inline">Portal Login</span>
                  </>
                )}
              </button>

              <button
                onClick={() => setMobileMenu((v) => !v)}
                className={`lg:hidden w-9 h-9 rounded-full border backdrop-blur-md flex items-center justify-center ${
                  isLight
                    ? 'bg-white/70 border-[#641B25]/25 text-[#3E1018]'
                    : 'bg-black/35 border-[#C7A56A]/40 text-[#F7EFE6]'
                }`}
                aria-label="Menu"
              >
                {mobileMenu ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mobileMenu && (
            <div className="lg:hidden mx-4 rounded-2xl glass-surface-strong px-5 py-4 flex flex-col gap-2.5 text-sm font-medium">
              {[
                ['Home', '#home'],
                ['Campus Life', '#campus'],
                ['About', '#about'],
                ['Notice Board', '#notices'],
                ['Contact', '#contact'],
              ].map(([label, href]) => (
                <a key={href} href={href} onClick={() => setMobileMenu(false)} className="theme-text-soft hover:theme-gold py-1">
                  {label}
                </a>
              ))}
              <Link to="/verify/DL-0042" onClick={() => setMobileMenu(false)} className="theme-gold pt-2 border-t theme-border flex items-center gap-1.5">
                <QrCode className="w-4 h-4" /> Verify Slip (QR)
              </Link>
            </div>
          )}
        </header>

        {/* Main Hero Centerpiece — Gate Clearly Visible in Center! */}
        <div className="flex-1 max-w-7xl w-full mx-auto px-5 sm:px-8 py-8 sm:py-12 flex items-center">
          <div className="w-full grid lg:grid-cols-12 gap-10 lg:gap-6 items-center">
            {/* Left Hero Headline (Clean & Uncluttered — Exactly Like Sheet 3) */}
            <div className="lg:col-span-6 xl:col-span-7 animate-fade-up">
              <div
                className={`text-2xl sm:text-[30px] font-medium tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.3)] ${
                  isLight ? 'text-[#641B25]' : 'text-[#F3E5C8]'
                }`}
              >
                Welcome to
              </div>
              <h1
                className={`text-4xl sm:text-5xl lg:text-[62px] font-extrabold leading-[1.04] tracking-tight mt-1 ${
                  isLight
                    ? 'text-[#241317] drop-shadow-[0_2px_14px_rgba(255,255,255,0.75)]'
                    : 'text-[#FFFFFF] drop-shadow-[0_6px_26px_rgba(0,0,0,0.55)]'
                }`}
              >
                BCA &amp; BCS ERP
              </h1>
              <p
                className={`text-base sm:text-[19px] font-normal mt-3 max-w-md ${
                  isLight ? 'text-[#3E1F25]' : 'text-[#F7EFE6]/95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]'
                }`}
              >
                Smart Education. Seamless Experience.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href="#campus"
                  className="explore-pill inline-flex items-center gap-3 h-12 px-7 rounded-full font-medium text-sm"
                >
                  <span>Explore Campus</span>
                  <ArrowRight className="w-4 h-4 text-[#E7CE99]" />
                </a>
              </div>
            </div>

            {/* Right Floating Frosted-Glass "Login As" Panel (Exact Sheet 3 Glass) */}
            <div className="lg:col-span-6 xl:col-span-5 flex lg:justify-end animate-fade-up" style={{ animationDelay: '80ms' }}>
              <div className="w-full max-w-[390px] rounded-[26px] glass-hero-card p-6 sm:p-7">
                <h2
                  className={`text-center text-[22px] font-semibold tracking-tight mb-5 ${
                    isLight ? 'text-[#241317]' : 'text-[#F7EFE6]'
                  }`}
                >
                  Login As
                </h2>

                <div className="space-y-3.5">
                  {ROLE_CARDS.map((card) => {
                    const Icon = card.icon;
                    return (
                      <button
                        key={card.role}
                        onClick={() => handleRoleSelect(card.role)}
                        className="w-full glass-role-tile rounded-[18px] px-4 py-3.5 flex items-center gap-4 text-left cursor-pointer group"
                      >
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#7A202D] to-[#4A111A] border border-[#E7CE99]/55 flex items-center justify-center text-[#F3E5C8] shrink-0 shadow-[0_6px_16px_rgba(0,0,0,0.32)] group-hover:scale-105 transition">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div
                            className={`text-[15.5px] font-semibold leading-snug ${
                              isLight ? 'text-[#241317]' : 'text-[#F7EFE6]'
                            }`}
                          >
                            {card.title}
                          </div>
                          <div
                            className={`text-xs mt-0.5 ${
                              isLight ? 'text-[#5C3D43]' : 'text-[#E5D9CE]/85'
                            }`}
                          >
                            {card.subtitle}
                          </div>
                        </div>
                        <ChevronRight
                          className={`w-5 h-5 group-hover:translate-x-1 transition shrink-0 ${
                            isLight ? 'text-[#641B25]' : 'text-[#E7CE99]/90'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                <div
                  className={`mt-5 pt-3.5 border-t flex items-center justify-between text-[11px] ${
                    isLight ? 'border-[#641B25]/15 text-[#5C3D43]' : 'border-[#E7CE99]/22 text-[#E5D9CE]/80'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="w-3 h-3 text-[#C7A56A]" /> Protected JWT Auth
                  </span>
                  <Link to="/verify/DL-0042" className="hover:text-[#C7A56A] font-medium transition">
                    Verify QR Slip →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Motto Strip — crisp burgundy scrim in BOTH modes for 100% legibility */}
        <div className="relative z-10 py-5 px-4 text-center bg-gradient-to-t from-[#340C14]/92 via-[#340C14]/65 to-transparent">
          <div className="flex items-center justify-center gap-4 text-xs sm:text-sm font-medium text-[#F7EFE6] tracking-[0.06em]">
            <span className="h-px w-12 sm:w-28 bg-gradient-to-r from-transparent to-[#C7A56A]/85" />
            <span>{COLLEGE_INFO.motto}</span>
            <span className="h-px w-12 sm:w-28 bg-gradient-to-l from-transparent to-[#C7A56A]/85" />
          </div>
          <div className="text-[11px] text-[#F3E5C8]/92 mt-1.5">
            © {COLLEGE_INFO.shortName} · {COLLEGE_INFO.departmentName}
          </div>
        </div>
      </section>

      {/* ================= MARQUEE TICKER ================= */}
      <div className="bg-[#641B25] border-y border-[#C7A56A]/35 overflow-hidden py-2.5">
        <div className="ticker-track gap-12 text-xs font-medium text-[#F7EFE6]/92">
          {[...ACCREDITATION_STRIP, ...ACCREDITATION_STRIP, ...ACCREDITATION_STRIP].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-2.5 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C7A56A]" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* ================= PROGRAMMES & COLLEGE SNAPSHOT ================= */}
      <section className="py-14 px-5 sm:px-8 theme-section-alt border-b theme-border">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] theme-gold mb-2">
              {COLLEGE_INFO.departmentName}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold theme-text">
              Academic Programmes &amp; Heritage Snapshot
            </h2>
            <p className="text-sm theme-text-muted mt-2">
              Quality undergraduate education permanently affiliated to <strong className="theme-text">{COLLEGE_INFO.affiliation}</strong> at the historic {COLLEGE_INFO.campus}, Rauza Bagh.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-5 mb-6">
            <GlassCard className="hover:border-gold/55 transition space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-lg font-bold theme-text">BCA — Bachelor of Computer Applications</span>
                <StatusPill tone="gold">3 Years · 6 Sem</StatusPill>
              </div>
              <p className="text-xs theme-text-muted leading-relaxed">
                Professional undergraduate degree focused on software development, programming languages, databases, web technologies, and practical lab training. Open to 10+2 students as per Dr. BAMU eligibility norms.
              </p>
              <div className="flex flex-wrap gap-2 text-[11px]">
                <StatusPill tone="neutral">FY · Sem I–II</StatusPill>
                <StatusPill tone="neutral">SY · Sem III–IV</StatusPill>
                <StatusPill tone="neutral">TY · Sem V–VI</StatusPill>
                <StatusPill tone="green">Dr. BAMU Affiliated</StatusPill>
              </div>
            </GlassCard>
            <GlassCard className="hover:border-gold/55 transition space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-lg font-bold theme-text">BCS — Bachelor of Computer Science</span>
                <StatusPill tone="gold">3 Years · 6 Sem</StatusPill>
              </div>
              <p className="text-xs theme-text-muted leading-relaxed">
                Science-oriented undergraduate programme covering core computer science, computational systems, mathematics, networking, and hands-on programming fundamentals. Pathway to M.Sc. (Computer Science).
              </p>
              <div className="flex flex-wrap gap-2 text-[11px]">
                <StatusPill tone="neutral">FY · Sem I–II</StatusPill>
                <StatusPill tone="neutral">SY · Sem III–IV</StatusPill>
                <StatusPill tone="neutral">TY · Sem V–VI</StatusPill>
                <StatusPill tone="green">10+2 Science / Equiv.</StatusPill>
              </div>
            </GlassCard>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              ['1963', 'Year Established'],
              ['70,000+', 'Library Books & Journals'],
              ['28', 'Well-Equipped Laboratories'],
              ["Grade 'A'", 'NAAC Re-accredited'],
            ].map(([val, lbl]) => (
              <GlassCard key={lbl} padding="sm" className="text-center">
                <div className="text-xl sm:text-2xl font-bold theme-gold tabular-nums">{val}</div>
                <div className="text-[11px] theme-text-muted mt-1">{lbl}</div>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* ================= ADMISSIONS 2026-27 (HOD PUBLISHED POSTERS) ================= */}
      {admissionPosters.length > 0 && (
        <section id="admissions" className="py-14 px-5 sm:px-8 border-b theme-border">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] theme-gold mb-2">
                <Sparkles className="w-3.5 h-3.5" /> Official Department Admission Desk
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold theme-text">
                Admissions Open 2026–27 · BCA (CET) &amp; BCS (12th Merit)
              </h2>
              <p className="text-sm theme-text-muted mt-2">
                Official admission advertisement posters published by the Head of Department.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {admissionPosters.map((poster) => (
                <GlassCard key={poster.id} variant="strong" className="overflow-hidden p-0 flex flex-col justify-between">
                  {poster.posterImageUrl.startsWith('data:image') ? (
                    <div className="bg-[#171416] border-b theme-border">
                      <img
                        src={poster.posterImageUrl}
                        alt={poster.headline}
                        className="w-full max-h-[420px] object-contain mx-auto"
                      />
                    </div>
                  ) : (
                    <div className="relative p-6 bg-gradient-to-br from-[#171416] via-[#3E1018] to-[#171416] text-[#F7EFE6] space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <StatusPill tone="gold">{poster.badge}</StatusPill>
                        <StatusPill tone="green">
                          {poster.stream === 'BCA_CET' ? 'CET Based' : '12th Merit'}
                        </StatusPill>
                      </div>
                      <div className="flex items-center gap-3">
                        <img
                          src={COLLEGE_INFO.logoUrl}
                          alt="MACA Crest"
                          className="w-11 h-11 rounded-full bg-white ring-2 ring-[#C7A56A]"
                        />
                        <div>
                          <h3 className="text-lg font-bold text-[#F7EFE6]">{poster.headline}</h3>
                          <p className="text-xs text-[#E7CE99]">{poster.subheadline}</p>
                        </div>
                      </div>
                      <div className="rounded-xl p-3 bg-white/8 border border-[#C7A56A]/30 text-xs space-y-1">
                        <div><strong>Eligibility:</strong> {poster.eligibility}</div>
                        <div><strong>Admission Mode:</strong> {poster.admissionBasis}</div>
                        <div><strong>Intake:</strong> {poster.intake} · <strong>Last Date:</strong> {poster.lastDate}</div>
                      </div>
                      <ul className="space-y-1 text-xs text-[#F7EFE6]/90">
                        {poster.highlights.map((h) => (
                          <li key={h} className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#E7CE99] shrink-0" />
                            {h}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="p-4 flex flex-wrap items-center justify-between gap-3 bg-black/15">
                    <div className="text-xs theme-text-muted">
                      Helpline: <strong className="theme-text">{poster.helpline}</strong> · Last Date: <strong className="theme-gold">{poster.lastDate}</strong>
                    </div>
                    <div className="flex items-center gap-2">
                      {poster.posterImageUrl.startsWith('data:image') && (
                        <a
                          href={poster.posterImageUrl}
                          download={`${poster.stream.toLowerCase()}-admission-poster.png`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold btn-burgundy text-[#F7EFE6] border border-[#C7A56A]/40"
                        >
                          <Download className="w-3.5 h-3.5" /> Download Poster
                        </a>
                      )}
                      <a
                        href={poster.applyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold theme-chip theme-text-soft hover:theme-gold transition"
                      >
                        Apply Info <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================= CAMPUS FACILITIES & LIFE (Official maca.ac.in Info) ================= */}
      <section id="campus" className="py-16 sm:py-20 px-5 sm:px-8 campus-bg-layer">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] theme-gold mb-2">
              Campus Life &amp; Facilities · maca.ac.in
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold theme-text">
              Explore Maulana Azad College
            </h2>
            <p className="text-sm theme-text-muted mt-2.5 leading-relaxed">
              Over six decades of academic excellence, modern laboratories, vibrant student wings, sports infrastructure, and inclusive higher education at Chhatrapati Sambhajinagar.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {COLLEGE_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <GlassCard
                  key={item.title}
                  className="hover:border-gold/55 transition-all duration-200 hover:-translate-y-0.5 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-2xl bg-[#641B25]/85 border border-[#C7A56A]/45 flex items-center justify-center text-[#E7CE99]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <StatusPill tone="gold">{item.tag}</StatusPill>
                  </div>
                  <h3 className="text-base font-semibold theme-text">{item.title}</h3>
                  <p className="text-xs theme-text-muted leading-relaxed">{item.description}</p>
                </GlassCard>
              );
            })}
          </div>

          {/* 100% Real Maulana Azad College Photo Gallery */}
          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                img: '/images/maca-hero-gate.jpg',
                tag: 'Campus Entrance',
                title: 'Dr. Rafiq Zakaria Gate',
                sub: 'Maulana Azad Educational Trust · Rauza Bagh',
              },
              {
                img: '/images/maca-campus.jpg',
                tag: 'Heritage Campus',
                title: 'Maulana Azad College',
                sub: 'Official Campus Grounds & Academic Block',
              },
              {
                img: '/images/maca-event.jpg',
                tag: 'Student Life',
                title: 'Campus Events & Activities',
                sub: 'NCC, NSS, Seminars & Cultural Wings',
              },
              {
                img: '/images/maca-gate.jpg',
                tag: 'Green Campus',
                title: 'Aerial Campus View',
                sub: 'District Green Champion Awardee',
              },
            ].map((photo) => (
              <div
                key={photo.title}
                className="group relative rounded-2xl overflow-hidden border border-[#C7A56A]/35 shadow-xl h-56"
              >
                <img
                  src={photo.img}
                  alt={photo.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#171416]/92 via-[#171416]/25 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3">
                  <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#641B25]/90 border border-[#C7A56A]/50 text-[#E7CE99] mb-1">
                    {photo.tag}
                  </span>
                  <div className="text-sm font-bold text-[#F7EFE6] leading-tight">{photo.title}</div>
                  <div className="text-[11px] text-[#E5D9CE]/85 mt-0.5">{photo.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= DEPARTMENT LEADERSHIP & FACULTY ================= */}
      <section id="faculty" className="py-16 px-5 sm:px-8 border-b theme-border">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] theme-gold mb-2">
              {COLLEGE_INFO.departmentName}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold theme-text">
              Department Leadership &amp; Faculty
            </h2>
            <p className="text-sm theme-text-muted mt-2">
              Dedicated educators mentoring BCA &amp; BCS students in software engineering, data science, and practical computing.
            </p>
          </div>

          {/* HOD Highlight Card */}
          <GlassCard variant="strong" className="mb-6 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-gold/45">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#641B25] border-2 border-[#C7A56A]/70 flex items-center justify-center text-lg font-bold text-[#F7EFE6] shrink-0">
                SA
              </div>
              <div>
                <StatusPill tone="gold">Head of Department</StatusPill>
                <h3 className="text-lg font-bold theme-text mt-1">Dr. Syed Abeduddin</h3>
                <p className="text-xs theme-text-muted">{COLLEGE_INFO.departmentName}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <StatusPill tone="green">BCA &amp; BCS Governance</StatusPill>
              <StatusPill tone="neutral">Academic &amp; Research Mentoring</StatusPill>
            </div>
          </GlassCard>

          {/* 6 Real Faculty Members */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { name: 'Khan Ansar', role: 'Faculty · Class Coordinator', spec: 'Core Computer Science & Programming' },
              { name: 'Amer Syed', role: 'Faculty · Lab Incharge', spec: 'Computing Labs & Practical Systems' },
              { name: 'Naseema Kausar', role: 'Department Faculty', spec: 'Web Technologies & Software Design' },
              { name: 'Khan Irfan Illahi', role: 'Faculty · Project Coordinator', spec: 'Algorithms, Projects & OJT Guidance' },
              { name: 'Tahera Afroz', role: 'Faculty · Event Coordinator', spec: 'Academic Activities & Student Mentorship' },
              { name: 'Ariba Fatema', role: 'Department Faculty', spec: 'Computer Applications & Lab Instruction' },
            ].map((f) => (
              <GlassCard key={f.name} className="p-4 flex items-center gap-3.5 hover:border-gold/50 transition">
                <div className="w-11 h-11 rounded-xl bg-[#641B25]/80 border border-[#C7A56A]/45 flex items-center justify-center text-xs font-bold text-[#E7CE99] shrink-0">
                  {f.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('')}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold theme-text truncate">{f.name}</div>
                  <div className="text-[11px] font-medium theme-gold truncate">{f.role}</div>
                  <div className="text-[11px] theme-text-muted truncate mt-0.5">{f.spec}</div>
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* ================= ABOUT SECTION (Official maca.ac.in Facts) ================= */}
      <section id="about" className="py-16 sm:py-20 px-5 sm:px-8 theme-section-alt border-y theme-border">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl overflow-hidden border border-[#C7A56A]/45 shadow-2xl">
              <img
                src={COLLEGE_INFO.gateUrl}
                alt="Maulana Azad College, Dr. Rafiq Zakaria Campus — Official Aerial View"
                className="w-full h-72 sm:h-80 object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#171416]/85 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 glass-surface rounded-2xl p-3 flex items-center gap-3">
                <img
                  src="/images/maca-campus-gate.jpg"
                  alt="Dr. Rafiq Zakaria Campus Entrance Gate"
                  className="w-20 h-14 rounded-lg object-cover border border-[#C7A56A]/55 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold theme-text">{COLLEGE_INFO.campus}</div>
                  <div className="text-[11px] theme-gold truncate">{COLLEGE_INFO.trust} · Est. {COLLEGE_INFO.established}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] theme-gold">
              Institutional Heritage · maca.ac.in
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold theme-text leading-tight">
              {COLLEGE_INFO.fullName}
            </h2>
            <p className="text-sm theme-text-soft leading-relaxed">
              Founded in <strong>{COLLEGE_INFO.established}</strong> by the visionary educationist <strong>{COLLEGE_INFO.founder}</strong> under the <strong>{COLLEGE_INFO.trust}</strong>, Maulana Azad College stands on the historic Dr. Rafiq Zakaria Campus at Rauza Bagh, Chhatrapati Sambhajinagar (Aurangabad). Led by Principal <strong>Dr. Mazahar Farooqui</strong>, the college is permanently affiliated to <strong>{COLLEGE_INFO.affiliation}</strong> and <strong>{COLLEGE_INFO.accreditation}</strong>.
            </p>

            <div className="grid sm:grid-cols-2 gap-3 pt-1">
              <GlassCard padding="sm" className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider theme-gold">Our Vision</div>
                <p className="text-xs theme-text-muted leading-relaxed">
                  Academic and intellectual development, moral uplift, emotional maturity, and social commitment — empowering students with a special emphasis on minority and underprivileged communities.
                </p>
              </GlassCard>
              <GlassCard padding="sm" className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider theme-gold">Our Mission</div>
                <p className="text-xs theme-text-muted leading-relaxed">
                  Deliver value-based, affordable higher education fostering scientific temper, technical skill sets, research culture, and national integration.
                </p>
              </GlassCard>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 pt-1">
              {[
                { icon: Award, label: COLLEGE_INFO.accreditation },
                { icon: Building2, label: 'Dr. BAMU Permanently Affiliated' },
                { icon: BookOpen, label: 'UG & PG: Arts, Science, Commerce & IT' },
                { icon: CheckCircle2, label: 'District Green Champion Awardee' },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="glass-surface rounded-xl px-3.5 py-2.5 flex items-center gap-2.5">
                  <Icon className="w-4 h-4 theme-gold shrink-0" />
                  <span className="text-xs font-medium theme-text">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================= NOTICE BOARD PREVIEW ================= */}
      <section id="notices" className="py-16 sm:py-20 px-5 sm:px-8 campus-bg-layer">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] theme-gold mb-1.5">
                Live Department Board
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold theme-text">Latest Notices &amp; Circulars</h2>
            </div>
            <Link to="/login?role=student" className="text-xs font-semibold theme-gold hover:underline inline-flex items-center gap-1">
              Sign in for cohort-specific circulars <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {notices.length === 0 ? (
            <GlassCard className="p-8 text-center">
              <Bell className="w-8 h-8 text-gold mx-auto mb-2 opacity-75" />
              <div className="text-sm font-semibold theme-text">No Active Circulars Posted Yet</div>
              <p className="text-xs theme-text-muted mt-1">
                Official circulars published by the HOD will appear here automatically.
              </p>
            </GlassCard>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {notices.map((n) => (
              <GlassCard key={n.id} className="hover:border-gold/55 transition flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <StatusPill tone={n.category === 'Attendance' ? 'amber' : n.category === 'Event' ? 'green' : 'gold'}>
                    {n.category}
                  </StatusPill>
                  <div className="flex items-center gap-2 text-[11px] theme-text-muted">
                    {n.pinned && <Pin className="w-3.5 h-3.5 theme-gold" />}
                    <span>{n.date}</span>
                  </div>
                </div>
                <h3 className="text-sm font-semibold theme-text">{n.title}</h3>
                <p className="text-xs theme-text-muted leading-relaxed">{n.summary}</p>
              </GlassCard>
            ))}
            </div>
          )}
        </div>
      </section>

      {/* ================= CONTACT & FOOTER ================= */}
      <footer id="contact" className="bg-[#2B0B11] text-[#F7EFE6] border-t border-[#C7A56A]/30 pt-14 pb-8 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto grid md:grid-cols-12 gap-8 pb-10 border-b border-[#C7A56A]/18">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-3">
              <img
                src={COLLEGE_INFO.logoUrl}
                alt="MACA Crest"
                className="w-12 h-12 rounded-full bg-white ring-2 ring-[#C7A56A]/70"
              />
              <div>
                <div className="text-sm font-bold text-[#F7EFE6]">{COLLEGE_INFO.fullName}</div>
                <div className="text-[11px] text-[#E7CE99]">{COLLEGE_INFO.departmentName}</div>
              </div>
            </div>
            <p className="text-xs text-[#E5D9CE]/75 leading-relaxed max-w-md">
              Official departmental ERP platform engineered for paperless academic governance, accurate attendance tracking, digital evaluations, and verifiable records.
            </p>
            <a
              href={COLLEGE_INFO.website}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E7CE99] hover:underline"
            >
              Visit Official Website (maca.ac.in) <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-xs text-[#E5D9CE]/85">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C7A56A] mb-2">
              Campus Contact
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#C7A56A] shrink-0 mt-0.5" />
              <span className="leading-relaxed">{COLLEGE_INFO.address}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#C7A56A] shrink-0" />
              <span>{COLLEGE_INFO.phone}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#C7A56A] shrink-0" />
              <span>{COLLEGE_INFO.email}</span>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2 text-xs">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C7A56A] mb-2">
              Quick Access
            </div>
            <div className="flex flex-col gap-2 text-[#E5D9CE]/80">
              <Link to="/login?role=student" className="hover:text-[#E7CE99] transition">Student Portal Login</Link>
              <Link to="/login?role=staff" className="hover:text-[#E7CE99] transition">Faculty Workspace Login</Link>
              <Link to="/login?role=hod" className="hover:text-[#E7CE99] transition">HOD Command Centre</Link>
              <Link to="/verify/DL-0042" className="hover:text-[#E7CE99] transition">Verify Digital Slip (QR)</Link>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#E5D9CE]/70">
          <span>© {new Date().getFullYear()} {COLLEGE_INFO.shortName} · {COLLEGE_INFO.departmentName}</span>
          <span>{COLLEGE_INFO.motto}</span>
        </div>
      </footer>
    </div>
  );
}
