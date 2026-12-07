'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  ArrowLeft,
  BarChart3,
  Clock,
  BookOpen,
  Film,
  Tv,
  Sparkles,
  Gamepad2,
  Star,
  Trophy,
  CheckCircle2,
  PackageCheck,
  Sun,
  Moon,
  HelpCircle,
} from 'lucide-react';
import { useLibrary } from '@/context/LibraryContext';
import { useTheme } from '@/context/ThemeContext';
import { computeLibraryStats } from '@/lib/library-filters';
import { getMediaTypeBadge, cn } from '@/lib/utils';
import { LegalFooter } from '@/components/LegalFooter';

const HelpModal = dynamic(
  () => import('@/components/HelpModal').then((m) => m.HelpModal),
  { ssr: false }
);

export default function StatsPage() {
  const { media, isLoaded } = useLibrary();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  const stats = useMemo(() => computeLibraryStats(media), [media]);

  if (!isLoaded) {
    return (
      <div
        role="status"
        aria-label="Statistiken werden geladen"
        className="min-h-screen bg-background flex items-center justify-center"
      >
        <div className="w-8 h-8 border-2 border-zinc-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const maxGenreCount = stats.topGenres[0]?.count || 1;
  const maxYearCount = stats.completedByYear.reduce((m, y) => Math.max(m, y.count), 1);
  const totalMovieHours = Math.round((stats.totalMovieMinutes / 60) * 10) / 10;

  return (
    <div className="min-h-screen bg-background text-text-primary">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-background/90 backdrop-blur-md border-b border-border px-4 sm:px-6 h-14 flex items-center">
        <div className="max-w-6xl mx-auto w-full flex items-center justify-between gap-3">
          <Link
            href="/sammlung"
            className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-0 px-3.5 py-1.5 rounded-full bg-surface hover:bg-surfaceHover border border-border text-xs font-bold text-text-primary hover:text-text-primary transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Zurück zur Sammlung</span>
          </Link>

          <div className="flex items-center gap-2 text-sm font-bold text-text-primary">
            <BarChart3 className="w-4 h-4 text-sky-700 dark:text-sky-400 shrink-0" />
            <span className="sm:hidden">Statistiken</span>
            <span className="hidden sm:inline">Statistiken &amp; Auswertung</span>
            <button
              type="button"
              onClick={() => setIsHelpOpen(true)}
              aria-label="Hilfe und Überblick öffnen"
              title="Hilfe & Überblick"
              className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 rounded-full bg-surface hover:bg-surfaceHover text-text-muted hover:text-text-primary border border-border transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={resolvedTheme === 'dark' ? 'Zum hellen Design wechseln' : 'Zum dunklen Design wechseln'}
              className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 rounded-full bg-surface hover:bg-surfaceHover text-text-muted hover:text-text-primary border border-border transition-colors"
            >
              {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8 pb-20">
        {media.length === 0 ? (
          <div className="p-8 sm:p-12 rounded-3xl bg-surface border border-border text-center space-y-5">
            <div className="space-y-2 max-w-md mx-auto">
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-text-primary">
                Noch keine Statistiken
              </h1>
              <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                Sobald du Titel zu deiner Sammlung hinzufügst oder Listen importierst, erscheinen hier Abschlussquote, Spielzeit, gelesene Seiten und Top-Genres.
              </p>
            </div>
            <Link
              href="/sammlung"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition-all active:scale-95"
            >
              <span>Sammlung öffnen &amp; erstes Medium hinzufügen</span>
            </Link>
          </div>
        ) : (
        <>
        {/* Hero Overview */}
        <div className="p-6 sm:p-8 rounded-3xl bg-surface border border-border space-y-6">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-text-primary">
              Deine OmniList Bilanz
            </h1>
            <p className="text-sm text-text-muted mt-1">
              Auswertung über {stats.totalItems} gespeicherte Titel aus allen fünf Medienkategorien.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 rounded-2xl bg-background/85 border border-border space-y-1">
              <div className="flex items-center gap-2 text-xs text-text-muted font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>Abschlussquote</span>
              </div>
              <div className="font-display text-3xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums leading-none">
                {stats.completionRate}%
              </div>
              <div className="text-[11px] text-text-muted tabular-nums">
                {stats.completedCount} von {stats.totalItems} beendet
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-background/85 border border-border space-y-1">
              <div className="flex items-center gap-2 text-xs text-text-muted font-semibold">
                <Star className="w-4 h-4 text-amber-600 fill-amber-500 dark:text-amber-400 dark:fill-amber-400" />
                <span>Ø Eigene Wertung</span>
              </div>
              <div className="font-display text-3xl font-extrabold text-amber-700 dark:text-amber-400 tabular-nums leading-none">
                {stats.averageUserRating > 0 ? stats.averageUserRating.toFixed(1) : '—'}
              </div>
              <div className="text-[11px] text-text-muted tabular-nums">
                {stats.ratedCount} {stats.ratedCount === 1 ? 'bewerteter Eintrag' : 'bewertete Einträge'}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-background/85 border border-border space-y-1">
              <div className="flex items-center gap-2 text-xs text-text-muted font-semibold">
                <Clock className="w-4 h-4 text-text-primary" />
                <span>Gaming-Spielzeit</span>
              </div>
              <div className="font-display text-3xl font-extrabold text-text-primary tabular-nums leading-none">
                {stats.totalGameHours.toLocaleString('de-DE')}
                <span className="font-sans text-sm font-bold text-text-muted ml-1 normal-case">Std.</span>
              </div>
              <div className="text-[11px] text-text-muted tabular-nums">
                {totalMovieHours} Std. Filme zusätzlich
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-background/85 border border-border space-y-1">
              <div className="flex items-center gap-2 text-xs text-text-muted font-semibold">
                <PackageCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>Im Besitz</span>
              </div>
              <div className="font-display text-3xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums leading-none">
                {stats.ownedCount}
              </div>
              <div className="text-[11px] text-text-muted tabular-nums">
                {stats.totalItems > 0 ? Math.round((stats.ownedCount / stats.totalItems) * 100) : 0}% deiner Sammlung
              </div>
            </div>
          </div>
        </div>

        {/* Category Breakdown */}
        <section className="space-y-4">
          <h2 className="font-display text-xl font-extrabold uppercase tracking-tight text-text-primary">Verteilung nach Medientyp</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {(['movie', 'show', 'anime', 'book', 'game'] as const).map((type) => {
              const bucket = stats.byType[type];
              const badge = getMediaTypeBadge(type);
              const pct = bucket.count > 0 ? Math.round((bucket.completed / bucket.count) * 100) : 0;
              return (
                <Link
                  key={type}
                  href={`/sammlung?type=${type}`}
                  aria-label={`${badge.label} in der Sammlung anzeigen`}
                  className="block p-4 rounded-2xl bg-surface border border-border hover:border-primary space-y-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border',
                        badge.bgClass,
                        badge.colorClass,
                        badge.borderClass
                      )}
                    >
                      {badge.label}
                    </span>
                    {type === 'movie' && <Film className="w-4 h-4 text-rose-700 dark:text-rose-400" />}
                    {type === 'show' && <Tv className="w-4 h-4 text-amber-700 dark:text-amber-400" />}
                    {type === 'anime' && <Sparkles className="w-4 h-4 text-sky-700 dark:text-sky-400" />}
                    {type === 'book' && <BookOpen className="w-4 h-4 text-orange-700 dark:text-orange-400" />}
                    {type === 'game' && <Gamepad2 className="w-4 h-4 text-purple-700 dark:text-purple-400" />}
                  </div>

                  <div>
                    <div className="text-2xl font-black text-text-primary tabular-nums">{bucket.count}</div>
                    <div className="text-xs text-text-muted tabular-nums">
                      {bucket.completed} beendet ({pct}%)
                      {bucket.avgRating > 0 ? ` · Ø ${bucket.avgRating.toFixed(1)}` : ''}
                    </div>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={`${badge.label} Abschlussquote`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={pct}
                    className="w-full h-1.5 bg-background rounded-full overflow-hidden"
                  >
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Two Column Deep Dive */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-surface border border-border space-y-4">
            <h2 className="font-display text-xl font-extrabold uppercase tracking-tight text-text-primary">Top Genres &amp; Themen</h2>
            {stats.topGenres.length === 0 ? (
              <p className="text-xs text-text-muted">Noch keine Genres erfasst.</p>
            ) : (
              <div className="space-y-3">
                {stats.topGenres.map((g) => (
                  <div key={g.genre} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-text-primary">{g.genre}</span>
                      <span className="font-mono font-bold text-text-muted tabular-nums">{g.count}</span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={`Genre ${g.genre}`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round((g.count / maxGenreCount) * 100)}
                      className="w-full h-2 bg-background rounded-full overflow-hidden"
                    >
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${Math.round((g.count / maxGenreCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-surface border border-border space-y-4">
              <h2 className="font-display text-xl font-extrabold uppercase tracking-tight text-text-primary flex items-center gap-2">
                <Trophy className="w-4 h-4 text-purple-700 dark:text-purple-400" />
                <span>Spiele-Plattformen</span>
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Steam', count: stats.byPlatform.steam, tone: 'text-sky-800 dark:text-sky-300 border-sky-500/35 bg-sky-500/10' },
                  { label: 'PlayStation', count: stats.byPlatform.psn, tone: 'text-blue-800 dark:text-blue-300 border-blue-500/35 bg-blue-500/10' },
                  { label: 'GOG', count: stats.byPlatform.gog, tone: 'text-purple-800 dark:text-purple-300 border-purple-500/35 bg-purple-500/10' },
                  { label: 'Sonstige', count: stats.byPlatform.other, tone: 'text-text-primary border-border bg-surfaceHover/40' },
                ].map((p) => (
                  <div key={p.label} className={cn('p-3 rounded-xl border text-center', p.tone)}>
                    <div className="text-lg font-black tabular-nums">{p.count}</div>
                    <div className="text-[11px] font-semibold">{p.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-surface border border-border space-y-4">
              <h2 className="font-display text-xl font-extrabold uppercase tracking-tight text-text-primary">Abschlüsse nach Jahr</h2>
              {stats.completedByYear.length === 0 ? (
                <p className="text-xs text-text-muted">
                  Beende Medien oder trage ein Abschlussdatum ein, um deinen Jahresverlauf zu sehen.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {stats.completedByYear.map((y) => (
                    <div key={y.year} className="flex items-center gap-3 text-xs">
                      <span className="w-12 font-mono font-bold text-text-muted">{y.year}</span>
                      <div
                        role="progressbar"
                        aria-label={`Abschlüsse ${y.year}`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round((y.count / maxYearCount) * 100)}
                        className="flex-1 h-2.5 bg-background rounded-full overflow-hidden"
                      >
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{ width: `${Math.round((y.count / maxYearCount) * 100)}%` }}
                        />
                      </div>
                      <span className="w-10 text-right font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">{y.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        </>
        )}
      </main>
      <LegalFooter />
      <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
    </div>
  );
}
