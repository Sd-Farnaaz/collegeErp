import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToastStore } from '@/store/useToastStore';
import { cn } from '@/utils/cn';

export function ToastHost() {
  const { toasts, dismissToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-4 right-4 z-[60] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none">
      {toasts.map((t) => {
        const icon =
          t.variant === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#86EFAC] shrink-0" />
          ) : t.variant === 'error' ? (
            <XCircle className="w-4 h-4 text-[#FCA5A5] shrink-0" />
          ) : t.variant === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-[#FCD48B] shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-gold-bright shrink-0" />
          );

        const border =
          t.variant === 'success'
            ? 'border-status-green/55'
            : t.variant === 'error'
              ? 'border-status-red/60'
              : t.variant === 'warning'
                ? 'border-status-amber/60'
                : 'border-gold/45';

        return (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto glass-surface-strong rounded-xl p-3.5 flex items-start gap-2.5 animate-fade-up border',
              border,
            )}
          >
            <div className="mt-0.5">{icon}</div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-ivory">{t.title}</div>
              {t.description && (
                <div className="text-[11px] text-ivory-muted mt-0.5 leading-relaxed">{t.description}</div>
              )}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="text-ivory-muted hover:text-ivory p-0.5 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
