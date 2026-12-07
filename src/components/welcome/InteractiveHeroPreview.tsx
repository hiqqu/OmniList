'use client';

import React, { useState } from 'react';
import {
  Radar,
  Film,
  Tv,
  Sparkles,
  BookOpen,
  Gamepad2,
  Plus,
  RotateCcw,
  Search,
  ChevronDown,
  ChevronUp,
  Check,
} from 'lucide-react';

type MediaCategory = 'all' | 'movie' | 'show' | 'anime' | 'book' | 'game';

interface DemoItem {
  id: string;
  title: string;
  category: Exclude<MediaCategory, 'all'>;
  categoryLabel: string;
  current: number;
  total: number;
  unit: string;
  step: number;
  meta: string;
  posterTheme: 'severance' | 'frieren' | 'dune' | 'elden' | 'bladerunner';
  coverUrl: string;
}

const INITIAL_ITEMS: DemoItem[] = [
  {
    id: 'severance',
    title: 'Severance',
    category: 'show',
    categoryLabel: 'Serie',
    current: 7,
    total: 10,
    unit: 'Ep.',
    step: 1,
    meta: 'Staffel 2',
    posterTheme: 'severance',
    coverUrl: 'https://static.tvmaze.com/uploads/images/original_untouched/548/1371406.jpg',
  },
  {
    id: 'frieren',
    title: 'Frieren',
    category: 'anime',
    categoryLabel: 'Anime',
    current: 18,
    total: 28,
    unit: 'Ep.',
    step: 1,
    meta: 'TV · AniList',
    posterTheme: 'frieren',
    coverUrl: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx154587-qQTzQnEJJ3oB.jpg',
  },
  {
    id: 'dune',
    title: 'Dune',
    category: 'book',
    categoryLabel: 'Buch',
    current: 412,
    total: 560,
    unit: 'S.',
    step: 25,
    meta: 'Heyne · ISBN',
    posterTheme: 'dune',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Publication122/v4/85/70/2f/85702f34-2982-e2ee-d883-b5ffc3ae0897/9781101658055.d.jpg/600x900bb.jpg',
  },
  {
    id: 'elden',
    title: 'Elden Ring',
    category: 'game',
    categoryLabel: 'Spiel',
    current: 48,
    total: 78,
    unit: 'Std.',
    step: 2,
    meta: 'Story · Steam',
    posterTheme: 'elden',
    coverUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/library_600x900.jpg',
  },
  {
    id: 'bladerunner',
    title: 'Blade Runner 2049',
    category: 'movie',
    categoryLabel: 'Film',
    current: 164,
    total: 164,
    unit: 'Min.',
    step: 164,
    meta: 'Gesehen · 9/10',
    posterTheme: 'bladerunner',
    coverUrl: 'https://upload.wikimedia.org/wikipedia/en/9/9b/Blade_Runner_2049_poster.png',
  },
];

const FILTERS: { id: MediaCategory; label: string; icon?: React.ReactNode }[] = [
  { id: 'all', label: 'Alle' },
  { id: 'movie', label: 'Filme', icon: <Film className="w-3.5 h-3.5" /> },
  { id: 'show', label: 'Serien', icon: <Tv className="w-3.5 h-3.5" /> },
  { id: 'anime', label: 'Anime', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'book', label: 'Bücher', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { id: 'game', label: 'Spiele', icon: <Gamepad2 className="w-3.5 h-3.5" /> },
];

const RADAR_DETECTIONS = [
  {
    id: 'r1',
    source: 'Severance',
    sequel: 'Staffel 3 angekündigt',
    badge: 'Serie',
  },
  {
    id: 'r2',
    source: 'Dune',
    sequel: 'Der Herr des Wüstenplaneten (Band 2)',
    badge: 'Buch',
  },
  {
    id: 'r3',
    source: 'Frieren',
    sequel: 'Staffel 2 bestätigt',
    badge: 'Anime',
  },
];

function PosterArtwork({
  theme,
  title,
  categoryLabel,
  coverUrl,
}: {
  theme: DemoItem['posterTheme'];
  title: string;
  categoryLabel: string;
  coverUrl: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const styles: Record<
    DemoItem['posterTheme'],
    { bg: string; accent: string; badge: string }
  > = {
    severance: {
      bg: 'from-[#0d1f26] via-[#132f38] to-[#081014]',
      accent: 'border-[#7dd3fc]/30',
      badge: 'bg-black/75 text-white border-white/25',
    },
    frieren: {
      bg: 'from-[#0f172a] via-[#172554] to-[#090d16]',
      accent: 'border-sky-300/30',
      badge: 'bg-black/75 text-white border-white/25',
    },
    dune: {
      bg: 'from-[#29170b] via-[#5c2d12] to-[#140a04]',
      accent: 'border-orange-300/30',
      badge: 'bg-black/75 text-white border-white/25',
    },
    elden: {
      bg: 'from-[#1a160c] via-[#3a2f15] to-[#0a0905]',
      accent: 'border-amber-300/35',
      badge: 'bg-black/75 text-white border-white/25',
    },
    bladerunner: {
      bg: 'from-[#18181b] via-[#27272a] to-[#09090b]',
      accent: 'border-rose-300/30',
      badge: 'bg-black/75 text-white border-white/25',
    },
  };

  const s = styles[theme];

  return (
    <div
      className={`relative aspect-[3/4] w-full rounded-lg overflow-hidden bg-gradient-to-br ${s.bg} border border-white/10 p-3 flex flex-col justify-between select-none`}
    >
      {!imgFailed && coverUrl ? (
        <>
          <img
            src={coverUrl}
            alt={title}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/30" />
        </>
      ) : (
        /* Geometric editorial motif fallback */
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {theme === 'severance' && (
          <>
            <div className="absolute inset-x-4 top-8 bottom-12 border border-sky-200/15" />
            <div className="absolute left-1/2 top-8 bottom-12 w-px bg-sky-200/15" />
            <div className="absolute inset-x-4 top-1/2 h-px bg-sky-200/15" />
          </>
        )}
        {theme === 'frieren' && (
          <>
            <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full border border-sky-200/20" />
            <div className="absolute right-5 top-6 w-2 h-2 rounded-full bg-sky-200/70" />
            <div className="absolute left-5 top-12 w-1.5 h-1.5 rounded-full bg-sky-200/50" />
          </>
        )}
        {theme === 'dune' && (
          <>
            <div className="absolute left-1/2 -translate-x-1/2 top-7 w-20 h-20 rounded-full border border-orange-200/25 bg-orange-400/10" />
            <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/60 to-transparent" />
          </>
        )}
        {theme === 'elden' && (
          <>
            <div className="absolute left-1/2 -translate-x-1/2 top-8 w-16 h-16 rounded-full border-2 border-amber-300/30" />
            <div className="absolute left-1/2 -translate-x-1/2 top-12 w-12 h-12 rounded-full border border-amber-300/25" />
          </>
        )}
        {theme === 'bladerunner' && (
          <>
            <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_50%,rgba(0,0,0,0.65)_100%)]" />
            <div className="absolute left-3 right-3 top-1/2 h-px bg-rose-400/35" />
          </>
        )}
        </div>
      )}

      <div className="relative z-10 flex items-center justify-between gap-2 shrink-0">
        <span className="inline-flex items-center px-2 py-0.5 rounded bg-black/80 text-white text-xs font-mono font-semibold uppercase tracking-wider border border-white/25 shadow-sm">
          {categoryLabel}
        </span>
      </div>

      <div className="relative z-10 mt-auto pt-3">
        <p className="font-display font-bold uppercase tracking-tight text-white text-base sm:text-lg leading-tight drop-shadow-sm line-clamp-2">
          {title}
        </p>
      </div>
    </div>
  );
}

export function InteractiveHeroPreview() {
  const [activeFilter, setActiveFilter] = useState<MediaCategory>('all');
  const [items, setItems] = useState<DemoItem[]>(INITIAL_ITEMS);
  const [showRadarDrawer, setShowRadarDrawer] = useState(false);

  const visibleItems =
    activeFilter === 'all'
      ? items
      : items.filter((item) => item.category === activeFilter);

  const hasChanges = items.some(
    (item, idx) => item.current !== INITIAL_ITEMS[idx].current
  );

  const handleIncrement = (id: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextVal = Math.min(item.total, item.current + item.step);
        return { ...item, current: nextVal };
      })
    );
  };

  const handleReset = () => {
    setItems(INITIAL_ITEMS);
  };

  return (
    <div className="w-full rounded-2xl border border-border bg-surface shadow-2xl overflow-hidden text-left">
      {/* Window Chrome */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-border bg-background/80">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-border" />
          <span className="w-2.5 h-2.5 rounded-full bg-border" />
          <span className="w-2.5 h-2.5 rounded-full bg-border" />
          <span className="ml-2 text-xs font-mono text-text-muted truncate">
            omnilist.app — Lokale Bibliothek
          </span>
        </div>

        <div className="flex items-center gap-2">
          {hasChanges && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-mono text-text-muted hover:text-text-primary hover:bg-surfaceHover transition-colors"
              aria-label="Demo-Fortschritt zurücksetzen"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
          <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-border bg-surface text-xs font-mono text-text-muted">
            <Search className="w-3 h-3" />
            <span>Suche</span>
            <kbd className="px-1 py-0.5 rounded bg-background border border-border text-xs text-text-primary">
              Strg+K
            </kbd>
          </div>
        </div>
      </div>

      {/* Acid-Lime Sequel Radar Strip */}
      <div className="bg-[#c8e636] text-[#0a0a0a] px-4 py-2.5 border-b border-black/15">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 text-xs font-mono font-semibold tracking-tight">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="radar-ping absolute inline-flex h-full w-full rounded-full bg-[#0a0a0a] opacity-40" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#0a0a0a]" />
            </span>
            <Radar className="w-3.5 h-3.5 shrink-0" />
            <span>SEQUEL RADAR: 3 NEUE FORTSETZUNGEN ERKANNT</span>
          </div>

          <button
            type="button"
            onClick={() => setShowRadarDrawer((v) => !v)}
            aria-expanded={showRadarDrawer}
            className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 px-3 py-1.5 sm:py-1 rounded-full bg-[#0a0a0a] text-[#c8e636] text-xs font-semibold hover:bg-black/85 transition-colors active:scale-95"
          >
            <span>{showRadarDrawer ? 'Ausblenden' : 'Funde ansehen'}</span>
            {showRadarDrawer ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>
        </div>

        {showRadarDrawer && (
          <div className="mt-2.5 pt-2.5 border-t border-black/15 grid grid-cols-1 sm:grid-cols-3 gap-2">
            {RADAR_DETECTIONS.map((det) => (
              <div
                key={det.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0a0a0a]/90 text-[#f3f3f3] text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold truncate">{det.sequel}</p>
                  <p className="text-xs text-neutral-400 truncate">
                    Basis: {det.source}
                  </p>
                </div>
                <span className="shrink-0 px-1.5 py-0.5 rounded bg-[#c8e636]/15 text-[#c8e636] font-mono text-xs">
                  {det.badge}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="px-4 sm:px-5 pt-4 pb-3 flex flex-wrap items-center justify-between gap-3 border-b border-border/70">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Medienkategorie filtern"
        >
          {FILTERS.map((filter) => {
            const isActive = activeFilter === filter.id;
            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveFilter(filter.id)}
                className={`inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-3.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold transition-all active:scale-95 ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'bg-background text-text-muted border border-border hover:text-text-primary hover:bg-surfaceHover'
                }`}
              >
                {filter.icon}
                <span>{filter.label}</span>
              </button>
            );
          })}
        </div>

        <span className="text-xs font-mono text-text-muted tabular-nums">
          {visibleItems.length} {visibleItems.length === 1 ? 'Eintrag' : 'Einträge'} · klicke +1
        </span>
      </div>

      {/* Media Cards Grid */}
      <div className="p-4 sm:p-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {visibleItems.map((item) => {
            const pct = Math.round((item.current / item.total) * 100);
            const isDone = item.current >= item.total;

            return (
              <div
                key={item.id}
                className="group p-2.5 rounded-xl hover:bg-background/60 flex flex-col justify-between gap-2.5 hover:border-primary/40 transition-colors"
              >
                <div className="space-y-2">
                  <PosterArtwork
                    theme={item.posterTheme}
                    title={item.title}
                    categoryLabel={item.categoryLabel}
                    coverUrl={item.coverUrl}
                  />
                  <div>
                    <p className="text-xs font-bold text-text-primary truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-text-muted truncate">
                      {item.meta}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-1 text-xs font-mono tabular-nums text-text-muted">
                    <span>
                      {item.current}/{item.total} {item.unit}
                    </span>
                    <span className={isDone ? 'text-emerald-700 dark:text-[#c8e636] font-semibold' : ''}>
                      {pct}%
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="h-1.5 w-full rounded-full bg-border/80 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isDone
                          ? 'bg-emerald-600 dark:bg-[#c8e636]'
                          : 'bg-primary dark:bg-[#c8e636]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <button
                    type="button"
                    disabled={isDone}
                    onClick={() => handleIncrement(item.id)}
                    className={`w-full min-h-[44px] sm:min-h-[34px] rounded-lg text-xs font-mono font-semibold inline-flex items-center justify-center gap-1 transition-all active:scale-95 ${
                      isDone
                        ? 'bg-surface border border-border text-text-muted cursor-default'
                        : 'bg-surface hover:bg-surfaceHover border border-border text-text-primary hover:border-primary/50'
                    }`}
                  >
                    {isDone ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-700 dark:text-[#c8e636]" />
                        <span>Abgeschlossen</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3 h-3" />
                        <span>
                          {item.step === 1 ? '1' : `${item.step} ${item.unit}`}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
