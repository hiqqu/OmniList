'use client';

import React from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center p-6 text-text-primary">
      <div className="max-w-md w-full rounded-2xl bg-surface border border-border p-8 shadow-2xl">
        <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mx-auto mb-4 text-rose-700 dark:text-rose-400">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight mb-2 text-rose-700 dark:text-rose-400">Ein Fehler ist aufgetreten</h1>
        <p className="text-xs text-text-muted mb-6 leading-relaxed">
          Beim Laden dieser Ansicht ist ein unerwartetes Problem aufgetreten. Du kannst die Ansicht neu laden oder zur Sammlung zurückkehren.
        </p>
        {error.message && (
          <details className="mb-6 text-left rounded-xl bg-background border border-border px-3 py-2 text-[11px] text-text-muted">
            <summary className="cursor-pointer font-semibold text-text-primary">Technische Details anzeigen</summary>
            <p className="mt-1.5 font-mono break-words">{error.message}</p>
          </details>
        )}
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => reset()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surfaceHover hover:bg-border text-text-primary text-xs font-semibold border border-border transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Erneut versuchen
          </button>
          <Link
            href="/sammlung"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            Zurück zur Sammlung
          </Link>
        </div>
      </div>
    </div>
  );
}
