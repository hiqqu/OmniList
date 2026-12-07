'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Star,
  Plus,
  Minus,
  MoreVertical,
  Edit2,
  Trash2,
  BookmarkCheck,
  PlayCircle,
  PauseCircle,
  PackageCheck,
  Info,
  Check,
  Clock,
  Trophy,
  XCircle,
  Gamepad2,
  Infinity,
  Ban,
  Users,
} from 'lucide-react';
import { MediaItem, MediaStatus, MediaType } from '@/types/media';
import { getMediaTypeBadge, getMediaStatusBadge, getUnitIncrement, cn } from '@/lib/utils';
import { getMediaCoverFallback } from '@/lib/book-cover';
import { getMediaMetacriticScore, getMetacriticBadgeStyle } from '@/lib/metacritic';
import { isLiveServiceGame } from '@/lib/live-service';
import { getGamePlatformBadges } from '@/lib/game-import';
import { getPosterTransitionName, navigateWithViewTransition } from '@/lib/view-transitions';

interface MediaCardProps {
  item: MediaItem;
  onQuickIncrement: (id: string) => void;
  onQuickDecrement?: (id: string) => void;
  onUpdateStatus: (id: string, newStatus: MediaStatus) => void;
  onSetRating?: (id: string, rating: number) => void;
  onToggleOwned?: (id: string) => void;
  onEdit: (item: MediaItem) => void;
  onDelete: (id: string) => void;
  selectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelect?: (id: string) => void;
  hideTypeBadge?: boolean;
}

export const MediaCard: React.FC<MediaCardProps> = React.memo(({
  item,
  onQuickIncrement,
  onQuickDecrement,
  onUpdateStatus,
  onSetRating,
  onToggleOwned,
  onEdit,
  onDelete,
  selectionMode = false,
  isSelected = false,
  onToggleSelect,
  hideTypeBadge = false,
}) => {
  const router = useRouter();
  const [showMenu, setShowMenu] = React.useState(false);
  const menuTriggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showMenu) return;
    const firstItem = menuRef.current?.querySelector<HTMLElement>('[role="menuitem"], [data-menu-focus="true"]');
    firstItem?.focus();

    const handleMenuKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setShowMenu(false);
        menuTriggerRef.current?.focus();
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (document.activeElement?.tagName === 'SELECT') return;
        const items = Array.from(
          menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"], [data-menu-focus="true"]') || []
        );
        if (items.length === 0) return;
        e.preventDefault();
        const currentIdx = items.indexOf(document.activeElement as HTMLElement);
        const nextIdx =
          e.key === 'ArrowDown'
            ? currentIdx < 0
              ? 0
              : (currentIdx + 1) % items.length
            : currentIdx <= 0
            ? items.length - 1
            : currentIdx - 1;
        items[nextIdx]?.focus();
      }
    };
    window.addEventListener('keydown', handleMenuKey);
    return () => window.removeEventListener('keydown', handleMenuKey);
  }, [showMenu]);

  const closeMenuAndRestoreFocus = () => {
    setShowMenu(false);
    requestAnimationFrame(() => menuTriggerRef.current?.focus());
  };

  const typeBadge = getMediaTypeBadge(item.type);
  const statusBadge = getMediaStatusBadge(item.status);
  const incrementInfo = getUnitIncrement(item.type, item.progress.unit);

  const isGame = item.type === 'game';
  const isMovie = item.type === 'movie';
  const gamePlaytime = item.gameTracker?.playtimeHours ?? item.progress.current;
  const isGameStoryDone = Boolean(item.gameTracker?.storyCompleted);
  const isGame100Done = Boolean(item.gameTracker?.completionist100);
  const achievements = item.gameTracker?.achievements;
  const isGameAchievementsDone = Boolean(
    item.gameTracker?.allAchievementsCompleted ||
      (achievements && achievements.total > 0 && achievements.current >= achievements.total)
  );
  const achievementPercentage =
    achievements && achievements.total > 0
      ? Math.round((achievements.current / achievements.total) * 100)
      : isGameAchievementsDone
      ? 100
      : 0;
  const isPsn = item.connectedService === 'psn' || item.external_id?.startsWith('psn:');

  const metacriticScore = getMediaMetacriticScore(item);
  const metacriticStyle = metacriticScore !== null ? getMetacriticBadgeStyle(metacriticScore) : null;
  const isLiveService = isGame && isLiveServiceGame(item);

  const currentProgress = item.progress.current;
  const totalProgress = item.progress.total || 0;
  const percentage = totalProgress > 0 ? Math.min(100, Math.round((currentProgress / totalProgress) * 100)) : 0;
  const isCompleted =
    !isLiveService &&
    (item.status === 'completed' ||
      (isGame ? isGame100Done || isGameStoryDone : totalProgress > 0 && currentProgress >= totalProgress));

  const platformBadges = isGame ? getGamePlatformBadges(item) : [];

  const isStockOrEmptyCover = !item.coverUrl || item.coverUrl.includes('images.unsplash.com');
  const displayCover = isStockOrEmptyCover ? getMediaCoverFallback(item) : item.coverUrl;

  const typeButtonStyles: Record<MediaType, string> = {
    movie: 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950/40',
    show: 'bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-amber-950/40',
    anime: 'bg-sky-500 hover:bg-sky-400 text-zinc-950 shadow-sky-950/40',
    book: 'bg-orange-700 hover:bg-orange-600 text-white shadow-orange-950/40',
    game: 'bg-purple-600 hover:bg-purple-500 text-white shadow-purple-950/40',
  };

  const typeProgressColors: Record<MediaType, string> = {
    movie: 'bg-rose-500',
    show: 'bg-amber-500',
    anime: 'bg-sky-500',
    book: 'bg-orange-500',
    game: 'bg-purple-500',
  };

  const typeTextHover: Record<MediaType, string> = {
    movie: 'group-hover:text-rose-600 dark:group-hover:text-rose-400',
    show: 'group-hover:text-amber-600 dark:group-hover:text-amber-400',
    anime: 'group-hover:text-sky-600 dark:group-hover:text-sky-400',
    book: 'group-hover:text-orange-600 dark:group-hover:text-orange-400',
    game: 'group-hover:text-purple-600 dark:group-hover:text-purple-400',
  };

  // Single primary score pill (avoids badge clutter while preserving full score tooltip)
  const scoreTooltipParts: string[] = [];
  if (item.rating && item.rating > 0) scoreTooltipParts.push(`Eigene Wertung: ${item.rating.toFixed(1)}/5`);
  if (metacriticScore !== null) scoreTooltipParts.push(`Metacritic: ${metacriticScore}/100`);
  if (item.communityRating) {
    const commLabel =
      item.type === 'anime'
        ? `${item.communityRating > 10 ? Math.round(item.communityRating) : Math.round(item.communityRating * 10)}%`
        : `${item.communityRating.toFixed(1)}/5`;
    scoreTooltipParts.push(`Community: ${commLabel}`);
  }
  const combinedScoreTooltip = scoreTooltipParts.join(' • ');

  return (
    <div
      className={cn(
        'group relative flex flex-col h-full bg-surface rounded-2xl border transition-all duration-300',
        isSelected
          ? 'border-primary ring-2 ring-accent shadow-xl'
          : 'border-border hover:border-zinc-500/50 hover:shadow-2xl',
        showMenu ? 'z-50' : 'lazy-media-item overflow-hidden media-card-contain'
      )}
    >
      {/* Zone 1: 2:3 Poster */}
      <div
        className="relative aspect-poster w-full bg-background overflow-hidden rounded-t-2xl shrink-0"
        style={{ viewTransitionName: getPosterTransitionName(item.id) }}
      >
        {selectionMode && onToggleSelect ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => onToggleSelect(item.id)}
            className="block w-full h-full cursor-pointer text-left"
            aria-label={`${item.title} auswählen`}
          >
            <img
              src={displayCover}
              alt={item.title}
              loading="lazy"
              decoding="async"
              className={cn(
                'w-full h-full object-cover object-center transition-transform duration-500',
                isSelected ? 'opacity-80 scale-[1.02]' : 'group-hover:scale-105'
              )}
              onError={(e) => {
                (e.target as HTMLImageElement).src = getMediaCoverFallback(item);
              }}
            />
          </button>
        ) : (
          <Link
            href={`/media/${encodeURIComponent(item.id)}`}
            onClick={(e) =>
              navigateWithViewTransition(router, `/media/${encodeURIComponent(item.id)}`, e)
            }
            className="block w-full h-full cursor-pointer"
          >
            <img
              src={displayCover}
              alt={item.title}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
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
          </Link>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-black/20 pointer-events-none" />

        {/* Top Bar: Type Pill / Selection Checkbox + Owned Icon + Menu */}
        <div className="absolute top-2 left-2 right-2 sm:top-2.5 sm:left-2.5 sm:right-2.5 flex items-center justify-between gap-1 z-20">
          {selectionMode && onToggleSelect ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onToggleSelect(item.id)}
                aria-pressed={isSelected}
                aria-label={`${item.title} auswählen`}
                className={cn(
                  'w-11 h-11 sm:w-7 sm:h-7 rounded-lg border-2 flex items-center justify-center shadow-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                  isSelected
                    ? 'bg-accent border-primary text-accent-foreground'
                    : 'bg-background/90 border-zinc-400 text-transparent hover:border-primary'
                )}
              >
                <Check className="w-4 h-4 sm:w-3.5 sm:h-3.5 stroke-[3]" />
              </button>
              {!hideTypeBadge && (
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold tracking-wider uppercase shadow-md backdrop-blur border',
                    typeBadge.bgClass,
                    typeBadge.colorClass,
                    typeBadge.borderClass
                  )}
                >
                  {typeBadge.label}
                </span>
              )}
            </div>
          ) : !hideTypeBadge ? (
            <span
              className={cn(
                'px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold tracking-wider uppercase shadow-md backdrop-blur border',
                typeBadge.bgClass,
                typeBadge.colorClass,
                typeBadge.borderClass
              )}
            >
              {typeBadge.label}
            </span>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-1">
            {item.isOwned && (
              <span
                className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-zinc-950/80 border border-emerald-400/50 text-emerald-300 flex items-center justify-center backdrop-blur-sm"
                title="Im Besitz"
                aria-label="Im Besitz"
              >
                <PackageCheck className="w-3.5 h-3.5" />
              </span>
            )}
            <button
              ref={menuTriggerRef}
              type="button"
              onClick={() => setShowMenu((prev) => !prev)}
              aria-expanded={showMenu}
              aria-haspopup="menu"
              aria-label={`Aktionen für ${item.title}`}
              className="w-11 h-11 sm:w-8 sm:h-8 rounded-full bg-black/75 hover:bg-black/90 text-white border border-white/25 shadow-md flex items-center justify-center backdrop-blur-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bottom-Right Quick Increment Pill (hidden in selection mode or when completed) */}
        {!selectionMode && !isCompleted && (
          <div
            className={cn(
              'absolute bottom-2 right-2 sm:bottom-2.5 sm:right-2.5 z-10 transition-opacity duration-200',
              showMenu && 'opacity-0 pointer-events-none'
            )}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickIncrement(item.id);
              }}
              aria-label={
                isGame
                  ? `+1 Std. Spielzeit für ${item.title}`
                  : `Fortschritt ${incrementInfo.label} für ${item.title}`
              }
              title={isGame ? '+1 Std. Spielzeit' : `Schnell-Fortschritt (${incrementInfo.label})`}
              className={cn(
                'flex items-center gap-1 min-h-[44px] sm:min-h-0 px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-full font-bold text-[11px] sm:text-xs shadow-lg backdrop-blur transition-all active:scale-95 hover:scale-105',
                typeButtonStyles[item.type]
              )}
            >
              <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.5]" />
              <span>{isGame ? '1 Std.' : incrementInfo.label.replace(/^\+/, '')}</span>
            </button>
          </div>
        )}
      </div>

      {/* Context Dropdown Menu (Bottom Sheet on Mobile, Popover on Desktop) */}
      {showMenu && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 sm:bg-transparent"
            onClick={closeMenuAndRestoreFocus}
          />
          <div
            ref={menuRef}
            role="menu"
            aria-label={`Aktionen für ${item.title}`}
            className="fixed inset-x-3 bottom-20 sm:inset-auto sm:absolute sm:right-2 sm:top-11 w-auto sm:w-52 max-h-80 overflow-y-auto rounded-2xl sm:rounded-xl bg-surface border border-border shadow-2xl py-2 sm:py-1.5 z-50 text-xs"
          >
            {onSetRating && (
              <div className="px-3 py-1.5 border-b border-border">
                <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                  Schnellwertung
                </span>
                <div
                  role="radiogroup"
                  aria-label="Schnellwertung"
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
                  className="flex items-center gap-1"
                >
                  {[1, 2, 3, 4, 5].map((star) => {
                    const activeStar = item.rating ? Math.min(5, Math.max(1, Math.round(item.rating))) : 1;
                    return (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      tabIndex={star === activeStar ? 0 : -1}
                      data-menu-focus={star === activeStar ? 'true' : undefined}
                      aria-checked={Math.round(item.rating || 0) === star}
                      onClick={() => {
                        onSetRating(item.id, item.rating === star ? 0 : star);
                        closeMenuAndRestoreFocus();
                      }}
                      className="p-1.5 rounded hover:scale-110 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                      title={`${star} von 5 Sternen`}
                      aria-label={`${star} von 5 Sternen`}
                    >
                      <Star
                        className={cn(
                          'w-3.5 h-3.5',
                          (item.rating || 0) >= star
                            ? 'fill-amber-500 text-amber-600 dark:fill-amber-400 dark:text-amber-400'
                            : 'text-text-muted/60 hover:text-amber-600 dark:hover:text-amber-300'
                        )}
                      />
                    </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="px-3 py-2 border-b border-border">
              <label
                htmlFor={`card-status-${item.id}`}
                className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1"
              >
                Status
              </label>
              <select
                id={`card-status-${item.id}`}
                data-menu-focus="true"
                value={isGame && isLiveService && item.status !== 'planned' && item.status !== 'not_interested' ? 'in_progress' : item.status}
                onChange={(e) => {
                  onUpdateStatus(item.id, e.target.value as MediaStatus);
                  closeMenuAndRestoreFocus();
                }}
                className="w-full bg-background border border-border focus:border-primary rounded-lg px-2 py-1 text-xs font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              >
                {isGame && isLiveService ? (
                  <>
                    <option value="in_progress">Live-Service</option>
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

            {onToggleOwned && (
              <button
                type="button"
                role="menuitem"
                onClick={() => { onToggleOwned(item.id); closeMenuAndRestoreFocus(); }}
                className={cn(
                  'w-full px-3 py-1.5 flex items-center justify-between hover:bg-surfaceHover text-left transition-colors',
                  item.isOwned ? 'text-emerald-700 dark:text-emerald-300 font-semibold' : 'text-text-primary'
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <PackageCheck className={cn('w-3.5 h-3.5 shrink-0', item.isOwned ? 'text-emerald-600 dark:text-emerald-400' : 'text-text-muted')} />
                  <span className="truncate">Im Besitz</span>
                </div>
                <span className={cn('text-[10px] font-bold', item.isOwned ? 'text-emerald-700 dark:text-emerald-300' : 'text-text-muted')}>
                  {item.isOwned ? 'Ja ✓' : 'Nein'}
                </span>
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={() => { onQuickIncrement(item.id); closeMenuAndRestoreFocus(); }}
              className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-surfaceHover text-left text-text-primary"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="truncate">
                {isGame ? '+1 Std. Spielzeit' : `Fortschritt ${incrementInfo.label}`}
              </span>
            </button>

            {onQuickDecrement && currentProgress > 0 && (
              <button
                type="button"
                role="menuitem"
                onClick={() => { onQuickDecrement(item.id); closeMenuAndRestoreFocus(); }}
                className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-surfaceHover text-left text-text-primary"
              >
                <Minus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="truncate">
                  {isGame ? '-1 Std. Spielzeit' : `Fortschritt ${incrementInfo.label.replace('+', '-')}`}
                </span>
              </button>
            )}

            <div className="my-1 border-t border-border" />

            <Link
              href={`/media/${encodeURIComponent(item.id)}`}
              role="menuitem"
              onClick={() => setShowMenu(false)}
              className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-surfaceHover text-left text-text-primary"
            >
              <Info className="w-3.5 h-3.5 text-text-muted shrink-0" />
              <span className="truncate">Details öffnen</span>
            </Link>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                menuTriggerRef.current?.focus();
                setShowMenu(false);
                onEdit(item);
              }}
              className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-surfaceHover text-left text-text-primary"
            >
              <Edit2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Bearbeiten</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => { onDelete(item.id); setShowMenu(false); }}
              title="In den Papierkorb verschieben (Rückgängig möglich)"
              aria-label={`${item.title} in den Papierkorb verschieben`}
              className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-rose-500/20 text-left text-rose-700 dark:text-rose-400"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>In den Papierkorb</span>
            </button>
          </div>
        </>
      )}

      {/* Zone 2 & 3: Info + Progress */}
      <div className="p-2.5 sm:p-3.5 flex flex-col flex-1 justify-between gap-2 bg-surface rounded-b-2xl">
        <div className="space-y-1.5">
          <div>
            {selectionMode && onToggleSelect ? (
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => onToggleSelect(item.id)}
                className={cn(
                  'font-bold text-xs sm:text-sm text-text-primary transition-colors line-clamp-1 block text-left w-full rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                  typeTextHover[item.type]
                )}
                title={item.title}
              >
                {item.title}
              </button>
            ) : (
              <Link
                href={`/media/${encodeURIComponent(item.id)}`}
                onClick={(e) =>
                  navigateWithViewTransition(router, `/media/${encodeURIComponent(item.id)}`, e)
                }
                className={cn(
                  'font-bold text-xs sm:text-sm text-text-primary transition-colors line-clamp-1 block',
                  typeTextHover[item.type]
                )}
                title={item.title}
              >
                {item.title}
              </Link>
            )}
            <p className="text-[10px] sm:text-xs text-text-muted truncate mt-0.5">
              {item.creator || (item.releaseDate ? item.releaseDate.split('-')[0] : '—')}
            </p>
          </div>

          {/* Concise Status + Platform + Single Primary Score Row */}
          <div className="flex flex-wrap items-center justify-between gap-1 min-h-[22px]">
            <div className="flex items-center gap-1 min-w-0 flex-wrap">
              {(!isLiveService || item.status === 'planned' || item.status === 'not_interested') && (
                <span
                  className={cn(
                    'text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider whitespace-nowrap max-w-full truncate',
                    statusBadge.bgClass,
                    statusBadge.colorClass
                  )}
                >
                  {statusBadge.label}
                </span>
              )}

              {platformBadges.map((pb, idx) => (
                <span
                  key={`${pb.service}-${pb.label}`}
                  className={cn(
                    'text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-full border items-center gap-1 whitespace-nowrap shrink-0',
                    idx === 0 ? 'inline-flex' : 'hidden sm:inline-flex',
                    pb.bgClass,
                    pb.colorClass,
                    pb.borderClass
                  )}
                  title={pb.tooltip}
                >
                  <Gamepad2 className="w-2.5 h-2.5 shrink-0" />
                  <span>{pb.label}</span>
                </span>
              ))}
              {platformBadges.length > 1 && (
                <span className="sm:hidden text-[9px] font-bold px-1.5 py-0.5 rounded-full border border-border bg-background text-text-muted shrink-0">
                  +{platformBadges.length - 1}
                </span>
              )}
            </div>

            {/* Score Pills (User Rating + Metacritic / Community) */}
            {(Boolean(item.rating && item.rating > 0) ||
              (metacriticScore !== null && Boolean(metacriticStyle)) ||
              Boolean(item.communityRating)) && (
              <div className="flex items-center gap-1 shrink-0">
                {item.rating && item.rating > 0 ? (
                  <span
                    className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 inline-flex items-center gap-1 shrink-0 tabular-nums"
                    title={combinedScoreTooltip}
                  >
                    <Star className="w-2.5 h-2.5 fill-amber-500 dark:fill-amber-400 text-amber-600 dark:text-amber-400" />
                    <span>{item.rating.toFixed(1)}</span>
                  </span>
                ) : null}

                {metacriticScore !== null && metacriticStyle ? (
                  <span
                    className={cn(
                      'text-[10px] font-bold px-1.5 py-0.5 rounded-full border inline-flex items-center gap-1 shrink-0 tabular-nums',
                      metacriticStyle.bgClass,
                      metacriticStyle.colorClass,
                      metacriticStyle.borderClass
                    )}
                    title={combinedScoreTooltip}
                  >
                    <span
                      className={cn(
                        'w-3 h-3 rounded flex items-center justify-center text-[8px] font-black text-black font-mono leading-none',
                        metacriticStyle.badgeBg
                      )}
                    >
                      M
                    </span>
                    <span>{metacriticScore}</span>
                  </span>
                ) : !item.rating && item.communityRating ? (
                  <span
                    className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-sky-500/15 text-sky-800 dark:text-sky-300 border border-sky-500/30 inline-flex items-center gap-1 shrink-0 tabular-nums"
                    title={combinedScoreTooltip}
                    aria-label={`Community-Wertung: ${
                      item.type === 'anime'
                        ? `${item.communityRating > 10 ? Math.round(item.communityRating) : Math.round(item.communityRating * 10)}%`
                        : `${item.communityRating.toFixed(1)} von 5`
                    }`}
                  >
                    <Users className="w-2.5 h-2.5 text-sky-600 dark:text-sky-400" />
                    <span>
                      {item.type === 'anime'
                        ? `${item.communityRating > 10 ? Math.round(item.communityRating) : Math.round(item.communityRating * 10)}%`
                        : item.communityRating.toFixed(1)}
                    </span>
                  </span>
                ) : null}
              </div>
            )}
          </div>
        </div>

        {/* Zone 3: Progress */}
        {isGame ? (
          <div className="space-y-1.5 pt-1.5 border-t border-border">
            <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-medium text-text-muted">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-purple-600 dark:text-purple-400 shrink-0" />
                <span>Spielzeit</span>
              </span>
              <span className="text-text-primary font-bold tabular-nums">{gamePlaytime} Std.</span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-medium text-text-muted">
              {isLiveService ? (
                <span className="font-bold px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border border-cyan-500/30 inline-flex items-center gap-1">
                  <Infinity className="w-2.5 h-2.5 text-cyan-600 dark:text-cyan-400" />
                  <span>Endlos</span>
                </span>
              ) : isGameStoryDone ? (
                <span className="font-bold px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-800 dark:text-purple-300 border border-purple-500/30">
                  Story ✓
                </span>
              ) : null}

              {isGame100Done && (
                <span className="font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                  100% ✓
                </span>
              )}

              {achievements && achievements.total > 0 ? (
                <span
                  className={cn(
                    'font-bold px-1.5 py-0.5 rounded border inline-flex items-center gap-1 tabular-nums',
                    isGameAchievementsDone
                      ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30'
                      : 'bg-background text-text-muted border-border'
                  )}
                  title={`${isPsn ? 'Trophäen' : 'Erfolge'}: ${achievements.current}/${achievements.total} (${achievementPercentage}%)`}
                >
                  <Trophy className={cn('w-2.5 h-2.5 shrink-0', isGameAchievementsDone ? 'text-amber-600 dark:text-amber-400' : 'text-text-muted')} />
                  <span>
                    {achievements.current}/{achievements.total}
                  </span>
                </span>
              ) : isGameAchievementsDone ? (
                <span className="font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 inline-flex items-center gap-1">
                  <Trophy className="w-2.5 h-2.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{isPsn ? 'Platin ✓' : 'Erfolge ✓'}</span>
                </span>
              ) : null}
            </div>

            {((achievements && achievements.total > 0) ||
              isGame100Done ||
              isGameAchievementsDone ||
              isGameStoryDone) && (
              <div
                role="progressbar"
                aria-label={
                  achievements && achievements.total > 0
                    ? `${isPsn ? 'Trophäen' : 'Erfolge'}-Fortschritt`
                    : 'Spiel-Abschluss'
                }
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={
                  achievements && achievements.total > 0 ? achievementPercentage : 100
                }
                className="w-full h-1 sm:h-1.5 bg-background rounded-full overflow-hidden"
              >
                <div
                  className={cn(
                    'h-full transition-all duration-300 rounded-full',
                    isGame100Done || isGameAchievementsDone
                      ? 'bg-amber-500'
                      : 'bg-purple-600 dark:bg-purple-400'
                  )}
                  style={{
                    width:
                      achievements && achievements.total > 0
                        ? `${achievementPercentage}%`
                        : '100%',
                  }}
                />
              </div>
            )}
          </div>
        ) : isMovie ? (
          <div className="space-y-1 pt-1.5 border-t border-border">
            <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-medium text-text-muted">
              <span>{isCompleted ? 'Laufzeit' : 'Fortschritt'}</span>
              <span className="text-text-primary font-bold tabular-nums">
                {isCompleted
                  ? `${totalProgress || currentProgress} Min.`
                  : `${currentProgress} / ${totalProgress || currentProgress} Min.`}
              </span>
            </div>
            {(totalProgress > 0 || isCompleted) && (
              <div
                role="progressbar"
                aria-label={`Fortschritt ${item.title}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={isCompleted ? 100 : percentage}
                className="w-full h-1.5 bg-background rounded-full overflow-hidden"
              >
                <div
                  className={cn('h-full transition-all duration-300 rounded-full', isCompleted ? 'bg-emerald-500' : 'bg-rose-500')}
                  style={{ width: `${isCompleted ? 100 : percentage}%` }}
                />
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-1 pt-1.5 border-t border-border">
            <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-medium text-text-muted">
              <span>
                {item.type === 'show' && item.progress.totalSeasons ? (
                  <span className="text-amber-700 dark:text-amber-300 font-semibold">
                    Staffel {item.progress.currentSeason || 1}/{item.progress.totalSeasons}
                  </span>
                ) : (
                  'Fortschritt'
                )}
              </span>
              <span className="text-text-primary font-bold tabular-nums">
                {currentProgress}
                {totalProgress > 0 ? ` / ${totalProgress}` : ''}{' '}
                {item.progress.unit === 'episodes'
                  ? 'Ep.'
                  : item.progress.unit === 'pages'
                  ? 'S.'
                  : item.progress.unit === 'hours'
                  ? 'Std.'
                  : item.progress.unit === 'minutes'
                  ? 'Min.'
                  : ''}
              </span>
            </div>
            {totalProgress > 0 && (
              <div
                role="progressbar"
                aria-label={`Fortschritt ${item.title}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percentage}
                className="w-full h-1.5 bg-background rounded-full overflow-hidden"
              >
                <div
                  className={cn(
                    'h-full transition-all duration-300 rounded-full',
                    isCompleted ? 'bg-emerald-500' : typeProgressColors[item.type]
                  )}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
});
MediaCard.displayName = 'MediaCard';
