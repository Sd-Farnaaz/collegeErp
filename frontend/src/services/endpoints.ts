import { API_CONFIG, COLLEGE_INFO } from '@/config/constants';
import { apiClient } from '@/services/apiClient';
import type {
  AuthUser,
  PermissionFlag,
  PublicSlipVerification,
  UserRole,
} from '@/types/erp';

export interface BackendAuthUserDto {
  id: string;
  departmentId: string;
  loginId: string;
  email: string;
  fullName: string;
  role: string;
  mustResetPassword: boolean;
  permissionFlags: string[];
}

export interface BackendAuthResponse {
  accessToken: string;
  expiresAtUtc: string;
  user: BackendAuthUserDto;
}

export interface BackendHealthDto {
  status: string;
  service: string;
  version: string;
  database: string;
  timestampUtc: string;
}

export interface BackendSessionDto {
  id: string;
  sessionLabel: string;
  term: 'Odd' | 'Even';
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface BackendCohortDto {
  id: string;
  programmeCode: 'BCA' | 'BCS';
  year: 'FY' | 'SY' | 'TY';
  semester: number;
  division: string;
  batches: string[];
  intakeCap: number;
  isActive: boolean;
  coordinatorId?: string | null;
}

export interface BackendSubjectDto {
  id: string;
  code: string;
  name: string;
  shortName: string;
  programmeCode: 'BCA' | 'BCS';
  year: 'FY' | 'SY' | 'TY';
  semester: number;
  credits: number;
  subjectType: 'Theory' | 'Practical' | 'Both';
  nepCategory: string;
  theoryHrsPerWeek: number;
  practicalHrsPerWeek: number;
}

export interface BackendFacultyDto {
  id: string;
  employeeId: string;
  fullName: string;
  email: string;
  designation: string;
  officeRoom?: string;
  qualification?: string;
  specialization?: string;
  joiningDate?: string;
  maxWeeklyLoad: number;
  permissionFlags: string[];
  phone?: string;
  status: 'Active' | 'OnLeave' | 'Relieved';
}

export interface BackendStudentDto {
  id: string;
  collegePrn: string;
  universityPrn?: string;
  rollNo: string;
  fullName: string;
  email: string;
  cohortId: string;
  sessionId: string;
  batch: string;
  admissionYear: number;
  phone?: string;
  status?: string;
}

export interface BackendAllocationDto {
  id: string;
  sessionId: string;
  subjectId: string;
  cohortId: string;
  batch?: string | null;
  theoryFacultyId?: string | null;
  labFacultyId?: string | null;
  weeklyHrs: number;
  overrideNote?: string | null;
}

export interface BackendHolidayDto {
  id: string;
  holidayDate: string;
  label: string;
  eventType: 'Holiday' | 'Exam' | 'Event';
  blocksLectures: boolean;
}

export interface BackendTimetableSlotDto {
  id: string;
  sessionId: string;
  allocationId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  roomCode: string;
  sessionType: 'Theory' | 'Practical';
  batch?: string | null;
  isCancelled?: boolean;
  cancelReason?: string | null;
  isPublished?: boolean;
}

export interface BackendDeptPolicyDto {
  attendanceThresholdPct: number;
  criticalBandPct: number;
  dlCapEnabled: boolean;
  dlCapPct: number;
  lockWindowHrs: number;
  allowUndertaking: boolean;
}

export function mapBackendUser(dto: BackendAuthUserDto): AuthUser {
  const role = (dto.role?.toLowerCase() || 'student') as UserRole;
  const displayName =
    role === 'hod' && dto.fullName.trim().toLowerCase() === 'dr. head of department'
      ? 'Dr. Syed Abeduddin'
      : dto.fullName;
  const initials =
    displayName
      .replace(/^dr\.\s*/i, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'SA';
  return {
    id: dto.id,
    loginId: dto.loginId,
    email: dto.email,
    name: displayName,
    role,
    designation: role === 'hod' ? 'Head of Department' : role === 'staff' ? 'Assistant Professor' : 'Student',
    department: COLLEGE_INFO.departmentName,
    avatarInitials: initials,
    permissionFlags: (dto.permissionFlags || []) as PermissionFlag[],
    mustResetPassword: dto.mustResetPassword,
    lastLoginAt: new Date().toISOString(),
  };
}

/**
 * Contract-first typed API wrapper aligned 1:1 with https://maca-erp-api.onrender.com/swagger/v1/swagger.json
 */
export const endpoints = {
  isApiMode: () => API_CONFIG.mode === 'api',

  health: {
    check: (checkDb = true) =>
      apiClient.get<BackendHealthDto>('/health', { params: { checkDb } }),
  },

  auth: {
    login: (payload: { identifier: string; password: string; deviceLabel?: string }) =>
      apiClient.post<BackendAuthResponse>('/auth/login', payload),
    refresh: () => apiClient.post<BackendAuthResponse>('/auth/refresh', {}),
    logout: () => apiClient.post<{ message: string }>('/auth/logout', {}),
    me: () => apiClient.get<BackendAuthUserDto>('/auth/me'),
    resetPassword: (payload: { currentPassword: string; newPassword: string }) =>
      apiClient.post<{ message: string }>('/auth/reset-password', payload),
  },

  scope: {
    getDepartment: () => apiClient.get<{ id: string; code: string; name: string }>('/scope/department'),
    getSessions: () => apiClient.get<BackendSessionDto[]>('/scope/sessions'),
  },

  structure: {
    getSessions: () => apiClient.get<BackendSessionDto[]>('/structure/sessions'),
    createSession: (payload: { sessionLabel: string; term: 'Odd' | 'Even'; startDate: string; endDate: string }) =>
      apiClient.post<BackendSessionDto>('/structure/sessions', payload),
    getCohorts: (programme?: 'BCA' | 'BCS') =>
      apiClient.get<BackendCohortDto[]>('/structure/cohorts', { params: programme ? { programme } : undefined }),
    createCohort: (payload: {
      programmeCode: 'BCA' | 'BCS';
      year: 'FY' | 'SY' | 'TY';
      semester: number;
      division: string;
      batches: string[];
      intakeCap: number;
      coordinatorId?: string;
    }) => apiClient.post<BackendCohortDto>('/structure/cohorts', payload),
    toggleCohortActive: (id: string) =>
      apiClient.patch(`/structure/cohorts/${id}/toggle-active`, {}),
    getSubjects: (params?: { programme?: 'BCA' | 'BCS'; semester?: number }) =>
      apiClient.get<BackendSubjectDto[]>('/structure/subjects', { params }),
    createSubject: (payload: Omit<BackendSubjectDto, 'id'>) =>
      apiClient.post<BackendSubjectDto>('/structure/subjects', payload),
  },

  faculty: {
    list: (params?: { sessionId?: string; search?: string }) =>
      apiClient.get<BackendFacultyDto[]>('/faculty', { params }),
    create: (payload: Record<string, unknown>) => apiClient.post<BackendFacultyDto>('/faculty', payload),
    update: (id: string, payload: Record<string, unknown>) => apiClient.put<BackendFacultyDto>(`/faculty/${id}`, payload),
    deactivate: (id: string) => apiClient.patch(`/faculty/${id}/deactivate`, {}),
  },

  students: {
    list: (params?: { cohortId?: string; batch?: string; search?: string }) =>
      apiClient.get<BackendStudentDto[]>('/students', { params }),
    create: (payload: Record<string, unknown>) => apiClient.post<BackendStudentDto>('/students', payload),
    importCsv: (rows: Record<string, unknown>[], params?: { sessionId?: string; dryRun?: boolean }) =>
      apiClient.post('/students/import', rows, { params }),
  },

  allocations: {
    list: (params?: { sessionId?: string; cohortId?: string }) =>
      apiClient.get<BackendAllocationDto[]>('/allocations', { params }),
    create: (payload: {
      sessionId: string;
      subjectId: string;
      cohortId: string;
      batch?: string | null;
      theoryFacultyId?: string | null;
      labFacultyId?: string | null;
      weeklyHrs: number;
      overrideNote?: string | null;
    }) => apiClient.post<BackendAllocationDto>('/allocations', payload),
    remove: (id: string) => apiClient.delete(`/allocations/${id}`),
  },

  holidays: {
    list: (year?: number) => apiClient.get<BackendHolidayDto[]>('/holidays', { params: year ? { year } : undefined }),
    create: (payload: { holidayDate: string; label: string; eventType: 'Holiday' | 'Exam' | 'Event'; blocksLectures: boolean }) =>
      apiClient.post<BackendHolidayDto>('/holidays', payload),
    remove: (id: string) => apiClient.delete(`/holidays/${id}`),
  },

  timetable: {
    me: (sessionId?: string) =>
      apiClient.get<BackendTimetableSlotDto[]>('/timetable/me', { params: sessionId ? { sessionId } : undefined }),
    getSlots: (params?: { sessionId?: string; cohortId?: string; roomCode?: string }) =>
      apiClient.get<BackendTimetableSlotDto[]>('/timetable/slots', { params }),
    createSlot: (payload: {
      sessionId: string;
      allocationId: string;
      dayOfWeek: number;
      startTime: string;
      endTime: string;
      roomCode: string;
      sessionType: 'Theory' | 'Practical';
      batch?: string | null;
      effectiveFrom?: string;
      effectiveTo?: string;
      onlineUrl?: string | null;
      confirmSoftWarnings?: boolean;
    }) => apiClient.post<BackendTimetableSlotDto>('/timetable/slots', payload),
    cancelSlot: (id: string, reason: string) =>
      apiClient.patch(`/timetable/slots/${id}/cancel`, { reason }),
    publish: (sessionId?: string) =>
      apiClient.post('/timetable/publish', {}, { params: sessionId ? { sessionId } : undefined }),
  },

  attendance: {
    markSession: (payload: {
      slotId: string;
      sessionDate: string;
      source: 'Regular' | 'Extra' | 'Makeup' | 'Cancelled';
      unitNo?: number;
      topicCovered?: string;
      entries: Array<{ studentId: string; status: 'Present' | 'Absent' | 'DutyLeave' | 'Excused' }>;
    }) => apiClient.post('/attendance/sessions', payload),
    getSessions: (params?: { cohortId?: string; subjectId?: string }) =>
      apiClient.get('/attendance/sessions', { params }),
    editEntry: (sessionId: string, payload: { studentId: string; newStatus: 'Present' | 'Absent' | 'DutyLeave' | 'Excused'; reason: string }) =>
      apiClient.put(`/attendance/sessions/${sessionId}/entries`, payload),
    createEditRequest: (sessionId: string, payload: { studentId: string; newStatus: 'Present' | 'Absent' | 'DutyLeave' | 'Excused'; reason: string }) =>
      apiClient.post(`/attendance/sessions/${sessionId}/edit-requests`, payload),
    getEditRequests: (status?: 'Pending' | 'Approved' | 'Rejected') =>
      apiClient.get('/attendance/edit-requests', { params: status ? { status } : undefined }),
    reviewEditRequest: (id: string, payload: { approve: boolean; hodRemarks?: string }) =>
      apiClient.patch(`/attendance/edit-requests/${id}/review`, payload),
    me: () => apiClient.get('/attendance/me'),
    studentSummary: (studentId: string) => apiClient.get(`/attendance/students/${studentId}/summary`),
    getPolicy: () => apiClient.get<BackendDeptPolicyDto>('/attendance/policy'),
    updatePolicy: (payload: BackendDeptPolicyDto) => apiClient.put('/attendance/policy', payload),
    defaulters: (cohortId?: string) =>
      apiClient.get('/attendance/defaulters', { params: cohortId ? { cohortId } : undefined }),
  },

  verify: {
    publicSlip: (refId: string) =>
      apiClient.get<PublicSlipVerification>(`/verify/${encodeURIComponent(refId)}`),
  },
};
