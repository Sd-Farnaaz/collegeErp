import { API_CONFIG } from '@/config/constants';
import { apiClient } from '@/services/apiClient';
import type {
  AcademicSessionRecord,
  AuthUser,
  PublicSlipVerification,
  StudentRecord,
  SubjectAllocation,
} from '@/types/erp';

/**
 * Contract-first typed API wrapper for Farnaaz's ASP.NET Core 8 Web API (/api/v1/*).
 * Active when VITE_DATA_MODE=api; mock Zustand stores handle VITE_DATA_MODE=mock.
 */
export const endpoints = {
  isApiMode: () => API_CONFIG.mode === 'api',

  auth: {
    login: (payload: { identifier: string; password: string }) =>
      apiClient.post<{ accessToken: string; user: AuthUser }>('/auth/login', payload),
    refresh: () => apiClient.post<{ accessToken: string }>('/auth/refresh', {}),
    logout: () => apiClient.post('/auth/logout', {}),
    requestOtp: (identifier: string) => apiClient.post('/auth/otp/request', { identifier }),
    resetPassword: (payload: { identifier: string; otp?: string; newPassword: string }) =>
      apiClient.post('/auth/reset-pw', payload),
    revokeSession: (sessionId: string) => apiClient.delete(`/auth/sessions/${sessionId}`),
  },

  onboarding: {
    getSessions: () => apiClient.get<AcademicSessionRecord[]>('/sessions'),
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
