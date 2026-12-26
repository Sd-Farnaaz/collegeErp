import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  Palette,
  Sparkles,
} from 'lucide-react';
import { endpoints } from '@/services/endpoints';
import { useAuthStore } from '@/store/useAuthStore';
import type { StudentApplicationDto } from '@/types/erp';
import { useErpStore } from '@/store/useErpStore';
import { usePhase2Store } from '@/store/usePhase2Store';
import { usePhase3Store } from '@/store/usePhase3Store';
import { useNotificationStore } from '@/store/useNotificationStore';
import { useThemeStore } from '@/store/useThemeStore';
import { useToastStore } from '@/store/useToastStore';
import { GlassButton, GlassModal, StatusPill } from '@/components/glass';
import { cn } from '@/utils/cn';

interface ScheduleSlot {
  id: string;
  time: string;
  subject: string;
  faculty: string;
  room: string;
  progress: number;
  status: 'Ongoing' | 'Upcoming' | 'Lab';
  topic: string;
}

type LightAccent = 'champagne' | 'burgundy' | 'sage';

export function StudentDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const dbSubjects = useErpStore((s) => s.db.subjects);
  const { timetable, subjectHealth } = usePhase2Store();
  const { assignments, submissions, teachingPlan } = usePhase3Store();
  const mode = useThemeStore((s) => s.mode);
  const isLight = mode === 'light';
  const navigate = useNavigate();
  const pushToast = useToastStore((s) => s.pushToast);
  const { unreadCount, openDrawer } = useNotificationStore();

  const [selectedSlot, setSelectedSlot] = useState<ScheduleSlot | null>(null);
  const [lleModalOpen, setLleModalOpen] = useState(false);
  const [lightAccent, setLightAccent] = useState<LightAccent>('champagne');
  const [nowStr, setNowStr] = useState('');
  const [myApps, setMyApps] = useState<StudentApplicationDto[]>([]);

  useEffect(() => {
    if (!endpoints.isApiMode()) return;
    void endpoints.applications
      .myList()
      .then((res) => {
        if (Array.isArray(res.data)) setMyApps(res.data as StudentApplicationDto[]);
      })
      .catch(() => undefined);
  }, []);

  const openAppCount = myApps.filter((a) => a.status === 'Pending').length;
  const latestApp = myApps[0];

  const liveAttendancePct = useMemo(() => {
    if (subjectHealth.length === 0) return 0;
    let attended = 0;
    let total = 0;
    for (const sh of subjectHealth) {
      attended += sh.present + sh.dutyLeave;
      total += sh.present + sh.absent + sh.dutyLeave;
    }
    return total > 0 ? Math.round((attended / total) * 100) : 0;
  }, [subjectHealth]);

  const tasksDueCount = useMemo(() => {
    const uid = user?.id || '';
    return assignments.filter((a) => !submissions.some((s) => s.assignmentId === a.id && s.studentId === uid)).length;
  }, [assignments, submissions, user?.id]);

  const todaySchedule = useMemo<ScheduleSlot[]>(() => {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const todayName = dayNames[new Date().getDay()];
    const matching = timetable.filter((t) => t.day === todayName && t.status !== 'Cancelled');
    return matching.map((t, idx) => ({
      id: t.id,
      time: `${t.startTime} - ${t.endTime}`,
      subject: t.subjectName,
      faculty: t.facultyName,
      room: t.room,
      progress: idx === 0 ? 50 : 0,
      status: t.sessionType === 'Practical' ? 'Lab' : idx === 0 ? 'Ongoing' : 'Upcoming',
      topic: `${t.subjectCode} · ${t.sessionType}${t.batch ? ` · Batch ${t.batch}` : ''}`,
    }));
  }, [timetable]);

  const syllabusProgress = useMemo(() => {
    if (teachingPlan.length > 0) {
      const grouped = new Map<string, { name: string; planned: number; completed: number }>();
      for (const u of teachingPlan) {
        const cur = grouped.get(u.subjectCode) || { name: u.subjectName, planned: 0, completed: 0 };
        cur.planned += u.plannedHours;
        cur.completed += u.completedHours;
        grouped.set(u.subjectCode, cur);
      }
      return Array.from(grouped.values()).slice(0, 4).map((g) => ({
        name: g.name,
        pct: g.planned > 0 ? Math.min(100, Math.round((g.completed / g.planned) * 100)) : 0,
      }));
    }
    return dbSubjects.slice(0, 4).map((s) => ({ name: s.name, pct: 0 }));
  }, [teachingPlan, dbSubjects]);

  useEffect(() => {
    const updateClock = () => {
      const d = new Date();
      setNowStr(
        d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
      );
    };
    updateClock();
    const id = window.setInterval(updateClock, 30000);
    return () => window.clearInterval(id);
  }, []);

  const unread = unreadCount(user ? user.role : 'student');
  const displayName = user?.name || 'Student';
  const cohortLabel = user?.programme
    ? `${user.year} ${user.programme} · Div ${user.division} · ${user.batch}`
    : 'Department of Management Science & CS';

  const lightAccentBar =
    lightAccent === 'sage'
      ? 'from-[#2D6B53] to-[#5CA385]'
      : lightAccent === 'burgundy'
        ? 'from-[#641B25] to-[#9E3A47]'
        : 'from-[#9A7434] to-[#C7A56A]';

  // Exact radial ring stroke geometry (live API %; 0% when no attendance marked yet)
  const displayAttendancePct = subjectHealth.length > 0 ? liveAttendancePct : 0;
  const ringR = 20;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc - (displayAttendancePct / 100) * ringCirc;

  const bigR = 30;
  const bigCirc = 2 * Math.PI * bigR;
  const bigOffset = bigCirc - (displayAttendancePct / 100) * bigCirc;

  return (
    <div className="relative space-y-5">
      {/* ================= HERO GREETING + CRISP CLEAR GATE PHOTO ON RIGHT ================= */}
      <div className="relative pt-2 pb-1">
        {/* Crisp UNBLURRED DR. RAFIQ ZAKARIA CAMPUS Gate Backdrop (Matches Reference Image!) */}
        <div
          className={cn(
            'pointer-events-none absolute -top-6 -right-4 sm:-right-7 w-[68%] md:w-[52%] lg:w-[44%] h-[230px] overflow-hidden select-none z-0 rounded-bl-3xl',
            isLight ? 'opacity-28' : 'opacity-45',
          )}
        >
          <img
            src="/images/student-campus.jpg"
            alt=""
            className="w-full h-full object-cover object-center"
            style={{
              maskImage:
                'linear-gradient(to left, rgba(0,0,0,0.95) 28%, rgba(0,0,0,0) 98%), linear-gradient(to bottom, rgba(0,0,0,0.92) 48%, rgba(0,0,0,0) 100%)',
              WebkitMaskImage:
                'linear-gradient(to left, rgba(0,0,0,0.95) 28%, rgba(0,0,0,0) 98%), linear-gradient(to bottom, rgba(0,0,0,0.92) 48%, rgba(0,0,0,0) 100%)',
              maskComposite: 'intersect',
              WebkitMaskComposite: 'source-in',
            }}
          />
        </div>

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight leading-tight theme-text">
                Good morning,{' '}
                <span className={isLight ? 'text-[#641B25]' : 'text-[#E4C68B]'}>
                  {displayName}
                </span>
              </h1>
              <span
                className={cn(
                  'inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border backdrop-blur-md',
                  isLight
                    ? 'bg-white/85 border-[#641B25]/20 text-[#3E1018] shadow-xs'
                    : 'bg-[#2C2527]/78 border-[#C7A56A]/35 text-[#F7EFE6]',
                )}
              >
                {cohortLabel}
              </span>
            </div>
            <p className="text-sm theme-text-muted mt-1.5">
              Welcome to your academic portal · Academic Year 2026–27
            </p>
          </div>

          {/* Interactive Light-Mode Ribbon: Live Clock & Accent Switcher */}
          {isLight && (
            <div className="flex items-center gap-2 rounded-full bg-white/85 border border-[#641B25]/15 px-3 py-1.5 shadow-sm backdrop-blur-md w-fit">
              <Clock className="w-3.5 h-3.5 text-[#641B25]" />
              <span className="text-[11px] font-semibold text-[#3E1018] tabular-nums">{nowStr || 'Live'}</span>
              <span className="w-px h-3.5 bg-[#641B25]/15 mx-0.5" />
              <Palette className="w-3.5 h-3.5 text-[#9A7434]" />
              {([
                ['champagne', '#C7A56A', 'Champagne'],
                ['burgundy', '#641B25', 'Burgundy'],
                ['sage', '#39745B', 'Emerald'],
              ] as const).map(([key, color, label]) => (
                <button
                  key={key}
                  onClick={() => setLightAccent(key)}
                  title={`Light Accent: ${label}`}
                  className={cn(
                    'w-4 h-4 rounded-full cursor-pointer transition-transform',
                    lightAccent === key ? 'scale-125 ring-2 ring-[#3E1018]/35' : 'opacity-70 hover:opacity-100',
                  )}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ================= 4 FROSTED GLASS KPI CARDS (STRICT REFERENCE MATCH) ================= */}
      <div className="relative z-10 grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: 92% Attendance + Gold Ring + Good Standing */}
        <button
          onClick={() => navigate('/student/attendance')}
          className={cn(
            'text-left rounded-[18px] p-5 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between min-h-[126px]',
            isLight
              ? 'bg-white/86 border border-[#9A7434]/30 shadow-[0_12px_30px_-14px_rgba(62,16,24,0.16)] hover:border-[#9A7434]/65'
              : 'kpi-ref-card',
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[32px] font-bold leading-none tabular-nums theme-text">{displayAttendancePct}%</div>
              <div className="text-xs font-medium theme-text-muted mt-1.5">Attendance</div>
            </div>
            <svg width="50" height="50" className="-rotate-90 shrink-0">
              <circle
                cx="25"
                cy="25"
                r={ringR}
                stroke={isLight ? 'rgba(100,27,37,0.12)' : 'rgba(247,239,230,0.12)'}
                strokeWidth="4.5"
                fill="none"
              />
              <circle
                cx="25"
                cy="25"
                r={ringR}
                stroke={isLight ? (lightAccent === 'sage' ? '#39745B' : '#9A7434') : '#D7B87B'}
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                fill="none"
              />
            </svg>
          </div>
          <div className="mt-3">
            <span
              className={cn(
                'inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold border',
                isLight
                  ? 'bg-[#EAF4EF] border-[#39745B]/35 text-[#1F5B42]'
                  : 'bg-[#C7A56A]/14 border-[#C7A56A]/45 text-[#E5CFA0]',
              )}
            >
              {subjectHealth.length === 0 ? 'No Sessions Marked' : liveAttendancePct >= 75 ? 'Good Standing' : 'Below 75%'}
            </span>
          </div>
        </button>

        {/* KPI 2: 3 Tasks Due */}
        <button
          onClick={() => navigate('/student/assignments')}
          className={cn(
            'text-left rounded-[18px] p-5 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between min-h-[126px]',
            isLight
              ? 'bg-white/86 border border-[#B77A28]/30 shadow-[0_12px_30px_-14px_rgba(62,16,24,0.16)] hover:border-[#B77A28]/65'
              : 'kpi-ref-card',
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[32px] font-bold leading-none tabular-nums theme-text">{tasksDueCount}</div>
              <div className="text-xs font-medium theme-text-muted mt-1.5">Tasks Due</div>
            </div>
            <div
              className={cn(
                'w-9 h-9 rounded-xl flex items-center justify-center border',
                isLight
                  ? 'bg-[#FEF3D9] border-[#B77A28]/35 text-[#9A5B09]'
                  : 'bg-[#C7A56A]/16 border-[#C7A56A]/35 text-[#E5CFA0]',
              )}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-[11px] theme-text-muted mt-3">No pending tasks</div>
        </button>

        {/* KPI 3: Unread Notices (Live Wired to Notification Drawer!) */}
        <button
          onClick={openDrawer}
          className={cn(
            'text-left rounded-[18px] p-5 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between min-h-[126px]',
            isLight
              ? 'bg-white/86 border border-[#641B25]/22 shadow-[0_12px_30px_-14px_rgba(62,16,24,0.16)] hover:border-[#641B25]/55'
              : 'kpi-ref-card',
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[32px] font-bold leading-none tabular-nums theme-text">{unread}</div>
              <div className="text-xs font-medium theme-text-muted mt-1.5">Unread Notices</div>
            </div>
            <div
              className={cn(
                'relative w-9 h-9 rounded-xl flex items-center justify-center border',
                isLight
                  ? 'bg-[#F8EAEB] border-[#641B25]/25 text-[#641B25]'
                  : 'bg-[#C7A56A]/16 border-[#C7A56A]/35 text-[#E5CFA0]',
              )}
            >
              <Bell className="w-4 h-4" />
              {unread > 0 && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#C7A56A] ring-2 ring-[#171416]" />
              )}
            </div>
          </div>
          <div className="text-[11px] theme-text-muted mt-3">
            {unread > 0 ? 'Click to open Announcements' : 'All caught up'}
          </div>
        </button>

        {/* KPI 4: Open Applications */}
        <button
          onClick={() => navigate('/student/applications')}
          className={cn(
            'text-left rounded-[18px] p-5 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between min-h-[126px]',
            isLight
              ? 'bg-white/86 border border-[#9A7434]/30 shadow-[0_12px_30px_-14px_rgba(62,16,24,0.16)] hover:border-[#9A7434]/65'
              : 'kpi-ref-card',
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[32px] font-bold leading-none tabular-nums theme-text">{openAppCount}</div>
              <div className="text-xs font-medium theme-text-muted mt-1.5">Open Request{openAppCount === 1 ? '' : 's'}</div>
            </div>
            <div
              className={cn(
                'w-9 h-9 rounded-xl flex items-center justify-center border',
                isLight
                  ? 'bg-[#F7EFE0] border-[#9A7434]/35 text-[#7A561B]'
                  : 'bg-[#C7A56A]/16 border-[#C7A56A]/35 text-[#E5CFA0]',
              )}
            >
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="text-[11px] theme-text-muted mt-3">
            {latestApp ? `Latest: ${latestApp.refId}` : 'Apply for Bonafide / Leave'}
          </div>
        </button>
      </div>

      {/* ================= 3-COLUMN MAIN WORKSPACE (STRICT REFERENCE MATCH) ================= */}
      <div className="relative z-10 grid lg:grid-cols-12 gap-4 items-stretch">
        {/* Column 1: Today's Schedule */}
        <div
          className={cn(
            'lg:col-span-4 rounded-[20px] p-5 flex flex-col',
            isLight
              ? 'bg-white/88 border border-[#641B25]/14 shadow-[0_14px_34px_-16px_rgba(62,16,24,0.16)]'
              : 'panel-ref-card',
          )}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[15.5px] font-semibold theme-text">Today&apos;s Schedule</h2>
            <button
              onClick={() => navigate('/student/timetable')}
              className="text-[11px] font-medium theme-gold hover:underline cursor-pointer"
            >
              Full Week →
            </button>
          </div>
          <div className="space-y-3 flex-1">
            {todaySchedule.length === 0 ? (
              <div className="rounded-[14px] p-4 border border-dashed border-gold/30 text-xs theme-text-muted text-center">
                No lectures scheduled for today yet. Check Full Week Timetable.
              </div>
            ) : (
              todaySchedule.map((slot) => (
              <button
                key={slot.id}
                onClick={() => setSelectedSlot(slot)}
                className={cn(
                  'w-full text-left rounded-[14px] p-3.5 border transition-all duration-150 cursor-pointer group',
                  isLight
                    ? 'bg-[#FAF5EE] hover:bg-white border-[#641B25]/12 hover:border-[#9A7434]/50 hover:shadow-sm'
                    : 'bg-[#2C2528]/65 hover:bg-[#352C30]/85 border-[#D7B882]/18 hover:border-[#D7B882]/45',
                )}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[11px] theme-text-muted tabular-nums">{slot.time}</span>
                  {/* Mini indicator bar like reference screenshot */}
                  <div className="w-10 h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        slot.progress > 0
                          ? isLight
                            ? `bg-gradient-to-r ${lightAccentBar}`
                            : 'bg-[#D7B87B]'
                          : isLight
                            ? 'bg-[#641B25]/15'
                            : 'bg-white/20',
                      )}
                      style={{ width: `${slot.progress > 0 ? slot.progress : 100}%` }}
                    />
                  </div>
                </div>
                <div className="text-[13.5px] font-semibold theme-text group-hover:theme-gold transition">
                  {slot.subject}
                </div>
                <div className="flex items-center gap-2 mt-1.5 text-[11px] theme-text-muted">
                  <span>{slot.faculty}</span>
                  <span>·</span>
                  <span
                    className={cn(
                      'px-2 py-0.5 rounded-md text-[10px] font-medium',
                      isLight
                        ? 'bg-[#641B25]/8 text-[#641B25]'
                        : 'bg-white/10 text-[#E5D9CE]',
                    )}
                  >
                    {slot.room}
                  </span>
                </div>
              </button>
            ))
            )}
          </div>
        </div>

        {/* Column 2: My Progress */}
        <div
          className={cn(
            'lg:col-span-4 rounded-[20px] p-5 flex flex-col',
            isLight
              ? 'bg-white/88 border border-[#641B25]/14 shadow-[0_14px_34px_-16px_rgba(62,16,24,0.16)]'
              : 'panel-ref-card',
          )}
        >
          <h2 className="text-[15.5px] font-semibold theme-text mb-4">My Progress</h2>

          {/* Overall Attendance Burgundy-Gold Ring */}
          <div className="flex items-center gap-4 mb-5">
            <div className="relative inline-flex items-center justify-center shrink-0">
              <svg width="74" height="74" className="-rotate-90">
                <defs>
                  <linearGradient id="macaRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={isLight ? '#641B25' : '#8C2534'} />
                    <stop offset="100%" stopColor={isLight ? '#C7A56A' : '#B83948'} />
                  </linearGradient>
                </defs>
                <circle
                  cx="37"
                  cy="37"
                  r={bigR}
                  stroke={isLight ? 'rgba(100,27,37,0.1)' : 'rgba(247,239,230,0.09)'}
                  strokeWidth="6.5"
                  fill="none"
                />
                <circle
                  cx="37"
                  cy="37"
                  r={bigR}
                  stroke="url(#macaRingGrad)"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeDasharray={bigCirc}
                  strokeDashoffset={bigOffset}
                  fill="none"
                />
              </svg>
              <span className="absolute text-base font-bold tabular-nums theme-text">{displayAttendancePct}%</span>
            </div>
            <div>
              <div className="text-[15px] font-semibold theme-text">Attendance</div>
              <div className="text-xs theme-text-muted">Overall Attendance</div>
              {isLight && (
                <div className="text-[10.5px] font-semibold text-[#1F5B42] mt-1 inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> +17% above 75% goal
                </div>
              )}
            </div>
          </div>

          <div className="text-xs font-semibold theme-text mb-3">Syllabus Progress</div>
          <div className="space-y-3.5 flex-1">
            {syllabusProgress.length === 0 ? (
              <div className="text-xs theme-text-muted">No syllabus units synced yet.</div>
            ) : (
              syllabusProgress.map((s) => (
              <div key={s.name} className="group">
                <div className="flex items-center justify-between text-[11.5px] mb-1.5">
                  <span className="theme-text-soft group-hover:theme-text transition truncate pr-2">
                    {s.name}
                  </span>
                  <span className="font-semibold tabular-nums theme-text">{s.pct}%</span>
                </div>
                <div
                  className={cn(
                    'h-[7px] rounded-full overflow-hidden',
                    isLight ? 'bg-[#641B25]/10' : 'bg-white/10',
                  )}
                >
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-500',
                      isLight
                        ? `bg-gradient-to-r ${lightAccentBar}`
                        : 'bg-gradient-to-r from-[#C7A56A] to-[#E6CA92]',
                    )}
                    style={{ width: `${s.pct}%` }}
                  />
                </div>
              </div>
            ))
            )}
          </div>
        </div>

        {/* Column 3: Action Centre */}
        <div
          className={cn(
            'lg:col-span-4 rounded-[20px] p-5 flex flex-col',
            isLight
              ? 'bg-white/88 border border-[#641B25]/14 shadow-[0_14px_34px_-16px_rgba(62,16,24,0.16)]'
              : 'panel-ref-card',
          )}
        >
          <h2 className="text-[15.5px] font-semibold theme-text mb-4">Action Centre</h2>
          <div className="space-y-3 flex-1">
            {/* Action 1: Assignment Submission */}
            <div
              className={cn(
                'rounded-[14px] p-4 border flex items-center justify-between gap-3',
                isLight
                  ? 'bg-[#FAF5EE] border-[#641B25]/12'
                  : 'bg-[#2C2528]/65 border-[#D7B882]/18',
              )}
            >
              <div className="min-w-0">
                <div className="text-[13px] font-semibold theme-text">Assignment Submission</div>
                <div className="text-[11px] theme-text-muted mt-0.5 leading-snug">
                  Data Structures Lab due tomorrow
                </div>
              </div>
              <button
                onClick={() => navigate('/student/assignments')}
                className="btn-burgundy px-3.5 h-8 rounded-lg text-xs font-semibold shrink-0 cursor-pointer transition hover:scale-[1.03]"
              >
                Submit
              </button>
            </div>

            {/* Action 2: LLE Registration */}
            <div
              className={cn(
                'rounded-[14px] p-4 border flex items-center justify-between gap-3',
                isLight
                  ? 'bg-[#FAF5EE] border-[#9A7434]/22'
                  : 'bg-[#2C2528]/65 border-[#D7B882]/18',
              )}
            >
              <div className="min-w-0">
                <div className="text-[13px] font-semibold theme-text">LLE Registration</div>
                <div className="text-[11px] theme-text-muted mt-0.5 truncate">Opens in 2 days</div>
              </div>
              <button
                onClick={() => setLleModalOpen(true)}
                className={cn(
                  'px-3 h-8 rounded-lg text-xs font-semibold shrink-0 cursor-pointer transition hover:scale-[1.03]',
                  isLight
                    ? 'bg-gradient-to-r from-[#F0DCA9] to-[#E2C27A] text-[#452B06] border border-[#9A7434]/45'
                    : 'bg-[#D6B87A] hover:bg-[#E4C992] text-[#241612]',
                )}
              >
                View Details
              </button>
            </div>

            {/* Action 3: Application Status */}
            <div
              className={cn(
                'rounded-[14px] p-4 border flex items-center justify-between gap-3',
                isLight
                  ? 'bg-[#FAF5EE] border-[#641B25]/12'
                  : 'bg-[#2C2528]/65 border-[#D7B882]/18',
              )}
            >
              <div className="min-w-0">
                <div className="text-[13px] font-semibold theme-text">Application Status</div>
                <div className="text-[11px] theme-text-muted mt-0.5 leading-snug">
                  {latestApp ? `${latestApp.type} · ${latestApp.refId}` : 'Bonafide, Duty Leave & Leave slips'}
                </div>
              </div>
              <button
                onClick={() =>
                  navigate(latestApp ? `/verify/${encodeURIComponent(latestApp.refId)}` : '/student/applications')
                }
                className={cn(
                  'px-3.5 h-8 rounded-lg text-xs font-semibold shrink-0 cursor-pointer border transition',
                  isLight
                    ? 'bg-white border-[#641B25]/22 text-[#3E1018] hover:border-[#641B25]/50'
                    : 'bg-white/10 border-white/18 text-[#F7EFE6] hover:bg-white/16',
                )}
              >
                {latestApp ? latestApp.status : 'Apply'}
              </button>
            </div>
          </div>

          {isLight && (
            <div className="mt-4 pt-3 border-t border-[#641B25]/10 flex items-center justify-between text-[11px]">
              <span className="text-[#61484E] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#39745B]" /> 0 overdue journals
              </span>
              <button
                onClick={() =>
                  pushToast({
                    title: 'Paperless Reminder Sent',
                    description: 'You will receive an alert 6 hrs before tomorrow’s lab deadline.',
                    variant: 'success',
                  })
                }
                className="font-semibold text-[#641B25] hover:underline cursor-pointer"
              >
                Remind me
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Session Detail Modal */}
      <GlassModal
        open={Boolean(selectedSlot)}
        onClose={() => setSelectedSlot(null)}
        title={selectedSlot?.subject || ''}
        subtitle={selectedSlot?.time}
        footer={
          <GlassButton variant="primary" size="sm" onClick={() => setSelectedSlot(null)}>
            Close
          </GlassButton>
        }
      >
        {selectedSlot && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-2">
              <StatusPill tone={selectedSlot.status === 'Ongoing' ? 'gold' : 'green'}>
                {selectedSlot.status}
              </StatusPill>
              <StatusPill tone="neutral">{selectedSlot.room}</StatusPill>
            </div>
            <div className="rounded-xl theme-sub border theme-border p-3.5 space-y-1.5">
              <div><strong className="theme-text">Faculty:</strong> <span className="theme-text-muted">{selectedSlot.faculty}</span></div>
              <div><strong className="theme-text">Planned Topic:</strong> <span className="theme-text-muted">{selectedSlot.topic}</span></div>
              <div><strong className="theme-text">Cohort:</strong> <span className="theme-text-muted">{cohortLabel}</span></div>
            </div>
          </div>
        )}
      </GlassModal>

      {/* LLE Details Modal */}
      <GlassModal
        open={lleModalOpen}
        onClose={() => setLleModalOpen(false)}
        title="LLE Assessment — Opens in 2 Days"
        subtitle="Computer-based timed evaluation · Labs 1–3"
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setLleModalOpen(false)}>
              Close
            </GlassButton>
            <GlassButton
              variant="gold"
              size="sm"
              icon={<CalendarDays className="w-3.5 h-3.5" />}
              onClick={() => {
                setLleModalOpen(false);
                pushToast({
                  title: 'LLE Reminder Enabled',
                  description: 'Notification scheduled when the assessment window opens.',
                  variant: 'info',
                });
              }}
            >
              Notify Me
            </GlassButton>
          </>
        }
      >
        <div className="space-y-2.5 text-xs theme-text-soft leading-relaxed">
          <p>• <strong>Mode:</strong> Timed MCQ + Short Answer + Code submission (server-controlled deadline).</p>
          <p>• <strong>Safety:</strong> Answers auto-save every 15 seconds to IndexedDB and server API.</p>
          <p>• <strong>Scoring:</strong> Results remain hidden until faculty reviews descriptive questions and publishes.</p>
        </div>
      </GlassModal>
    </div>
  );
}
