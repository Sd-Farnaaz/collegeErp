import { Moon, Sun } from 'lucide-react';
import { useThemeStore } from '@/store/useThemeStore';
import { cn } from '@/utils/cn';

/**
 * Pill-shaped Dark/Light Glassmorphism theme toggle matching Showcase Sheet 3.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { mode, toggleTheme } = useThemeStore();
  const isDark = mode === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={isDark}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'Light Ivory' : 'Dark Glassmorphism'} mode`}
      className={cn(
        'relative inline-flex items-center h-9 w-[68px] p-1 rounded-full transition-all duration-200 cursor-pointer shrink-0',
        isDark
          ? 'bg-black/40 border border-gold/45 shadow-[inset_0_1px_3px_rgba(0,0,0,0.5)]'
          : 'bg-white/75 border border-burgundy/25 shadow-[inset_0_1px_3px_rgba(62,16,24,0.12)]',
        className,
      )}
    >
      {/* Animated active thumb */}
      <span
        className={cn(
          'absolute top-1 bottom-1 w-7 rounded-full transition-transform duration-200 ease-out shadow-sm',
          isDark
            ? 'translate-x-[30px] bg-gradient-to-br from-burgundy-bright to-burgundy border border-gold/55'
            : 'translate-x-0 bg-gradient-to-br from-[#F4DFB0] to-gold border border-[#9A7434]/40',
        )}
      />
      <span className={cn('relative z-10 flex-1 flex items-center justify-center transition-colors', !isDark ? 'text-burgundy-deep' : 'text-gold/65')}>
        <Sun className="w-3.5 h-3.5" />
      </span>
      <span className={cn('relative z-10 flex-1 flex items-center justify-center transition-colors', isDark ? 'text-gold-bright' : 'text-burgundy/55')}>
        <Moon className="w-3.5 h-3.5" />
      </span>
    </button>
  );
}
