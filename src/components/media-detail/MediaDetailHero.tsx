'use client';

import React from 'react';
import {
  Star,
  Plus,
  Minus,
  Check,
  Calendar,
  Clock,
  Film,
  PackageCheck,
  Trophy,
  Gamepad2,
  Infinity,
  ListChecks,
} from 'lucide-react';
import { MediaItem, MediaStatus, MediaType } from '@/types/media';
import { EnrichedMediaDetails } from '@/lib/media-details';
import { getMediaTypeBadge, getMediaStatusBadge, getProgressUnitLabel, cn } from '@/lib/utils';
import { getMediaCoverFallback } from '@/lib/book-cover';
import { getMediaMetacriticScore, getMetacriticBadgeStyle } from '@/lib/metacritic';
import { getGamePlatformBadgeInfo } from '@/lib/game-import';
import { isLiveServiceGame } from '@/lib/live-service';
import { getItemGameConnections } from '@/lib/gaming-sync';
import { getPosterTransitionName } from '@/lib/view-transitions';

interface MediaDetailHeroProps {
  item: MediaItem;
  details: EnrichedMediaDetails;
  hoverRating: number | null;
  onHoverRating: (val: number | null) => void;
  onSetRating: (val: number) => void;
  onIncrement: (amount: number) => void;
  onDecrement: (amount: number) => void;
  onStatusChange: (status: MediaStatus) => void;
  onToggleOwned: () => void;
  onToggleLiveService: () => void;
  onToggleGameStory: () => void;
  onToggleGame100: () => void;
  onToggleGameAchievements: () => void;
}

export const MediaDetailHero: React.FC<MediaDetailHeroProps> = ({
  item,
  details,
  hoverRating,
  onHoverRating,
  onSetRating,
  onIncrement,
  onDecrement,
  onStatusChange,
  onToggleOwned,
  onToggleLiveService,
  onToggleGameStory,
  onToggleGame100,
  onToggleGameAchievements,
}) => {
  const typeBadge = getMediaTypeBadge(item.type);
  const statusBadge = getMediaStatusBadge(item.status);
  const isGame = item.type === 'game';
  const isMovie = item.type === 'movie';
  const isLiveService = isGame && isLiveServiceGame(item);
  const isPsn = item.connectedService === 'psn' || item.external_id?.startsWith('psn:');

  const gamePlaytime = item.gameTracker?.playtimeHours ?? item.progress.current;
  const isGameStoryDone = Boolean(item.gameTracker?.storyCompleted);
  const isGame100Done = Boolean(item.gameTracker?.completionist100);
  const achievements = item.gameTracker?.achievements;
  const isGameAchievementsDone = Boolean(
    item.gameTracker?.allAchievementsCompleted ||
      (achievements && achievements.total > 0 && achievements.current >= achievements.total)
  );

  const currentProgress = item.progress.current;
  const totalProgress = item.progress.total || 0;
  const isCompleted =
    !isLiveService &&
    (item.status === 'completed' ||
      (isGame ? isGame100Done || isGameStoryDone : totalProgress > 0 && currentProgress >= totalProgress));

  const metacriticScore = getMediaMetacriticScore(item);
  const metacriticStyle = metacriticScore !== null ? getMetacriticBadgeStyle(metacriticScore) : null;
  const platformBadge = isGame ? getGamePlatformBadgeInfo(item) : null;

  const displayCover =
    item.coverUrl && !item.coverUrl.includes('images.unsplash.com')
      ? item.coverUrl
      : getMediaCoverFallback(item);
  const backdropUrl = item.bannerUrl || (!item.coverUrl?.includes('images.unsplash.com') ? item.coverUrl : '');

  const typeAccentBorder: Record<MediaType, string> = {
    movie: 'border-rose-500/40 shadow-rose-950/20',
    show: 'border-amber-500/40 shadow-amber-950/20',
    anime: 'border-sky-500/40 shadow-sky-950/20',
    book: 'border-orange-500/40 shadow-orange-950/20',
    game: 'border-purple-500/40 shadow-purple-950/20',
  };

  const typeAccentBg: Record<MediaType, string> = {
    movie: 'bg-rose-600 hover:bg-rose-500 text-white',
    show: 'bg-amber-500 hover:bg-amber-400 text-zinc-950',
    anime: 'bg-sky-500 hover:bg-sky-400 text-zinc-950',
    book: 'bg-orange-700 hover:bg-orange-600 text-white',
    game: 'bg-purple-600 hover:bg-purple-500 text-white',
  };

  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-surface to-background border-b border-border pt-6 sm:pt-8 pb-8 sm:pb-12">
      {/* Banner or Blurred Cover Backdrop */}
      {backdropUrl && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <img
            src={backdropUrl}
            alt=""
            aria-hidden="true"
            className={cn(
              'w-full h-full object-cover object-center scale-105',
              item.bannerUrl ? 'opacity-20 blur-[2px]' : 'opacity-10 blur-2xl'
            )}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/60" />
        </div>
      )}

      <div className="max-w-6xl mx-auto px-3.5 sm:px-6 relative z-10">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6 sm:gap-8">
          {/* Poster Card */}
          <div
            style={{ viewTransitionName: getPosterTransitionName(item.id) }}
            className={cn(
              'w-48 sm:w-56 md:w-64 aspect-poster rounded-2xl overflow-hidden bg-surface border-2 shadow-2xl flex-shrink-0 relative group transition-transform duration-300',
              typeAccentBorder[item.type]
            )}
          >
            <img
              src={displayCover}
              alt={item.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = getMediaCoverFallback(item);
              }}
              onLoad={(e) => {
                const img = e.currentTarget;
                if (img.naturalWidth <= 1 || img.naturalHeight <= 1) {
                  img.src = getMediaCoverFallback(item);
                }
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
            <div className="absolute top-3 left-3">
              <span
                className={cn(
                  'px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase shadow-md backdrop-blur border',
                  typeBadge.bgClass,
                  typeBadge.colorClass,
                  typeBadge.borderClass
                )}
              >
                {typeBadge.label}
              </span>
            </div>
          </div>

          {/* Main Info Column */}
          <div className="flex-1 space-y-4 text-center md:text-left min-w-0">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold uppercase tracking-tight text-text-primary leading-none">
                {item.title}
              </h1>
              {item.originalTitle && item.originalTitle !== item.title && (
                <p className="text-sm font-medium text-text-muted mt-1 italic">
                  Originaltitel: {item.originalTitle}
                </p>
              )}
              {details.tagline && (
                <p className="text-sm text-text-primary mt-2 font-medium">&bdquo;{details.tagline}&ldquo;</p>
              )}
            </div>

            {/* Category & Status Badges */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              {(!isLiveService || item.status === 'planned' || item.status === 'not_interested') && (
                <span
                  className={cn(
                    'text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider whitespace-nowrap shrink-0 flex items-center gap-1.5',
                    statusBadge.bgClass,
                    statusBadge.colorClass
                  )}
                >
                  {statusBadge.label}
                </span>
              )}

              {item.isOwned && (
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0">
                  <PackageCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>Im Besitz</span>
                </span>
              )}

              {item.collection_name && (
                <span className="text-xs font-medium px-3 py-1 rounded-full bg-surfaceHover text-text-primary border border-border">
                  {item.collection_name}
                </span>
              )}

              {item.customLists &&
                item.customLists.map((listName) => (
                  <span
                    key={listName}
                    className="text-xs font-semibold px-2.5 py-1 rounded-full bg-accent/30 text-text-primary border border-primary/30 flex items-center gap-1"
                  >
                    <ListChecks className="w-3 h-3" />
                    {listName}
                  </span>
                ))}

              {platformBadge && (
                <span
                  className={cn(
                    'text-xs font-bold px-3 py-1 rounded-full border flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                    platformBadge.bgClass,
                    platformBadge.colorClass,
                    platformBadge.borderClass
                  )}
                  title={platformBadge.tooltip}
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>
                    {platformBadge.label}
                    {item.gameConnection?.accountUsername ? ` (${item.gameConnection.accountUsername})` : ''}
                  </span>
                </span>
              )}

              {metacriticScore !== null && metacriticStyle && (
                <span
                  className={cn(
                    'text-xs font-bold px-3 py-1 rounded-full border flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                    metacriticStyle.bgClass,
                    metacriticStyle.colorClass,
                    metacriticStyle.borderClass
                  )}
                  title={`Metacritic Score: ${metacriticScore}/100`}
                >
                  <span
                    className={cn(
                      'w-4 h-4 rounded flex items-center justify-center text-[9px] font-black text-black font-mono leading-none',
                      metacriticStyle.badgeBg
                    )}
                  >
                    M
                  </span>
                  <span>Metacritic {metacriticScore}</span>
                </span>
              )}

              {isGame && (achievements || isGameAchievementsDone) && (
                <span
                  className={cn(
                    'text-xs font-bold px-3 py-1 rounded-full border flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0 tabular-nums',
                    isGameAchievementsDone
                      ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-500/40'
                      : 'bg-surfaceHover text-text-primary border-border'
                  )}
                >
                  <Trophy className={cn('w-3.5 h-3.5', isGameAchievementsDone ? 'text-amber-700 dark:text-amber-400' : 'text-text-muted')} />
                  <span>
                    {achievements && achievements.total > 0
                      ? `${isPsn ? 'Trophäen' : 'Erfolge'}: ${achievements.current}/${achievements.total}`
                      : isPsn
                      ? 'Platin (100%)'
                      : '100% Erfolge'}
                  </span>
                </span>
              )}
            </div>

            {/* Metadata Line */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs text-text-muted pt-1">
              {item.releaseDate && (
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-text-muted" />
                  <span>Erschienen: {item.releaseDate.split('-')[0]}</span>
                </div>
              )}
              {details.duration && (
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-text-muted" />
                  <span>{details.duration}</span>
                </div>
              )}
              {details.ageRating && (
                <span className="px-2 py-0.5 rounded bg-surfaceHover text-text-primary font-bold border border-border">
                  {details.ageRating}
                </span>
              )}
              {details.language && <span className="text-text-muted">Sprache: {details.language}</span>}
            </div>

            {/* Ratings Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 max-w-2xl mx-auto md:mx-0">
              <div className="sm:col-span-2 p-3 rounded-xl bg-surface/90 border border-border text-center md:text-left group/rating">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase font-bold text-text-muted block">Eigene Wertung</span>
                  {item.rating !== undefined && item.rating !== null && (
                    <button
                      type="button"
                      onClick={() => onSetRating(0)}
                      className="text-[10px] text-text-muted hover:text-rose-700 dark:hover:text-rose-400 transition-colors opacity-80 hover:opacity-100 shrink-0"
                    >
                      Löschen
                    </button>
                  )}
                </div>
                <div
                  role="radiogroup"
                  aria-label="Eigene Wertung"
                  onKeyDown={(e) => {
                    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
                    const stars = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
                    const idx = stars.indexOf(document.activeElement as HTMLButtonElement);
                    if (idx < 0 || stars.length === 0) return;
                    e.preventDefault();
                    stars[(idx + (e.key === 'ArrowRight' ? 1 : stars.length - 1)) % stars.length]?.focus();
                  }}
                  className="flex items-center justify-center md:justify-start gap-0.5 mt-1"
                >
                  {[1, 2, 3, 4, 5].map((starVal) => {
                    const filled = hoverRating !== null ? hoverRating >= starVal : (item.rating || 0) >= starVal;
                    const activeStar = item.rating ? Math.min(5, Math.max(1, Math.round(item.rating))) : 1;
                    return (
                      <button
                        key={starVal}
                        type="button"
                        role="radio"
                        tabIndex={starVal === activeStar ? 0 : -1}
                        aria-checked={Math.round(item.rating || 0) === starVal}
                        aria-label={`${starVal} von 5 Sternen`}
                        onClick={() => onSetRating(item.rating === starVal ? 0 : starVal)}
                        onMouseEnter={() => onHoverRating(starVal)}
                        onMouseLeave={() => onHoverRating(null)}
                        className="min-w-[44px] min-h-[44px] sm:min-w-[32px] sm:min-h-[32px] flex items-center justify-center rounded-lg hover:scale-110 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                        title={`${starVal} Sterne`}
                      >
                        <Star
                          className={cn(
                            'w-4 h-4 transition-colors',
                            filled ? 'fill-amber-500 text-amber-600 dark:fill-amber-400 dark:text-amber-400' : 'text-text-muted/50 hover:text-text-muted'
                          )}
                        />
                      </button>
                    );
                  })}
                  <span className="text-xs font-bold ml-1 text-text-primary tabular-nums">
                    {hoverRating !== null
                      ? `${hoverRating}.0`
                      : item.rating
                      ? item.rating.toFixed(1)
                      : 'Offen'}
                  </span>
                </div>
              </div>

              {details.scores.critics && (
                <div className="p-3 rounded-xl bg-surface/90 border border-border text-center md:text-left">
                  <span className="text-[10px] uppercase font-bold text-text-muted block truncate">
                    {details.scores.criticsLabel || 'Kritiker-Score'}
                  </span>
                  <span className="text-base font-bold text-amber-700 dark:text-amber-400 block mt-0.5 tabular-nums">
                    {details.scores.critics}
                  </span>
                </div>
              )}

              {details.scores.audience && (
                <div className="p-3 rounded-xl bg-surface/90 border border-border text-center md:text-left">
                  <span className="text-[10px] uppercase font-bold text-text-muted block truncate">
                    {details.scores.audienceLabel || 'Publikum'}
                  </span>
                  <span className="text-base font-bold text-sky-700 dark:text-sky-400 block mt-0.5 tabular-nums">
                    {details.scores.audience}
                  </span>
                </div>
              )}
            </div>

            {/* Multi-Platform Breakdown */}
            {isGame && getItemGameConnections(item).length > 1 && (
              <div className="pt-2">
                <div className="p-3 rounded-2xl bg-surface/90 border border-border max-w-2xl mx-auto md:mx-0 space-y-2">
                  <span className="text-[10px] uppercase font-bold text-text-muted block">
                    Plattformen &amp; Spielzeit (Summe: {gamePlaytime} Std.)
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {getItemGameConnections(item).map((conn, idx) => {
                      const hrs =
                        typeof conn.playtimeHours === 'number'
                          ? conn.playtimeHours
                          : typeof conn.playtimeMinutes === 'number'
                          ? Math.round((conn.playtimeMinutes / 60) * 10) / 10
                          : 0;
                      const label =
                        conn.service === 'psn'
                          ? `${conn.platform || 'PS5'}`
                          : conn.service === 'steam'
                          ? 'Steam (PC)'
                          : 'GOG.com';
                      return (
                        <div
                          key={`${conn.service}-${conn.serviceId || idx}`}
                          className="px-3 py-1.5 rounded-xl bg-background border border-border text-xs flex items-center gap-2 tabular-nums"
                        >
                          <span className="font-bold text-text-primary">{label}</span>
                          <span className="text-text-muted">{hrs} Std.</span>
                          {conn.achievements && conn.achievements.total > 0 && (
                            <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                              · {conn.achievements.current}/{conn.achievements.total}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Interactive Controls Bar */}
            <div className="pt-4 flex flex-wrap items-center justify-center md:justify-start gap-3">
              {isGame ? (
                <>
                  <div className="inline-flex items-center bg-surface border border-border rounded-full p-1 shadow-lg">
                    <div className="px-3 py-1 text-xs font-bold text-text-primary flex items-center gap-1.5 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-purple-700 dark:text-purple-400" />
                      <span className="text-text-primary font-extrabold">{gamePlaytime}</span>
                      <span className="text-text-muted font-medium">Std.</span>
                    </div>
                    <div className="w-px h-4 bg-border" />
                    <button
                      type="button"
                      onClick={() => onDecrement(10)}
                      disabled={gamePlaytime <= 0}
                      aria-label="Spielzeit um 10 Stunden verringern"
                      className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 px-2.5 py-1 rounded-full text-xs font-bold text-text-muted hover:text-text-primary hover:bg-surfaceHover disabled:opacity-30"
                    >
                      -10
                    </button>
                    <button
                      type="button"
                      onClick={() => onDecrement(1)}
                      disabled={gamePlaytime <= 0}
                      aria-label="Spielzeit um 1 Stunde verringern"
                      className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 px-2.5 py-1 rounded-full text-xs font-bold text-text-muted hover:text-text-primary hover:bg-surfaceHover disabled:opacity-30"
                    >
                      -1
                    </button>
                    <div className="w-px h-4 bg-border" />
                    <button
                      type="button"
                      onClick={() => onIncrement(1)}
                      aria-label="Spielzeit um 1 Stunde erhöhen"
                      className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 px-2.5 py-1 rounded-full text-xs font-bold text-text-primary hover:text-text-primary hover:bg-surfaceHover"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => onIncrement(10)}
                      aria-label="Spielzeit um 10 Stunden erhöhen"
                      className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white"
                    >
                      +10
                    </button>
                  </div>

                  <div className="w-full flex flex-wrap items-center justify-center md:justify-start gap-2">
                  {!isLiveService && (
                    <button
                      type="button"
                      aria-pressed={isGameStoryDone}
                      onClick={onToggleGameStory}
                      className={cn(
                        'flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-full text-xs font-bold border transition-all active:scale-95',
                        isGameStoryDone
                          ? 'bg-purple-500/20 text-purple-800 dark:text-purple-300 border-purple-500/40'
                          : 'bg-surface text-text-muted hover:text-text-primary border-border'
                      )}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Story {isGameStoryDone ? '✓' : ''}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    aria-pressed={isGame100Done}
                    onClick={onToggleGame100}
                    className={cn(
                      'flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-full text-xs font-bold border transition-all active:scale-95',
                      isGame100Done
                        ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-500/40'
                        : 'bg-surface text-text-muted hover:text-text-primary border-border'
                    )}
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>100% {isGame100Done ? '✓' : ''}</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={isGameAchievementsDone}
                    onClick={onToggleGameAchievements}
                    className={cn(
                      'flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-full text-xs font-bold border transition-all active:scale-95',
                      isGameAchievementsDone
                        ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-500/40'
                        : 'bg-surface text-text-muted hover:text-text-primary border-border'
                    )}
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>{isPsn ? 'Trophäen' : 'Erfolge'} {isGameAchievementsDone ? '✓' : ''}</span>
                  </button>
                  </div>
                </>
              ) : isMovie ? (
                <div className="inline-flex items-center bg-surface border border-border rounded-full p-1 shadow-lg">
                  <div className="px-3 py-1 text-xs font-bold text-text-primary tabular-nums">
                    <span className="text-text-primary font-extrabold">{currentProgress}</span>
                    {totalProgress > 0 && <span className="text-text-muted"> / {totalProgress}</span>}{' '}
                    <span className="text-text-muted font-medium">Min.</span>
                  </div>
                  <div className="w-px h-4 bg-border" />
                  <button
                    type="button"
                    onClick={() => onDecrement(15)}
                    disabled={currentProgress <= 0}
                    aria-label="Fortschritt um 15 Minuten verringern"
                    className="px-2.5 py-1 rounded-full text-xs font-bold text-text-muted hover:text-text-primary hover:bg-surfaceHover disabled:opacity-30"
                  >
                    <Minus className="w-3.5 h-3.5 inline mr-0.5" />
                    15
                  </button>
                  <button
                    type="button"
                    onClick={() => onIncrement(15)}
                    disabled={isCompleted}
                    aria-label="Fortschritt um 15 Minuten erhöhen"
                    className={cn(
                      'px-3 py-1 rounded-full text-xs font-bold transition-all',
                      isCompleted ? 'opacity-30 bg-surfaceHover text-text-muted' : typeAccentBg.movie
                    )}
                  >
                    <Plus className="w-3.5 h-3.5 inline mr-0.5" />
                    15 Min.
                  </button>
                </div>
              ) : (
                <>
                  {item.type === 'show' && item.progress.totalSeasons && (
                    <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-xs font-bold shadow-sm">
                      <Film className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                      <span>
                        Staffel {item.progress.currentSeason || 1} von {item.progress.totalSeasons}
                      </span>
                    </div>
                  )}

                  <div className="inline-flex items-center bg-surface border border-border rounded-full p-1 shadow-lg">
                    <div className="px-3 py-1 text-xs font-bold text-text-primary tabular-nums">
                      <span className="text-text-primary font-extrabold">{currentProgress}</span>
                      {totalProgress > 0 && <span className="text-text-muted"> / {totalProgress}</span>}{' '}
                      <span className="text-text-muted font-medium">
                        {getProgressUnitLabel(item.type, item.progress.unit)}
                      </span>
                    </div>
                    <div className="w-px h-4 bg-border" />
                    <button
                      type="button"
                      onClick={() => onDecrement(10)}
                      disabled={currentProgress <= 0}
                      aria-label={`Fortschritt um 10 ${getProgressUnitLabel(item.type, item.progress.unit)} verringern`}
                      className="px-2.5 py-1 rounded-full text-xs font-bold text-text-muted hover:text-text-primary hover:bg-surfaceHover disabled:opacity-30"
                    >
                      -10
                    </button>
                    <button
                      type="button"
                      onClick={() => onDecrement(1)}
                      disabled={currentProgress <= 0}
                      aria-label={`Fortschritt um 1 ${getProgressUnitLabel(item.type, item.progress.unit)} verringern`}
                      className="px-2.5 py-1 rounded-full text-xs font-bold text-text-muted hover:text-text-primary hover:bg-surfaceHover disabled:opacity-30"
                    >
                      -1
                    </button>
                    <div className="w-px h-4 bg-border" />
                    <button
                      type="button"
                      onClick={() => onIncrement(1)}
                      disabled={isCompleted}
                      aria-label={`Fortschritt um 1 ${getProgressUnitLabel(item.type, item.progress.unit)} erhöhen`}
                      className="px-2.5 py-1 rounded-full text-xs font-bold text-text-primary hover:text-text-primary hover:bg-surfaceHover disabled:opacity-30"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => onIncrement(10)}
                      disabled={isCompleted}
                      aria-label={`Fortschritt um 10 ${getProgressUnitLabel(item.type, item.progress.unit)} erhöhen`}
                      className={cn(
                        'px-3 py-1 rounded-full text-xs font-bold transition-all shadow-sm',
                        isCompleted ? 'opacity-30 cursor-default bg-surfaceHover text-text-muted' : typeAccentBg[item.type]
                      )}
                    >
                      +10
                    </button>
                  </div>
                </>
              )}

              {/* Status Switcher */}
              {isLiveService ? (
                <select
                  aria-label="Status wählen"
                  value={item.status === 'planned' ? 'planned' : item.status === 'not_interested' ? 'not_interested' : 'in_progress'}
                  onChange={(e) => onStatusChange(e.target.value as MediaStatus)}
                  className="bg-surface text-text-primary border border-cyan-500/40 rounded-full px-4 py-2 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer"
                >
                  <option value="in_progress">Live-Service (Aktiv)</option>
                  <option value="planned">Geplant</option>
                  <option value="not_interested">Kein Interesse</option>
                </select>
              ) : (
                <select
                  aria-label="Status wählen"
                  value={item.status === 'owned' ? 'planned' : item.status}
                  onChange={(e) => onStatusChange(e.target.value as MediaStatus)}
                  className="bg-surface text-text-primary border border-border rounded-full px-4 py-2 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer"
                >
                  <option value="in_progress">Gerade dabei</option>
                  <option value="planned">Geplant</option>
                  <option value="completed">Beendet</option>
                  <option value="paused">Pausiert</option>
                  <option value="dropped">Abgebrochen</option>
                  <option value="not_interested">Kein Interesse</option>
                </select>
              )}

              {isGame && (
                <button
                  type="button"
                  aria-pressed={isLiveService}
                  onClick={onToggleLiveService}
                  className={cn(
                    'flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold border transition-all active:scale-95',
                    isLiveService
                      ? 'bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 border-cyan-500/40'
                      : 'bg-surface text-text-muted hover:text-text-primary border-border'
                  )}
                >
                  <Infinity className={cn('w-4 h-4', isLiveService ? 'text-cyan-700 dark:text-cyan-400' : 'text-text-muted')} />
                  <span>{isLiveService ? 'Live-Service (Aktiv)' : 'Live-Service'}</span>
                </button>
              )}

              <button
                type="button"
                aria-pressed={Boolean(item.isOwned)}
                onClick={onToggleOwned}
                className={cn(
                  'flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold border transition-all active:scale-95',
                  item.isOwned
                    ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-500/40 shadow-sm'
                    : 'bg-surface text-text-muted hover:text-text-primary border-border'
                )}
              >
                <PackageCheck className={cn('w-4 h-4', item.isOwned ? 'text-emerald-700 dark:text-emerald-400' : 'text-text-muted')} />
                <span>{item.isOwned ? 'Im Besitz' : 'Im Besitz markieren'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
