import { API_CONFIG, COLLEGE_INFO } from '@/config/constants';
import type {
  AcademicSessionRecord,
  AuditLogEntry,
  AuthAccountRecord,
  FacultyRecord,
  NoticePreviewItem,
  PublicSlipVerification,
  StudentEnrolmentHistory,
  StudentRecord,
  SubjectAllocation,
  SubjectRecord,
} from '@/types/erp';

export interface MockDatabase {
  version: number;
  sessions: AcademicSessionRecord[];
  accounts: AuthAccountRecord[];
  students: StudentRecord[];
  enrolments: StudentEnrolmentHistory[];
  faculty: FacultyRecord[];
  subjects: SubjectRecord[];
  allocations: SubjectAllocation[];
  previousAllocations: SubjectAllocation[];
  auditLogs: AuditLogEntry[];
  publicNotices: NoticePreviewItem[];
  verifications: Record<string, PublicSlipVerification>;
}

const STORAGE_KEY = 'maca_erp_glass_v1';

export function createSeedDatabase(): MockDatabase {
  const now = new Date().toISOString();
  const sessions: AcademicSessionRecord[] = [
    {
      id: 'sess-2025-even',
      label: '2025-26',
      term: 'Even',
      startDate: '2026-01-05',
      endDate: '2026-05-20',
      isActive: false,
    },
    {
      id: 'sess-2026-odd',
      label: '2026-27',
      term: 'Odd',
      startDate: '2026-07-01',
      endDate: '2026-12-28',
      isActive: true,
    },
  ];

  const accounts: AuthAccountRecord[] = [
    {
      id: 'usr-student-1',
      loginId: 'MACA24BCA001',
      email: 'student@demo.maca.erp',
      password: 'Demo@123',
      name: 'Aadil Khan',
      role: 'student',
      designation: 'TY BCA · Div A · Batch P2',
      department: COLLEGE_INFO.departmentName,
      avatarInitials: 'AK',
      permissionFlags: [],
      mustResetPassword: false,
      programme: 'BCA',
      year: 'TY',
      semester: 5,
      division: 'A',
      batch: 'P2',
      studentId: 'stu-001',
      lastLoginAt: now,
      failedAttempts: 0,
      lockedUntil: null,
      sessions: [
        {
          id: 'dev-1',
          deviceLabel: 'Windows 11 Desktop',
          browser: 'Chrome 131',
          ipAddress: '10.14.22.104',
          lastActiveAt: now,
          isCurrent: true,
        },
        {
          id: 'dev-2',
          deviceLabel: 'Android Phone',
          browser: 'Chrome Mobile',
          ipAddress: '49.36.112.88',
          lastActiveAt: '2026-12-23T18:14:00Z',
          isCurrent: false,
        },
      ],
    },
    {
      id: 'usr-student-new',
      loginId: 'MACA26BCA099',
      email: 'newstudent@demo.maca.erp',
      password: 'Temp@123',
      name: 'Sana Mirza (First Login)',
      role: 'student',
      designation: 'FY BCA · Div A · Batch P1',
      department: COLLEGE_INFO.departmentName,
      avatarInitials: 'SM',
      permissionFlags: [],
      mustResetPassword: true,
      programme: 'BCA',
      year: 'FY',
      semester: 1,
      division: 'A',
      batch: 'P1',
      studentId: 'stu-002',
      lastLoginAt: now,
      failedAttempts: 0,
      lockedUntil: null,
      sessions: [
        {
          id: 'dev-new-1',
          deviceLabel: 'Windows Laptop',
          browser: 'Edge 131',
          ipAddress: '10.14.20.19',
          lastActiveAt: now,
          isCurrent: true,
        },
      ],
    },
    {
      id: 'usr-staff-1',
      loginId: 'FAC-104',
      email: 'faculty@demo.maca.erp',
      password: 'Demo@123',
      name: 'Prof. S. R. Deshmukh',
      role: 'staff',
      designation: 'Assistant Professor · Class Coordinator',
      department: COLLEGE_INFO.departmentName,
      avatarInitials: 'SD',
      permissionFlags: ['is_class_coordinator', 'is_lab_incharge'],
      mustResetPassword: false,
      facultyId: 'fac-01',
      lastLoginAt: now,
      failedAttempts: 0,
      lockedUntil: null,
      sessions: [
        {
          id: 'dev-fac-1',
          deviceLabel: 'Lab-1 Faculty PC',
          browser: 'Chrome 131',
          ipAddress: '10.14.1.12',
          lastActiveAt: now,
          isCurrent: true,
        },
      ],
    },
    {
      id: 'usr-hod-1',
      loginId: 'HOD-001',
      email: 'hod@demo.maca.erp',
      password: 'Demo@123',
      name: 'Dr. Syed Abeduddin',
      role: 'hod',
      designation: 'Head of Department (BCA & BCS)',
      department: COLLEGE_INFO.departmentName,
      avatarInitials: 'FK',
      permissionFlags: ['is_class_coordinator', 'is_lab_incharge', 'is_project_coord', 'is_event_coord'],
      mustResetPassword: false,
      facultyId: 'fac-00',
      lastLoginAt: now,
      failedAttempts: 0,
      lockedUntil: null,
      sessions: [
        {
          id: 'dev-hod-1',
          deviceLabel: 'HOD Cabin Workstation',
          browser: 'Edge 131',
          ipAddress: '10.14.0.4',
          lastActiveAt: now,
          isCurrent: true,
        },
        {
          id: 'dev-hod-2',
          deviceLabel: 'iPad Pro',
          browser: 'Safari',
          ipAddress: '10.14.8.52',
          lastActiveAt: '2026-12-24T06:20:00Z',
          isCurrent: false,
        },
      ],
    },
  ];

  const faculty: FacultyRecord[] = [
    {
      id: 'fac-00',
      employeeId: 'HOD-001',
      name: 'Dr. Syed Abeduddin',
      designation: 'HOD & Associate Professor',
      email: 'hod@demo.maca.erp',
      qualification: 'Ph.D. (CS), M.Sc. (CS)',
      specialization: 'Data Mining & Academic Governance',
      maxWeeklyLoad: 12,
      permissionFlags: ['is_project_coord', 'is_event_coord'],
      status: 'Active',
    },
    {
      id: 'fac-01',
      employeeId: 'FAC-104',
      name: 'Prof. S. R. Deshmukh',
      designation: 'Assistant Professor',
      email: 'faculty@demo.maca.erp',
      qualification: 'M.Tech (CSE), SET',
      specialization: 'Data Structures & Java Programming',
      maxWeeklyLoad: 16,
      permissionFlags: ['is_class_coordinator', 'is_lab_incharge'],
      status: 'Active',
    },
    {
      id: 'fac-02',
      employeeId: 'FAC-108',
      name: 'Dr. A. M. Qureshi',
      designation: 'Associate Professor',
      email: 'qureshi@demo.maca.erp',
      qualification: 'Ph.D., MCA',
      specialization: 'DBMS & Cloud Architecture',
      maxWeeklyLoad: 16,
      permissionFlags: ['is_project_coord'],
      status: 'Active',
    },
    {
      id: 'fac-03',
      employeeId: 'FAC-112',
      name: 'Prof. Tanvir Ahmed',
      designation: 'Assistant Professor',
      email: 'tanvir@demo.maca.erp',
      qualification: 'MCA, NET',
      specialization: 'Web Technologies & React Full Stack',
      maxWeeklyLoad: 16,
      permissionFlags: ['is_event_coord'],
      status: 'Active',
    },
    {
      id: 'fac-04',
      employeeId: 'FAC-117',
      name: 'Prof. Syeda Maheen',
      designation: 'Assistant Professor',
      email: 'maheen@demo.maca.erp',
      qualification: 'M.Sc. (CS), SET',
      specialization: 'Python & Software Engineering',
      maxWeeklyLoad: 16,
      permissionFlags: ['is_class_coordinator'],
      status: 'Active',
    },
    {
      id: 'fac-05',
      employeeId: 'FAC-121',
      name: 'Prof. Imran Shaikh',
      designation: 'Assistant Professor',
      email: 'imran@demo.maca.erp',
      qualification: 'MCA',
      specialization: 'Computer Networks & Linux Labs',
      maxWeeklyLoad: 14,
      permissionFlags: ['is_lab_incharge'],
      status: 'Active',
    },
  ];

  const students: StudentRecord[] = [
    { id: 'stu-001', prn: 'MACA24BCA001', rollNo: '301', name: 'Aadil Khan', email: 'student@demo.maca.erp', phone: '9823110001', programme: 'BCA', year: 'TY', semester: 5, division: 'A', batch: 'P2', admissionYear: '2024', status: 'Active', enrolledOn: '2024-07-10', sessionId: 'sess-2026-odd' },
    { id: 'stu-002', prn: 'MACA26BCA099', rollNo: '101', name: 'Sana Mirza', email: 'newstudent@demo.maca.erp', phone: '9823110002', programme: 'BCA', year: 'FY', semester: 1, division: 'A', batch: 'P1', admissionYear: '2026', status: 'Active', enrolledOn: '2026-07-05', sessionId: 'sess-2026-odd' },
    { id: 'stu-003', prn: 'MACA26BCA003', rollNo: '102', name: 'Ansari Mohammed Bilal', email: 'bilal.a@student.maca.erp', phone: '9823110003', programme: 'BCA', year: 'FY', semester: 1, division: 'A', batch: 'P1', admissionYear: '2026', status: 'Active', enrolledOn: '2026-07-05', sessionId: 'sess-2026-odd' },
    { id: 'stu-004', prn: 'MACA26BCS014', rollNo: '114', name: 'Kulkarni Aditi Nitin', email: 'aditi.k@student.maca.erp', phone: '9823110004', programme: 'BCS', year: 'FY', semester: 1, division: 'B', batch: 'P2', admissionYear: '2026', status: 'Active', enrolledOn: '2026-07-06', sessionId: 'sess-2026-odd' },
    { id: 'stu-005', prn: 'MACA25BCA022', rollNo: '222', name: 'Sayyad Sameer Ali', email: 'sameer.s@student.maca.erp', phone: '9823110005', programme: 'BCA', year: 'SY', semester: 3, division: 'A', batch: 'P1', admissionYear: '2025', status: 'Active', enrolledOn: '2025-07-02', sessionId: 'sess-2026-odd' },
    { id: 'stu-006', prn: 'MACA25BCS031', rollNo: '231', name: 'Sneha Deshmukh', email: 'sneha.d@student.maca.erp', phone: '9823110006', programme: 'BCS', year: 'SY', semester: 3, division: 'B', batch: 'P3', admissionYear: '2025', status: 'Probation', enrolledOn: '2025-07-03', sessionId: 'sess-2026-odd' },
    { id: 'stu-007', prn: 'MACA24BCA018', rollNo: '318', name: 'Arbaaz Shaikh', email: 'arbaaz.s@student.maca.erp', phone: '9823110007', programme: 'BCA', year: 'TY', semester: 5, division: 'A', batch: 'P1', admissionYear: '2024', status: 'Active', enrolledOn: '2024-07-10', sessionId: 'sess-2026-odd' },
    { id: 'stu-008', prn: 'MACA24BCS045', rollNo: '345', name: 'Patil Rohit Sanjay', email: 'rohit.p@student.maca.erp', phone: '9823110008', programme: 'BCS', year: 'TY', semester: 5, division: 'A', batch: 'P3', admissionYear: '2024', status: 'Active', enrolledOn: '2024-07-10', sessionId: 'sess-2026-odd' },
    { id: 'stu-009', prn: 'MACA24BCA052', rollNo: '352', name: 'Quadri Zoya Fatima', email: 'zoya.q@student.maca.erp', phone: '9823110009', programme: 'BCA', year: 'TY', semester: 6, division: 'B', batch: 'P2', admissionYear: '2023', status: 'Active', enrolledOn: '2023-07-10', sessionId: 'sess-2026-odd' },
    { id: 'stu-010', prn: 'MACA25BCS060', rollNo: '260', name: 'Mirza Faizan Baig', email: 'faizan.m@student.maca.erp', phone: '9823110010', programme: 'BCS', year: 'SY', semester: 4, division: 'A', batch: 'P2', admissionYear: '2025', status: 'Detained', enrolledOn: '2025-07-04', sessionId: 'sess-2026-odd' },
  ];

  const subjects: SubjectRecord[] = [
    { id: 'sub-bca-101', code: 'BCA-101', name: 'C Programming & Logic', shortName: 'C Prog', programme: 'BCA', year: 'FY', semester: 1, credits: 4, type: 'Both', nepCategory: 'Major', theoryHoursPerWeek: 3, practicalHoursPerWeek: 2 },
    { id: 'sub-bca-102', code: 'BCA-102', name: 'Web Technology Foundations', shortName: 'Web Tech', programme: 'BCA', year: 'FY', semester: 1, credits: 3, type: 'Both', nepCategory: 'VSC', theoryHoursPerWeek: 2, practicalHoursPerWeek: 2 },
    { id: 'sub-bcs-101', code: 'BCS-101', name: 'Computer Fundamentals & OS', shortName: 'Comp Fund', programme: 'BCS', year: 'FY', semester: 1, credits: 4, type: 'Both', nepCategory: 'Major', theoryHoursPerWeek: 3, practicalHoursPerWeek: 2 },
    { id: 'sub-bca-301', code: 'BCA-301', name: 'Data Structures & Algorithms', shortName: 'DSA', programme: 'BCA', year: 'SY', semester: 3, credits: 4, type: 'Both', nepCategory: 'Major', theoryHoursPerWeek: 3, practicalHoursPerWeek: 2 },
    { id: 'sub-bca-302', code: 'BCA-302', name: 'Java Programming', shortName: 'Java', programme: 'BCA', year: 'SY', semester: 3, credits: 4, type: 'Both', nepCategory: 'Major', theoryHoursPerWeek: 3, practicalHoursPerWeek: 2 },
    { id: 'sub-bcs-301', code: 'BCS-301', name: 'Database Management Systems', shortName: 'DBMS', programme: 'BCS', year: 'SY', semester: 3, credits: 4, type: 'Both', nepCategory: 'Major', theoryHoursPerWeek: 3, practicalHoursPerWeek: 2 },
    { id: 'sub-bca-501', code: 'BCA-501', name: 'Software Engineering', shortName: 'SE', programme: 'BCA', year: 'TY', semester: 5, credits: 4, type: 'Theory', nepCategory: 'Major', theoryHoursPerWeek: 4, practicalHoursPerWeek: 0 },
    { id: 'sub-bca-502', code: 'BCA-502', name: 'Full Stack Web Development', shortName: 'Full Stack', programme: 'BCA', year: 'TY', semester: 5, credits: 4, type: 'Both', nepCategory: 'SEC', theoryHoursPerWeek: 2, practicalHoursPerWeek: 4 },
    { id: 'sub-bcs-501', code: 'BCS-501', name: 'Python & Data Science', shortName: 'Python DS', programme: 'BCS', year: 'TY', semester: 5, credits: 4, type: 'Both', nepCategory: 'Major', theoryHoursPerWeek: 3, practicalHoursPerWeek: 2 },
    { id: 'sub-bcs-502', code: 'BCS-502', name: 'Computer Networks & Security', shortName: 'CN & Sec', programme: 'BCS', year: 'TY', semester: 5, credits: 3, type: 'Both', nepCategory: 'Minor', theoryHoursPerWeek: 3, practicalHoursPerWeek: 2 },
  ];

  const allocations: SubjectAllocation[] = [
    { id: 'alloc-1', sessionId: 'sess-2026-odd', subjectId: 'sub-bca-301', programme: 'BCA', year: 'SY', semester: 3, division: 'A', theoryFacultyId: 'fac-01', labFacultyId: 'fac-01', weeklyHours: 5, updatedAt: now },
    { id: 'alloc-2', sessionId: 'sess-2026-odd', subjectId: 'sub-bca-302', programme: 'BCA', year: 'SY', semester: 3, division: 'A', theoryFacultyId: 'fac-01', labFacultyId: 'fac-05', weeklyHours: 5, updatedAt: now },
    { id: 'alloc-3', sessionId: 'sess-2026-odd', subjectId: 'sub-bca-101', programme: 'BCA', year: 'FY', semester: 1, division: 'A', theoryFacultyId: 'fac-01', labFacultyId: 'fac-01', weeklyHours: 5, updatedAt: now },
    { id: 'alloc-4', sessionId: 'sess-2026-odd', subjectId: 'sub-bcs-301', programme: 'BCS', year: 'SY', semester: 3, division: 'B', theoryFacultyId: 'fac-02', labFacultyId: 'fac-02', weeklyHours: 5, updatedAt: now },
    { id: 'alloc-5', sessionId: 'sess-2026-odd', subjectId: 'sub-bcs-501', programme: 'BCS', year: 'TY', semester: 5, division: 'A', theoryFacultyId: 'fac-04', labFacultyId: 'fac-04', weeklyHours: 5, updatedAt: now },
    { id: 'alloc-6', sessionId: 'sess-2026-odd', subjectId: 'sub-bca-502', programme: 'BCA', year: 'TY', semester: 5, division: 'A', theoryFacultyId: 'fac-03', labFacultyId: 'fac-03', weeklyHours: 6, updatedAt: now },
    { id: 'alloc-7', sessionId: 'sess-2026-odd', subjectId: 'sub-bca-102', programme: 'BCA', year: 'FY', semester: 1, division: 'A', theoryFacultyId: 'fac-03', labFacultyId: 'fac-03', weeklyHours: 4, updatedAt: now },
    { id: 'alloc-8', sessionId: 'sess-2026-odd', subjectId: 'sub-bca-501', programme: 'BCA', year: 'TY', semester: 5, division: 'A', theoryFacultyId: 'fac-00', weeklyHours: 4, updatedAt: now },
    { id: 'alloc-9', sessionId: 'sess-2026-odd', subjectId: 'sub-bcs-502', programme: 'BCS', year: 'TY', semester: 5, division: 'A', theoryFacultyId: 'fac-05', labFacultyId: 'fac-05', weeklyHours: 5, updatedAt: now },
  ];

  const previousAllocations: SubjectAllocation[] = [
    ...allocations.map((a, idx) => ({
      ...a,
      id: `prev-alloc-${idx + 1}`,
      sessionId: 'sess-2025-even',
    })),
    {
      id: 'prev-alloc-10',
      sessionId: 'sess-2025-even',
      subjectId: 'sub-bcs-101',
      programme: 'BCS',
      year: 'FY',
      semester: 1,
      division: 'B',
      theoryFacultyId: 'fac-02',
      labFacultyId: 'fac-05',
      weeklyHours: 5,
      updatedAt: '2026-01-06T09:00:00Z',
    },
  ];

  const auditLogs: AuditLogEntry[] = [
    {
      id: 'aud-1',
      actorUserId: 'usr-hod-1',
      actorName: 'Dr. Syed Abeduddin',
      actorRole: 'hod',
      action: 'SESSION_ACTIVATED',
      entityType: 'academic_sessions',
      entityId: 'sess-2026-odd',
      reason: 'Activated Academic Year 2026-27 (Odd Term) for BCA & BCS cohorts.',
      beforeJson: { isActive: false },
      afterJson: { isActive: true, term: 'Odd' },
      ipAddress: '10.14.0.4',
      createdAt: '2026-07-01T09:00:00Z',
    },
    {
      id: 'aud-2',
      actorUserId: 'usr-hod-1',
      actorName: 'Dr. Syed Abeduddin',
      actorRole: 'hod',
      action: 'ALLOCATION_CONFIRMED',
      entityType: 'subject_allocations',
      entityId: 'alloc-6',
      reason: 'Assigned Full Stack Web Dev (6 hrs/wk) to Prof. Tanvir Ahmed.',
      beforeJson: null,
      afterJson: { subjectCode: 'BCA-502', faculty: 'Prof. Tanvir Ahmed', weeklyHours: 6 },
      ipAddress: '10.14.0.4',
      createdAt: '2026-07-02T11:30:00Z',
    },
  ];

  const publicNotices: NoticePreviewItem[] = [
    {
      id: 'not-1',
      title: 'Paperless Attendance & 75% Mandatory Threshold — Odd Term 2026–27',
      category: 'Attendance',
      date: '24 Dec 2026',
      summary: 'All BCA & BCS lectures and practical batches (P1–P3) are logged digitally with a 48-hour edit window and live recovery calculator.',
      pinned: true,
    },
    {
      id: 'not-2',
      title: 'TY BCA & BCS Final-Year Project Synopsis Registration Open',
      category: 'Academic',
      date: '21 Dec 2026',
      summary: 'Teams of 2–4 students must register titles inside the ERP. Automated duplicate-title screening checks against the past 3 years’ archive.',
      pinned: true,
    },
    {
      id: 'not-3',
      title: 'Internal LLE Assessment Schedule — Semester I, III & V',
      category: 'Examination',
      date: '19 Dec 2026',
      summary: 'Computer-based timed assessments with 15-second auto-save will be conducted in Labs 1–3. Carry your college ID / ERP credentials.',
    },
    {
      id: 'not-4',
      title: 'Department Workshop: Modern Full-Stack & Cloud Deployment',
      category: 'Event',
      date: '16 Dec 2026',
      summary: 'Organized by Department Of Management Science And Computer Studies. QR-verified e-certificates issued post check-in & feedback.',
    },
  ];

  const verifications: Record<string, PublicSlipVerification> = {
    'DL-0042': {
      refId: 'MACA/CS/26-27/DL/0042',
      valid: true,
      type: 'Duty Leave Approval Slip (Internal Dept Copy)',
      issuedTo: 'Aadil Khan (MACA24BCA001)',
      cohort: 'TY BCA · Div A · Batch P2',
      approvedBy: 'Dr. Syed Abeduddin (HOD)',
      approvedAt: '24 Dec 2026 · 16:40 IST',
      sha256: '9f4c82d1a07b6c3f88e42a1b90f3c7d5e12a4b6c8d9e0f1a2b3c4d5e70b3a24',
      department: COLLEGE_INFO.departmentName,
    },
  };

  return {
    version: 1,
    sessions,
    accounts,
    students,
    enrolments: [],
    faculty,
    subjects,
    allocations,
    previousAllocations,
    auditLogs,
    publicNotices,
    verifications,
  };
}

export function createEmptyLiveDatabase(): MockDatabase {
  return {
    version: 2,
    sessions: [],
    accounts: [],
    students: [],
    enrolments: [],
    faculty: [],
    subjects: [],
    allocations: [],
    previousAllocations: [],
    auditLogs: [],
    publicNotices: [],
    verifications: {},
  };
}

export function loadMockDb(): MockDatabase {
  if (API_CONFIG.mode === 'api') {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    return createEmptyLiveDatabase();
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedDatabase();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as MockDatabase;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.accounts)) {
      const seed = createSeedDatabase();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return parsed;
  } catch {
    return createSeedDatabase();
  }
}

export function saveMockDb(db: MockDatabase): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors in restricted browsers
  }
}

export function resetMockDb(): MockDatabase {
  const seed = createSeedDatabase();
  saveMockDb(seed);
  return seed;
}
