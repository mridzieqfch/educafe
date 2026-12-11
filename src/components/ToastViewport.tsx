import React from 'react';
import { AlertCircle, CheckCircle2, Info, Sparkles, X } from 'lucide-react';
import { useCafe } from '../context/CafeContext';
import type { ToastMessage } from '../domain/types';

function toneClasses(tone: ToastMessage['tone']): {
  box: string;
  icon: React.ReactNode;
} {
  switch (tone) {
    case 'success':
      return {
        box: 'bg-[#0F2A22] border-[#1D5444] text-white',
        icon: <CheckCircle2 className="w-4 h-4 text-[#6EE7B7] shrink-0 mt-0.5" aria-hidden="true" />,
      };
    case 'warning':
      return {
        box: 'bg-[#2B2110] border-[#61481B] text-[#FEF3C7]',
        icon: <Sparkles className="w-4 h-4 text-[#F4BE4F] shrink-0 mt-0.5" aria-hidden="true" />,
      };
    case 'error':
      return {
        box: 'bg-[#351317] border-[#78262E] text-[#FEE2E2]',
        icon: <AlertCircle className="w-4 h-4 text-[#FCA5A5] shrink-0 mt-0.5" aria-hidden="true" />,
      };
    case 'info':
    default:
      return {
        box: 'bg-[#152033] border-[#2C3F63] text-white',
        icon: <Info className="w-4 h-4 text-[#93C5FD] shrink-0 mt-0.5" aria-hidden="true" />,
      };
  }
}

export function ToastViewport() {
  const { toasts, dismissToast } = useCafe();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const style = toneClasses(toast.tone);
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto rounded-2xl border px-4 py-3 shadow-xl flex items-start gap-3 transition-all ${style.box}`}
          >
            {style.icon}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs opacity-85 leading-relaxed">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              aria-label="Tutup notifikasi"
              onClick={() => dismissToast(toast.id)}
              className="w-6 h-6 rounded-lg hover:bg-white/10 flex items-center justify-center shrink-0 opacity-75 hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
