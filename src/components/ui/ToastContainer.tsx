import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { useErpStore } from '@/store/useErpStore';
import { cn } from '@/utils/cn';

export function ToastContainer() {
  const toasts = useErpStore((s) => s.toasts);
  const dismissToast = useErpStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  const styles = {
    success: { box: 'border-green-200 bg-surface', icon: <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" /> },
    error: { box: 'border-red-200 bg-surface', icon: <XCircle className="h-4 w-4 text-danger shrink-0 mt-0.5" /> },
    warning: { box: 'border-amber-200 bg-surface', icon: <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" /> },
    info: { box: 'border-teal-200 bg-surface', icon: <Info className="h-4 w-4 text-secondary shrink-0 mt-0.5" /> },
  };

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-[min(360px,calc(100vw-2rem))] no-print">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={cn(
            'flex items-start gap-2.5 p-3.5 rounded-xl border shadow-(--shadow-elevated) animate-fade-in',
            styles[t.variant].box,
          )}
        >
          {styles[t.variant].icon}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-ink">{t.title}</p>
            {t.description && <p className="text-xs text-muted mt-0.5">{t.description}</p>}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
            className="text-muted hover:text-ink cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
