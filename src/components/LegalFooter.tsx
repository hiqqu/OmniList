'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Radar } from 'lucide-react';

export const LegalFooter: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const pathname = usePathname();

  return (
    <footer
      className={
        compact
          ? 'mt-12 pt-5 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-muted'
          : 'border-t border-border bg-surface py-8 px-4 sm:px-6 text-xs text-text-muted'
      }
    >
      <div className={compact ? 'contents' : 'max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4'}>
        <div className="flex items-center gap-2 text-text-muted">
          <Radar className="w-3.5 h-3.5 text-text-primary" />
          <span className="font-display font-bold uppercase tracking-tight text-sm text-text-primary">OmniList</span>
          <span className="text-border">•</span>
          <span>All-in-One Medien-Tracker &amp; Sequel Radar</span>
        </div>

        <nav aria-label="Rechtliches und Navigation" className="flex items-center flex-wrap justify-center gap-x-4 gap-y-1 sm:gap-5">
          {pathname !== '/sammlung' && (
            <Link href="/sammlung" className="inline-flex items-center min-h-[44px] sm:min-h-0 py-2 sm:py-0 hover:text-text-primary transition-colors">
              Sammlung öffnen
            </Link>
          )}
          {pathname !== '/' && (
            <Link href="/" className="inline-flex items-center min-h-[44px] sm:min-h-0 py-2 sm:py-0 hover:text-text-primary transition-colors">
              Über OmniList
            </Link>
          )}
          <Link href="/stats" className="inline-flex items-center min-h-[44px] sm:min-h-0 py-2 sm:py-0 hover:text-text-primary transition-colors">
            Statistiken
          </Link>
          {!compact && (
            <Link href="/darkmode" className="inline-flex items-center min-h-[44px] sm:min-h-0 py-2 sm:py-0 hover:text-text-primary transition-colors">
              Darstellung
            </Link>
          )}
          <Link href="/impressum" className="inline-flex items-center min-h-[44px] sm:min-h-0 py-2 sm:py-0 hover:text-text-primary transition-colors">
            Impressum
          </Link>
          <Link href="/datenschutz" className="inline-flex items-center min-h-[44px] sm:min-h-0 py-2 sm:py-0 hover:text-text-primary transition-colors">
            Datenschutz (DSGVO)
          </Link>
        </nav>
      </div>
    </footer>
  );
};
