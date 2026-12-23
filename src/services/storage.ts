import type { AuthSession, ErpDatabase } from '@/types/erp';

const DB_KEY = 'maca_erp_db_v1';
const SESSION_KEY = 'maca_erp_session_v1';
const DB_VERSION = 1;

export function loadDatabase(fallback: ErpDatabase): ErpDatabase {
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as ErpDatabase;
    if (!parsed || parsed.version !== DB_VERSION) {
      return fallback;
    }
    return parsed;
  } catch {
    return fallback;
  }
}

export function saveDatabase(db: ErpDatabase): void {
  try {
    window.localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // Storage quota exceeded or blocked — ignore gracefully in demo
  }
}

export function clearDatabase(): void {
  try {
    window.localStorage.removeItem(DB_KEY);
  } catch {
    // ignore
  }
}

export function loadSession(): AuthSession | null {
  try {
    const fromLocal = window.localStorage.getItem(SESSION_KEY);
    if (fromLocal) return JSON.parse(fromLocal) as AuthSession;
    const fromSession = window.sessionStorage.getItem(SESSION_KEY);
    if (fromSession) return JSON.parse(fromSession) as AuthSession;
    return null;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession): void {
  try {
    if (session.rememberMe) {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      window.sessionStorage.removeItem(SESSION_KEY);
    } else {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      window.localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // ignore
  }
}

export function clearSession(): void {
  try {
    window.localStorage.removeItem(SESSION_KEY);
    window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export { DB_VERSION };
