import { create } from 'zustand';
import { API_CONFIG } from '@/config/constants';
import { getAccessToken, getRefreshToken, registerUnauthorizedHandler, setAccessToken, setRefreshToken } from '@/services/apiClient';
import { endpoints, mapBackendUser } from '@/services/endpoints';
import { hydrateFromLiveApi } from '@/services/liveSync';
import { loadMockDb, saveMockDb } from '@/services/mockDb';
import type { ActiveDeviceSession, AuthUser, PermissionFlag, UserRole } from '@/types/erp';

const SESSION_KEY = 'maca_erp_auth_session_v1';
const API_USER_KEY = 'maca_erp_api_user_v1';
const PROFILE_OVERRIDES_KEY = 'maca_erp_profile_overrides_v1';

function applyProfileOverrides(u: AuthUser): AuthUser {
  try {
    const raw = localStorage.getItem(PROFILE_OVERRIDES_KEY);
    if (!raw) return u;
    const all = JSON.parse(raw) as Record<string, Partial<AuthUser>>;
    const patch = all[u.id];
    return patch ? { ...u, ...patch } : u;
  } catch {
    return u;
  }
}

interface SavedSession {
  userId: string;
  loggedInAt: string;
  rememberMe: boolean;
}

function getInitialUser(): { user: AuthUser | null; sessions: ActiveDeviceSession[] } {
  try {
    if (API_CONFIG.mode === 'api') {
      const rawApi = localStorage.getItem(API_USER_KEY) || sessionStorage.getItem(API_USER_KEY);
      if (!rawApi) return { user: null, sessions: [] };
      const parsed = JSON.parse(rawApi) as AuthUser;
      if (parsed.role === 'hod' && parsed.name === 'Dr. Head of Department') {
        parsed.name = 'Dr. Syed Abeduddin';
        parsed.avatarInitials = 'SA';
      }
      // Silently refresh JWT in background only if no token is cached yet
      if (!getAccessToken()) {
        void endpoints.auth
          .refresh(getRefreshToken())
          .then((res) => {
            setAccessToken(res.data.accessToken);
            if (res.data.refreshToken) setRefreshToken(res.data.refreshToken);
            void hydrateFromLiveApi(parsed.role);
          })
          .catch(() => {
            // If refresh cookie is missing/expired, apiClient interceptor will handle 401
          });
      }
      return { user: applyProfileOverrides(parsed), sessions: [] };
    }
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (!raw) return { user: null, sessions: [] };
    const saved = JSON.parse(raw) as SavedSession;
    const db = loadMockDb();
    const acc = db.accounts.find((a) => a.id === saved.userId);
    if (!acc) return { user: null, sessions: [] };
    const { password: _pw, failedAttempts: _fa, lockedUntil: _lu, sessions, ...publicUser } = acc;
    setAccessToken(`mock-jwt-${acc.id}-${Date.now()}`);
    return { user: publicUser, sessions };
  } catch {
    return { user: null, sessions: [] };
  }
}

export interface LoginResult {
  ok: boolean;
  error?: string;
  mustResetPassword?: boolean;
  role?: UserRole;
  lockedUntil?: string;
  attemptsRemaining?: number;
}

interface AuthState {
  user: AuthUser | null;
  sessions: ActiveDeviceSession[];
  pendingTempPassword: string | null;
  otpTarget: string | null;
  demoOtpCode: string | null;
  isAuthenticated: boolean;
  login: (identifier: string, password: string, rememberMe?: boolean) => Promise<LoginResult>;
  logout: () => void;
  resetPasswordFirstLogin: (
    newPassword: string,
    currentPasswordInput?: string,
  ) => Promise<{ ok: boolean; error?: string; needsCurrentPassword?: boolean }>;
  requestPasswordOtp: (identifier: string) => Promise<{ ok: boolean; error?: string; demoOtp?: string }>;
  verifyOtpAndReset: (identifier: string, otp: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  revokeDeviceSession: (sessionId: string) => void;
  revokeAllOtherSessions: () => void;
  updateProfile: (patch: Partial<AuthUser>) => void;
  getLockoutStatus: (identifier: string) => { locked: boolean; lockedUntil: string | null; failedAttempts: number };
  hasFlag: (flag: PermissionFlag) => boolean;
}

const initial = getInitialUser();

export const useAuthStore = create<AuthState>((set, get) => ({
  user: initial.user,
  sessions: initial.sessions,
  pendingTempPassword: null,
  otpTarget: null,
  demoOtpCode: null,
  isAuthenticated: Boolean(initial.user),

  getLockoutStatus: (identifier) => {
    const clean = identifier.trim().toLowerCase();
    const db = loadMockDb();
    const acc = db.accounts.find(
      (a) => a.email.toLowerCase() === clean || a.loginId.toLowerCase() === clean,
    );
    if (!acc) return { locked: false, lockedUntil: null, failedAttempts: 0 };
    if (acc.lockedUntil && new Date(acc.lockedUntil).getTime() > Date.now()) {
      return { locked: true, lockedUntil: acc.lockedUntil, failedAttempts: acc.failedAttempts };
    }
    return { locked: false, lockedUntil: null, failedAttempts: acc.failedAttempts };
  },

  login: async (identifier, password, rememberMe = true) => {
    const cleanId = identifier.trim().toLowerCase();

    if (API_CONFIG.mode === 'api') {
      try {
        const res = await endpoints.auth.login({
          identifier: cleanId,
          password,
          deviceLabel: navigator.userAgent.slice(0, 64),
        });
        const mappedUser = applyProfileOverrides(mapBackendUser(res.data.user));
        setAccessToken(res.data.accessToken);
        if (res.data.refreshToken) setRefreshToken(res.data.refreshToken);
        const persistUser = (u: AuthUser) => {
          const target = rememberMe ? localStorage : sessionStorage;
          const other = rememberMe ? sessionStorage : localStorage;
          other.removeItem(API_USER_KEY);
          try {
            target.setItem(API_USER_KEY, JSON.stringify(u));
          } catch {
            // If a large legacy profilePhotoUrl blew localStorage quota, prune it & retry cleanly
            try {
              const { profilePhotoUrl: _drop, ...compact } = u;
              target.setItem(API_USER_KEY, JSON.stringify(compact));
              const rawOv = localStorage.getItem(PROFILE_OVERRIDES_KEY);
              if (rawOv) {
                const parsedOv = JSON.parse(rawOv) as Record<string, Partial<AuthUser>>;
                for (const k of Object.keys(parsedOv)) {
                  if ((parsedOv[k]?.profilePhotoUrl?.length ?? 0) > 120_000) {
                    delete parsedOv[k].profilePhotoUrl;
                  }
                }
                localStorage.setItem(PROFILE_OVERRIDES_KEY, JSON.stringify(parsedOv));
              }
            } catch {
              // ignore storage errors so login never fails
            }
          }
        };
        persistUser(mappedUser);
        set({
          user: mappedUser,
          pendingTempPassword: mappedUser.mustResetPassword ? password : null,
          isAuthenticated: true,
        });
        void hydrateFromLiveApi(mappedUser.role);
        return {
          ok: true,
          mustResetPassword: mappedUser.mustResetPassword,
          role: mappedUser.role,
        };
      } catch (err) {
        const e = err && typeof err === 'object' ? (err as { detail?: string; title?: string; message?: string }) : {};
        const msg = e.detail || e.title || e.message || 'Login failed.';
        return { ok: false, error: msg };
      }
    }

    // Mock mode with real 5-attempt 15-min lockout & first-login reset enforcement
    await new Promise((r) => window.setTimeout(r, 320));
    const db = loadMockDb();
    const acc = db.accounts.find(
      (a) => a.email.toLowerCase() === cleanId || a.loginId.toLowerCase() === cleanId,
    );

    if (!acc) {
      return { ok: false, error: 'Account not found. Check your College PRN / Employee ID or email.' };
    }

    if (acc.lockedUntil && new Date(acc.lockedUntil).getTime() > Date.now()) {
      return {
        ok: false,
        lockedUntil: acc.lockedUntil,
        error: 'Account temporarily locked after 5 failed attempts. Wait for the cooldown timer.',
      };
    }

    // Clear expired lock
    if (acc.lockedUntil && new Date(acc.lockedUntil).getTime() <= Date.now()) {
      acc.lockedUntil = null;
      acc.failedAttempts = 0;
    }

    if (acc.password !== password) {
      acc.failedAttempts += 1;
      if (acc.failedAttempts >= API_CONFIG.maxLoginAttempts) {
        const lockTime = new Date(Date.now() + API_CONFIG.lockoutMinutes * 60 * 1000).toISOString();
        acc.lockedUntil = lockTime;
        db.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorUserId: acc.id,
          actorName: acc.name,
          actorRole: acc.role,
          action: 'ACCOUNT_LOCKED_5_FAILS',
          entityType: 'users',
          entityId: acc.id,
          reason: `Auto-locked for ${API_CONFIG.lockoutMinutes} minutes after 5 failed logins.`,
          beforeJson: { failedAttempts: acc.failedAttempts - 1 },
          afterJson: { failedAttempts: acc.failedAttempts, lockedUntil: lockTime },
          ipAddress: '10.14.22.104',
          createdAt: new Date().toISOString(),
        });
        saveMockDb(db);
        return {
          ok: false,
          lockedUntil: lockTime,
          attemptsRemaining: 0,
          error: `Account locked for ${API_CONFIG.lockoutMinutes} minutes after 5 failed attempts.`,
        };
      }
      saveMockDb(db);
      const remaining = API_CONFIG.maxLoginAttempts - acc.failedAttempts;
      return {
        ok: false,
        attemptsRemaining: remaining,
        error: `Invalid password. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining before 15-min lockout.`,
      };
    }

    // Success
    acc.failedAttempts = 0;
    acc.lockedUntil = null;
    acc.lastLoginAt = new Date().toISOString();
    const currentDeviceId = `dev-${Date.now()}`;
    acc.sessions = [
      {
        id: currentDeviceId,
        deviceLabel: navigator.platform || 'Desktop Browser',
        browser: navigator.userAgent.includes('Edg')
          ? 'Microsoft Edge'
          : navigator.userAgent.includes('Chrome')
            ? 'Google Chrome'
            : 'Web Browser',
        ipAddress: '10.14.22.104',
        lastActiveAt: acc.lastLoginAt,
        isCurrent: true,
      },
      ...acc.sessions.map((s) => ({ ...s, isCurrent: false })).slice(0, 3),
    ];
    saveMockDb(db);

    const payload: SavedSession = { userId: acc.id, loggedInAt: acc.lastLoginAt, rememberMe };
    if (rememberMe) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
      sessionStorage.removeItem(SESSION_KEY);
    } else {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(payload));
      localStorage.removeItem(SESSION_KEY);
    }

    setAccessToken(`mock-jwt-${acc.id}-${Date.now()}`);
    const { password: _pw, failedAttempts: _fa, lockedUntil: _lu, sessions, ...publicUser } = acc;
    set({ user: publicUser, sessions, isAuthenticated: true });
    return {
      ok: true,
      mustResetPassword: publicUser.mustResetPassword,
      role: publicUser.role,
    };
  },

  logout: () => {
    if (API_CONFIG.mode === 'api') {
      void endpoints.auth.logout().catch(() => undefined);
    }
    setAccessToken(null);
    setRefreshToken(null);
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(API_USER_KEY);
    sessionStorage.removeItem(API_USER_KEY);
    set({ user: null, sessions: [], pendingTempPassword: null, isAuthenticated: false });
  },

  resetPasswordFirstLogin: async (newPassword, currentPasswordInput) => {
    const current = get().user;
    if (!current) return { ok: false, error: 'Not signed in.' };
    if (newPassword.length < 8) return { ok: false, error: 'Password must be at least 8 characters.' };

    if (API_CONFIG.mode === 'api') {
      const currentPassword = currentPasswordInput || get().pendingTempPassword || '';
      if (!currentPassword) {
        return {
          ok: false,
          needsCurrentPassword: true,
          error: 'Please enter your current temporary password to verify this reset.',
        };
      }
      if (currentPassword === newPassword) {
        return { ok: false, error: 'New password must differ from your temporary password.' };
      }

      try {
        await endpoints.auth.resetPassword({ currentPassword, newPassword });
        const updatedUser: AuthUser = { ...current, mustResetPassword: false };
        if (localStorage.getItem(API_USER_KEY)) {
          localStorage.setItem(API_USER_KEY, JSON.stringify(updatedUser));
        } else {
          sessionStorage.setItem(API_USER_KEY, JSON.stringify(updatedUser));
        }
        set({ user: updatedUser, pendingTempPassword: null });
        return { ok: true };
      } catch (err) {
        const msg =
          err && typeof err === 'object' && 'detail' in err && err.detail
            ? String(err.detail)
            : err && typeof err === 'object' && 'title' in err && err.title
              ? String(err.title)
              : 'Could not update password on server.';
        return { ok: false, error: msg };
      }
    }

    await new Promise((r) => window.setTimeout(r, 250));
    const db = loadMockDb();
    const acc = db.accounts.find((a) => a.id === current.id);
    if (!acc) return { ok: false, error: 'Account missing.' };
    if (acc.password === newPassword) {
      return { ok: false, error: 'New password must differ from your temporary password.' };
    }
    acc.password = newPassword;
    acc.mustResetPassword = false;
    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actorUserId: acc.id,
      actorName: acc.name,
      actorRole: acc.role,
      action: 'FIRST_LOGIN_PASSWORD_RESET',
      entityType: 'users',
      entityId: acc.id,
      reason: 'Completed mandatory temporary credential replacement.',
      beforeJson: { mustResetPassword: true },
      afterJson: { mustResetPassword: false },
      ipAddress: '10.14.22.104',
      createdAt: new Date().toISOString(),
    });
    saveMockDb(db);
    set({ user: { ...current, mustResetPassword: false }, pendingTempPassword: null });
    return { ok: true };
  },

  requestPasswordOtp: async (identifier) => {
    const clean = identifier.trim().toLowerCase();
    if (API_CONFIG.mode === 'api') {
      try {
        const res = await endpoints.auth.requestOtp(clean);
        const data = res.data as { demoOtp?: string };
        set({ otpTarget: clean, demoOtpCode: data?.demoOtp ?? null });
        return { ok: true, demoOtp: data?.demoOtp };
      } catch (err) {
        const msg = err && typeof err === 'object' && 'detail' in err ? String(err.detail) : 'Could not send OTP.';
        return { ok: false, error: msg };
      }
    }
    await new Promise((r) => window.setTimeout(r, 280));
    const db = loadMockDb();
    const acc = db.accounts.find(
      (a) => a.email.toLowerCase() === clean || a.loginId.toLowerCase() === clean,
    );
    if (!acc) {
      return { ok: false, error: 'No department account matches this PRN / Employee ID or email.' };
    }
    const demoOtp = String(Math.floor(100000 + Math.random() * 900000));
    set({ otpTarget: acc.email, demoOtpCode: demoOtp });
    return { ok: true, demoOtp };
  },

  verifyOtpAndReset: async (identifier, otp, newPassword) => {
    if (newPassword.length < 8) {
      return { ok: false, error: 'Password must be at least 8 characters.' };
    }
    if (API_CONFIG.mode === 'api') {
      try {
        await endpoints.auth.resetWithOtp({
          identifier: identifier.trim().toLowerCase(),
          otp: otp.trim(),
          newPassword,
        });
        set({ otpTarget: null, demoOtpCode: null });
        return { ok: true };
      } catch (err) {
        const e = err && typeof err === 'object' ? (err as { detail?: string; title?: string }) : {};
        return { ok: false, error: e.detail || e.title || 'Invalid or expired OTP.' };
      }
    }
    const expected = get().demoOtpCode;
    if (!expected || otp.trim() !== expected) {
      return { ok: false, error: 'Invalid OTP code. Check the 6-digit code generated above.' };
    }
    const db = loadMockDb();
    const clean = identifier.trim().toLowerCase();
    const acc = db.accounts.find(
      (a) => a.email.toLowerCase() === clean || a.loginId.toLowerCase() === clean,
    );
    if (!acc) return { ok: false, error: 'Account not found.' };
    acc.password = newPassword;
    acc.failedAttempts = 0;
    acc.lockedUntil = null;
    acc.mustResetPassword = false;
    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actorUserId: acc.id,
      actorName: acc.name,
      actorRole: acc.role,
      action: 'OTP_PASSWORD_RESET',
      entityType: 'users',
      entityId: acc.id,
      reason: 'Password reset via OTP verification (lockout cleared).',
      beforeJson: { locked: true },
      afterJson: { locked: false, passwordRotated: true },
      ipAddress: '10.14.22.104',
      createdAt: new Date().toISOString(),
    });
    saveMockDb(db);
    set({ otpTarget: null, demoOtpCode: null });
    return { ok: true };
  },

  revokeDeviceSession: (sessionId) => {
    const user = get().user;
    if (!user) return;
    if (API_CONFIG.mode === 'api') {
      void endpoints.auth.revokeSession(sessionId).catch(() => undefined);
      set((s) => ({ sessions: s.sessions.filter((x) => x.id !== sessionId) }));
      return;
    }
    const db = loadMockDb();
    const acc = db.accounts.find((a) => a.id === user.id);
    if (!acc) return;
    const target = acc.sessions.find((s) => s.id === sessionId);
    acc.sessions = acc.sessions.filter((s) => s.id !== sessionId);
    saveMockDb(db);
    set({ sessions: acc.sessions });
    if (target?.isCurrent) {
      get().logout();
    }
  },

  revokeAllOtherSessions: () => {
    const user = get().user;
    if (!user) return;
    const db = loadMockDb();
    const acc = db.accounts.find((a) => a.id === user.id);
    if (!acc) return;
    acc.sessions = acc.sessions.filter((s) => s.isCurrent);
    saveMockDb(db);
    set({ sessions: acc.sessions });
  },

  updateProfile: (patch) => {
    const current = get().user;
    if (!current) return;
    const nextUser: AuthUser = { ...current, ...patch };
    if (patch.name) {
      const initials = patch.name
        .replace(/^dr\.\s*/i, '')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .join('');
      if (initials) nextUser.avatarInitials = initials;
    }
    try {
      const raw = localStorage.getItem(PROFILE_OVERRIDES_KEY);
      const all = raw ? (JSON.parse(raw) as Record<string, Partial<AuthUser>>) : {};
      all[current.id] = { ...(all[current.id] || {}), ...patch, avatarInitials: nextUser.avatarInitials };
      localStorage.setItem(PROFILE_OVERRIDES_KEY, JSON.stringify(all));
      const { profilePhotoUrl: _drop, ...compactUser } = nextUser;
      const toStore = (nextUser.profilePhotoUrl?.length ?? 0) > 120_000 ? compactUser : nextUser;
      if (localStorage.getItem(API_USER_KEY)) localStorage.setItem(API_USER_KEY, JSON.stringify(toStore));
      if (sessionStorage.getItem(API_USER_KEY)) sessionStorage.setItem(API_USER_KEY, JSON.stringify(toStore));
    } catch {
      // ignore storage errors
    }
    set({ user: nextUser });
  },

  hasFlag: (flag) => {
    const user = get().user;
    if (!user) return false;
    if (user.role === 'hod') return true;
    return user.permissionFlags.includes(flag);
  },
}));

registerUnauthorizedHandler(() => {
  useAuthStore.getState().logout();
});
