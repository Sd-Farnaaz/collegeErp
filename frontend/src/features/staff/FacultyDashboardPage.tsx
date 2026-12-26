import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CheckSquare,
  ClipboardCheck,
  Users,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { usePhase2Store } from '@/store/usePhase2Store';
import { formatLockCountdown } from '@/utils/attendanceMath';
import { GlassButton, GlassCard, StatusPill } from '@/components/glass';

const TEACHING_PACE = [
  { label: 'TY BCA · Data Structures', units: 'Unit 3 of 5 completed', pct: 62 },
  { label: 'SY BCS · Java Programming', units: 'Unit 4 of 5 completed', pct: 80 },
  { label: 'FY BCA · Web Technology', units: 'Unit 2 of 5 completed', pct: 45 },
  { label: 'TY BCS · Cloud Computing', units: 'Unit 3 of 6 completed', pct: 50 },
];

/**
 * SF-01 — Faculty Workspace Dashboard (Matches Showcase PDF Sheet 8 strictly!)
 */
export function FacultyDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { timetable, sessions, postLockRequests } = usePhase2Store();
  const navigate = useNavigate();

  const lectureCount = timetable.filter((t) => t.status !== 'Cancelled').length;

  const urgentLock = useMemo(() => {
    const urgent = sessions
      .map((s) => ({ s, lock: formatLockCountdown(s.markedAt, 48) }))
      .filter((x) => !x.lock.isLocked && x.lock.urgent);
    return urgent[0] || null;
  }, [sessions]);

  return (
    <div className="space-y-5">
      {/* Header banner with DISTINCT crisp Faculty Computer Lab HD Photo */}
      <div className="relative rounded-2xl overflow-hidden border border-gold/25 px-6 py-5">
        <img
          src="/images/faculty-lab.jpg"
          alt="Department Computer Science & IT Smart Lab"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-32"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#280C12]/92 via-[#1E171A]/78 to-transparent" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#E7CE99] mb-1">
              SF-01 · Faculty Action Cockpit
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#F7EFE6]">Faculty Workspace</h1>
            <p className="text-xs text-[#E5D9CE]/90 mt-1">
              Welcome back, {user?.name || 'Khan Ansar'} · Academic Year 2026–27
            </p>
          </div>
          <GlassButton
            variant="primary"
            size="md"
            icon={<ClipboardCheck className="w-4 h-4" />}
            onClick={() => navigate('/staff/attendance')}
          >
            Mark Attendance (35s)
          </GlassButton>
        </div>
      </div>

      {/* 4 KPI Strip — Sheet 8 Exact Layout */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <GlassCard className="flex flex-col justify-between gap-2.5">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-medium theme-text-muted">{lectureCount} Lectures Scheduled</div>
              <div className="text-3xl font-bold tabular-nums theme-text mt-1">{lectureCount}</div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-white/8 border border-gold/25 flex items-center justify-center theme-gold">
              <CalendarClock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-[11px] theme-text-muted">{lectureCount > 0 ? 'Synced with Timetable' : 'No timetable slots yet'}</div>
        </GlassCard>

        <GlassCard className="flex flex-col justify-between gap-2.5">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-medium theme-text-muted">To Grade</div>
              <div className="text-3xl font-bold tabular-nums theme-text mt-1">0</div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-white/8 border border-gold/25 flex items-center justify-center theme-gold">
              <CheckSquare className="w-4 h-4" />
            </div>
          </div>
          <div className="text-[11px] theme-text-muted">No pending assignments</div>
        </GlassCard>

        <GlassCard className="flex flex-col justify-between gap-2.5">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-medium theme-text-muted">Proxy Requests</div>
              <div className="text-3xl font-bold tabular-nums theme-text mt-1">0</div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-white/8 border border-gold/25 flex items-center justify-center theme-gold">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-[11px] theme-text-muted">No proxy requests yet</div>
        </GlassCard>

        <GlassCard variant="gold" className="flex flex-col justify-between gap-2.5">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-semibold theme-gold">48h Lock Alert</div>
              <div className="text-2xl font-bold tabular-nums theme-text mt-1">
                {urgentLock ? urgentLock.lock.label.split(' ')[0] + ' Left' : 'All Clear'}
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-gold/20 border border-gold/45 flex items-center justify-center theme-gold">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <button
            onClick={() => navigate('/staff/attendance-history')}
            className="text-left text-[11px] theme-text-muted hover:theme-gold transition cursor-pointer"
          >
            {urgentLock
              ? `${urgentLock.s.subjectCode} locking soon · Div ${urgentLock.s.division} →`
              : `${postLockRequests.length} post-lock edit request(s)`}
          </button>
        </GlassCard>
      </div>

      {/* Bottom 3-Column Layout — Sheet 8 Exact Layout */}
      <div className="grid lg:grid-cols-12 gap-4 items-stretch">
        {/* Next Lecture Card */}
        <GlassCard className="lg:col-span-4 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[15px] font-semibold theme-text">Next Lecture</h2>
              <StatusPill tone="gold">UPCOMING · 10:30 AM</StatusPill>
            </div>
            <div className="text-2xl font-bold theme-text leading-tight">TY BCA · Div A</div>
            <div className="text-sm theme-text-soft mt-1">Data Structures &amp; Algorithms</div>

            <div className="grid grid-cols-2 gap-3 mt-5 pt-4 border-t theme-border text-xs">
              <div>
                <div className="text-[10px] uppercase tracking-wider theme-text-muted">Room</div>
                <div className="font-semibold theme-text mt-0.5">Lab 304</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider theme-text-muted">Time</div>
                <div className="font-semibold theme-text mt-0.5 tabular-nums">10:30 – 11:30 AM</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider theme-text-muted">Topic</div>
                <div className="font-semibold theme-text mt-0.5">Unit 3: Graph Traversal</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider theme-text-muted">Strength</div>
                <div className="font-semibold theme-text mt-0.5">60 Students</div>
              </div>
            </div>
          </div>

          <div className="flex gap-2.5 pt-2">
            <GlassButton
              variant="primary"
              className="flex-1"
              icon={<ClipboardCheck className="w-4 h-4" />}
              onClick={() => navigate('/staff/attendance')}
            >
              Mark Attendance
            </GlassButton>
            <GlassButton
              variant="ghost"
              icon={<BookOpen className="w-4 h-4" />}
              onClick={() => navigate('/staff/teaching-plan')}
            >
              Syllabus
            </GlassButton>
          </div>
        </GlassCard>

        {/* Action Queue */}
        <GlassCard className="lg:col-span-4 flex flex-col gap-3">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-[15px] font-semibold theme-text">Action Queue</h2>
            <StatusPill tone="neutral">3 Pending</StatusPill>
          </div>
          {[
            { title: 'Grade Assignment 3', sub: 'SY BCS · Software Engg · 18 submissions', cta: 'Grade Now', path: '/staff/assignments' },
            { title: 'LLE Evaluation', sub: 'TY BCA · Lab Project Phase II · 3 teams', cta: 'Evaluate', path: '/staff/lle-studio' },
            { title: 'Student Duty Leave', sub: 'Rohan Sharma · Sports Meet · 1 request', cta: 'Review', path: '/staff/attendance-history' },
          ].map((item) => (
            <div key={item.title} className="rounded-xl theme-sub border theme-border p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold theme-text">{item.title}</div>
                <div className="text-[11px] theme-text-muted mt-0.5 leading-snug">{item.sub}</div>
              </div>
              <GlassButton variant="ghost" size="sm" onClick={() => navigate(item.path)}>
                {item.cta}
              </GlassButton>
            </div>
          ))}
        </GlassCard>

        {/* Teaching Pace */}
        <GlassCard className="lg:col-span-4 flex flex-col justify-between gap-3">
          <div>
            <div className="mb-3">
              <h2 className="text-[15px] font-semibold theme-text">Teaching Pace</h2>
              <div className="text-[11px] theme-text-muted">Synced to locked attendance sessions</div>
            </div>
            <div className="space-y-3.5">
              {TEACHING_PACE.map((tp) => (
                <div key={tp.label}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium theme-text truncate pr-2">{tp.label}</span>
                    <span className="font-bold tabular-nums theme-gold">{tp.pct}%</span>
                  </div>
                  <div className="text-[10px] theme-text-muted mb-1">{tp.units}</div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${tp.pct >= 70 ? 'bg-[#C7A56A]' : tp.pct >= 50 ? 'bg-[#B77A28]' : 'bg-[#A33A3A]'}`}
                      style={{ width: `${tp.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="pt-2 border-t theme-border flex justify-between text-[11px]">
            <span className="theme-text-muted">Average Pace</span>
            <span className="font-semibold text-[#9EE8C6]">On Schedule (+4 days)</span>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
