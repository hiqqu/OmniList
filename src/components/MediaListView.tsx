'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Star,
  Plus,
  Edit2,
  Trash2,
  Check,
  PackageCheck,
  Clock,
  Trophy,
  Gamepad2,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from 'lucide-react';
import { MediaItem, MediaStatus, GalaxySortKey } from '@/types/media';
import { getMediaTypeBadge, getUnitIncrement, cn } from '@/lib/utils';
import { getMediaCoverFallback } from '@/lib/book-cover';
import { getMediaMetacriticScore, getMetacriticBadgeStyle } from '@/lib/metacritic';
import { getGamePlatformBadges } from '@/lib/game-import';
import { isLiveServiceGame } from '@/lib/live-service';
import { getPosterTransitionName, navigateWithViewTransition } from '@/lib/view-transitions';

const typeProgressColors: Record<MediaItem['type'], string> = {
  movie: 'bg-rose-500',
  show: 'bg-amber-500',
  anime: 'bg-sky-500',
  book: 'bg-orange-500',
  game: 'bg-purple-500',
};

interface MediaListViewProps {
  items: MediaItem[];
  onQuickIncrement: (id: string) => void;
  onUpdateStatus: (id: string, newStatus: MediaStatus) => void;
  onSetRating?: (id: string, rating: number) => void;
  onEdit: (item: MediaItem) => void;
  onDelete: (id: string) => void;
  selectionMode?: boolean;
  selectedIds?: Set<string>;
  onToggleSelect?: (id: string) => void;
  sortBy?: GalaxySortKey;
  sortDirection?: 'asc' | 'desc';
  onHeaderSort?: (key: GalaxySortKey) => void;
}

export const MediaListView: React.FC<MediaListViewProps> = React.memo(({
  items,
  onQuickIncrement,
  onUpdateStatus,
  onSetRating,
  onEdit,
  onDelete,
  selectionMode = false,
  selectedIds,
  onToggleSelect,
  sortBy,
  sortDirection = 'asc',
  onHeaderSort,
}) => {
  const router = useRouter();

  const renderSortHeader = (label: string, key: GalaxySortKey) => {
    if (!onHeaderSort) {
      return <span>{label}</span>;
    }
    const isActive = sortBy === key;
    return (
      <button
        type="button"
        onClick={() => onHeaderSort(key)}
        aria-pressed={isActive}
        className={cn(
          'group inline-flex items-center gap-1 text-left uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded',
          isActive ? 'text-text-primary' : 'text-text-muted hover:text-text-primary'
        )}
      >
        <span>{label}</span>
        {isActive ? (
          sortDirection === 'asc' ? (
            <ArrowUp className="w-3 h-3 shrink-0" />
          ) : (
            <ArrowDown className="w-3 h-3 shrink-0" />
          )
        ) : (
          <ArrowUpDown className="w-3 h-3 shrink-0 opacity-0 group-hover:opacity-60 transition-opacity" />
        )}
      </button>
    );
  };

  return (
    <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-lg">
      {/* Desktop Header */}
      <div className="hidden lg:grid grid-cols-[minmax(0,2.2fr)_125px_145px_minmax(0,1.4fr)_150px_84px] items-center gap-3 px-4 py-2.5 border-b border-border bg-background text-[10px] font-bold uppercase tracking-wider text-text-muted">
        {renderSortHeader('Titel', 'title')}
        {renderSortHeader('Kategorie', 'type')}
        {renderSortHeader('Status', 'status')}
        {renderSortHeader('Fortschritt', 'progress')}
        {renderSortHeader('Bewertung', 'rating')}
        <span className="text-right">Aktionen</span>
      </div>

      <div className="divide-y divide-border md:divide-y-0 md:grid md:grid-cols-2 lg:block lg:divide-y lg:divide-border">
        {items.map((item) => {
          const typeBadge = getMediaTypeBadge(item.type);
          const isGame = item.type === 'game';
          const isLiveService = isGame && isLiveServiceGame(item);
          const platformBadges = isGame ? getGamePlatformBadges(item) : [];
          const metacriticScore = getMediaMetacriticScore(item);
          const metacriticStyle = metacriticScore !== null ? getMetacriticBadgeStyle(metacriticScore) : null;
          const incrementInfo = getUnitIncrement(item.type, item.progress.unit);

          const isSelected = Boolean(selectedIds?.has(item.id));
          const current = isGame ? item.gameTracker?.playtimeHours ?? item.progress.current : item.progress.current;
          const total = item.progress.total || 0;
          const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
          const isCompleted =
            !isLiveService &&
            (item.status === 'completed' ||
              (isGame
                ? Boolean(item.gameTracker?.storyCompleted || item.gameTracker?.completionist100)
                : total > 0 && current >= total));

          const displayCover =
            !item.coverUrl || item.coverUrl.includes('images.unsplash.com')
              ? getMediaCoverFallback(item)
              : item.coverUrl;

          return (
            <div
              key={item.id}
              className={cn(
                'lazy-media-row grid grid-cols-1 lg:grid-cols-[minmax(0,2.2fr)_125px_145px_minmax(0,1.4fr)_150px_84px] items-center gap-3 px-4 py-2.5 md:border-b md:border-r lg:border-r-0 lg:border-b-0 border-border transition-colors hover:bg-surfaceHover',
                isSelected && 'bg-accent/20'
              )}
            >
              {/* Column 1: Cover + Title + Creator + Lists */}
              <div className="flex items-center gap-3 min-w-0">
                {selectionMode && onToggleSelect && (
                  <button
                    type="button"
                    onClick={() => onToggleSelect(item.id)}
                    aria-pressed={isSelected}
                    aria-label={`${item.title} auswählen`}
                    className={cn(
                      'w-11 h-11 sm:w-6 sm:h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                      isSelected
                        ? 'bg-accent border-primary text-accent-foreground'
                        : 'bg-background border-text-muted/50 text-transparent hover:border-primary'
                    )}
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </button>
                )}

                <Link
                  href={`/media/${encodeURIComponent(item.id)}`}
                  onClick={(e) =>
                    navigateWithViewTransition(router, `/media/${encodeURIComponent(item.id)}`, e)
                  }
                  style={{ viewTransitionName: getPosterTransitionName(item.id) }}
                  className="w-10 h-14 rounded-lg overflow-hidden bg-background border border-border shrink-0 block"
                >
                  <img
                    src={displayCover}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = getMediaCoverFallback(item);
                    }}
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Link
                      href={`/media/${encodeURIComponent(item.id)}`}
                      onClick={(e) =>
                        navigateWithViewTransition(router, `/media/${encodeURIComponent(item.id)}`, e)
                      }
                      className="text-sm font-bold text-text-primary hover:underline underline-offset-2 truncate"
                    >
                      {item.title}
                    </Link>
                    {item.isOwned && (
                      <span title="Im Besitz" aria-label="Im Besitz" className="text-emerald-600 dark:text-emerald-400 shrink-0">
                        <PackageCheck className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-text-muted truncate mt-0.5">
                    <span className="truncate">{item.creator || item.releaseDate?.split('-')[0] || '—'}</span>
                    {item.customLists && item.customLists.length > 0 && (
                      <span className="hidden xl:inline-flex items-center gap-1 text-[10px] text-sky-700 dark:text-sky-300 bg-sky-500/10 border border-sky-500/20 px-1.5 py-0.5 rounded-full">
                        {item.customLists[0]}
                        {item.customLists.length > 1 && ` +${item.customLists.length - 1}`}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Column 2: Category & Platform */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border',
                    typeBadge.bgClass,
                    typeBadge.colorClass,
                    typeBadge.borderClass
                  )}
                >
                  {typeBadge.label}
                </span>
                {platformBadges.map((pb) => (
                  <span
                    key={`${pb.service}-${pb.label}`}
                    className={cn(
                      'px-1.5 py-0.5 rounded-full text-[10px] font-bold border inline-flex items-center gap-1',
                      pb.bgClass,
                      pb.colorClass,
                      pb.borderClass
                    )}
                    title={pb.tooltip}
                  >
                    <Gamepad2 className="w-2.5 h-2.5" />
                    {pb.label}
                  </span>
                ))}
              </div>

              {/* Column 3: Inline Status Switcher */}
              <div>
                <select
                  aria-label={`Status für ${item.title}`}
                  value={
                    isLiveService
                      ? item.status === 'planned'
                        ? 'planned'
                        : item.status === 'not_interested'
                        ? 'not_interested'
                        : 'live_service'
                      : item.status
                  }
                  onChange={(e) => {
                    const val = e.target.value as MediaStatus;
                    onUpdateStatus(item.id, val === 'live_service' ? 'in_progress' : val);
                  }}
                  className="w-full bg-background border border-border hover:border-primary rounded-lg px-2 py-1 text-xs font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                >
                  {isLiveService ? (
                    <>
                      <option value="live_service">Live-Service</option>
                      <option value="planned">Geplant</option>
                      <option value="not_interested">Kein Interesse</option>
                    </>
                  ) : (
                    <>
                      <option value="in_progress">Gerade dabei</option>
                      <option value="planned">Geplant</option>
                      <option value="completed">Beendet</option>
                      <option value="paused">Pausiert</option>
                      <option value="dropped">Abgebrochen</option>
                      <option value="not_interested">Kein Interesse</option>
                    </>
                  )}
                </select>
              </div>

              {/* Column 4: Progress & Quick +1 */}
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-[11px] font-medium text-text-primary mb-1 tabular-nums">
                    {isGame ? (
                      <>
                        <span className="flex items-center gap-1 text-text-muted">
                          <Clock className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                          {current} Std.
                        </span>
                        {item.gameTracker?.achievements && item.gameTracker.achievements.total > 0 && (
                          <span className="flex items-center gap-1 text-amber-800 dark:text-amber-300 text-[10px]">
                            <Trophy className="w-3 h-3" />
                            {item.gameTracker.achievements.current}/{item.gameTracker.achievements.total}
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        <span className="text-text-muted">
                          {item.type === 'show' && item.progress.totalSeasons
                            ? `S${item.progress.currentSeason || 1}`
                            : 'Stand'}
                        </span>
                        <span>
                          {current}
                          {total > 0 ? ` / ${total}` : ''}{' '}
                          {item.progress.unit === 'episodes'
                            ? 'Ep.'
                            : item.progress.unit === 'pages'
                            ? 'S.'
                            : item.progress.unit === 'minutes'
                            ? 'Min.'
                            : 'Std.'}
                        </span>
                      </>
                    )}
                  </div>
                  {(isGame || total > 0) && (
                    <div
                      role="progressbar"
                      aria-label={`Fortschritt ${item.title}`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={
                        isGame
                          ? item.gameTracker?.achievements?.total
                            ? Math.min(
                                100,
                                Math.round(
                                  (item.gameTracker.achievements.current / item.gameTracker.achievements.total) * 100
                                )
                              )
                            : isCompleted
                            ? 100
                            : 0
                          : pct
                      }
                      className="w-full h-1.5 bg-background rounded-full overflow-hidden"
                    >
                      <div
                        className={cn(
                          'h-full rounded-full transition-all',
                          isCompleted ? 'bg-emerald-500' : typeProgressColors[item.type]
                        )}
                        style={{
                          width: isGame
                            ? item.gameTracker?.achievements?.total
                              ? `${Math.min(
                                  100,
                                  Math.round(
                                    (item.gameTracker.achievements.current / item.gameTracker.achievements.total) * 100
                                  )
                                )}%`
                              : isCompleted
                              ? '100%'
                              : '0%'
                            : `${pct}%`,
                        }}
                      />
                    </div>
                  )}
                </div>

                {!isCompleted && (
                  <button
                    type="button"
                    onClick={() => onQuickIncrement(item.id)}
                    title={isGame ? '+1 Std. Spielzeit' : incrementInfo.label}
                    aria-label={
                      isGame
                        ? `+1 Std. Spielzeit für ${item.title}`
                        : `Fortschritt ${incrementInfo.label} für ${item.title}`
                    }
                    className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 sm:p-1.5 rounded-lg bg-background hover:bg-surfaceHover border border-border text-text-primary shrink-0 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Column 5: Interactive Stars & Metacritic */}
              <div className="flex items-center gap-1.5">
                {onSetRating && (
                  <div
                    role="radiogroup"
                    aria-label={`Bewertung für ${item.title}`}
                    onKeyDown={(e) => {
                      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
                      const stars = Array.from(
                        e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')
                      );
                      const idx = stars.indexOf(document.activeElement as HTMLButtonElement);
                      if (idx < 0 || stars.length === 0) return;
                      e.preventDefault();
                      const nextIdx =
                        e.key === 'ArrowRight'
                          ? (idx + 1) % stars.length
                          : (idx - 1 + stars.length) % stars.length;
                      stars[nextIdx]?.focus();
                    }}
                    className="flex items-center gap-0.5"
                  >
                    {[1, 2, 3, 4, 5].map((star) => {
                      const activeStar = item.rating ? Math.min(5, Math.max(1, Math.round(item.rating))) : 1;
                      return (
                      <button
                        key={star}
                        type="button"
                        role="radio"
                        tabIndex={star === activeStar ? 0 : -1}
                        aria-checked={Math.round(item.rating || 0) === star}
                        onClick={() => onSetRating(item.id, item.rating === star ? 0 : star)}
                        aria-label={`${star} ${star === 1 ? 'Stern' : 'Sterne'} bewerten`}
                        className="min-w-[40px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-1.5 hover:scale-110 transition-transform rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                      >
                        <Star
                          className={cn(
                            'w-3.5 h-3.5',
                            (item.rating || 0) >= star
                              ? 'fill-amber-500 text-amber-600 dark:fill-amber-400 dark:text-amber-400'
                              : 'text-text-muted/50 hover:text-amber-600 dark:hover:text-amber-300'
                          )}
                        />
                      </button>
                      );
                    })}
                  </div>
                )}
                {metacriticScore !== null && metacriticStyle && (
                  <span
                    className={cn(
                      'px-1.5 py-0.5 rounded text-[10px] font-bold border shrink-0 tabular-nums',
                      metacriticStyle.bgClass,
                      metacriticStyle.colorClass,
                      metacriticStyle.borderClass
                    )}
                    title={`Metacritic: ${metacriticScore}/100`}
                  >
                    M {metacriticScore}
                  </span>
                )}
                {!onSetRating && (!metacriticScore || !metacriticStyle) && (
                  <span className="text-xs text-text-muted">—</span>
                )}
              </div>

              {/* Column 6: Actions */}
              <div className="flex items-center justify-end gap-2 sm:gap-1">
                <button
                  type="button"
                  onClick={() => onEdit(item)}
                  aria-label={`${item.title} bearbeiten`}
                  title="Bearbeiten"
                  className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 sm:p-1.5 rounded-lg text-text-muted hover:text-amber-700 dark:hover:text-amber-300 hover:bg-surfaceHover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  aria-label={`${item.title} in den Papierkorb verschieben`}
                  title="In den Papierkorb verschieben (Rückgängig möglich)"
                  className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 sm:p-1.5 rounded-lg text-text-muted hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
MediaListView.displayName = 'MediaListView';
