import type { PermissionFlag, UserRole } from '@/types/erp';

export const COLLEGE_INFO = {
  shortName: 'Maulana Azad College',
  fullName: 'Maulana Azad College of Arts, Science & Commerce',
  departmentName: 'Department Of Management Science And Computer Studies (BCA & BCS)',
  departmentShort: 'BCA & BCS',
  campus: 'Dr. Rafiq Zakaria Campus',
  address:
    'Dr. Rafiq Zakaria Campus, Post Box No. 27, Dr. Rafiq Zakaria Marg, Rauza Bagh, Chhatrapati Sambhajinagar (Aurangabad), Maharashtra – 431001, India',
  cityShort: 'Chhatrapati Sambhajinagar (Aurangabad)',
  phone: '+91 240 2381102',
  email: 'macprincipal@gmail.com',
  website: 'https://www.maca.ac.in',
  established: '1963',
  trust: 'Maulana Azad Educational Trust',
  founder: 'Dr. Rafiq Zakaria',
  accreditation: "NAAC Re-accredited (Grade 'A')",
  affiliation: 'Dr. Babasaheb Ambedkar Marathwada University (BAMU)',
  motto: 'Knowledge · Progress · Excellence',
  logoUrl: '/images/maca-logo.png',
  gateUrl: '/images/maca-gate.jpg',
} as const;

export function getDataMode(): 'mock' | 'api' {
  return import.meta.env.VITE_DATA_MODE === 'mock' ? 'mock' : 'api';
}

export function setDataMode(_mode: 'mock' | 'api'): void {
  // Production API mode active
}

export const API_CONFIG = {
  baseURL: import.meta.env.VITE_API_URL || 'https://maca-erp-api.onrender.com/api/v1',
  get mode(): 'mock' | 'api' {
    return getDataMode();
  },
  accessTokenTtlMin: 15,
  maxLoginAttempts: 5,
  lockoutMinutes: 15,
} as const;

export const DEFAULT_POLICY = {
  attendanceThreshold: 75,
  dutyLeaveCapPercent: 15,
  lockWindowHours: 48,
  defaultMaxWeeklyLoad: 16,
  currentSession: '2026-27',
  currentTerm: 'Odd' as const,
} as const;

export const ROLE_HOME: Record<UserRole, string> = {
  student: '/student/dashboard',
  staff: '/staff/dashboard',
  hod: '/hod/dashboard',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student Portal',
  staff: 'Faculty Portal',
  hod: 'HOD Portal',
};

export interface NavItemConfig {
  id: string;
  label: string;
  path: string;
  phase: 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6';
  built: boolean;
  iconKey:
    | 'dashboard'
    | 'calendar'
    | 'clipboard'
    | 'book'
    | 'fileCheck'
    | 'timer'
    | 'monitor'
    | 'upload'
    | 'gitBranch'
    | 'grid'
    | 'checkSquare'
    | 'rocket'
    | 'shield'
    | 'leave'
    | 'history'
    | 'users'
    | 'sliders'
    | 'bell'
    | 'video'
    | 'wrench'
    | 'briefcase'
    | 'fileText'
    | 'folder'
    | 'award'
    | 'search'
    | 'sparkles'
    | 'help'
    | 'settings';
  requiredFlag?: PermissionFlag;
}

export const NAV_BY_ROLE: Record<UserRole, NavItemConfig[]> = {
  student: [
    { id: 'ST-02', label: 'Dashboard', path: '/student/dashboard', phase: 'P1', built: true, iconKey: 'dashboard' },
    { id: 'ST-04', label: 'Academics', path: '/student/academics', phase: 'P2', built: true, iconKey: 'book' },
    { id: 'ST-05', label: 'Timetable', path: '/student/timetable', phase: 'P2', built: true, iconKey: 'calendar' },
    { id: 'ST-06', label: 'Attendance', path: '/student/attendance', phase: 'P2', built: true, iconKey: 'clipboard' },
    { id: 'ST-07', label: 'Study Vault', path: '/student/materials', phase: 'P3', built: true, iconKey: 'folder' },
    { id: 'ST-08', label: 'Tasks & Journals', path: '/student/assignments', phase: 'P3', built: true, iconKey: 'fileCheck' },
    { id: 'ST-09', label: 'LLE Exams', path: '/student/lle', phase: 'P4', built: true, iconKey: 'timer' },
    { id: 'ST-10', label: 'Online Classes', path: '/student/online-classes', phase: 'P4', built: true, iconKey: 'video' },
    { id: 'ST-11', label: 'Applications', path: '/student/applications', phase: 'P4', built: true, iconKey: 'fileText' },
    { id: 'ST-12', label: 'Computer Lab', path: '/student/lab', phase: 'P4', built: true, iconKey: 'monitor' },
    { id: 'ST-13', label: 'Final-Year Project', path: '/student/fyp', phase: 'P5', built: true, iconKey: 'rocket' },
    { id: 'ST-14', label: 'OJT Logbook', path: '/student/ojt', phase: 'P5', built: true, iconKey: 'briefcase' },
    { id: 'ST-15', label: 'Notices & Inbox', path: '/student/notices', phase: 'P3', built: true, iconKey: 'bell' },
    { id: 'ST-16', label: 'Events & Certs', path: '/student/events', phase: 'P5', built: true, iconKey: 'award' },
    { id: 'ST-17', label: 'Lost & Found', path: '/student/lost-found', phase: 'P5', built: true, iconKey: 'search' },
    { id: 'ST-18', label: 'AI Study Helper', path: '/student/ai-assistant', phase: 'P6', built: true, iconKey: 'sparkles' },
    { id: 'ST-19', label: 'Help Desk', path: '/student/help', phase: 'P4', built: true, iconKey: 'help' },
    { id: 'ST-20', label: 'Preferences', path: '/student/settings', phase: 'P1', built: true, iconKey: 'sliders' },
    { id: 'ST-01', label: 'Security', path: '/auth/sessions', phase: 'P1', built: true, iconKey: 'shield' },
    { id: 'PROFILE', label: 'Profile & Settings', path: '/profile', phase: 'P6', built: true, iconKey: 'settings' },
  ],
  staff: [
    { id: 'SF-01', label: 'Faculty Workspace', path: '/staff/dashboard', phase: 'P2', built: true, iconKey: 'dashboard' },
    { id: 'SF-02', label: 'Classes & Roster', path: '/staff/roster', phase: 'P2', built: true, iconKey: 'users' },
    { id: 'SF-03', label: 'Teaching Plan', path: '/staff/teaching-plan', phase: 'P3', built: true, iconKey: 'book' },
    { id: 'SF-04', label: 'My Timetable', path: '/staff/timetable', phase: 'P2', built: true, iconKey: 'calendar' },
    { id: 'SF-05', label: 'Mark Attendance (35s)', path: '/staff/attendance', phase: 'P2', built: true, iconKey: 'clipboard' },
    { id: 'SF-06', label: 'Attendance History', path: '/staff/attendance-history', phase: 'P2', built: true, iconKey: 'history' },
    { id: 'SF-07', label: 'Materials Upload', path: '/staff/materials', phase: 'P3', built: true, iconKey: 'upload' },
    { id: 'SF-08', label: 'Rubric Grading', path: '/staff/assignments', phase: 'P3', built: true, iconKey: 'fileCheck' },
    { id: 'SF-09', label: 'LLE Studio', path: '/staff/lle-studio', phase: 'P4', built: true, iconKey: 'timer' },
    { id: 'SF-10', label: 'Online Classes', path: '/staff/online-classes', phase: 'P4', built: true, iconKey: 'video' },
    { id: 'SF-11', label: 'Labs & No-Dues', path: '/staff/labs', phase: 'P4', built: true, iconKey: 'wrench' },
    { id: 'SF-12', label: 'FYP Guidance', path: '/staff/fyp-guidance', phase: 'P5', built: true, iconKey: 'rocket' },
    { id: 'SF-13', label: 'OJT Verification', path: '/staff/ojt-verification', phase: 'P5', built: true, iconKey: 'briefcase' },
    { id: 'SF-14', label: 'App Verification', path: '/staff/applications', phase: 'P4', built: true, iconKey: 'fileText' },
    { id: 'SF-15', label: 'Leave & Proxy', path: '/staff/leave', phase: 'P4', built: true, iconKey: 'leave' },
    { id: 'ST-01', label: 'Security & Sessions', path: '/auth/sessions', phase: 'P1', built: true, iconKey: 'shield' },
    { id: 'PROFILE', label: 'Profile & Settings', path: '/profile', phase: 'P6', built: true, iconKey: 'settings' },
  ],
  hod: [
    { id: 'HD-01', label: 'Command Centre', path: '/hod/dashboard', phase: 'P2', built: true, iconKey: 'dashboard' },
    { id: 'HD-02', label: 'Academic Structure', path: '/hod/structure', phase: 'P1', built: true, iconKey: 'book' },
    { id: 'HD-03', label: 'Teachers & Students', path: '/hod/onboarding', phase: 'P1', built: true, iconKey: 'upload' },
    { id: 'HD-04', label: 'Faculty Directory', path: '/hod/faculty', phase: 'P1', built: true, iconKey: 'users' },
    { id: 'HD-05', label: 'Subject Allocation', path: '/hod/allocation', phase: 'P1', built: true, iconKey: 'gitBranch' },
    { id: 'HD-06', label: 'Master Timetable', path: '/hod/timetable', phase: 'P2', built: true, iconKey: 'grid' },
    { id: 'HD-07', label: 'Policy & Defaulters', path: '/hod/policy-defaulters', phase: 'P2', built: true, iconKey: 'sliders' },
    { id: 'HD-08', label: 'Approval Queue', path: '/hod/approvals', phase: 'P4', built: true, iconKey: 'checkSquare' },
    { id: 'HD-09', label: 'FYP & OJT Oversight', path: '/hod/oversight', phase: 'P5', built: true, iconKey: 'rocket' },
    { id: 'HD-10', label: 'Notices & Calendar', path: '/hod/notices-calendar', phase: 'P2', built: true, iconKey: 'bell' },
    { id: 'HD-11', label: 'Audit & NAAC Dossier', path: '/hod/audit', phase: 'P5', built: true, iconKey: 'shield' },
    { id: 'HD-12', label: 'Admission Posters', path: '/hod/admissions', phase: 'P6', built: true, iconKey: 'sparkles' as never },
    { id: 'ST-01', label: 'Security & Sessions', path: '/auth/sessions', phase: 'P1', built: true, iconKey: 'shield' },
    { id: 'PROFILE', label: 'Profile & Settings', path: '/profile', phase: 'P6', built: true, iconKey: 'settings' },
  ],
};
