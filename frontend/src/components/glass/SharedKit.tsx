import { useEffect, type ReactNode } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { cn } from '@/utils/cn';

export function formatReceiptId(prefix = 'REQ'): string {
  const year = new Date().getFullYear().toString().slice(-2);
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `MACA/CS/${year}/${prefix}/${rand}`;
}

export function formatNowTimestamp(): string {
  return new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export interface TabOption<T extends string = string> {
  value: T;
  label: string;
  count?: number;
  icon?: ReactNode;
}

export function TabsBar<T extends string>({
  tabs,
  active,
  onChange,
  className,
}: {
  tabs: TabOption<T>[];
  active: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn('flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1', className)}
    >
      {tabs.map((tab) => {
        const isActive = tab.value === active;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.value)}
            className={cn(
              'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0',
              isActive
                ? 'btn-burgundy border border-gold/45'
                : 'theme-chip theme-text-muted hover:theme-text',
            )}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={cn(
                  'px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums',
                  isActive ? 'bg-gold/25 text-gold-soft' : 'bg-white/10 theme-text-muted',
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-xl bg-white/10 border border-gold/10', className)}
    />
  );
}

export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="glass-surface rounded-2xl p-5 space-y-3" aria-busy="true">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      {Array.from({ length: lines }).map((_, idx) => (
        <Skeleton key={idx} className={cn('h-3', idx === lines - 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  );
}

export function SlideDrawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[75] flex justify-end">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative z-10 w-full max-w-lg h-full glass-surface-strong rounded-none sm:rounded-l-3xl border-y-0 border-r-0 flex flex-col animate-fade-up shadow-2xl"
      >
        <div className="px-5 py-4 border-b theme-border flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="text-base font-bold theme-text truncate">{title}</h3>
            {subtitle && <p className="text-xs theme-text-muted mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="w-8 h-8 rounded-full theme-chip flex items-center justify-center theme-text-muted hover:theme-text cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && (
          <div className="px-5 py-3.5 border-t theme-border flex items-center justify-end gap-2 shrink-0">
            {footer}
          </div>
        )}
      </aside>
    </div>
  );
}

export function FormField({
  label,
  htmlFor,
  required,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('space-y-1.5 min-w-0', className)}>
      <label htmlFor={htmlFor} className="block text-xs font-semibold theme-text-soft">
        {label}
        {required && <span className="text-[#FCA5A5] ml-0.5">*</span>}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-[11px] font-medium text-[#FCA5A5]">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[11px] theme-text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function ReceiptBanner({
  title,
  refId,
  timestamp,
  description,
  onDismiss,
}: {
  title: string;
  refId: string;
  timestamp: string;
  description?: string;
  onDismiss?: () => void;
}) {
  return (
    <div
      role="status"
      className="rounded-2xl border border-status-green/50 bg-status-green/15 p-4 flex items-start justify-between gap-3 animate-fade-up"
    >
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-status-green/25 border border-status-green/45 flex items-center justify-center text-[#9EE8C6] shrink-0">
          <CheckCircle2 className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold theme-text">{title}</div>
          {description && <p className="text-xs theme-text-soft mt-0.5">{description}</p>}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] theme-text-muted">
            <span>
              Ref: <strong className="font-mono theme-gold">{refId}</strong>
            </span>
            <span>{timestamp}</span>
          </div>
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss receipt"
          className="theme-text-muted hover:theme-text p-1 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
