import { useState } from 'react';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  Lock,
  Mail,
  MapPin,
  Menu,
  Phone,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';

type RoleKey = 'student' | 'faculty' | 'hod';

interface RolePortal {
  key: RoleKey;
  title: string;
  shortAction: string;
  codeRange: string;
  count: string;
  description: string;
  highlights: string[];
  icon: typeof GraduationCap;
}

const ROLE_PORTALS: RolePortal[] = [
  {
    key: 'student',
    title: 'Student',
    shortAction: 'Access your dashboard',
    codeRange: 'ST-01 to ST-20',
    count: '20 Modules',
    description:
      'Timetable, live attendance & recovery calculator, study vault, assignments, timed LLE quizzes, lab grid, FYP, OJT & QR-verified slips.',
    highlights: [
      'Dynamic Div/Batch (P1–P3) timetable & live attendance math',
      'Versioned assignment & practical journal submissions',
      'Server-timed LLE quizzes & QR-verified Duty Leave slips',
    ],
    icon: GraduationCap,
  },
  {
    key: 'faculty',
    title: 'Faculty',
    shortAction: 'Manage your work',
    codeRange: 'SF-01 to SF-15',
    count: '15 Modules',
    description:
      'Under-35-second smart attendance, teaching plan auto-sync, rubric grading, LLE authoring, lab tickets, FYP/OJT verification & proxy leave.',
    highlights: [
      'One-tap roll call with approved DL lock & 48h auto-lock',
      'Inline PDF/GitHub rubric grading & duplicate URL detection',
      'Clash-checked faculty leave with mandatory proxy acceptance',
    ],
    icon: Users,
  },
  {
    key: 'hod',
    title: 'HOD',
    shortAction: 'Monitor department',
    codeRange: 'HD-01 to HD-11',
    count: '11 Modules',
    description:
      'Academic cohorts, CSV onboarding, workload caps, conflict-free master timetable, unified approval queue, immutable audit logs & NAAC dossiers.',
    highlights: [
      'Live BCA/BCS governance analytics & defaulter compliance hub',
      'Automated conflict-free master timetable & parallel lab engine',
      'One-click NAAC/IQAC Excel & signed PDF dossier exports',
    ],
    icon: ShieldCheck,
  },
];

const ACCREDITATION_BADGES = [
  'Est. 1963',
  'NAAC Re-accredited (Grade A)',
  'UGC 2(f) & 12(B) Status',
  'Affiliated to Dr. BAMU',
  'Recognized Minority Institute',
];

const TICKER_ITEMS = [
  'Master Blueprint v2.0 Complete — Department of Computer Science & Applications (BCA & BCS)',
  '14 Physical Paper Registers & Forms Replaced with QR-Verified Digital Workflows',
  'Strict Department-Only Pilot: FY · SY · TY · Sem I–VI · Div A/B · Batches P1–P3',
  'Zero-IDOR Role-Based Security & Immutable Append-Only Audit Logs',
  'Stage 1 Theme Migration Complete — Authentic Maulana Azad College Brand Identity',
];

const STATS = [
  { value: '46', label: 'Core Portal Modules', sub: '20 ST · 15 SF · 11 HD' },
  { value: '14', label: 'Registers Replaced', sub: '100% Paperless Flows' },
  { value: '28+', label: 'Normalized DB Tables', sub: 'PostgreSQL 16 + Audit' },
  { value: '100%', label: 'Department Ownership', sub: 'Zero Central Bottleneck' },
];

const PILLARS = [
  {
    icon: ClipboardCheck,
    title: '35-Second Attendance',
    desc: 'Default-Present classroom roll call with automatic batch isolation (P1–P3), pre-filled approved Duty Leave, offline drafts, and 48-hour auto-lock.',
  },
  {
    icon: QrCode,
    title: 'QR-Verified Digital Slips',
    desc: 'Every approved Duty Leave, Undertaking, Lab Clearance, and Event Certificate embeds a unique Ref ID, QR verify link, and SHA-256 tamper digest.',
  },
  {
    icon: Lock,
    title: 'Enterprise Security',
    desc: 'Argon2id password hashing, 15-minute JWTs, Zero-IDOR ownership guards, private signed file URLs, and strictly immutable append-only audit logs.',
  },
  {
    icon: FileCheck2,
    title: 'NAAC & IQAC Ready',
    desc: 'Export complete Criterion II teaching-learning packs, defaulter lists, syllabus pace logs, FYP registries, and verified OJT dossiers in one click.',
  },
];

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Portals', href: '#portals' },
  { label: 'Overview', href: '#overview' },
  { label: 'Pillars', href: '#pillars' },
  { label: 'Contact', href: '#contact' },
];

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<RolePortal | null>(null);

  return (
    <div id="home" className="min-h-screen w-full overflow-x-clip bg-ivory text-ink flex flex-col">
      {/* 1. Top Institutional Address Bar (matches maca.ac.in structure) */}
      <div className="bg-maroon-950 text-white/90 text-[11px] sm:text-xs py-2 px-4 border-b border-gold/25 overflow-hidden">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 min-w-0">
          <p className="flex items-center gap-1.5 min-w-0 max-w-full">
            <MapPin className="w-3.5 h-3.5 text-gold-bright shrink-0" />
            <span className="truncate">
              Dr. Rafiq Zakaria Campus, Post Box No 27, Rauza Bagh, Chhatrapati Sambhajinagar
              (Aurangabad) 431001, MS
            </span>
          </p>
          <div className="hidden md:flex items-center gap-4 shrink-0 text-white/80">
            <span className="inline-flex items-center gap-1.5">
              <Phone className="w-3 h-3 text-gold-bright" />
              +91 240 2381102
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Mail className="w-3 h-3 text-gold-bright" />
              macprincipal@gmail.com
            </span>
          </div>
        </div>
      </div>

      {/* 2. Institutional Crest & Banner Header */}
      <div className="bg-surface border-b border-border overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 flex flex-col md:flex-row items-center gap-4 md:gap-5">
          <div className="shrink-0 w-18 h-18 sm:w-20 sm:h-20 rounded-full p-1 bg-white ring-2 ring-maroon-900/15 shadow-sm">
            <img
              src="/images/maca-logo.png"
              alt="Maulana Azad College Aurangabad Official Crest"
              className="w-full h-full object-contain rounded-full"
            />
          </div>

          <div className="w-full flex-1 text-center md:text-left min-w-0">
            <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.12em] sm:tracking-[0.16em] text-gold-dark leading-snug">
              Department of Computer Science &amp; Applications &middot; BCA &amp; BCS
            </p>
            <h1 className="text-lg sm:text-2xl lg:text-[27px] font-bold text-maroon-900 leading-tight mt-0.5 break-words">
              Maulana Azad College of Arts, Science &amp; Commerce
            </h1>
            <p className="text-xs sm:text-sm text-muted mt-0.5 break-words">
              Dr. Rafiq Zakaria Campus, Rauza Bagh, Aurangabad (Chhatrapati Sambhajinagar)
            </p>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 mt-2.5">
              {ACCREDITATION_BADGES.map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-maroon-50 text-maroon-900 border border-maroon-200/80"
                >
                  <Award className="w-3 h-3 text-gold-dark shrink-0" />
                  {badge}
                </span>
              ))}
            </div>
          </div>

          <div className="hidden lg:flex flex-col items-end shrink-0 gap-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-soft border border-gold/40 text-gold-dark text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              MACA ERP · v2.0
            </span>
            <span className="text-[11px] text-muted font-medium">
              100% Paperless Pilot
            </span>
          </div>
        </div>
      </div>

      {/* 3. Sticky Navigation Bar */}
      <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-md border-b border-border shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <a href="#home" className="flex items-center gap-2 text-maroon-900 font-semibold text-sm">
            <BookOpen className="w-4 h-4 text-gold-dark" />
            <span>BCA &amp; BCS ERP Portal</span>
          </a>

          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-maroon-900 hover:text-maroon-600 transition-colors relative py-1 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[2px] after:w-0 after:bg-gold hover:after:w-full after:transition-all"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSelectedRole(ROLE_PORTALS[0])}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-maroon-900 hover:bg-maroon-800 text-white text-xs font-semibold tracking-wide transition-all shadow-xs cursor-pointer"
            >
              Portal Login
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg text-maroon-900 hover:bg-maroon-50 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Dropdown Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-surface border-t border-border px-4 py-3 space-y-1 animate-fade-up">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-maroon-900 hover:bg-maroon-50"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setSelectedRole(ROLE_PORTALS[0]);
              }}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-maroon-900 text-white text-sm font-semibold cursor-pointer"
            >
              Portal Login
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </header>

      {/* 4. Hero Section — Official Campus Photography + Maroon Scrim + Glassmorphic Login As Card */}
      <section className="relative overflow-hidden bg-maroon-950 min-h-[540px] lg:min-h-[600px] flex items-center">
        {/* Authentic Maulana Azad College Campus Photo (cropped cleanly inside container) */}
        <img
          src="/images/maca-gate.jpg"
          alt="Maulana Azad College Dr. Rafiq Zakaria Campus"
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.06] filter brightness-[0.82] saturate-[0.9]"
        />
        {/* Rich Heritage Maroon Gradient Overlay */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(108deg, rgba(42, 5, 9, 0.93) 0%, rgba(74, 8, 15, 0.84) 44%, rgba(56, 10, 16, 0.56) 72%, rgba(30, 5, 8, 0.72) 100%)',
          }}
        />
        {/* Subtle Gold Radial Glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 82% 20%, rgba(200, 162, 82, 0.18), transparent 45%)',
          }}
        />

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 text-white animate-fade-up">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-gold/45 backdrop-blur-sm text-xs font-medium text-gold-bright mb-5">
                <span className="w-2 h-2 rounded-full bg-gold-bright animate-pulse" />
                Departmental Paperless System · Blueprint v2.0
              </div>

              <p className="text-sm sm:text-base font-medium text-white/85 tracking-wide">
                Welcome to
              </p>
              <h2 className="text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.08] mt-1 text-white">
                BCA &amp; BCS <span className="text-gold-bright">ERP</span>
              </h2>
              <p className="mt-4 text-base sm:text-lg text-white/85 max-w-xl leading-relaxed font-light">
                Smart Education. Seamless Experience. A unified, secure, 100% paperless academic
                platform built exclusively for the Department of Computer Science &amp; Applications
                at Maulana Azad College.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <a
                  href="#portals"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-ivory hover:bg-white text-maroon-900 text-sm font-semibold shadow-elevated transition-all"
                >
                  Explore Features
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#overview"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-white/35 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white text-sm font-medium transition-all"
                >
                  Blueprint Overview
                </a>
              </div>

              {/* Scope Tag Strip */}
              <div className="mt-8 flex flex-wrap items-center gap-2 text-[11px] font-medium text-white/80">
                <span className="px-2.5 py-1 rounded-md bg-white/10 border border-white/15">
                  FY · SY · TY · Sem I–VI
                </span>
                <span className="px-2.5 py-1 rounded-md bg-white/10 border border-white/15">
                  Div A &amp; B
                </span>
                <span className="px-2.5 py-1 rounded-md bg-white/10 border border-white/15">
                  Batches P1–P3
                </span>
                <span className="px-2.5 py-1 rounded-md bg-gold/20 border border-gold/45 text-gold-bright">
                  Legacy Since 1963
                </span>
              </div>
            </div>

            {/* Right Glassmorphic "Login As" Panel (directly modeled on Concept 2) */}
            <div className="lg:col-span-5 animate-fade-up" style={{ animationDelay: '90ms' }}>
              <div className="glass-panel rounded-3xl p-5 sm:p-6 max-w-md mx-auto lg:ml-auto">
                <div className="text-center mb-5">
                  <h3 className="text-xl font-semibold text-white">Login As</h3>
                  <p className="text-xs text-white/75 mt-0.5">
                    Select your departmental workspace
                  </p>
                </div>

                <div className="space-y-3">
                  {ROLE_PORTALS.map((portal) => {
                    const Icon = portal.icon;
                    return (
                      <button
                        key={portal.key}
                        type="button"
                        onClick={() => setSelectedRole(portal)}
                        className="w-full group flex items-center gap-4 p-4 rounded-2xl bg-ivory/95 hover:bg-white border border-white/80 text-left shadow-sm hover:shadow-elevated hover:-translate-y-0.5 transition-all cursor-pointer"
                      >
                        <div className="w-12 h-12 rounded-xl bg-maroon-900 group-hover:bg-maroon-800 text-gold-bright flex items-center justify-center shrink-0 transition-colors">
                          <Icon className="w-6 h-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-base font-bold text-maroon-900">
                              {portal.title}
                            </span>
                            <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-maroon-50 text-maroon-800 border border-maroon-200/70">
                              {portal.count}
                            </span>
                          </div>
                          <p className="text-xs text-muted mt-0.5">{portal.shortAction}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-maroon-700/60 group-hover:text-maroon-900 group-hover:translate-x-0.5 transition-all shrink-0" />
                      </button>
                    );
                  })}
                </div>

                <p className="text-center text-[11px] text-white/70 mt-4">
                  Knowledge &bull; Progress &bull; Excellence
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Gold-Accented Notice Ticker Bar (direct homage to maca.ac.in) */}
      <div className="bg-maroon-900 text-white border-b-[3px] border-gold overflow-hidden w-full">
        <div className="max-w-7xl mx-auto flex items-stretch min-w-0">
          <div className="shrink-0 bg-maroon-950 px-3 sm:px-5 py-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gold-bright z-10 border-r border-gold/30">
            <Bell className="w-3.5 h-3.5 animate-pulse" />
            <span className="hidden sm:inline">Latest Updates</span>
          </div>
          <div className="flex-1 min-w-0 overflow-hidden py-2.5">
            <div className="ticker-track">
              {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-3 text-xs sm:text-[13px] text-white/90 whitespace-nowrap px-6"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-gold-bright shrink-0" />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 6. Role Portals Showcase (Concept 3 — Elegant Minimal Light) */}
      <section id="portals" className="py-16 sm:py-20 bg-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-block text-xs font-semibold uppercase tracking-[0.16em] text-gold-dark mb-2">
              Three Role Workspaces
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-maroon-900">
              One Unified Departmental ERP
            </h2>
            <p className="text-sm sm:text-base text-muted mt-3 leading-relaxed">
              Every module in Master Blueprint v2.0 connects to a single source of truth — built
              strictly for Student, Faculty, and HOD operations with zero siloed spreadsheets.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ROLE_PORTALS.map((portal) => {
              const Icon = portal.icon;
              return (
                <article
                  key={portal.key}
                  className="bg-surface rounded-2xl border border-border p-6 sm:p-7 shadow-card hover:shadow-elevated hover:-translate-y-1 transition-all flex flex-col"
                >
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-13 h-13 rounded-2xl bg-maroon-50 border border-maroon-200/80 text-maroon-900 flex items-center justify-center">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-gold-soft text-gold-dark border border-gold/30">
                      {portal.codeRange}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-maroon-900">{portal.title} Portal</h3>
                  <p className="text-sm text-ink-soft mt-2 leading-relaxed">{portal.description}</p>

                  <ul className="mt-5 space-y-2.5 flex-1">
                    {portal.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2 text-xs sm:text-[13px] text-muted">
                        <CheckCircle2 className="w-4 h-4 text-maroon-700 shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={() => setSelectedRole(portal)}
                    className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-maroon-900 hover:bg-maroon-800 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {portal.title} Login
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Stats Band (direct nod to maca.ac.in stats band in heritage maroon + gold) */}
      <section id="overview" className="bg-maroon-900 text-white py-14 sm:py-16 border-y border-gold/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            {STATS.map((stat) => (
              <div key={stat.label} className="px-2">
                <p className="text-3xl sm:text-5xl font-bold text-gold-bright tracking-tight">
                  {stat.value}
                </p>
                <p className="text-sm sm:text-base font-semibold text-white mt-2">{stat.label}</p>
                <p className="text-xs text-white/70 mt-0.5">{stat.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Four Core Architectural Pillars */}
      <section id="pillars" className="py-16 sm:py-20 bg-cream/65">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-xl">
              <span className="inline-block text-xs font-semibold uppercase tracking-[0.16em] text-gold-dark mb-2">
                Engineered for Trust
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-maroon-900">
                Built Right From Day One
              </h2>
            </div>
            <p className="text-sm text-muted max-w-md">
              Designed on React 19, TypeScript, Tailwind CSS v4, ASP.NET Core 8 Web API, and
              PostgreSQL 16 — zero paid APIs required for pilot launch.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="bg-surface rounded-2xl border border-border p-6 shadow-card"
                >
                  <div className="w-11 h-11 rounded-xl bg-maroon-900 text-gold-bright flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-maroon-900">{pillar.title}</h3>
                  <p className="text-xs sm:text-[13px] text-muted mt-2 leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. Heritage Quote Strip */}
      <section className="py-12 bg-surface border-t border-border">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <Building2 className="w-7 h-7 text-gold-dark mx-auto mb-3" />
          <blockquote className="text-lg sm:text-2xl font-medium text-maroon-900 leading-snug">
            &ldquo;Education builds a better tomorrow — knowledge, progress, and excellence.&rdquo;
          </blockquote>
          <p className="text-xs sm:text-sm text-muted mt-3 font-medium">
            Maulana Azad College of Arts, Science &amp; Commerce &bull; Dr. Rafiq Zakaria Campus,
            Aurangabad
          </p>
        </div>
      </section>

      {/* 10. Official Maroon Institutional Footer (matches maca.ac.in 4-column layout) */}
      <footer id="contact" className="bg-maroon-950 text-white pt-14 pb-8 mt-auto border-t-4 border-gold">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-10 border-b border-white/15">
            {/* Brand Column */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-14 h-14 rounded-xl bg-white p-1.5 shrink-0 shadow-sm">
                  <img
                    src="/images/maca-logo.png"
                    alt="MACA Crest"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-white leading-tight">
                    Maulana Azad College
                  </h4>
                  <p className="text-xs text-gold-bright mt-0.5">Arts, Science &amp; Commerce</p>
                </div>
              </div>
              <p className="text-xs text-white/70 leading-relaxed">
                NAAC Re-accredited &lsquo;A&rsquo; Grade &bull; Recognized under UGC 2(f) &amp;
                12(B) &bull; Affiliated to Dr. Babasaheb Ambedkar Marathwada University.
              </p>
            </div>

            {/* Quick Navigation */}
            <div>
              <h4 className="text-sm font-semibold text-gold-bright uppercase tracking-wider mb-4">
                Quick Links
              </h4>
              <ul className="space-y-2.5 text-xs text-white/75">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="hover:text-white transition-colors">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Department Scope */}
            <div>
              <h4 className="text-sm font-semibold text-gold-bright uppercase tracking-wider mb-4">
                Department Scope
              </h4>
              <ul className="space-y-2.5 text-xs text-white/75">
                <li>BCA &amp; BCS Programmes (FY / SY / TY)</li>
                <li>Semesters I–VI &bull; Div A / B &bull; P1–P3</li>
                <li>Attendance, Labs, LLE, FYP &amp; OJT</li>
                <li>Master Blueprint v2.0 (Pre-SRS Draft)</li>
              </ul>
            </div>

            {/* Contact Info */}
            <div>
              <h4 className="text-sm font-semibold text-gold-bright uppercase tracking-wider mb-4">
                Contact Us
              </h4>
              <ul className="space-y-3 text-xs text-white/75">
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-gold-bright shrink-0 mt-0.5" />
                  <span>
                    Dr. Rafiq Zakaria Campus, Post Box No 27, Dr. Rafiq Zakaria Marg, Rauza Bagh,
                    Chhatrapati Sambhajinagar 431001, Maharashtra, India
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-gold-bright shrink-0" />
                  <span>+91 240 2381102</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-gold-bright shrink-0" />
                  <span>macprincipal@gmail.com</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-white/60">
            <p>
              &copy; {new Date().getFullYear()} Maulana Azad College, Aurangabad &bull; Dept. of
              Computer Science &amp; Applications.
            </p>
            <p>MACA ERP Pilot &bull; Landing Screen Foundation (Phase 0)</p>
          </div>
        </div>
      </footer>

      {/* Role Preview Modal (No fake dashboard — Phase 1 rebuild starts per Task Distribution) */}
      {selectedRole && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-maroon-950/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="role-modal-title"
          onClick={() => setSelectedRole(null)}
        >
          <div
            className="w-full max-w-md bg-surface rounded-2xl border border-border shadow-elevated overflow-hidden animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-maroon-900 text-white px-6 py-5 flex items-center justify-between border-b-2 border-gold">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 text-gold-bright flex items-center justify-center">
                  <selectedRole.icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="role-modal-title" className="text-lg font-bold leading-tight">
                    {selectedRole.title} Portal Login
                  </h3>
                  <p className="text-xs text-white/75">{selectedRole.codeRange}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setSelectedRole(null)}
                className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              <div className="rounded-xl bg-gold-soft border border-gold/40 px-4 py-3 text-xs text-gold-dark font-medium mb-4">
                <strong>Landing Screen Only Stage:</strong> The previous prototype has been cleared.
                Portal authentication &amp; dashboards will be rebuilt cleanly in Phase 1 following
                the approved 3-member Task Distribution.
              </div>

              <p className="text-sm text-ink-soft leading-relaxed">{selectedRole.description}</p>

              <ul className="mt-4 space-y-2 text-xs text-muted">
                {selectedRole.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-maroon-700 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedRole(null)}
                  className="px-5 py-2.5 rounded-xl bg-maroon-900 hover:bg-maroon-800 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
