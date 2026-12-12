import React from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useAudioSync();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 right-4 z-[90] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-2">
      {toasts.map((toast) => {
        const styles =
          toast.variant === 'success'
            ? 'bg-emerald-950/95 border-emerald-500/50 text-emerald-100'
            : toast.variant === 'error'
            ? 'bg-red-950/95 border-red-500/50 text-red-100'
            : toast.variant === 'warning'
            ? 'bg-amber-950/95 border-amber-500/50 text-amber-100'
            : 'bg-slate-900/95 border-cyan-500/50 text-slate-100';

        const Icon =
          toast.variant === 'success'
            ? CheckCircle2
            : toast.variant === 'error'
            ? XCircle
            : toast.variant === 'warning'
            ? AlertTriangle
            : Info;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border shadow-xl backdrop-blur-md text-xs font-medium transition-all ${styles}`}
          >
            <Icon className="w-4 h-4 shrink-0 opacity-90" />
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="opacity-60 hover:opacity-100 p-0.5 rounded"
              aria-label="Close notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
