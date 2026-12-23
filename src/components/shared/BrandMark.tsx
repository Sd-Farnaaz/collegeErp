import { cn } from '@/utils/cn';

export function BrandMark({
  collapsed = false,
  light = false,
  className,
}: {
  collapsed?: boolean;
  light?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center gap-2.5 min-w-0', className)}>
      <div
        className={cn(
          'h-9 w-9 rounded-lg flex items-center justify-center shrink-0 border',
          light
            ? 'bg-white/10 border-gold/55 text-white'
            : 'bg-forest border-gold/60 text-white',
        )}
      >
        <svg viewBox="0 0 36 36" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M7 27V11L18 20L29 11V27"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="8.5" r="2.2" fill="#C5A05B" />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                'font-heading font-bold text-[15px] tracking-tight',
                light ? 'text-white' : 'text-forest',
              )}
            >
              MACA ERP
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-gold shrink-0" />
          </div>
          <p
            className={cn(
              'text-[10.5px] font-medium truncate',
              light ? 'text-white/75' : 'text-muted',
            )}
          >
            BCA &amp; BCS Pilot
          </p>
        </div>
      )}
    </div>
  );
}
