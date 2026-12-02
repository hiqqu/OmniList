'use client';

import React from 'react';
import Link from 'next/link';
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
} from 'lucide-react';
import { MediaItem, MediaStatus } from '@/types/media';
import { getMediaTypeBadge, getUnitIncrement, cn } from '@/lib/utils';
import { getMediaCoverFallback } from '@/lib/book-cover';
import { getMediaMetacriticScore, getMetacriticBadgeStyle } from '@/lib/metacritic';
import { getGamePlatformBadgeInfo } from '@/lib/game-import';
import { isLiveServiceGame } from '@/lib/live-service';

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
}

export const MediaListView: React.FC<MediaListViewProps> = ({
  items,
  onQuickIncrement,
  onUpdateStatus,
  onSetRating,
  onEdit,
  onDelete,
  selectionMode = false,
  selectedIds,
  onToggleSelect,
}) => {
  return (
    <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-lg">
      {/* Desktop Header */}
      <div className="hidden md:grid grid-cols-[minmax(0,2.4fr)_130px_145px_minmax(0,1.4fr)_125px_84px] items-center gap-3 px-4 py-2.5 border-b border-border bg-background text-[10px] font-bold uppercase tracking-wider text-text-muted">
        <span>Titel</span>
        <span>Kategorie</span>
        <span>Status</span>
        <span>Fortschritt</span>
        <span>Bewertung</span>
        <span className="text-right">Aktionen</span>
      </div>

      <div className="divide-y divide-border">
        {items.map((item) => {
          const typeBadge = getMediaTypeBadge(item.type);
          const isGame = item.type === 'game';
          const isLiveService = isGame && isLiveServiceGame(item);
          const platformBadge = isGame ? getGamePlatformBadgeInfo(item) : null;
          const metacriticScore = getMediaMetacriticScore(item);
          const metacriticStyle = metacriticScore !== null ? getMetacriticBadgeStyle(metacriticScore) : null;
          const incrementInfo = getUnitIncrement(item.type, item.progress.unit);

          const isSelected = Boolean(selectedIds?.has(item.id));
          const current = isGame ? item.gameTracker?.playtimeHours ?? item.progress.current : item.progress.current;
          const total = item.progress.total || 0;
          const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
          const isCompleted =
            !isLiveService &&
            (item.status === 'completed' || (total > 0 && current >= total && !isGame));

          const displayCover =
            !item.coverUrl || item.coverUrl.includes('images.unsplash.com')
              ? getMediaCoverFallback(item)
              : item.coverUrl;

          return (
            <div
              key={item.id}
              className={cn(
                'grid grid-cols-1 md:grid-cols-[minmax(0,2.4fr)_130px_145px_minmax(0,1.4fr)_125px_84px] items-center gap-3 px-4 py-2.5 transition-colors hover:bg-surfaceHover',
                isSelected && 'bg-sky-500/10'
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
                      'w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70',
                      isSelected
                        ? 'bg-sky-500 border-sky-400 text-white'
                        : 'bg-background border-zinc-500 text-transparent hover:border-zinc-300'
                    )}
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </button>
                )}

                <Link
                  href={`/media/${encodeURIComponent(item.id)}`}
                  className="w-10 h-14 rounded-lg overflow-hidden bg-background border border-border shrink-0 block"
                >
                  <img
                    src={displayCover}
                    alt={item.title}
                    loading="lazy"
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
                      className="text-sm font-bold text-text-primary hover:text-text-primary truncate"
                    >
                      {item.title}
                    </Link>
                    {item.isOwned && (
                      <span title="Im Besitz" className="text-emerald-400 shrink-0">
                        <PackageCheck className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-text-muted truncate mt-0.5">
                    <span className="truncate">{item.creator || item.releaseDate?.split('-')[0] || '—'}</span>
                    {item.customLists && item.customLists.length > 0 && (
                      <span className="hidden xl:inline-flex items-center gap-1 text-[10px] text-sky-300 bg-sky-500/10 border border-sky-500/20 px-1.5 py-0.2 rounded-full">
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
                {platformBadge && (
                  <span
                    className={cn(
                      'px-1.5 py-0.5 rounded-full text-[10px] font-bold border inline-flex items-center gap-1',
                      platformBadge.bgClass,
                      platformBadge.colorClass,
                      platformBadge.borderClass
                    )}
                  >
                    <Gamepad2 className="w-2.5 h-2.5" />
                    {platformBadge.label}
                  </span>
                )}
              </div>

              {/* Column 3: Inline Status Switcher */}
              <div>
                <select
                  aria-label={`Status für ${item.title}`}
                  value={isLiveService && item.status !== 'planned' ? 'live_service' : item.status}
                  onChange={(e) => {
                    const val = e.target.value as MediaStatus;
                    onUpdateStatus(item.id, val === 'live_service' ? 'in_progress' : val);
                  }}
                  className="w-full bg-background border border-border hover:border-zinc-500 rounded-lg px-2 py-1 text-xs font-medium text-text-primary focus:outline-none focus:border-zinc-400"
                >
                  <option value="in_progress">Gerade dabei</option>
                  <option value="planned">Geplant</option>
                  <option value="completed">Beendet</option>
                  <option value="paused">Pausiert</option>
                  <option value="dropped">Abgebrochen</option>
                  <option value="not_interested">Kein Interesse</option>
                  {isLiveService && <option value="live_service">Live-Service</option>}
                </select>
              </div>

              {/* Column 4: Progress & Quick +1 */}
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-[11px] font-medium text-text-primary mb-1 tabular-nums">
                    {isGame ? (
                      <>
                        <span className="flex items-center gap-1 text-text-muted">
                          <Clock className="w-3 h-3 text-purple-400" />
                          {current} Std.
                        </span>
                        {item.gameTracker?.achievements && item.gameTracker.achievements.total > 0 && (
                          <span className="flex items-center gap-1 text-amber-300 text-[10px]">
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
                  <div className="w-full h-1.5 bg-background rounded-full overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        isCompleted ? 'bg-emerald-400' : isGame ? 'bg-purple-500' : 'bg-sky-500'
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
                            : `${Math.min(100, Math.max(8, current * 2))}%`
                          : `${total > 0 ? pct : Math.min(100, current * 5)}%`,
                      }}
                    />
                  </div>
                </div>

                {!isGame && !isCompleted && (
                  <button
                    type="button"
                    onClick={() => onQuickIncrement(item.id)}
                    title={incrementInfo.label}
                    className="p-1.5 rounded-lg bg-background hover:bg-surfaceHover border border-border text-text-primary shrink-0 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Column 5: Interactive Stars / Metacritic */}
              <div className="flex items-center gap-1.5">
                {onSetRating ? (
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => onSetRating(item.id, item.rating === star ? 0 : star)}
                        aria-label={`${star} Sterne bewerten`}
                        className="p-0.5 hover:scale-110 transition-transform"
                      >
                        <Star
                          className={cn(
                            'w-3.5 h-3.5',
                            (item.rating || 0) >= star
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-zinc-700 hover:text-amber-300'
                          )}
                        />
                      </button>
                    ))}
                  </div>
                ) : metacriticScore !== null && metacriticStyle ? (
                  <span
                    className={cn(
                      'px-2 py-0.5 rounded text-[10px] font-bold border',
                      metacriticStyle.bgClass,
                      metacriticStyle.colorClass,
                      metacriticStyle.borderClass
                    )}
                  >
                    M {metacriticScore}
                  </span>
                ) : (
                  <span className="text-xs text-text-muted">—</span>
                )}
              </div>

              {/* Column 6: Actions */}
              <div className="flex items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={() => onEdit(item)}
                  aria-label={`${item.title} bearbeiten`}
                  title="Bearbeiten"
                  className="p-1.5 rounded-lg text-text-muted hover:text-amber-300 hover:bg-surfaceHover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  aria-label={`${item.title} in den Papierkorb verschieben`}
                  title="In den Papierkorb verschieben (Rückgängig möglich)"
                  className="p-1.5 rounded-lg text-text-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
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
};
