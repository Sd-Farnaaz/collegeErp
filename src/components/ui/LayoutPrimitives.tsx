import type { ReactNode } from 'react';
import { Loader2, FileX2, AlertCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  actions,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
      <div>
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
            {eyebrow}
          </p>
        )}
        <h1 className="text-[22px] sm:text-2xl font-bold text-ink font-heading leading-tight">
          {title}
        </h1>
        {subtitle && <p className="text-sm text-muted mt-1 max-w-2xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sublabel,
  icon,
  tone = 'default',
  onClick,
  badge,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: ReactNode;
  tone?: 'default' | 'forest' | 'warning' | 'danger' | 'success';
  onClick?: () => void;
  badge?: ReactNode;
}) {
  const iconBox: Record<typeof tone, string> = {
    default: 'bg-sage-soft text-forest',
    forest: 'bg-forest text-gold',
    warning: 'bg-warning-soft text-warning',
    danger: 'bg-danger-soft text-danger',
    success: 'bg-success-soft text-success',
  };
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'text-left w-full bg-surface border border-border rounded-xl p-4 shadow-(--shadow-card) transition-all duration-150',
        onClick && 'hover:border-secondary/50 hover:shadow-sm cursor-pointer',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted truncate">{label}</p>
          <p className="text-2xl font-bold text-ink font-heading mt-1 tabular-nums leading-tight">
            {value}
          </p>
        </div>
        <div className={cn('h-9.5 w-9.5 rounded-lg flex items-center justify-center shrink-0', iconBox[tone])}>
          {icon}
        </div>
      </div>
      {(sublabel || badge) && (
        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted">
          <span className="truncate">{sublabel}</span>
          {badge}
        </div>
      )}
    </Comp>
  );
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className,
}: {
  items: Array<{ value: T; label: string; count?: number }>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1 p-1 rounded-lg bg-[#EAEFEA] border border-border overflow-x-auto max-w-full',
        className,
      )}
      role="tablist"
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer',
              active
                ? 'bg-surface text-forest shadow-xs'
                : 'text-muted hover:text-ink',
            )}
          >
            {item.label}
            {typeof item.count === 'number' && (
              <span
                className={cn(
                  'px-1.5 py-0.2 rounded-full text-[10.5px] font-semibold tabular-nums',
                  active ? 'bg-sage text-forest' : 'bg-white/70 text-muted',
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-4 border border-dashed border-border-strong rounded-xl bg-ivory/60">
      <div className="h-11 w-11 rounded-full bg-sage-soft text-forest flex items-center justify-center mb-3">
        {icon ?? <FileX2 className="h-5 w-5" />}
      </div>
      <h4 className="text-sm font-semibold text-ink font-heading">{title}</h4>
      <p className="text-xs text-muted mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = 'Loading module data…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-12 text-sm text-muted">
      <Loader2 className="h-4 w-4 animate-spin text-secondary" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2.5 p-3 rounded-lg bg-danger-soft border border-red-200 text-xs text-danger">
      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
      <span>{message}</span>
    </div>
  );
}

export function ProgressBar({
  value,
  tone = 'forest',
  className,
}: {
  value: number;
  tone?: 'forest' | 'success' | 'warning' | 'danger' | 'gold';
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const fill = {
    forest: 'bg-forest',
    success: 'bg-success',
    warning: 'bg-warning',
    danger: 'bg-danger',
    gold: 'bg-gold',
  }[tone];
  return (
    <div className={cn('w-full h-2 rounded-full bg-[#E6ECE8] overflow-hidden', className)}>
      <div
        className={cn('h-full rounded-full transition-all duration-300', fill)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
