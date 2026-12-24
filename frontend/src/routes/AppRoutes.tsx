import { Suspense, lazy, type ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { DarkGlassShell } from '@/components/layout/DarkGlassShell';
import { LandingPage } from '@/pages/LandingPage';
import { UpcomingModulePage } from '@/pages/UpcomingModulePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { UnauthorizedPage } from '@/pages/UnauthorizedPage';

const LoginPage = lazy(() => import('@/features/auth/LoginPage').then((m) => ({ default: m.LoginPage })));
const FirstLoginResetPage = lazy(() =>
  import('@/features/auth/FirstLoginResetPage').then((m) => ({ default: m.FirstLoginResetPage })),
);
const ActiveSessionsPage = lazy(() =>
  import('@/features/auth/ActiveSessionsPage').then((m) => ({ default: m.ActiveSessionsPage })),
);
const StudentDashboardPage = lazy(() =>
  import('@/features/student/StudentDashboardPage').then((m) => ({ default: m.StudentDashboardPage })),
);
const StudentTimetablePage = lazy(() =>
  import('@/features/student/StudentTimetablePage').then((m) => ({ default: m.StudentTimetablePage })),
);
const StudentAttendancePage = lazy(() =>
  import('@/features/student/StudentAttendancePage').then((m) => ({ default: m.StudentAttendancePage })),
);
const FacultyDashboardPage = lazy(() =>
  import('@/features/staff/FacultyDashboardPage').then((m) => ({ default: m.FacultyDashboardPage })),
);
const StaffAttendancePage = lazy(() =>
  import('@/features/staff/StaffAttendancePage').then((m) => ({ default: m.StaffAttendancePage })),
);
const StaffAttendanceHistoryPage = lazy(() =>
  import('@/features/staff/StaffAttendanceHistoryPage').then((m) => ({ default: m.StaffAttendanceHistoryPage })),
);
const HodDashboardPage = lazy(() =>
  import('@/features/hod/HodDashboardPage').then((m) => ({ default: m.HodDashboardPage })),
);
const HodTimetableBuilderPage = lazy(() =>
  import('@/features/hod/HodTimetableBuilderPage').then((m) => ({ default: m.HodTimetableBuilderPage })),
);
const HodOnboardingPage = lazy(() =>
  import('@/features/hod/HodOnboardingPage').then((m) => ({ default: m.HodOnboardingPage })),
);
const HodAllocationPage = lazy(() =>
  import('@/features/hod/HodAllocationPage').then((m) => ({ default: m.HodAllocationPage })),
);
const VerifySlipPage = lazy(() =>
  import('@/pages/VerifySlipPage').then((m) => ({ default: m.VerifySlipPage })),
);

function RouteLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="flex items-center gap-3 glass-surface px-5 py-3 rounded-2xl text-xs text-gold-soft">
        <span className="w-4 h-4 rounded-full border-2 border-gold border-t-transparent animate-spin" />
        Loading workspace…
      </div>
    </div>
  );
}

function WithShell({ children }: { children: ReactNode }) {
  return <DarkGlassShell>{children}</DarkGlassShell>;
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/verify/:refId" element={<VerifySlipPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* ST-01 Mandatory First-Login Reset */}
        <Route
          path="/auth/first-reset"
          element={
            <ProtectedRoute allowPendingReset>
              <FirstLoginResetPage />
            </ProtectedRoute>
          }
        />

        {/* ST-01 Security & Active Device Sessions (All Authenticated Roles) */}
        <Route
          path="/auth/sessions"
          element={
            <ProtectedRoute>
              <WithShell>
                <ActiveSessionsPage />
              </WithShell>
            </ProtectedRoute>
          }
        />

        {/* Phase 1 Live HOD Modules */}
        <Route
          path="/hod/onboarding"
          element={
            <ProtectedRoute allowedRoles={['hod']}>
              <WithShell>
                <HodOnboardingPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/hod/allocation"
          element={
            <ProtectedRoute allowedRoles={['hod']}>
              <WithShell>
                <HodAllocationPage />
              </WithShell>
            </ProtectedRoute>
          }
        />

        {/* Faculty preview alias until P2 SF-01 lands */}
        <Route
          path="/staff/allocations-preview"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <ActiveSessionsPage />
              </WithShell>
            </ProtectedRoute>
          }
        />

        {/* Student Dashboard (Exact Reference Glassmorphism Design) */}
        <Route
          path="/student/dashboard"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <StudentDashboardPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/academics"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <UpcomingModulePage code="ST-04" title="My Academics & Syllabus" phase="Phase 2" summary="Enrolled BCA/BCS subjects, NEP category badges (Major/Minor/SEC/AEC/IKS/OJT), unit-wise syllabus completion & read-only semester history." />
              </WithShell>
            </ProtectedRoute>
          }
        />

        {/* Track B Phase 2 Live Modules */}
        <Route
          path="/student/timetable"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <StudentTimetablePage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/attendance"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <StudentAttendancePage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/dashboard"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <FacultyDashboardPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/attendance"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <StaffAttendancePage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/attendance-history"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <StaffAttendanceHistoryPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/hod/dashboard"
          element={
            <ProtectedRoute allowedRoles={['hod']}>
              <WithShell>
                <HodDashboardPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/hod/timetable"
          element={
            <ProtectedRoute allowedRoles={['hod']}>
              <WithShell>
                <HodTimetableBuilderPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/assignments"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <UpcomingModulePage code="ST-08" title="Assignments & Practical Journals" phase="Phase 3" summary="5-tab lifecycle state view, upload progress bar with MIME/size validation, GitHub URL check, preserved v1/v2 history & rubric score cards." />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/lle"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <UpcomingModulePage code="ST-09" title="LLE Online Assessments" phase="Phase 4" summary="Server-synced countdown timer, MCQ/MSQ/TF/Short/Code renderer, question palette, 15s IndexedDB auto-save & auto-submit lock." />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/lab"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <UpcomingModulePage code="ST-12" title="Computer Lab Allocation Grid" phase="Phase 4" summary="Interactive row × column PC workstation map showing assigned specs, Operational/Issue/Fault status & screenshot fault ticket drawer." />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/teaching-plan"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <UpcomingModulePage code="SF-03" title="Digital Teaching Plan & Syllabus Log" phase="Phase 3" summary="Unit-wise planned vs completed hours matrix, pedagogy tags & live auto-sync from locked attendance sessions." />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/assignments"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <UpcomingModulePage code="SF-08" title="Assignments & Rubric Grading" phase="Phase 3" summary="Dynamic rubric builder, side-by-side PDF/GitHub preview, inline late-penalty scoring & duplicate URL detection." />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/lle-studio"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <UpcomingModulePage code="SF-09" title="LLE Question Bank & Studio" phase="Phase 4" summary="Reusable multi-type authoring studio, random quiz builder, side-by-side manual grading queue, stats & explicit Publish toggle." />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/leave"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <UpcomingModulePage code="SF-15" title="Faculty Leave & Proxy Handover" phase="Phase 4" summary="Affected timetable slot auto-fetcher, clash-checked colleague picker & mandatory proxy Accept/Decline gate before HOD approval." />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/hod/approvals"
          element={
            <ProtectedRoute allowedRoles={['hod']}>
              <WithShell>
                <UpcomingModulePage code="HD-08" title="Unified Approval & Diff Queue" phase="Phase 4" summary="5-entity inbox (Student Apps, Post-Lock Attendance Diff, Leave/Proxy, FYP Titles, Lab Faults), SLA filters & bulk actions." />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/hod/oversight"
          element={
            <ProtectedRoute allowedRoles={['hod']}>
              <WithShell>
                <UpcomingModulePage code="HD-09" title="FYP & OJT Oversight" phase="Phase 5" summary="Automated Jaccard ≥70% duplicate-title similarity highlight, guide cap balancer, milestone heatmap & viva panel scheduler." />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/hod/audit"
          element={
            <ProtectedRoute allowedRoles={['hod']}>
              <WithShell>
                <UpcomingModulePage code="HD-11" title="Audit Logs & NAAC Dossier" phase="Phase 5" summary="Strictly read-only searchable Audit Viewer displaying before_json → after_json diffs, NAAC export launcher & dept flags." />
              </WithShell>
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
