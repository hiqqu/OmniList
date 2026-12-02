'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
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
} from 'lucide-react';
import { useLibrary } from '@/context/LibraryContext';
import { computeLibraryStats } from '@/lib/library-filters';
import { getMediaTypeBadge, cn } from '@/lib/utils';

export default function StatsPage() {
  const { media, isLoaded } = useLibrary();

  const stats = useMemo(() => computeLibraryStats(media), [media]);

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-[#0F1117] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-zinc-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const maxGenreCount = stats.topGenres[0]?.count || 1;
  const maxYearCount = stats.completedByYear.reduce((m, y) => Math.max(m, y.count), 1);
  const totalMovieHours = Math.round((stats.totalMovieMinutes / 60) * 10) / 10;

  return (
    <div className="min-h-screen bg-[#0F1117] text-[#F1F3F7]">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#0F1117]/90 backdrop-blur-md border-b border-[#282D37] px-4 sm:px-6 h-14 flex items-center">
        <div className="max-w-6xl mx-auto w-full flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#181B22] hover:bg-[#212631] border border-[#282D37] text-xs font-bold text-zinc-300 hover:text-white transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Zurück zur Sammlung</span>
          </Link>

          <div className="flex items-center gap-2 text-sm font-bold text-[#F1F3F7]">
            <BarChart3 className="w-4 h-4 text-sky-400" />
            <span>Statistiken &amp; Auswertung</span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8 pb-20">
        {/* Hero Overview */}
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-sky-950/30 via-[#181B22] to-[#181B22] border border-[#282D37] space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F1F3F7]">
              Deine OmniList Bilanz
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Auswertung über {stats.totalItems} gespeicherte Titel aus allen fünf Medienkategorien.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 rounded-2xl bg-[#0F1117]/80 border border-[#282D37] space-y-1">
              <div className="flex items-center gap-2 text-xs text-zinc-400 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Abschlussquote</span>
              </div>
              <div className="text-2xl font-black text-emerald-400 tabular-nums">
                {stats.completionRate}%
              </div>
              <div className="text-[11px] text-zinc-500 tabular-nums">
                {stats.completedCount} von {stats.totalItems} beendet
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#0F1117]/80 border border-[#282D37] space-y-1">
              <div className="flex items-center gap-2 text-xs text-zinc-400 font-semibold">
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span>Ø Eigene Wertung</span>
              </div>
              <div className="text-2xl font-black text-amber-400 tabular-nums">
                {stats.averageUserRating > 0 ? stats.averageUserRating.toFixed(1) : '—'}
              </div>
              <div className="text-[11px] text-zinc-500 tabular-nums">
                {stats.ratedCount} bewertete Einträge
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#0F1117]/80 border border-[#282D37] space-y-1">
              <div className="flex items-center gap-2 text-xs text-zinc-400 font-semibold">
                <Clock className="w-4 h-4 text-purple-400" />
                <span>Gaming-Spielzeit</span>
              </div>
              <div className="text-2xl font-black text-purple-400 tabular-nums">
                {stats.totalGameHours.toLocaleString('de-DE')} Std.
              </div>
              <div className="text-[11px] text-zinc-500 tabular-nums">
                {totalMovieHours} Std. Filme zusätzlich
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#0F1117]/80 border border-[#282D37] space-y-1">
              <div className="flex items-center gap-2 text-xs text-zinc-400 font-semibold">
                <PackageCheck className="w-4 h-4 text-sky-400" />
                <span>Im Besitz</span>
              </div>
              <div className="text-2xl font-black text-sky-400 tabular-nums">
                {stats.ownedCount}
              </div>
              <div className="text-[11px] text-zinc-500 tabular-nums">
                {stats.totalPagesRead.toLocaleString('de-DE')} Seiten · {stats.totalEpisodesWatched.toLocaleString('de-DE')} Ep.
              </div>
            </div>
          </div>
        </div>

        {/* Category Breakdown */}
        <section className="space-y-4">
          <h2 className="text-base font-bold text-[#F1F3F7]">Verteilung nach Medientyp</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {(['movie', 'show', 'anime', 'book', 'game'] as const).map((type) => {
              const bucket = stats.byType[type];
              const badge = getMediaTypeBadge(type);
              const pct = bucket.count > 0 ? Math.round((bucket.completed / bucket.count) * 100) : 0;
              return (
                <div
                  key={type}
                  className="p-4 rounded-2xl bg-[#181B22] border border-[#282D37] space-y-3"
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
                    {type === 'movie' && <Film className="w-4 h-4 text-rose-400" />}
                    {type === 'show' && <Tv className="w-4 h-4 text-amber-400" />}
                    {type === 'anime' && <Sparkles className="w-4 h-4 text-sky-400" />}
                    {type === 'book' && <BookOpen className="w-4 h-4 text-orange-400" />}
                    {type === 'game' && <Gamepad2 className="w-4 h-4 text-purple-400" />}
                  </div>

                  <div>
                    <div className="text-2xl font-black text-[#F1F3F7] tabular-nums">{bucket.count}</div>
                    <div className="text-xs text-zinc-400 tabular-nums">
                      {bucket.completed} beendet ({pct}%)
                      {bucket.avgRating > 0 ? ` · Ø ${bucket.avgRating.toFixed(1)}` : ''}
                    </div>
                  </div>

                  <div className="w-full h-1.5 bg-[#0F1117] rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Two Column Deep Dive */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-[#181B22] border border-[#282D37] space-y-4">
            <h3 className="text-base font-bold text-[#F1F3F7]">Top Genres &amp; Themen</h3>
            {stats.topGenres.length === 0 ? (
              <p className="text-xs text-zinc-500">Noch keine Genres erfasst.</p>
            ) : (
              <div className="space-y-3">
                {stats.topGenres.map((g) => (
                  <div key={g.genre} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-200">{g.genre}</span>
                      <span className="font-mono font-bold text-zinc-400 tabular-nums">{g.count}</span>
                    </div>
                    <div className="w-full h-2 bg-[#0F1117] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-sky-500 to-purple-500 rounded-full"
                        style={{ width: `${Math.round((g.count / maxGenreCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-[#181B22] border border-[#282D37] space-y-4">
              <h3 className="text-base font-bold text-[#F1F3F7] flex items-center gap-2">
                <Trophy className="w-4 h-4 text-purple-400" />
                <span>Spiele-Plattformen</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Steam', count: stats.byPlatform.steam, tone: 'text-sky-300 border-sky-500/30 bg-sky-500/10' },
                  { label: 'PlayStation', count: stats.byPlatform.psn, tone: 'text-blue-300 border-blue-500/30 bg-blue-500/10' },
                  { label: 'GOG', count: stats.byPlatform.gog, tone: 'text-purple-300 border-purple-500/30 bg-purple-500/10' },
                  { label: 'Sonstige', count: stats.byPlatform.other, tone: 'text-zinc-300 border-zinc-700 bg-zinc-800/40' },
                ].map((p) => (
                  <div key={p.label} className={cn('p-3 rounded-xl border text-center', p.tone)}>
                    <div className="text-lg font-black tabular-nums">{p.count}</div>
                    <div className="text-[11px] font-semibold">{p.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-[#181B22] border border-[#282D37] space-y-4">
              <h3 className="text-base font-bold text-[#F1F3F7]">Abschlüsse nach Jahr</h3>
              {stats.completedByYear.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  Beende Medien oder trage ein Abschlussdatum ein, um deinen Jahresverlauf zu sehen.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {stats.completedByYear.map((y) => (
                    <div key={y.year} className="flex items-center gap-3 text-xs">
                      <span className="w-12 font-mono font-bold text-zinc-400">{y.year}</span>
                      <div className="flex-1 h-2.5 bg-[#0F1117] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-400 rounded-full"
                          style={{ width: `${Math.round((y.count / maxYearCount) * 100)}%` }}
                        />
                      </div>
                      <span className="w-10 text-right font-bold text-emerald-300 tabular-nums">{y.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
