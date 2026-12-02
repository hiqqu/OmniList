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
        <h1 className="text-xl font-bold mb-2 text-rose-700 dark:text-rose-400">Ein Fehler ist aufgetreten</h1>
        <p className="text-xs text-text-muted mb-6 break-words">
          {error.message || 'Ein unerwarteter Fehler ist aufgetreten.'}
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => reset()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surfaceHover hover:bg-border text-text-primary text-xs font-semibold border border-border transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Erneut versuchen
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            Zum Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
