import {
  LayoutDashboard,
  UserCircle,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FolderOpen,
  FileCheck2,
  ClipboardList,
  Video,
  FileText,
  Monitor,
  Rocket,
  Briefcase,
  Bell,
  Sparkles,
  CalendarHeart,
  SearchX,
  HelpCircle,
  Settings,
  Users,
  GraduationCap,
  Layers,
  GitBranch,
  BarChart3,
  CheckSquare,
  CalendarOff,
  FileSpreadsheet,
  type LucideIcon,
} from 'lucide-react';
import type { UserRole } from '@/types/erp';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  keywords?: string;
}

export interface NavGroup {
  group: string;
  items: NavItem[];
}

export const ROLE_HOME: Record<UserRole, string> = {
  student: '/student/dashboard',
  staff: '/staff/dashboard',
  hod: '/hod/dashboard',
};

export const ROLE_LABEL: Record<UserRole, string> = {
  student: 'Student Portal',
  staff: 'Faculty Portal',
  hod: 'HOD Portal',
};

export const NAVIGATION_BY_ROLE: Record<UserRole, NavGroup[]> = {
  student: [
    {
      group: 'Overview',
      items: [
        { label: 'Dashboard', path: '/student/dashboard', icon: LayoutDashboard, keywords: 'home summary overview' },
      ],
    },
    {
      group: 'Academics',
      items: [
        { label: 'My Academics', path: '/student/academics', icon: BookOpen, keywords: 'subjects syllabus credits faculty' },
        { label: 'Timetable', path: '/student/timetable', icon: CalendarDays, keywords: 'schedule classes lectures practicals' },
      ],
    },
    {
      group: 'Attendance',
      items: [
        { label: 'Attendance', path: '/student/attendance', icon: ClipboardCheck, keywords: 'percentage shortage calculator calendar' },
      ],
    },
    {
      group: 'Digital Learning',
      items: [
        { label: 'Study Materials', path: '/student/materials', icon: FolderOpen, keywords: 'notes pdf syllabus manuals pyq' },
        { label: 'Assignments', path: '/student/assignments', icon: FileCheck2, keywords: 'practicals submit marks feedback' },
        { label: 'LLE Assessments', path: '/student/assessments', icon: ClipboardList, keywords: 'quiz test mcq timer' },
        { label: 'Online Classes', path: '/student/online-classes', icon: Video, keywords: 'meet zoom recordings' },
        { label: 'AI Study Assistant', path: '/student/assistant', icon: Sparkles, keywords: 'demo helper preview' },
      ],
    },
    {
      group: 'Practical & Career',
      items: [
        { label: 'Computer Lab', path: '/student/lab', icon: Monitor, keywords: 'pc workstation issue hardware' },
        { label: 'Final-Year Project', path: '/student/project', icon: Rocket, keywords: 'fyp synopsis milestones guide' },
        { label: 'Internship & OJT', path: '/student/internship', icon: Briefcase, keywords: 'company diary certificate' },
      ],
    },
    {
      group: 'Department Services',
      items: [
        { label: 'Digital Applications', path: '/student/applications', icon: FileText, keywords: 'duty leave undertaking correction' },
        { label: 'Notice Board', path: '/student/notices', icon: Bell, keywords: 'announcements reminders' },
        { label: 'Events & Activities', path: '/student/events', icon: CalendarHeart, keywords: 'workshops hackathon seminar' },
        { label: 'Lost & Found', path: '/student/lost-found', icon: SearchX, keywords: 'campus items' },
      ],
    },
    {
      group: 'Account',
      items: [
        { label: 'My Profile', path: '/student/profile', icon: UserCircle, keywords: 'prn roll contact' },
        { label: 'Help & Support', path: '/student/support', icon: HelpCircle, keywords: 'ticket faq assistance' },
        { label: 'Settings', path: '/student/settings', icon: Settings, keywords: 'preferences session' },
      ],
    },
  ],
  staff: [
    {
      group: 'Overview',
      items: [
        { label: 'Dashboard', path: '/staff/dashboard', icon: LayoutDashboard, keywords: 'daily tasks schedule' },
      ],
    },
    {
      group: 'Academics',
      items: [
        { label: 'My Subjects & Classes', path: '/staff/classes', icon: BookOpen, keywords: 'assigned subjects syllabus' },
        { label: 'Teaching Timetable', path: '/staff/timetable', icon: CalendarDays, keywords: 'weekly lectures labs' },
        { label: 'Student Directory', path: '/staff/students', icon: GraduationCap, keywords: 'roll prn filter' },
      ],
    },
    {
      group: 'Attendance',
      items: [
        { label: 'Mark Attendance', path: '/staff/attendance', icon: ClipboardCheck, keywords: 'lecture history correction' },
      ],
    },
    {
      group: 'Digital Learning',
      items: [
        { label: 'Study Materials', path: '/staff/materials', icon: FolderOpen, keywords: 'upload notes manuals' },
        { label: 'Assignments', path: '/staff/assignments', icon: FileCheck2, keywords: 'create review evaluate marks' },
        { label: 'LLE Assessments', path: '/staff/assessments', icon: ClipboardList, keywords: 'create quiz evaluate' },
      ],
    },
    {
      group: 'Practical & Career',
      items: [
        { label: 'Lab Issue Tracker', path: '/staff/labs', icon: Monitor, keywords: 'resolve hardware software' },
        { label: 'Project Guidance', path: '/staff/projects', icon: Rocket, keywords: 'feedback milestones fyp' },
        { label: 'Internship Verification', path: '/staff/internships', icon: Briefcase, keywords: 'verify diary ojt' },
      ],
    },
    {
      group: 'Department Services',
      items: [
        { label: 'Student Applications', path: '/staff/applications', icon: FileText, keywords: 'review approve attendance correction' },
        { label: 'Notice Board', path: '/staff/notices', icon: Bell, keywords: 'departmental announcements' },
        { label: 'Leave Application', path: '/staff/leave', icon: CalendarOff, keywords: 'proxy faculty casual' },
      ],
    },
    {
      group: 'Account',
      items: [
        { label: 'Profile & Settings', path: '/staff/settings', icon: Settings, keywords: 'account preferences' },
      ],
    },
  ],
  hod: [
    {
      group: 'Overview',
      items: [
        { label: 'Department Overview', path: '/hod/dashboard', icon: LayoutDashboard, keywords: 'analytics summary queues' },
      ],
    },
    {
      group: 'Academics',
      items: [
        { label: 'Academic Structure', path: '/hod/structure', icon: Layers, keywords: 'bca bcs semesters divisions' },
        { label: 'Subject Allocation', path: '/hod/allocation', icon: GitBranch, keywords: 'assign faculty workload' },
        { label: 'Timetable Management', path: '/hod/timetable', icon: CalendarDays, keywords: 'conflicts schedule rooms' },
        { label: 'Faculty Management', path: '/hod/faculty', icon: Users, keywords: 'staff workload load' },
        { label: 'Student Management', path: '/hod/students', icon: GraduationCap, keywords: 'directory bca bcs' },
      ],
    },
    {
      group: 'Attendance',
      items: [
        { label: 'Attendance Monitoring', path: '/hod/attendance', icon: BarChart3, keywords: 'shortage report threshold' },
      ],
    },
    {
      group: 'Practical & Career',
      items: [
        { label: 'Project Approvals', path: '/hod/projects', icon: Rocket, keywords: 'guide allocation fyp' },
        { label: 'Internships & OJT', path: '/hod/internships', icon: Briefcase, keywords: 'verify companies' },
        { label: 'Lab Management', path: '/hod/labs', icon: Monitor, keywords: 'pcs issues health' },
      ],
    },
    {
      group: 'Department Services',
      items: [
        { label: 'Approval Queue', path: '/hod/approvals', icon: CheckSquare, keywords: 'applications leave proxy' },
        { label: 'Department Notices', path: '/hod/notices', icon: Bell, keywords: 'publish circular' },
      ],
    },
    {
      group: 'Reports',
      items: [
        { label: 'Reports & Export', path: '/hod/reports', icon: FileSpreadsheet, keywords: 'csv excel download' },
      ],
    },
    {
      group: 'Account',
      items: [
        { label: 'Settings', path: '/hod/settings', icon: Settings, keywords: 'threshold session reset' },
      ],
    },
  ],
};

export function findNavMeta(role: UserRole, pathname: string): { group?: string; label: string } {
  for (const grp of NAVIGATION_BY_ROLE[role]) {
    const match = grp.items.find((item) => item.path === pathname || pathname.startsWith(`${item.path}/`));
    if (match) {
      return { group: grp.group, label: match.label };
    }
  }
  return { label: 'Overview' };
}
