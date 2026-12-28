export type UserRole = 'student' | 'staff' | 'hod';

export type PermissionFlag =
  | 'is_lab_incharge'
  | 'is_class_coordinator'
  | 'is_project_coord'
  | 'is_event_coord';

export type Programme = 'BCA' | 'BCS';
export type AcademicYear = 'FY' | 'SY' | 'TY';
export type Semester = 1 | 2 | 3 | 4 | 5 | 6;
export type Division = 'A' | 'B';
export type PracticalBatch = 'P1' | 'P2' | 'P3';
export type SubjectType = 'Theory' | 'Practical' | 'Both';
export type NepCategory =
  | 'Major'
  | 'Minor'
  | 'OE'
  | 'VSC'
  | 'SEC'
  | 'AEC'
  | 'IKS'
  | 'CC'
  | 'OJT'
  | 'FP';

export type StudentStatus = 'Active' | 'Probation' | 'Detained' | 'Alumni';

export interface ActiveDeviceSession {
  id: string;
  deviceLabel: string;
  browser: string;
  ipAddress: string;
  lastActiveAt: string;
  isCurrent: boolean;
}

export interface AuthUser {
  id: string;
  loginId: string; // PRN / Employee ID
  email: string;
  name: string;
  role: UserRole;
  designation: string;
  department: string;
  avatarInitials: string;
  permissionFlags: PermissionFlag[];
  mustResetPassword: boolean;
  programme?: Programme;
  year?: AcademicYear;
  semester?: Semester;
  division?: Division;
  batch?: PracticalBatch;
  studentId?: string;
  facultyId?: string;
  phone?: string;
  address?: string;
  qualification?: string;
  specialization?: string;
  officeRoom?: string;
  profilePhotoUrl?: string;
  lastLoginAt: string;
}

export interface AuthAccountRecord extends AuthUser {
  password: string; // Mock mode ONLY — backend uses Argon2id
  failedAttempts: number;
  lockedUntil: string | null;
  sessions: ActiveDeviceSession[];
}

export interface StudentRecord {
  id: string;
  prn: string;
  rollNo: string;
  name: string;
  email: string;
  phone: string;
  programme: Programme;
  year: AcademicYear;
  semester: Semester;
  division: Division;
  batch: PracticalBatch;
  admissionYear: string;
  status: StudentStatus;
  enrolledOn: string;
  sessionId: string;
  tempPasswordIssued?: string;
}

export interface StudentEnrolmentHistory {
  id: string;
  studentId: string;
  sessionId: string;
  programme: Programme;
  year: AcademicYear;
  semester: Semester;
  division: Division;
  batch: PracticalBatch;
  rollNo: string;
  status: StudentStatus;
  promotedAt: string;
}

export interface FacultyRecord {
  id: string;
  employeeId: string;
  name: string;
  designation: string;
  email: string;
  qualification: string;
  specialization: string;
  maxWeeklyLoad: number;
  permissionFlags: PermissionFlag[];
  status: 'Active' | 'On Leave';
}

export interface SubjectRecord {
  id: string;
  code: string;
  name: string;
  shortName: string;
  programme: Programme;
  year: AcademicYear;
  semester: Semester;
  credits: number;
  type: SubjectType;
  nepCategory: NepCategory;
  theoryHoursPerWeek: number;
  practicalHoursPerWeek: number;
}

export interface SubjectAllocation {
  id: string;
  sessionId: string;
  subjectId: string;
  programme: Programme;
  year: AcademicYear;
  semester: Semester;
  division: Division;
  batch?: PracticalBatch; // undefined = Theory whole division
  theoryFacultyId: string;
  labFacultyId?: string;
  weeklyHours: number;
  overrideNote?: string;
  updatedAt: string;
}

export interface AcademicSessionRecord {
  id: string;
  label: string; // e.g., 2026-27
  term: 'Odd' | 'Even';
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface ImportErrorDetail {
  field: string;
  message: string;
}

export interface CsvDryRunRow {
  rowNumber: number;
  raw: Record<string, string>;
  normalized?: Omit<StudentRecord, 'id' | 'enrolledOn' | 'sessionId' | 'tempPasswordIssued'>;
  errors: ImportErrorDetail[];
  isValid: boolean;
}

export interface AuditLogEntry {
  id: string;
  actorUserId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  reason: string;
  beforeJson: Record<string, unknown> | null;
  afterJson: Record<string, unknown> | null;
  ipAddress: string;
  createdAt: string;
}

export interface ProblemDetailsError {
  status: number;
  title: string;
  detail: string;
  traceId?: string;
  errors?: Record<string, string[]>;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'warning' | 'info';
}

export interface NoticePreviewItem {
  id: string;
  title: string;
  category: 'Academic' | 'Attendance' | 'Event' | 'Departmental' | 'Examination';
  date: string;
  summary: string;
  pinned?: boolean;
}

export interface PublicSlipVerification {
  valid: boolean;
  refId: string;
  type: string;
  status: string;
  holderName: string;
  programme: string;
  issuedAtUtc: string;
}

export type StudentApplicationType = 'Bonafide' | 'DutyLeave' | 'Leave';

export interface StudentApplicationDto {
  id: string;
  refId: string;
  studentId: string;
  studentName: string;
  collegePrn: string;
  type: StudentApplicationType | string;
  subject: string;
  reason: string;
  fromDate?: string | null;
  toDate?: string | null;
  status: 'Pending' | 'Approved' | 'Rejected' | string;
  hodRemarks?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
}
