'use client';

import React from 'react';
import { Radar, Gamepad2, FileSpreadsheet, ShieldCheck } from 'lucide-react';

const LIVE_SYNCS = [
  {
    name: 'Steam',
    detail: 'Spielzeit, Erfolge & Bibliothek',
    tag: 'Live-Sync',
  },
  {
    name: 'PlayStation Network',
    detail: 'Trophäen & gespielte Titel',
    tag: 'Live-Sync',
  },
  {
    name: 'GOG Galaxy',
    detail: 'DRM-freie Sammlung & Status',
    tag: 'Live-Sync',
  },
];

const FILE_IMPORTS = [
  { name: 'Letterboxd', format: 'CSV', scope: 'Filme & Bewertungen' },
  { name: 'IMDb', format: 'CSV', scope: 'Watchlist & Ratings' },
  { name: 'Goodreads', format: 'CSV', scope: 'Bücher & Regale' },
  { name: 'AniList & MAL', format: 'JSON', scope: 'Anime & Episoden' },
  { name: 'OmniList Backup', format: 'JSON', scope: 'Vollständige Sicherung' },
];

export function SyncHubDiagram() {
  return (
    <div className="relative rounded-2xl border border-border bg-surface p-5 sm:p-8 overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-6 lg:gap-4">
        {/* Left: Live Gaming Sync */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-text-muted pb-1">
            <Gamepad2 className="w-4 h-4 text-text-primary" />
            <span>Automatischer Plattform-Sync</span>
          </div>

          <div className="space-y-2.5">
            {LIVE_SYNCS.map((platform) => (
              <div
                key={platform.name}
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-background/70 hover:border-primary/40 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-text-primary">
                    {platform.name}
                  </p>
                  <p className="text-xs text-text-muted truncate">
                    {platform.detail}
                  </p>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-surface border border-border text-[10px] font-mono text-text-primary">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-[#c8e636]" />
                  {platform.tag}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Center: Signal Lines + OmniList Core Hub */}
        <div className="flex flex-col lg:flex-row items-center justify-center gap-3">
          {/* Desktop Left Connector SVG */}
          <svg
            aria-hidden="true"
            viewBox="0 0 80 140"
            className="hidden lg:block w-14 h-36 text-border shrink-0"
            fill="none"
          >
            <path d="M0 24 C40 24, 40 70, 80 70" stroke="currentColor" strokeWidth="1.5" />
            <path d="M0 70 L80 70" stroke="currentColor" strokeWidth="1.5" />
            <path d="M0 116 C40 116, 40 70, 80 70" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="80" cy="70" r="3" className="fill-primary dark:fill-[#c8e636]" />
          </svg>

          {/* Core Hub Card */}
          <div className="w-full lg:w-56 rounded-2xl bg-[#0a0a0a] text-[#f3f3f3] border border-neutral-800 p-5 text-center space-y-3 shadow-lg">
            <div className="w-11 h-11 mx-auto rounded-xl bg-neutral-900 border border-neutral-700 flex items-center justify-center">
              <Radar className="w-6 h-6 text-[#c8e636]" />
            </div>
            <div>
              <p className="font-display text-xl font-extrabold uppercase tracking-tight">
                OmniList Core
              </p>
              <p className="text-[11px] font-mono text-neutral-400">
                100 % lokal im Browser
              </p>
            </div>
            <div className="pt-2 border-t border-neutral-800 flex flex-col gap-1.5 text-[11px] text-neutral-300">
              <span className="inline-flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#c8e636]" />
                <span>Duplikatschutz aktiv</span>
              </span>
              <span className="text-neutral-400 font-mono text-[10px]">
                inkl. „Kein Interesse“-Filter
              </span>
            </div>
          </div>

          {/* Desktop Right Connector SVG */}
          <svg
            aria-hidden="true"
            viewBox="0 0 80 140"
            className="hidden lg:block w-14 h-36 text-border shrink-0"
            fill="none"
          >
            <path d="M80 20 C40 20, 40 70, 0 70" stroke="currentColor" strokeWidth="1.5" />
            <path d="M80 45 C40 45, 40 70, 0 70" stroke="currentColor" strokeWidth="1.5" />
            <path d="M80 70 L0 70" stroke="currentColor" strokeWidth="1.5" />
            <path d="M80 95 C40 95, 40 70, 0 70" stroke="currentColor" strokeWidth="1.5" />
            <path d="M80 120 C40 120, 40 70, 0 70" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="0" cy="70" r="3" className="fill-primary dark:fill-[#c8e636]" />
          </svg>
        </div>

        {/* Right: Universal File Imports */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-text-muted pb-1">
            <FileSpreadsheet className="w-4 h-4 text-text-primary" />
            <span>Universal-Import (CSV &amp; JSON)</span>
          </div>

          <div className="space-y-2">
            {FILE_IMPORTS.map((imp) => (
              <div
                key={imp.name}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-border bg-background/70 hover:border-primary/40 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-text-primary">
                    {imp.name}
                  </p>
                  <p className="text-[11px] text-text-muted truncate">
                    {imp.scope}
                  </p>
                </div>
                <span className="shrink-0 px-2 py-0.5 rounded bg-surface border border-border font-mono text-[10px] font-semibold text-text-primary">
                  {imp.format}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
