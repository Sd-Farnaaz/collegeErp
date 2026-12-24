import { create } from 'zustand';

type ThemeMode = 'dark' | 'light';

const THEME_KEY = 'maca_erp_theme';

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // default dark glassmorphism
  }
  return 'dark';
}

function applyThemeClass(mode: ThemeMode): void {
  const root = document.documentElement;
  if (mode === 'light') {
    root.classList.remove('dark');
    root.classList.add('light');
  } else {
    root.classList.remove('light');
    root.classList.add('dark');
  }
}

interface ThemeState {
  mode: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
}

const initialMode = getInitialTheme();
applyThemeClass(initialMode);

export const useThemeStore = create<ThemeState>((set) => ({
  mode: initialMode,
  toggleTheme: () =>
    set((s) => {
      const next: ThemeMode = s.mode === 'dark' ? 'light' : 'dark';
      applyThemeClass(next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // ignore
      }
      return { mode: next };
    }),
  setTheme: (mode) => {
    applyThemeClass(mode);
    try {
      localStorage.setItem(THEME_KEY, mode);
    } catch {
      // ignore
    }
    set({ mode });
  },
}));
