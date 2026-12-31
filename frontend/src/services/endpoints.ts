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
  refreshToken?: string | null;
}

export interface BackendClassSwapDto {
  id: string;
  fromSlotId: string;
  fromSubjectCode: string;
  fromSubjectName: string;
  fromCohortLabel: string;
  fromDayOfWeek: number;
  fromStartTime: string;
  fromEndTime: string;
  fromRoomCode: string;
  toSlotId?: string | null;
  requestedByFacultyId: string;
  requestedByFacultyName: string;
  targetFacultyId: string;
  targetFacultyName: string;
  swapDate: string;
  reason: string;
  targetStatus: 'Pending' | 'Accepted' | 'Declined';
  hodStatus: 'Pending' | 'Approved' | 'Rejected';
  hodRemarks?: string | null;
  createdAt: string;
}

export interface BackendAttendanceEntryRowDto {
  studentId: string;
  fullName: string;
  rollNo: string;
  collegePrn: string;
  batch: string;
  status: 'Present' | 'Absent' | 'DutyLeave' | 'Excused';
  updatedReason?: string | null;
  updatedAt?: string | null;
}

export interface BackendCreatedAccountResponse<T> {
  profile: T;
  temporaryPassword: string;
  mustResetPassword: boolean;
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
  admissionYear: string | number;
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
  status?: 'Draft' | 'Published' | 'Cancelled';
  cancelReason?: string | null;
}

export interface BackendDeptPolicyDto {
  attendanceThresholdPct: number;
  criticalBandPct: number;
  dlCapEnabled: boolean;
  dlCapPct: number;
  lockWindowHrs: number;
  allowUndertaking: boolean;
}

export interface BackendAdmissionPosterDto {
  id: string;
  title: string;
  subtitle?: string;
  programmeHighlight?: string;
  eligibilityText?: string;
  lastDate?: string;
  contactPhone?: string;
  contactEmail?: string;
  themeVariant?: string;
  bannerImageUrl?: string;
  isPublished: boolean;
  updatedAt?: string;
}

export interface BackendSyllabusUnitDto {
  id: string;
  subjectId: string;
  subjectCode?: string;
  subjectName?: string;
  unitNo: number;
  title: string;
  topics?: string;
  plannedHrs: number;
  completedHrs: number;
  pedagogy?: string;
  targetWeek?: string;
  remarks?: string;
}

export interface BackendAssignmentDto {
  id: string;
  subjectId: string;
  subjectCode?: string;
  subjectName?: string;
  cohortId?: string;
  batch?: string | null;
  type: 'Assignment' | 'Practical' | 'LabJournal';
  title: string;
  instructions?: string;
  maxMarks: number;
  dueAt: string;
  allowLate: boolean;
  latePenaltyPct: number;
  allowResubmission: boolean;
  rubric?: string;
  status: 'Draft' | 'Published' | 'Closed';
  createdAt?: string;
}

export interface BackendPublicCohortDto {
  id: string;
  programmeCode: 'BCA' | 'BCS';
  year: 'FY' | 'SY' | 'TY';
  semester: number;
  division: string;
  label: string;
  batches: string[];
}

export interface BackendStudentRegistrationDto {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  collegePrn: string;
  universityPrn?: string | null;
  rollNo: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  batch: string;
  admissionYear: string;
  cohortId: string;
  cohortLabel: string;
  guardianName: string;
  guardianRelation: string;
  parentPhone: string;
  idCardPhotoDataUrl?: string | null;
  status: 'Pending' | 'Approved' | 'Rejected';
  hodRemarks?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
}

export interface BackendLleAssessmentDto {
  id: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  cohortId: string;
  cohortLabel: string;
  title: string;
  instructions: string;
  durationMinutes: number;
  maxMarks: number;
  isPublished: boolean;
  resultsPublished: boolean;
  questionCount: number;
  attemptCount: number;
}

export interface BackendLleQuestionDto {
  id: string;
  orderNo: number;
  type: 'Mcq' | 'Short' | 'Code';
  prompt: string;
  optionsJson: string;
  marks: number;
  correctAnswer?: string | null;
}

export interface BackendLleAttemptDto {
  id: string;
  assessmentId: string;
  studentId: string;
  studentName: string;
  collegePrn: string;
  startedAt: string;
  submittedAt?: string | null;
  autoScore: number;
  manualScore: number;
  totalScore: number;
  tabSwitchCount: number;
  status: 'InProgress' | 'Submitted' | 'Graded';
  feedback?: string | null;
}

export interface BackendLleMyAttemptDto {
  id: string;
  assessmentId: string;
  assessmentTitle: string;
  subjectCode: string;
  subjectName: string;
  cohortLabel: string;
  maxMarks: number;
  startedAt: string;
  submittedAt?: string | null;
  autoScore?: number | null;
  manualScore?: number | null;
  totalScore?: number | null;
  status: 'InProgress' | 'Submitted' | 'Graded';
  resultsPublished: boolean;
  feedback?: string | null;
}

export interface BackendLleQuestionReviewDto {
  questionId: string;
  orderNo: number;
  type: 'Mcq' | 'Short' | 'Code';
  prompt: string;
  options: string[];
  studentAnswer?: string | null;
  correctAnswer?: string | null;
  isCorrect?: boolean | null;
  maxMarks: number;
}

export interface BackendLleAttemptDetailDto {
  id: string;
  assessmentId: string;
  assessmentTitle: string;
  subjectCode: string;
  subjectName: string;
  cohortLabel: string;
  maxMarks: number;
  studentId: string;
  studentName: string;
  collegePrn: string;
  startedAt: string;
  submittedAt?: string | null;
  autoScore: number;
  manualScore: number;
  totalScore: number;
  tabSwitchCount: number;
  status: string;
  resultsPublished: boolean;
  feedback?: string | null;
  questions: BackendLleQuestionReviewDto[];
}

export interface BackendNoticeDto {
  id: string;
  title: string;
  body: string;
  category: 'Pinned' | 'Academic' | 'Attendance' | 'Timetable' | 'Assignment' | 'Exam' | 'Event';
  audienceFilterJson?: string;
  pinned: boolean;
  attachmentUrl?: string | null;
  expiresAt?: string | null;
  publishedAt?: string;
  createdAt?: string;
  isRead?: boolean;
  readCount?: number;
  publishedByName?: string | null;
  publishedByRole?: string | null;
}

export interface BackendMyProfileDto {
  role: 'student' | 'staff' | 'hod';
  id: string;
  fullName: string;
  email: string;
  loginId: string;
  collegePrn?: string | null;
  universityPrn?: string | null;
  rollNo?: string | null;
  cohortId?: string | null;
  programmeCode?: 'BCA' | 'BCS' | null;
  year?: 'FY' | 'SY' | 'TY' | null;
  semester?: number | null;
  batch?: string | null;
  admissionYear?: string | null;
  dob?: string | null;
  gender?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  guardianName?: string | null;
  guardianRelation?: string | null;
  parentPhone?: string | null;
  status?: string | null;
  employeeId?: string | null;
  designation?: string | null;
  qualification?: string | null;
  specialization?: string | null;
  officeRoom?: string | null;
  joiningDate?: string | null;
  maxWeeklyLoad?: number | null;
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
 * Contract-first typed API wrapper aligned 1:1 with https://maca-erp-api.onrender.com/swagger/v1/swagger.json (54 paths)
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
    refresh: (refreshToken?: string | null) =>
      apiClient.post<BackendAuthResponse>('/auth/refresh', refreshToken ? { refreshToken } : {}),
    logout: () => apiClient.post<{ message: string }>('/auth/logout', {}),
    me: () => apiClient.get<BackendAuthUserDto>('/auth/me'),
    myProfile: () => apiClient.get<BackendMyProfileDto>('/auth/my-profile'),
    resetPassword: (payload: { currentPassword: string; newPassword: string }) =>
      apiClient.post<{ message: string }>('/auth/reset-password', payload),
    listSessions: () => apiClient.get('/auth/sessions'),
    revokeSession: (id: string) => apiClient.delete(`/auth/sessions/${id}`),
    requestOtp: (identifier: string) => apiClient.post('/auth/otp/request', { identifier }),
    resetWithOtp: (payload: { identifier: string; otp: string; newPassword: string }) =>
      apiClient.post('/auth/otp/reset', payload),
    publicCohorts: () => apiClient.get<BackendPublicCohortDto[]>('/auth/public-cohorts'),
    register: (payload: {
      fullName: string;
      email: string;
      password: string;
      phone: string;
      collegePrn: string;
      universityPrn?: string;
      rollNo: string;
      dob: string;
      gender: 'Male' | 'Female' | 'Other';
      batch: string;
      admissionYear: string;
      cohortId: string;
      guardianName: string;
      guardianRelation: string;
      parentPhone: string;
      idCardPhotoDataUrl: string;
    }) => apiClient.post<{ id: string; status: string; message: string }>('/auth/register', payload),
    listRegistrations: (status?: 'Pending' | 'Approved' | 'Rejected') =>
      apiClient.get<BackendStudentRegistrationDto[]>('/auth/registrations', { params: status ? { status } : undefined }),
    reviewRegistration: (id: string, payload: { approve: boolean; hodRemarks?: string }) =>
      apiClient.patch(`/auth/registrations/${id}/review`, payload),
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
    deleteSubject: (id: string) => apiClient.delete(`/structure/subjects/${id}`),
  },

  faculty: {
    list: (params?: { sessionId?: string; search?: string }) =>
      apiClient.get<BackendFacultyDto[]>('/faculty', { params }),
    create: (payload: Record<string, unknown>) =>
      apiClient.post<BackendCreatedAccountResponse<BackendFacultyDto>>('/faculty', payload),
    update: (id: string, payload: Record<string, unknown>) => apiClient.put<BackendFacultyDto>(`/faculty/${id}`, payload),
    deactivate: (id: string) => apiClient.patch(`/faculty/${id}/deactivate`, {}),
  },

  students: {
    list: (params?: { cohortId?: string; batch?: string; search?: string }) =>
      apiClient.get<BackendStudentDto[]>('/students', { params }),
    create: (payload: Record<string, unknown>) =>
      apiClient.post<BackendCreatedAccountResponse<BackendStudentDto>>('/students', payload),
    importCsv: (rows: Record<string, unknown>[], params?: { sessionId?: string; dryRun?: boolean }) =>
      apiClient.post('/students/import', rows, { params }),
    remove: (id: string) => apiClient.delete(`/students/${id}`),
    resetPassword: (id: string, payload: { newPassword: string; reason?: string }) =>
      apiClient.patch<{ message: string; id: string }>(`/students/${id}/reset-password`, payload),
    rollover: (payload: { newSessionLabel: string; newTerm: 'Odd' | 'Even'; startDate: string; endDate: string; dryRun: boolean }) =>
      apiClient.post('/students/rollover', payload),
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
    }) => apiClient.post<{ id: string; allocation: BackendAllocationDto }>('/allocations', payload),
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
      isExtra?: boolean;
      publishImmediately?: boolean;
    }) => apiClient.post<BackendTimetableSlotDto>('/timetable/slots', payload),
    cancelSlot: (id: string, reason: string) =>
      apiClient.patch(`/timetable/slots/${id}/cancel`, { reason }),
    publish: (sessionId?: string) =>
      apiClient.post('/timetable/publish', {}, { params: sessionId ? { sessionId } : undefined }),
    listSwaps: () => apiClient.get<BackendClassSwapDto[]>('/timetable/swaps'),
    createSwap: (payload: {
      fromSlotId: string;
      toSlotId?: string | null;
      targetFacultyId: string;
      swapDate: string;
      reason: string;
    }) => apiClient.post<BackendClassSwapDto>('/timetable/swaps', payload),
    respondSwap: (id: string, payload: { accept: boolean; note?: string }) =>
      apiClient.patch(`/timetable/swaps/${id}/respond`, payload),
    reviewSwap: (id: string, payload: { approve: boolean; hodRemarks?: string }) =>
      apiClient.patch(`/timetable/swaps/${id}/review`, payload),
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
    getSessionEntries: (sessionId: string) =>
      apiClient.get<BackendAttendanceEntryRowDto[]>(`/attendance/sessions/${sessionId}/entries`),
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
    quickByRolls: (payload: {
      slotId: string;
      sessionDate: string;
      source?: 'Regular' | 'Extra' | 'Makeup' | 'Cancelled';
      unitNo?: number;
      topicCovered: string;
      presentRollNos: string;
    }) => apiClient.post('/attendance/sessions/quick-by-rolls', payload),
  },

  // Module 4: Learning & Comms
  admissions: {
    listPublic: () => apiClient.get<BackendAdmissionPosterDto[]>('/admissions/posters/public'),
    list: () => apiClient.get<BackendAdmissionPosterDto[]>('/admissions/posters'),
    create: (payload: Omit<BackendAdmissionPosterDto, 'id' | 'updatedAt'>) =>
      apiClient.post<BackendAdmissionPosterDto>('/admissions/posters', payload),
    update: (id: string, payload: Omit<BackendAdmissionPosterDto, 'id' | 'updatedAt'>) =>
      apiClient.put<BackendAdmissionPosterDto>(`/admissions/posters/${id}`, payload),
    patch: (id: string, payload: Partial<Omit<BackendAdmissionPosterDto, 'id' | 'updatedAt'>>) =>
      apiClient.patch<BackendAdmissionPosterDto>(`/admissions/posters/${id}`, payload),
    remove: (id: string) => apiClient.delete(`/admissions/posters/${id}`),
  },

  syllabus: {
    list: (params?: { subjectId?: string }) =>
      apiClient.get<BackendSyllabusUnitDto[]>('/syllabus', { params }),
    createUnit: (payload: {
      subjectId: string;
      unitNo: number;
      title: string;
      topics?: string;
      plannedHrs: number;
      pedagogy?: string;
      targetWeek?: string;
      remarks?: string;
    }) => apiClient.post<BackendSyllabusUnitDto>('/syllabus/units', payload),
    updateUnit: (id: string, payload: {
      title?: string;
      topics?: string;
      plannedHrs?: number;
      completedHrs?: number;
      pedagogy?: string;
      targetWeek?: string;
      remarks?: string;
    }) => apiClient.put<BackendSyllabusUnitDto>(`/syllabus/units/${id}`, payload),
    recalculate: () => apiClient.post('/syllabus/recalculate', {}),
  },

  assignments: {
    list: (params?: { subjectId?: string; cohortId?: string }) =>
      apiClient.get<BackendAssignmentDto[]>('/assignments', { params }),
    create: (payload: Record<string, unknown>) =>
      apiClient.post<BackendAssignmentDto>('/assignments', payload),
    submit: (id: string, payload: { fileKey?: string; githubUrl?: string; studentNote?: string }) =>
      apiClient.post(`/assignments/${id}/submit`, payload),
    listSubmissions: (id: string) => apiClient.get(`/assignments/${id}/submissions`),
    evaluate: (submissionId: string, payload: { rawMarks: number; rubricScores?: Record<string, number>; feedback?: string; requestResubmission?: boolean }) =>
      apiClient.post(`/assignments/submissions/${submissionId}/evaluate`, payload),
  },

  materials: {
    list: (params?: { subjectId?: string; unitNo?: number; category?: string }) =>
      apiClient.get('/materials', { params }),
    create: (payload: {
      subjectId: string;
      unitNo?: number | null;
      category: 'Notes' | 'Syllabus' | 'Manual' | 'PYQ' | 'PPT' | 'Link';
      title: string;
      fileKey?: string | null;
      externalUrl?: string | null;
      mimeType?: string | null;
      sizeBytes?: number;
      isPublished?: boolean;
    }) => apiClient.post('/materials', payload),
    update: (
      id: string,
      payload: {
        title?: string;
        category?: 'Notes' | 'Syllabus' | 'Manual' | 'PYQ' | 'PPT' | 'Link';
        unitNo?: number | null;
        externalUrl?: string | null;
        isPublished?: boolean;
      },
    ) => apiClient.put(`/materials/${id}`, payload),
    trackDownload: (id: string) => apiClient.post(`/materials/${id}/download`, {}),
    remove: (id: string) => apiClient.delete(`/materials/${id}`),
  },

  notices: {
    list: () => apiClient.get<BackendNoticeDto[]>('/notices'),
    create: (payload: {
      title: string;
      body: string;
      category: BackendNoticeDto['category'];
      audienceFilterJson?: string;
      pinned?: boolean;
      attachmentUrl?: string | null;
      expiresAt?: string | null;
    }) => apiClient.post<BackendNoticeDto>('/notices', payload),
    markRead: (id: string) => apiClient.post(`/notices/${id}/read`, {}),
    getReceipts: (id: string) => apiClient.get(`/notices/${id}/receipts`),
    remove: (id: string) => apiClient.delete(`/notices/${id}`),
  },

  // Modules 5 & 6: LLE, Labs, Leaves, Approvals, Oversight, Governance & QR Verify
  lle: {
    listAssessments: (params?: { subjectId?: string; cohortId?: string }) =>
      apiClient.get<BackendLleAssessmentDto[]>('/lle/assessments', { params }),
    createAssessment: (payload: {
      subjectId: string;
      cohortId: string;
      title: string;
      instructions: string;
      durationMinutes: number;
      maxMarks: number;
      isPublished?: boolean;
    }) => apiClient.post<BackendLleAssessmentDto>('/lle/assessments', payload),
    listQuestions: (id: string) => apiClient.get<BackendLleQuestionDto[]>(`/lle/assessments/${id}/questions`),
    addQuestions: (id: string, questions: Array<{
      orderNo: number;
      type: 'Mcq' | 'Short' | 'Code';
      prompt: string;
      options?: string[];
      correctAnswer?: string;
      marks: number;
    }>) => apiClient.post<{ added: number; totalQuestions: number }>(`/lle/assessments/${id}/questions`, { questions }),
    submitAttempt: (id: string, payload: { startedAt: string; answers: Record<string, string>; tabSwitchCount?: number }) =>
      apiClient.post(`/lle/assessments/${id}/submit`, payload),
    listAttempts: (id: string) => apiClient.get<BackendLleAttemptDto[]>(`/lle/assessments/${id}/attempts`),
    myAttempts: () => apiClient.get<BackendLleMyAttemptDto[]>('/lle/attempts/me'),
    reviewAttempt: (attemptId: string) => apiClient.get<BackendLleAttemptDetailDto>(`/lle/attempts/${attemptId}/review`),
    gradeAttempt: (attemptId: string, payload: { manualScore: number; feedback?: string }) =>
      apiClient.patch(`/lle/attempts/${attemptId}/grade`, payload),
    publishAssessment: (id: string, payload: { isPublished: boolean; resultsPublished: boolean }) =>
      apiClient.patch(`/lle/assessments/${id}/publish`, payload),
  },

  labs: {
    listPcs: () => apiClient.get('/labs/pcs'),
    reportFault: (id: string, faultSummary: string) =>
      apiClient.post(`/labs/pcs/${id}/report`, { faultSummary }),
    resolveFault: (id: string, payload: { resolutionNote: string; newStatus: 'Working' | 'Faulty' | 'UnderRepair' }) =>
      apiClient.patch(`/labs/pcs/${id}/resolve`, payload),
  },

  leaves: {
    list: () => apiClient.get('/leaves'),
    create: (payload: {
      leaveType: 'Casual' | 'Medical' | 'Duty' | 'Earned';
      fromDate: string;
      toDate: string;
      reason: string;
      proxyFacultyId?: string;
      targetSlotId?: string;
    }) => apiClient.post('/leaves', payload),
    proxyRespond: (id: string, accept: boolean) =>
      apiClient.patch(`/leaves/${id}/proxy-respond`, { accept }),
    hodReview: (id: string, payload: { approve: boolean; hodRemarks?: string }) =>
      apiClient.patch(`/leaves/${id}/hod-review`, payload),
  },

  applications: {
    submit: (payload: {
      type: 'Bonafide' | 'DutyLeave' | 'Leave';
      subject: string;
      reason: string;
      fromDate?: string | null;
      toDate?: string | null;
    }) => apiClient.post('/applications', payload),
    update: (
      id: string,
      payload: {
        type: 'Bonafide' | 'DutyLeave' | 'Leave';
        subject: string;
        reason: string;
        fromDate?: string | null;
        toDate?: string | null;
      },
    ) => apiClient.put(`/applications/${id}`, payload),
    remove: (id: string) => apiClient.delete(`/applications/${id}`),
    myList: () => apiClient.get('/applications/me'),
  },

  approvals: {
    list: () => apiClient.get('/approvals'),
    reviewApplication: (id: string, payload: { approve: boolean; hodRemarks?: string }) =>
      apiClient.patch(`/approvals/applications/${id}/review`, payload),
    reviewFyp: (id: string, payload: { approve: boolean; hodRemarks?: string }) =>
      apiClient.patch(`/approvals/fyp/${id}/review`, payload),
  },

  oversight: {
    listFypGroups: () => apiClient.get('/fyp/groups'),
    createFypGroup: (payload: {
      cohortId: string;
      title: string;
      domain?: string;
      abstract?: string;
      memberPrns: string[];
      guideFacultyId?: string;
    }) => apiClient.post('/fyp/groups', payload),
    scheduleViva: (id: string, payload: { vivaDate: string; vivaRoom?: string; vivaMarks?: number }) =>
      apiClient.patch(`/fyp/groups/${id}/viva`, payload),
    listOjt: () => apiClient.get('/ojt'),
    createOjt: (payload: Record<string, unknown>) => apiClient.post('/ojt', payload),
  },

  governance: {
    listAuditLogs: (params?: { action?: string; entityType?: string; search?: string; page?: number; pageSize?: number }) =>
      apiClient.get('/audit-logs', { params }),
    exportNaac: () => apiClient.get('/naac/export'),
  },

  verify: {
    publicSlip: (refId: string) =>
      apiClient.get<PublicSlipVerification>(`/verify/${encodeURIComponent(refId)}`),
  },
};
