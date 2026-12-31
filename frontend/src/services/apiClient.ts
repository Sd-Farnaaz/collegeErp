import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { API_CONFIG } from '@/config/constants';
import type { ProblemDetailsError } from '@/types/erp';

const ACCESS_TOKEN_KEY = 'maca_erp_access_token_v1';
const REFRESH_TOKEN_KEY = 'maca_erp_refresh_token_v1';
let inMemoryAccessToken: string | null =
  typeof window !== 'undefined'
    ? window.localStorage.getItem(ACCESS_TOKEN_KEY) || window.sessionStorage.getItem(ACCESS_TOKEN_KEY)
    : null;
let inMemoryRefreshToken: string | null =
  typeof window !== 'undefined'
    ? window.localStorage.getItem(REFRESH_TOKEN_KEY) || window.sessionStorage.getItem(REFRESH_TOKEN_KEY)
    : null;
let refreshPromise: Promise<{ token: string | null; terminalAuthFailure: boolean }> | null = null;
let onUnauthorizedCallback: (() => void) | null = null;
let handlingUnauthorized = false;

export function setRefreshToken(token: string | null): void {
  inMemoryRefreshToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      window.localStorage.setItem(REFRESH_TOKEN_KEY, token);
      window.sessionStorage.setItem(REFRESH_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(REFRESH_TOKEN_KEY);
      window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  }
}

export function getRefreshToken(): string | null {
  return inMemoryRefreshToken;
}

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
  if (token) {
    handlingUnauthorized = false;
  }
  if (typeof window !== 'undefined') {
    if (token) {
      window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
      window.sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(ACCESS_TOKEN_KEY);
      window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    }
  }
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function registerUnauthorizedHandler(cb: () => void): void {
  onUnauthorizedCallback = cb;
}

export const apiClient = axios.create({
  baseURL: API_CONFIG.baseURL,
  withCredentials: true, // HttpOnly; Secure; SameSite=Strict refresh cookie
  timeout: 45000, // Generous timeout so Render Free Tier cold starts never show false "offline"
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

export function parseProblemDetails(error: unknown): ProblemDetailsError {
  if (axios.isAxiosError(error)) {
    const err = error as AxiosError<Partial<ProblemDetailsError> | string>;
    if (!err.response) {
      return {
        status: 0,
        title: 'Network Unavailable',
        detail: 'You appear to be offline or the server is unreachable. Drafts remain safely cached locally.',
      };
    }
    const raw = err.response.data;
    const data = typeof raw === 'object' && raw !== null ? raw : undefined;
    const validationMessages = data?.errors
      ? Object.values(data.errors).flat().filter(Boolean).join(' ')
      : '';
    const title = data?.title || defaultTitleForStatus(err.response.status);
    return {
      status: err.response.status,
      title,
      detail:
        validationMessages ||
        data?.detail ||
        (typeof raw === 'string' && raw.trim().length > 0 && raw.length < 300 ? raw.trim() : '') ||
        data?.title ||
        err.message ||
        'An unexpected error occurred.',
      traceId: data?.traceId,
      errors: data?.errors,
    };
  }
  // Handle errors already normalized by the Axios response interceptor!
  if (typeof error === 'object' && error !== null && ('detail' in error || 'title' in error)) {
    const p = error as Partial<ProblemDetailsError>;
    return {
      status: typeof p.status === 'number' ? p.status : 400,
      title: p.title || 'Request Failed',
      detail: p.detail || p.title || 'Please check the entered details and try again.',
      traceId: p.traceId,
      errors: p.errors,
    };
  }
  if (error instanceof Error) {
    return { status: 500, title: 'Client Error', detail: error.message };
  }
  return { status: 500, title: 'Unknown Error', detail: 'Something went wrong.' };
}

function defaultTitleForStatus(status: number): string {
  switch (status) {
    case 400:
      return 'Validation Error';
    case 401:
      return 'Session Expired';
    case 403:
      return 'Access Denied (RBAC / IDOR Guard)';
    case 404:
      return 'Record Not Found';
    case 409:
      return 'Conflict Detected';
    case 423:
      return 'Account Temporarily Locked';
    case 429:
      return 'Too Many Requests';
    default:
      return status >= 500 ? 'Server Error' : 'Request Failed';
  }
}

async function performSilentRefresh(): Promise<{ token: string | null; terminalAuthFailure: boolean }> {
  try {
    const res = await axios.post<{ accessToken: string; refreshToken?: string | null }>(
      `${API_CONFIG.baseURL}/auth/refresh`,
      inMemoryRefreshToken ? { refreshToken: inMemoryRefreshToken } : {},
      { withCredentials: true, timeout: 45000 },
    );
    const nextToken = res.data?.accessToken ?? null;
    if (res.data?.refreshToken) {
      setRefreshToken(res.data.refreshToken);
    }
    if (nextToken) {
      setAccessToken(nextToken);
      return { token: nextToken, terminalAuthFailure: false };
    }
    return { token: null, terminalAuthFailure: true };
  } catch (err) {
    const status = axios.isAxiosError(err) ? err.response?.status : undefined;
    const isTerminal = status === 401 || status === 403;
    if (isTerminal) {
      setAccessToken(null);
      setRefreshToken(null);
    }
    return { token: null, terminalAuthFailure: isTerminal };
  }
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (inMemoryAccessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    if (
      API_CONFIG.mode === 'api' &&
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !original.url?.includes('/auth/login') &&
      !original.url?.includes('/auth/refresh') &&
      !original.url?.includes('/auth/otp/')
    ) {
      original._retry = true;
      if (!refreshPromise) {
        refreshPromise = performSilentRefresh().finally(() => {
          refreshPromise = null;
        });
      }
      const { token: nextToken, terminalAuthFailure } = await refreshPromise;
      if (nextToken) {
        original.headers.Authorization = `Bearer ${nextToken}`;
        return apiClient(original);
      }
      if (terminalAuthFailure && !handlingUnauthorized) {
        handlingUnauthorized = true;
        onUnauthorizedCallback?.();
      }
    }
    return Promise.reject(parseProblemDetails(error));
  },
);
