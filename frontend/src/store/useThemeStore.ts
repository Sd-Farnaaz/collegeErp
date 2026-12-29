import { create } from 'zustand';

type ThemeMode = 'dark' | 'light';
export type AccentPalette = 'champagne' | 'burgundy' | 'emerald';

const THEME_KEY = 'maca_erp_theme';
const ACCENT_KEY = 'maca_erp_accent';

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // default dark glassmorphism
  }
  return 'dark';
}

function getInitialAccent(): AccentPalette {
  try {
    const saved = localStorage.getItem(ACCENT_KEY);
    if (saved === 'champagne' || saved === 'burgundy' || saved === 'emerald') return saved;
  } catch {
    // default champagne
  }
  return 'champagne';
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

function applyAccentClass(accent: AccentPalette): void {
  const root = document.documentElement;
  root.classList.remove('accent-champagne', 'accent-burgundy', 'accent-emerald');
  root.classList.add(`accent-${accent}`);
}

interface ThemeState {
  mode: ThemeMode;
  accent: AccentPalette;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  setAccent: (accent: AccentPalette) => void;
}

const initialMode = getInitialTheme();
const initialAccent = getInitialAccent();
applyThemeClass(initialMode);
applyAccentClass(initialAccent);

export const useThemeStore = create<ThemeState>((set) => ({
  mode: initialMode,
  accent: initialAccent,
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
  setAccent: (accent) => {
    applyAccentClass(accent);
    try {
      localStorage.setItem(ACCENT_KEY, accent);
    } catch {
      // ignore
    }
    set({ accent });
  },
}));
