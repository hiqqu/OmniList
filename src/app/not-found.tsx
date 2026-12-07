'use client';

import React from 'react';
import Link from 'next/link';
import { SearchX, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center p-6 text-text-primary">
      <div className="max-w-md w-full rounded-2xl bg-surface border border-border p-8 shadow-2xl">
        <div className="w-12 h-12 rounded-2xl bg-surfaceHover border border-border flex items-center justify-center mx-auto mb-4 text-text-muted">
          <SearchX className="w-6 h-6" />
        </div>
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight mb-2 text-text-primary">Seite nicht gefunden</h1>
        <p className="text-sm text-text-muted mb-6">
          Der angeforderte Eintrag oder die Seite existiert leider nicht.
        </p>
        <Link
          href="/sammlung"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-md hover:bg-primary-hover transition-colors"
        >
          <Home className="w-3.5 h-3.5" />
          Zurück zur Sammlung
        </Link>
      </div>
    </div>
  );
}
