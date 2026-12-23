import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { LoginPage } from '@/pages/LoginPage';
import { UnauthorizedPage } from '@/pages/UnauthorizedPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { useErpStore } from '@/store/useErpStore';
import { ROLE_HOME } from './navigation';

// Student Portal
import { StudentDashboard } from '@/features/student/StudentDashboard';
import { StudentProfile } from '@/features/student/StudentProfile';
import { MyAcademics } from '@/features/student/MyAcademics';
import { StudentTimetable } from '@/features/student/StudentTimetable';
import { StudentAttendance } from '@/features/student/StudentAttendance';
import { StudyMaterials } from '@/features/student/StudyMaterials';
import { StudentAssignments } from '@/features/student/StudentAssignments';
import { StudentAssessments } from '@/features/student/StudentAssessments';
import { OnlineClasses } from '@/features/student/OnlineClasses';
import { DigitalApplications } from '@/features/student/DigitalApplications';
import { ComputerLab } from '@/features/student/ComputerLab';
import { FinalYearProject } from '@/features/student/FinalYearProject';
import { InternshipOjt } from '@/features/student/InternshipOjt';

// Staff Portal
import { StaffDashboard } from '@/features/staff/StaffDashboard';
import { StaffClasses } from '@/features/staff/StaffClasses';
import { StaffTimetable } from '@/features/staff/StaffTimetable';
import { StaffStudents } from '@/features/staff/StaffStudents';
import { StaffAttendance } from '@/features/staff/StaffAttendance';
import { StaffMaterials } from '@/features/staff/StaffMaterials';
import { StaffAssignments } from '@/features/staff/StaffAssignments';
import { StaffAssessments } from '@/features/staff/StaffAssessments';
import { StaffLabs } from '@/features/staff/StaffLabs';
import { StaffProjects } from '@/features/staff/StaffProjects';
import { StaffInternships } from '@/features/staff/StaffInternships';
import { StaffApplications } from '@/features/staff/StaffApplications';
import { StaffLeave } from '@/features/staff/StaffLeave';

// HOD Portal
import { HodDashboard } from '@/features/hod/HodDashboard';
import { HodStructure } from '@/features/hod/HodStructure';
import { HodAllocation } from '@/features/hod/HodAllocation';
import { HodTimetable } from '@/features/hod/HodTimetable';
import { HodFaculty } from '@/features/hod/HodFaculty';
import { HodStudents } from '@/features/hod/HodStudents';
import { HodAttendance } from '@/features/hod/HodAttendance';
import { HodProjects } from '@/features/hod/HodProjects';
import { HodApprovals } from '@/features/hod/HodApprovals';
import { HodLabs } from '@/features/hod/HodLabs';
import { HodReports } from '@/features/hod/HodReports';

// Shared
import { NoticeBoard } from '@/features/shared/NoticeBoard';
import { EventsActivities } from '@/features/shared/EventsActivities';
import { LostFound } from '@/features/shared/LostFound';
import { HelpSupport } from '@/features/shared/HelpSupport';
import { AccountSettings } from '@/features/shared/AccountSettings';
import { AiStudyAssistant } from '@/features/shared/AiStudyAssistant';

function RootRedirect() {
  const session = useErpStore((s) => s.session);
  if (!session) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_HOME[session.role]} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Student Portal */}
      <Route element={<ProtectedRoute allowedRoles={['student']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/student" element={<Navigate to="/student/dashboard" replace />} />
          <Route path="/student/dashboard" element={<StudentDashboard />} />
          <Route path="/student/profile" element={<StudentProfile />} />
          <Route path="/student/academics" element={<MyAcademics />} />
          <Route path="/student/timetable" element={<StudentTimetable />} />
          <Route path="/student/attendance" element={<StudentAttendance />} />
          <Route path="/student/materials" element={<StudyMaterials />} />
          <Route path="/student/assignments" element={<StudentAssignments />} />
          <Route path="/student/assessments" element={<StudentAssessments />} />
          <Route path="/student/online-classes" element={<OnlineClasses />} />
          <Route path="/student/assistant" element={<AiStudyAssistant />} />
          <Route path="/student/applications" element={<DigitalApplications />} />
          <Route path="/student/lab" element={<ComputerLab />} />
          <Route path="/student/project" element={<FinalYearProject />} />
          <Route path="/student/internship" element={<InternshipOjt />} />
          <Route path="/student/notices" element={<NoticeBoard />} />
          <Route path="/student/events" element={<EventsActivities />} />
          <Route path="/student/lost-found" element={<LostFound />} />
          <Route path="/student/support" element={<HelpSupport />} />
          <Route path="/student/settings" element={<AccountSettings />} />
        </Route>
      </Route>

      {/* Staff Portal */}
      <Route element={<ProtectedRoute allowedRoles={['staff']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/staff" element={<Navigate to="/staff/dashboard" replace />} />
          <Route path="/staff/dashboard" element={<StaffDashboard />} />
          <Route path="/staff/classes" element={<StaffClasses />} />
          <Route path="/staff/timetable" element={<StaffTimetable />} />
          <Route path="/staff/students" element={<StaffStudents />} />
          <Route path="/staff/attendance" element={<StaffAttendance />} />
          <Route path="/staff/materials" element={<StaffMaterials />} />
          <Route path="/staff/assignments" element={<StaffAssignments />} />
          <Route path="/staff/assessments" element={<StaffAssessments />} />
          <Route path="/staff/labs" element={<StaffLabs />} />
          <Route path="/staff/projects" element={<StaffProjects />} />
          <Route path="/staff/internships" element={<StaffInternships />} />
          <Route path="/staff/applications" element={<StaffApplications />} />
          <Route path="/staff/notices" element={<NoticeBoard canPublish />} />
          <Route path="/staff/leave" element={<StaffLeave />} />
          <Route path="/staff/settings" element={<AccountSettings />} />
        </Route>
      </Route>

      {/* HOD Portal */}
      <Route element={<ProtectedRoute allowedRoles={['hod']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/hod" element={<Navigate to="/hod/dashboard" replace />} />
          <Route path="/hod/dashboard" element={<HodDashboard />} />
          <Route path="/hod/structure" element={<HodStructure />} />
          <Route path="/hod/allocation" element={<HodAllocation />} />
          <Route path="/hod/timetable" element={<HodTimetable />} />
          <Route path="/hod/faculty" element={<HodFaculty />} />
          <Route path="/hod/students" element={<HodStudents />} />
          <Route path="/hod/attendance" element={<HodAttendance />} />
          <Route path="/hod/projects" element={<HodProjects />} />
          <Route path="/hod/internships" element={<StaffInternships />} />
          <Route path="/hod/labs" element={<HodLabs />} />
          <Route path="/hod/approvals" element={<HodApprovals />} />
          <Route path="/hod/notices" element={<NoticeBoard canPublish />} />
          <Route path="/hod/reports" element={<HodReports />} />
          <Route path="/hod/settings" element={<AccountSettings isHod />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
