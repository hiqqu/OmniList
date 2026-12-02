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
          ? 'mt-12 pt-5 border-t border-[#282D37]/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-400'
          : 'border-t border-[#282D37] bg-[#0B0D12] py-8 px-4 sm:px-6 text-xs text-zinc-400'
      }
    >
      <div className={compact ? 'contents' : 'max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4'}>
        <div className="flex items-center gap-2 text-zinc-400">
          <Radar className="w-3.5 h-3.5 text-zinc-400" />
          <span className="font-semibold text-zinc-300">OmniList</span>
          <span className="text-zinc-500">•</span>
          <span>All-in-One Medien-Tracker &amp; Sequel Radar</span>
        </div>

        <nav aria-label="Rechtliches und Navigation" className="flex items-center flex-wrap justify-center gap-4 sm:gap-5">
          {pathname !== '/' && (
            <Link href="/" className="hover:text-zinc-200 transition-colors">
              App öffnen
            </Link>
          )}
          <Link href="/welcome" className="hover:text-zinc-200 transition-colors">
            Über OmniList
          </Link>
          <Link href="/stats" className="hover:text-zinc-200 transition-colors">
            Statistiken
          </Link>
          <Link href="/impressum" className="hover:text-zinc-200 transition-colors">
            Impressum
          </Link>
          <Link href="/datenschutz" className="hover:text-zinc-200 transition-colors">
            Datenschutz (DSGVO)
          </Link>
        </nav>
      </div>
    </footer>
  );
};
