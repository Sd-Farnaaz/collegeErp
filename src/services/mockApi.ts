/**
 * Simulated async API service layer.
 *
 * Architectural purpose:
 * Every action mimics an HTTP round-trip so loading states, error handling,
 * and optimistic/confirmed UX match production behavior.
 * When migrating to ASP.NET Core Web API, replace these methods with `fetch`/axios
 * calls to `/api/v1/...` without redesigning UI components.
 */

export interface ApiResponse<T> {
  data: T;
  message?: string;
  timestamp: string;
}

export const API_ENDPOINTS = {
  auth: {
    login: '/api/v1/auth/login',
    logout: '/api/v1/auth/logout',
    forgotPassword: '/api/v1/auth/forgot-password',
  },
  students: '/api/v1/students',
  faculty: '/api/v1/faculty',
  subjects: '/api/v1/subjects',
  timetable: '/api/v1/timetable',
  attendance: '/api/v1/attendance',
  materials: '/api/v1/study-materials',
  assignments: '/api/v1/assignments',
  assessments: '/api/v1/lle-assessments',
  onlineClasses: '/api/v1/online-classes',
  applications: '/api/v1/applications',
  labs: '/api/v1/labs',
  labIssues: '/api/v1/lab-issues',
  projects: '/api/v1/projects',
  internships: '/api/v1/internships',
  notices: '/api/v1/notices',
  staffLeaves: '/api/v1/staff-leaves',
  reports: '/api/v1/reports/export',
} as const;

export function delay(ms = 240): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export async function mockRequest<T>(
  operation: () => T,
  options?: { latencyMs?: number; message?: string },
): Promise<ApiResponse<T>> {
  await delay(options?.latencyMs ?? 220);
  return {
    data: operation(),
    message: options?.message,
    timestamp: new Date().toISOString(),
  };
}

export function triggerSimulatedDownload(fileName: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
