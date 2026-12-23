import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export function Card({ className, padding = 'md', children, ...props }: CardProps) {
  const padMap = {
    none: '',
    sm: 'p-4',
    md: 'p-5',
    lg: 'p-6',
  };
  return (
    <div
      className={cn(
        'bg-surface border border-border rounded-xl shadow-(--shadow-card)',
        padMap[padding],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-start justify-between gap-4 mb-4', className)}>
      <div className="min-w-0">
        <h3 className="text-[15px] font-semibold text-ink font-heading leading-snug">{title}</h3>
        {subtitle && <p className="text-xs text-muted mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export type BadgeTone = 'neutral' | 'forest' | 'sage' | 'gold' | 'success' | 'warning' | 'danger' | 'info';

const badgeToneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  forest: 'bg-forest text-white border-forest',
  sage: 'bg-sage text-forest border-[#c3dbd1]',
  gold: 'bg-gold-soft text-gold-dark border-[#e5d2ab]',
  success: 'bg-success-soft text-success border-[#bbf7d0]',
  warning: 'bg-warning-soft text-warning border-[#fde68a]',
  danger: 'bg-danger-soft text-danger border-[#fecaca]',
  info: 'bg-teal-50 text-secondary border-teal-200',
};

export function Badge({
  children,
  tone = 'neutral',
  className,
  dot,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
  dot?: boolean;
}) {
  const dotColors: Record<BadgeTone, string> = {
    neutral: 'bg-slate-400',
    forest: 'bg-gold',
    sage: 'bg-forest',
    gold: 'bg-gold-dark',
    success: 'bg-success',
    warning: 'bg-warning',
    danger: 'bg-danger',
    info: 'bg-secondary',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11.5px] font-medium rounded-full border whitespace-nowrap leading-5',
        badgeToneClasses[tone],
        className,
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', dotColors[tone])} />}
      {children}
    </span>
  );
}
