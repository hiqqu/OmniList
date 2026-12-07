'use client';

import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
  onPause?: (id: string) => void;
  onResume?: (id: string) => void;
}

export const ToastContainer: React.FC<ToastProps> = ({ toasts, onDismiss, onPause, onResume }) => {
  const actionToasts = toasts.filter((t) => Boolean(t.action));
  const regularToasts = toasts.filter((t) => !t.action);
  const visibleToasts = [...actionToasts.slice(-2), ...regularToasts].slice(-3);

  return (
    <div
      role="region"
      aria-live="polite"
      aria-label="Benachrichtigungen"
      className="fixed bottom-20 lg:bottom-5 right-3 sm:right-5 left-3 sm:left-auto z-50 flex flex-col gap-2 max-w-sm pointer-events-none"
    >
      {visibleToasts.map((t) => (
        <div
          key={t.id}
          role={t.type === 'error' ? 'alert' : undefined}
          onMouseEnter={() => onPause?.(t.id)}
          onMouseLeave={() => onResume?.(t.id)}
          onFocusCapture={() => onPause?.(t.id)}
          onBlurCapture={() => onResume?.(t.id)}
          className={cn(
            'pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl shadow-2xl border text-xs animate-slideUp transition-all bg-surface',
            t.type === 'success'
              ? 'border-emerald-500/50 text-emerald-800 dark:text-emerald-300'
              : t.type === 'error'
              ? 'border-rose-500/50 text-rose-800 dark:text-rose-300'
              : t.type === 'warning'
              ? 'border-amber-500/50 text-amber-800 dark:text-amber-300'
              : 'border-border text-text-primary'
          )}
        >
          {t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
          ) : t.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
          ) : t.type === 'warning' ? (
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-text-primary flex-shrink-0 mt-0.5" />
          )}

          <div className="flex-1 min-w-0">
            <p className="font-bold text-text-primary text-xs break-words">{t.title}</p>
            {t.description && <p className="text-text-muted mt-0.5 line-clamp-2">{t.description}</p>}
          </div>

          {t.action && (
            <button
              type="button"
              onClick={() => {
                t.action?.onClick();
                onDismiss(t.id);
              }}
              className="min-h-[44px] sm:min-h-0 px-2.5 py-1 rounded-lg bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-[11px] transition-colors shrink-0 shadow-sm"
            >
              {t.action.label}
            </button>
          )}

          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="text-text-muted hover:text-text-primary transition-colors min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center p-2 -mr-1.5 -my-1.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 shrink-0"
            aria-label="Benachrichtigung schließen"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
