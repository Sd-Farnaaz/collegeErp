import { API_CONFIG, COLLEGE_INFO } from '@/config/constants';
import { apiClient } from '@/services/apiClient';
import type {
  AcademicSessionRecord,
  AuthUser,
  PermissionFlag,
  PublicSlipVerification,
  StudentRecord,
  SubjectAllocation,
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

export function mapBackendUser(dto: BackendAuthUserDto): AuthUser {
  const role = (dto.role?.toLowerCase() || 'student') as UserRole;
  const initials = dto.fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'MA';
  return {
    id: dto.id,
    loginId: dto.loginId,
    email: dto.email,
    name: dto.fullName,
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
 * Contract-first typed API wrapper for Farnaaz's ASP.NET Core 8 Web API (/api/v1/*).
 * Active when VITE_DATA_MODE=api; mock Zustand stores handle VITE_DATA_MODE=mock.
 */
export const endpoints = {
  isApiMode: () => API_CONFIG.mode === 'api',

  health: {
    check: (checkDb = false) =>
      apiClient.get<{ status: string; service: string; version: string; database: string; timestampUtc: string }>(
        '/health',
        { params: { checkDb } },
      ),
  },

  auth: {
    login: (payload: { identifier: string; password: string; deviceLabel?: string }) =>
      apiClient.post<BackendAuthResponse>('/auth/login', payload),
    refresh: () => apiClient.post<BackendAuthResponse>('/auth/refresh', {}),
    logout: () => apiClient.post<{ message: string }>('/auth/logout', {}),
    me: () => apiClient.get<BackendAuthUserDto>('/auth/me'),
    resetPassword: (payload: { currentPassword: string; newPassword: string }) =>
      apiClient.post<{ message: string }>('/auth/reset-password', payload),
    requestOtp: (identifier: string) => apiClient.post('/auth/otp/request', { identifier }),
    revokeSession: (sessionId: string) => apiClient.delete(`/auth/sessions/${sessionId}`),
  },

  scope: {
    getDepartment: () => apiClient.get<{ id: string; code: string; name: string }>('/scope/department'),
    getSessions: () =>
      apiClient.get<
        Array<{
          id: string;
          sessionLabel: string;
          term: 'Odd' | 'Even';
          startDate: string;
          endDate: string;
          isActive: boolean;
        }>
      >('/scope/sessions'),
  },

  onboarding: {
    getSessions: () => apiClient.get<AcademicSessionRecord[]>('/scope/sessions'),
    importStudents: (rows: Partial<StudentRecord>[]) =>
      apiClient.post<{ imported: number; failed: number }>('/students/import', { rows }),
    rollover: (payload: { fromSessionId: string; toSessionLabel: string; toTerm: 'Odd' | 'Even' }) =>
      apiClient.post('/students/rollover', payload),
  },

  allocations: {
    list: (sessionId: string) =>
      apiClient.get<SubjectAllocation[]>(`/allocations`, { params: { sessionId } }),
    upsert: (payload: Omit<SubjectAllocation, 'id' | 'updatedAt'>) =>
      apiClient.post<SubjectAllocation>('/allocations', payload),
    clonePrevious: (sessionId: string) =>
      apiClient.post<SubjectAllocation[]>('/allocations/clone', { sessionId }),
  },

  verify: {
    publicSlip: (refId: string) =>
      apiClient.get<PublicSlipVerification>(`/verify/${encodeURIComponent(refId)}`),
  },
};
