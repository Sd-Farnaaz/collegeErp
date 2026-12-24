import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

/* ================= GlassCard ================= */
interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'strong' | 'gold' | 'warn';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export function GlassCard({
  className,
  variant = 'default',
  padding = 'md',
  children,
  ...props
}: GlassCardProps) {
  const variantClass =
    variant === 'strong'
      ? 'glass-surface-strong'
      : variant === 'gold'
        ? 'glass-kpi-gold backdrop-blur-md'
        : variant === 'warn'
          ? 'glass-kpi-warn backdrop-blur-md'
          : 'glass-surface';

  const padClass =
    padding === 'none'
      ? ''
      : padding === 'sm'
        ? 'p-3.5'
        : padding === 'lg'
          ? 'p-6 sm:p-7'
          : 'p-5';

  return (
    <div className={cn('rounded-2xl', variantClass, padClass, className)} {...props}>
      {children}
    </div>
  );
}

/* ================= GlassButton ================= */
interface GlassButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'gold' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: ReactNode;
}

export function GlassButton({
  className,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  icon,
  children,
  ...props
}: GlassButtonProps) {
  const variants: Record<NonNullable<GlassButtonProps['variant']>, string> = {
    primary: 'btn-burgundy',
    gold: 'btn-gold',
    ghost: 'theme-chip hover:opacity-90 theme-text-soft',
    danger: 'bg-status-red/25 hover:bg-status-red/40 text-[#FFD9D9] border border-status-red/55',
    success: 'bg-status-green/30 hover:bg-status-green/45 text-[#DCFCE7] border border-status-green/55',
  };

  const sizes: Record<NonNullable<GlassButtonProps['size']>, string> = {
    sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
    md: 'h-10 px-4 text-sm rounded-xl gap-2',
    lg: 'h-11 px-5 text-sm rounded-xl gap-2',
  };

  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

/* ================= StatusPill ================= */
type PillTone = 'gold' | 'green' | 'amber' | 'red' | 'burgundy' | 'neutral';

export function StatusPill({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: PillTone;
  children: ReactNode;
  className?: string;
}) {
  const tones: Record<PillTone, string> = {
    gold: 'status-pill-gold bg-gold/18 text-gold-bright border-gold/45',
    green: 'status-pill-green bg-status-green/25 text-[#9EE8C6] border-status-green/55',
    amber: 'status-pill-amber bg-status-amber/25 text-[#FCD48B] border-status-amber/55',
    red: 'status-pill-red bg-status-red/28 text-[#FCA5A5] border-status-red/55',
    burgundy: 'bg-burgundy/75 text-[#F7EFE6] border-gold/30',
    neutral: 'theme-chip theme-text-soft',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ================= RadialRing (SVG Progress Ring) ================= */
export function RadialRing({
  value,
  size = 54,
  stroke = 5.5,
  color = '#C7A56A',
  trackColor = 'rgba(247, 239, 230, 0.12)',
  label,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  trackColor?: string;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke={trackColor} strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          fill="none"
          className="transition-all duration-500 ease-out"
        />
      </svg>
      {label && (
        <span className="absolute text-[11px] font-semibold tabular-nums text-ivory">{label}</span>
      )}
    </div>
  );
}

/* ================= KpiTile ================= */
export function KpiTile({
  value,
  label,
  hint,
  icon,
  ringValue,
  variant = 'default',
  badge,
}: {
  value: string | number;
  label: string;
  hint?: string;
  icon?: ReactNode;
  ringValue?: number;
  variant?: 'default' | 'gold' | 'warn';
  badge?: ReactNode;
}) {
  return (
    <GlassCard variant={variant} padding="md" className="flex flex-col justify-between gap-2.5 min-w-0">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[22px] sm:text-2xl font-bold tabular-nums leading-none theme-text">
            {value}
          </div>
          <div className="text-xs font-medium theme-text-muted mt-1.5">{label}</div>
        </div>
        {ringValue !== undefined ? (
          <RadialRing value={ringValue} size={46} stroke={5} />
        ) : icon ? (
          <div
            className={cn(
              'w-9 h-9 rounded-xl flex items-center justify-center border shrink-0',
              variant === 'warn'
                ? 'bg-status-red/25 border-status-red/45 text-[#FCA5A5]'
                : variant === 'gold'
                  ? 'bg-gold/18 border-gold/45 text-gold-bright'
                  : 'bg-white/6 border-gold/25 text-gold',
            )}
          >
            {icon}
          </div>
        ) : null}
      </div>
      {(hint || badge) && (
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-gold/20 text-[11px] theme-text-muted">
          <span className="truncate">{hint}</span>
          {badge}
        </div>
      )}
    </GlassCard>
  );
}

/* ================= SectionHeader ================= */
export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
      <div className="min-w-0">
        {eyebrow && (
          <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] theme-gold mb-1">
            {eyebrow}
          </div>
        )}
        <h1 className="text-xl sm:text-2xl font-bold theme-text leading-tight">{title}</h1>
        {subtitle && <p className="text-xs sm:text-sm theme-text-muted mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
    </div>
  );
}

/* ================= EmptyState ================= */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4 rounded-2xl border border-dashed border-gold/35 glass-surface">
      <div className="w-12 h-12 rounded-2xl btn-burgundy flex items-center justify-center mb-3">
        {icon}
      </div>
      <div className="text-sm font-semibold theme-text">{title}</div>
      <p className="text-xs theme-text-muted mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
