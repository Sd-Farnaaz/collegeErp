import { Suspense, lazy, type ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { DarkGlassShell } from '@/components/layout/DarkGlassShell';
import { LandingPage } from '@/pages/LandingPage';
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
const StudentAcademicsPage = lazy(() =>
  import('@/features/student/StudentAcademicsPage').then((m) => ({ default: m.StudentAcademicsPage })),
);
const StudentMaterialsPage = lazy(() =>
  import('@/features/student/StudentMaterialsPage').then((m) => ({ default: m.StudentMaterialsPage })),
);
const StudentOnlineClassesPage = lazy(() =>
  import('@/features/student/StudentOnlineClassesPage').then((m) => ({ default: m.StudentOnlineClassesPage })),
);
const StudentApplicationsPage = lazy(() =>
  import('@/features/student/StudentApplicationsPage').then((m) => ({ default: m.StudentApplicationsPage })),
);
const StudentFypPage = lazy(() =>
  import('@/features/student/StudentFypPage').then((m) => ({ default: m.StudentFypPage })),
);
const StudentOjtPage = lazy(() =>
  import('@/features/student/StudentOjtPage').then((m) => ({ default: m.StudentOjtPage })),
);
const StudentNoticesPage = lazy(() =>
  import('@/features/student/StudentNoticesPage').then((m) => ({ default: m.StudentNoticesPage })),
);
const StudentEventsPage = lazy(() =>
  import('@/features/student/StudentEventsPage').then((m) => ({ default: m.StudentEventsPage })),
);
const StudentLostFoundPage = lazy(() =>
  import('@/features/student/StudentLostFoundPage').then((m) => ({ default: m.StudentLostFoundPage })),
);
const StudentAiAssistantPage = lazy(() =>
  import('@/features/student/StudentAiAssistantPage').then((m) => ({ default: m.StudentAiAssistantPage })),
);
const StudentHelpPage = lazy(() =>
  import('@/features/student/StudentHelpPage').then((m) => ({ default: m.StudentHelpPage })),
);
const StudentSettingsPage = lazy(() =>
  import('@/features/student/StudentSettingsPage').then((m) => ({ default: m.StudentSettingsPage })),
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
const FacultyTeachingPlanPage = lazy(() =>
  import('@/features/staff/FacultyTeachingPlanPage').then((m) => ({ default: m.FacultyTeachingPlanPage })),
);
const StudentAssignmentsPage = lazy(() =>
  import('@/features/student/StudentAssignmentsPage').then((m) => ({ default: m.StudentAssignmentsPage })),
);
const StaffAssignmentsPage = lazy(() =>
  import('@/features/staff/StaffAssignmentsPage').then((m) => ({ default: m.StaffAssignmentsPage })),
);
const StudentLlePage = lazy(() =>
  import('@/features/student/StudentLlePage').then((m) => ({ default: m.StudentLlePage })),
);
const StaffLleStudioPage = lazy(() =>
  import('@/features/staff/StaffLleStudioPage').then((m) => ({ default: m.StaffLleStudioPage })),
);
const StudentLabGridPage = lazy(() =>
  import('@/features/student/StudentLabGridPage').then((m) => ({ default: m.StudentLabGridPage })),
);
const StaffLeaveProxyPage = lazy(() =>
  import('@/features/staff/StaffLeaveProxyPage').then((m) => ({ default: m.StaffLeaveProxyPage })),
);
const StaffRosterPage = lazy(() =>
  import('@/features/staff/StaffRosterPage').then((m) => ({ default: m.StaffRosterPage })),
);
const StaffTimetablePage = lazy(() =>
  import('@/features/staff/StaffTimetablePage').then((m) => ({ default: m.StaffTimetablePage })),
);
const StaffMaterialsPage = lazy(() =>
  import('@/features/staff/StaffMaterialsPage').then((m) => ({ default: m.StaffMaterialsPage })),
);
const StaffOnlineClassesPage = lazy(() =>
  import('@/features/staff/StaffOnlineClassesPage').then((m) => ({ default: m.StaffOnlineClassesPage })),
);
const StaffLabsPage = lazy(() =>
  import('@/features/staff/StaffLabsPage').then((m) => ({ default: m.StaffLabsPage })),
);
const StaffFypGuidancePage = lazy(() =>
  import('@/features/staff/StaffFypGuidancePage').then((m) => ({ default: m.StaffFypGuidancePage })),
);
const StaffOjtVerificationPage = lazy(() =>
  import('@/features/staff/StaffOjtVerificationPage').then((m) => ({ default: m.StaffOjtVerificationPage })),
);
const StaffApplicationsPage = lazy(() =>
  import('@/features/staff/StaffApplicationsPage').then((m) => ({ default: m.StaffApplicationsPage })),
);
const HodApprovalsPage = lazy(() =>
  import('@/features/hod/HodApprovalsPage').then((m) => ({ default: m.HodApprovalsPage })),
);
const HodOversightPage = lazy(() =>
  import('@/features/hod/HodOversightPage').then((m) => ({ default: m.HodOversightPage })),
);
const HodAuditCenterPage = lazy(() =>
  import('@/features/hod/HodAuditCenterPage').then((m) => ({ default: m.HodAuditCenterPage })),
);
const HodAdmissionPosterPage = lazy(() =>
  import('@/features/hod/HodAdmissionPosterPage').then((m) => ({ default: m.HodAdmissionPosterPage })),
);
const HodOnboardingPage = lazy(() =>
  import('@/features/hod/HodOnboardingPage').then((m) => ({ default: m.HodOnboardingPage })),
);
const HodAllocationPage = lazy(() =>
  import('@/features/hod/HodAllocationPage').then((m) => ({ default: m.HodAllocationPage })),
);
const HodStructurePage = lazy(() =>
  import('@/features/hod/HodStructurePage').then((m) => ({ default: m.HodStructurePage })),
);
const HodFacultyDirectoryPage = lazy(() =>
  import('@/features/hod/HodFacultyDirectoryPage').then((m) => ({ default: m.HodFacultyDirectoryPage })),
);
const HodPolicyDefaultersPage = lazy(() =>
  import('@/features/hod/HodPolicyDefaultersPage').then((m) => ({ default: m.HodPolicyDefaultersPage })),
);
const HodNoticesCalendarPage = lazy(() =>
  import('@/features/hod/HodNoticesCalendarPage').then((m) => ({ default: m.HodNoticesCalendarPage })),
);
const VerifySlipPage = lazy(() =>
  import('@/pages/VerifySlipPage').then((m) => ({ default: m.VerifySlipPage })),
);
const ProfileSettingsPage = lazy(() =>
  import('@/features/settings/ProfileSettingsPage').then((m) => ({ default: m.ProfileSettingsPage })),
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
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <WithShell>
                <ProfileSettingsPage />
              </WithShell>
            </ProtectedRoute>
          }
        />

        {/* Phase 1 Live HOD Modules */}
        <Route
          path="/hod/structure"
          element={
            <ProtectedRoute allowedRoles={['hod']}>
              <WithShell>
                <HodStructurePage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/hod/faculty"
          element={
            <ProtectedRoute allowedRoles={['hod']}>
              <WithShell>
                <HodFacultyDirectoryPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/hod/policy-defaulters"
          element={
            <ProtectedRoute allowedRoles={['hod']}>
              <WithShell>
                <HodPolicyDefaultersPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/hod/notices-calendar"
          element={
            <ProtectedRoute allowedRoles={['hod']}>
              <WithShell>
                <HodNoticesCalendarPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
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
                <StudentAcademicsPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/materials"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <StudentMaterialsPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/online-classes"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <StudentOnlineClassesPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/applications"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <StudentApplicationsPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/fyp"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <StudentFypPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/ojt"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <StudentOjtPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/notices"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <StudentNoticesPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/events"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <StudentEventsPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/lost-found"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <StudentLostFoundPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/ai-assistant"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <StudentAiAssistantPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/help"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <StudentHelpPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/settings"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <StudentSettingsPage />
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
                <StudentAssignmentsPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/lle"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <StudentLlePage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/lab"
          element={
            <ProtectedRoute allowedRoles={['student', 'hod']}>
              <WithShell>
                <StudentLabGridPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/teaching-plan"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <FacultyTeachingPlanPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/assignments"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <StaffAssignmentsPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/lle-studio"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <StaffLleStudioPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/leave"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <StaffLeaveProxyPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/roster"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <StaffRosterPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/timetable"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <StaffTimetablePage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/materials"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <StaffMaterialsPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/online-classes"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <StaffOnlineClassesPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/labs"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <StaffLabsPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/fyp-guidance"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <StaffFypGuidancePage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/ojt-verification"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <StaffOjtVerificationPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/applications"
          element={
            <ProtectedRoute allowedRoles={['staff', 'hod']}>
              <WithShell>
                <StaffApplicationsPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/hod/approvals"
          element={
            <ProtectedRoute allowedRoles={['hod']}>
              <WithShell>
                <HodApprovalsPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/hod/oversight"
          element={
            <ProtectedRoute allowedRoles={['hod']}>
              <WithShell>
                <HodOversightPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/hod/audit"
          element={
            <ProtectedRoute allowedRoles={['hod']}>
              <WithShell>
                <HodAuditCenterPage />
              </WithShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/hod/admissions"
          element={
            <ProtectedRoute allowedRoles={['hod']}>
              <WithShell>
                <HodAdmissionPosterPage />
              </WithShell>
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
