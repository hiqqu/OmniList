'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import {
  Star,
  Plus,
  MoreVertical,
  Edit2,
  Trash2,
  CheckCircle2,
  BookmarkCheck,
  PlayCircle,
  PauseCircle,
  PackageCheck,
  Info,
  Check,
  Clock,
  Trophy,
  XCircle,
  Award,
  Gamepad2,
  Infinity,
  Ban,
} from 'lucide-react';
import { MediaItem, MediaStatus, MediaType } from '@/types/media';
import { getMediaTypeBadge, getMediaStatusBadge, getUnitIncrement, cn } from '@/lib/utils';
import { getMediaCoverFallback } from '@/lib/book-cover';
import { getMediaMetacriticScore, getMetacriticBadgeStyle } from '@/lib/metacritic';
import { isLiveServiceGame } from '@/lib/live-service';
import { getGamePlatformBadgeInfo } from '@/lib/game-import';

interface MediaCardProps {
  item: MediaItem;
  onQuickIncrement: (id: string) => void;
  onUpdateStatus: (id: string, newStatus: MediaStatus) => void;
  onSetRating?: (id: string, rating: number) => void;
  onToggleOwned?: (id: string) => void;
  onToggleLiveService?: (id: string) => void;
  onToggleGameStory?: (id: string) => void;
  onToggleGame100?: (id: string) => void;
  onToggleGameAchievements?: (id: string) => void;
  onEdit: (item: MediaItem) => void;
  onDelete: (id: string) => void;
  selectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelect?: (id: string) => void;
}

export const MediaCard: React.FC<MediaCardProps> = ({
  item,
  onQuickIncrement,
  onUpdateStatus,
  onSetRating,
  onToggleOwned,
  onToggleLiveService,
  onToggleGameStory,
  onToggleGame100,
  onToggleGameAchievements,
  onEdit,
  onDelete,
  selectionMode = false,
  isSelected = false,
  onToggleSelect,
}) => {
  const [showMenu, setShowMenu] = React.useState(false);

  useEffect(() => {
    if (!showMenu) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowMenu(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [showMenu]);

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

  const platformBadge = isGame ? getGamePlatformBadgeInfo(item) : null;

  const isStockOrEmptyCover = !item.coverUrl || item.coverUrl.includes('images.unsplash.com');
  const displayCover = isStockOrEmptyCover ? getMediaCoverFallback(item) : item.coverUrl;

  const typeButtonStyles: Record<MediaType, string> = {
    movie: 'bg-rose-500 hover:bg-rose-400 text-white shadow-rose-950/40',
    show: 'bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-amber-950/40',
    anime: 'bg-sky-500 hover:bg-sky-400 text-zinc-950 shadow-sky-950/40',
    book: 'bg-orange-500 hover:bg-orange-400 text-white shadow-orange-950/40',
    game: 'bg-purple-500 hover:bg-purple-400 text-white shadow-purple-950/40',
  };

  const typeProgressColors: Record<MediaType, string> = {
    movie: 'bg-rose-500',
    show: 'bg-amber-500',
    anime: 'bg-sky-500',
    book: 'bg-orange-500',
    game: 'bg-purple-500',
  };

  const typeTextHover: Record<MediaType, string> = {
    movie: 'group-hover:text-rose-400',
    show: 'group-hover:text-amber-400',
    anime: 'group-hover:text-sky-400',
    book: 'group-hover:text-orange-400',
    game: 'group-hover:text-purple-400',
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
          ? 'border-sky-400 ring-2 ring-sky-400/30 shadow-xl'
          : 'border-border hover:border-zinc-500/50 hover:shadow-2xl',
        showMenu ? 'z-50' : 'overflow-hidden'
      )}
    >
      {/* Zone 1: 2:3 Poster */}
      <div className="relative aspect-poster w-full bg-background overflow-hidden rounded-t-2xl shrink-0">
        {selectionMode && onToggleSelect ? (
          <button
            type="button"
            onClick={() => onToggleSelect(item.id)}
            className="block w-full h-full cursor-pointer text-left"
            aria-label={`${item.title} auswählen`}
          >
            <img
              src={displayCover}
              alt={item.title}
              loading="lazy"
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
          <Link href={`/media/${encodeURIComponent(item.id)}`} className="block w-full h-full cursor-pointer">
            <img
              src={displayCover}
              alt={item.title}
              loading="lazy"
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
            <button
              type="button"
              onClick={() => onToggleSelect(item.id)}
              aria-pressed={isSelected}
              aria-label={`${item.title} auswählen`}
              className={cn(
                'w-6 h-6 rounded-lg border-2 flex items-center justify-center shadow-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70',
                isSelected
                  ? 'bg-sky-500 border-sky-400 text-white'
                  : 'bg-background/85 border-zinc-400 text-transparent hover:border-white'
              )}
            >
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </button>
          ) : (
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

          <div className="flex items-center gap-1">
            {item.isOwned && (
              <span
                className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 flex items-center justify-center backdrop-blur"
                title="Im Besitz"
                aria-label="Im Besitz"
              >
                <PackageCheck className="w-3.5 h-3.5" />
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowMenu((prev) => !prev)}
              aria-expanded={showMenu}
              aria-haspopup="menu"
              aria-label={`Aktionen für ${item.title}`}
              className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-surface/90 hover:bg-background text-text-primary hover:text-text-primary flex items-center justify-center backdrop-blur transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
            >
              <MoreVertical className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        {/* Bottom-Right Quick Increment Pill (non-games) */}
        {!isGame && !selectionMode && (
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
              disabled={isCompleted}
              title={
                isCompleted ? 'Bereits abgeschlossen' : `Schnell-Fortschritt (${incrementInfo.label})`
              }
              className={cn(
                'flex items-center gap-1 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full font-bold text-[11px] sm:text-xs shadow-lg backdrop-blur transition-all',
                isCompleted
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-default'
                  : `active:scale-95 hover:scale-105 ${typeButtonStyles[item.type]}`
              )}
            >
              {isCompleted ? (
                <>
                  <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-400 stroke-[2.5]" />
                  <span>{isMovie ? 'Gesehen' : 'Fertig'}</span>
                </>
              ) : (
                <>
                  <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.5]" />
                  <span>{incrementInfo.label.replace(/^\+/, '')}</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Context Dropdown Menu */}
      {showMenu && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
          <div
            role="menu"
            className="absolute right-2 top-10 sm:top-11 w-48 max-w-[calc(100%-16px)] rounded-xl bg-surface border border-border shadow-2xl py-1 z-50 text-xs"
          >
            {onSetRating && (
              <div className="px-3 py-1.5 border-b border-border">
                <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1">
                  Schnellwertung
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => {
                        onSetRating(item.id, item.rating === star ? 0 : star);
                        setShowMenu(false);
                      }}
                      className="p-0.5 hover:scale-110 transition-transform"
                      title={`${star} von 5 Sternen`}
                    >
                      <Star
                        className={cn(
                          'w-3.5 h-3.5',
                          (item.rating || 0) >= star
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-zinc-600 hover:text-amber-300'
                        )}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="px-3 py-1 text-[10px] font-bold text-text-muted uppercase tracking-wider">
              Status ändern
            </div>

            {isGame && isLiveService ? (
              <>
                <button
                  type="button"
                  onClick={() => { onUpdateStatus(item.id, 'in_progress'); setShowMenu(false); }}
                  className={cn(
                    'w-full px-3 py-1.5 flex items-center justify-between hover:bg-surfaceHover text-left transition-colors',
                    item.status !== 'planned' ? 'text-cyan-300 font-semibold bg-surfaceHover/50' : 'text-text-primary'
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Infinity className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="truncate">Live-Service</span>
                  </div>
                  {item.status !== 'planned' && <span className="text-[10px] text-cyan-400 ml-1">✓</span>}
                </button>
                <button
                  type="button"
                  onClick={() => { onUpdateStatus(item.id, 'planned'); setShowMenu(false); }}
                  className={cn(
                    'w-full px-3 py-1.5 flex items-center justify-between hover:bg-surfaceHover text-left transition-colors',
                    item.status === 'planned' ? 'text-sky-300 font-semibold bg-surfaceHover/50' : 'text-text-primary'
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <BookmarkCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span className="truncate">Geplant</span>
                  </div>
                  {item.status === 'planned' && <span className="text-[10px] text-sky-400 ml-1">✓</span>}
                </button>
                <button
                  type="button"
                  onClick={() => { onUpdateStatus(item.id, 'not_interested'); setShowMenu(false); }}
                  className={cn(
                    'w-full px-3 py-1.5 flex items-center justify-between hover:bg-surfaceHover text-left transition-colors',
                    item.status === 'not_interested' ? 'text-text-primary font-semibold bg-surfaceHover/50' : 'text-text-muted'
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Ban className="w-3.5 h-3.5 text-text-muted shrink-0" />
                    <span className="truncate">Kein Interesse</span>
                  </div>
                  {item.status === 'not_interested' && <span className="text-[10px] text-text-primary ml-1">✓</span>}
                </button>
              </>
            ) : (
              <>
                {[
                  { id: 'in_progress' as MediaStatus, label: 'Gerade dabei', icon: <PlayCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />, activeText: 'text-emerald-300' },
                  { id: 'planned' as MediaStatus, label: 'Geplant', icon: <BookmarkCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />, activeText: 'text-sky-300' },
                  { id: 'completed' as MediaStatus, label: 'Beendet', icon: <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 shrink-0" />, activeText: 'text-indigo-300' },
                  { id: 'paused' as MediaStatus, label: 'Pausiert', icon: <PauseCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />, activeText: 'text-amber-300' },
                  { id: 'dropped' as MediaStatus, label: 'Abgebrochen', icon: <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />, activeText: 'text-rose-300' },
                  { id: 'not_interested' as MediaStatus, label: 'Kein Interesse', icon: <Ban className="w-3.5 h-3.5 text-text-muted shrink-0" />, activeText: 'text-text-primary' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => { onUpdateStatus(item.id, opt.id); setShowMenu(false); }}
                    className={cn(
                      'w-full px-3 py-1.5 flex items-center justify-between hover:bg-surfaceHover text-left transition-colors',
                      item.status === opt.id ? `${opt.activeText} font-semibold bg-surfaceHover/50` : 'text-text-primary'
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {opt.icon}
                      <span className="truncate">{opt.label}</span>
                    </div>
                    {item.status === opt.id && <span className="text-[10px] ml-1">✓</span>}
                  </button>
                ))}
              </>
            )}

            <div className="border-t border-border my-1" />

            {onToggleOwned && (
              <button
                type="button"
                onClick={() => { onToggleOwned(item.id); setShowMenu(false); }}
                className={cn(
                  'w-full px-3 py-1.5 flex items-center justify-between hover:bg-surfaceHover text-left transition-colors',
                  item.isOwned ? 'text-emerald-300 font-semibold' : 'text-text-primary'
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <PackageCheck className={cn('w-3.5 h-3.5 shrink-0', item.isOwned ? 'text-emerald-400' : 'text-text-muted')} />
                  <span className="truncate">Im Besitz</span>
                </div>
                <span className={cn('text-[10px] font-bold', item.isOwned ? 'text-emerald-300' : 'text-text-muted')}>
                  {item.isOwned ? 'Ja ✓' : 'Nein'}
                </span>
              </button>
            )}

            {isGame && onToggleLiveService && (
              <button
                type="button"
                onClick={() => { onToggleLiveService(item.id); setShowMenu(false); }}
                className={cn(
                  'w-full px-3 py-1.5 flex items-center justify-between hover:bg-surfaceHover text-left transition-colors',
                  isLiveService ? 'text-cyan-300 font-semibold' : 'text-text-primary'
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Infinity className={cn('w-3.5 h-3.5 shrink-0', isLiveService ? 'text-cyan-400' : 'text-text-muted')} />
                  <span className="truncate">Live-Service</span>
                </div>
                <span className={cn('text-[10px] font-bold', isLiveService ? 'text-cyan-300' : 'text-text-muted')}>
                  {isLiveService ? 'Aktiv ✓' : 'Aus'}
                </span>
              </button>
            )}

            {isGame && !isLiveService && onToggleGameStory && (
              <button
                type="button"
                onClick={() => { onToggleGameStory(item.id); setShowMenu(false); }}
                className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-surfaceHover text-left text-purple-300"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span className="truncate">Story</span>
                </div>
                <span className="text-[10px] font-bold">{isGameStoryDone ? '✓' : 'Offen'}</span>
              </button>
            )}

            {isGame && onToggleGame100 && (
              <button
                type="button"
                onClick={() => { onToggleGame100(item.id); setShowMenu(false); }}
                className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-surfaceHover text-left text-amber-300"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">100% Meisterung</span>
                </div>
                <span className="text-[10px] font-bold">{isGame100Done ? '✓' : 'Offen'}</span>
              </button>
            )}

            {isGame && onToggleGameAchievements && (
              <button
                type="button"
                onClick={() => { onToggleGameAchievements(item.id); setShowMenu(false); }}
                className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-surfaceHover text-left text-amber-300"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">Alle Erfolge</span>
                </div>
                <span className="text-[10px] font-bold">{isGameAchievementsDone ? '✓' : 'Offen'}</span>
              </button>
            )}

            <div className="my-1 border-t border-border" />

            <Link
              href={`/media/${encodeURIComponent(item.id)}`}
              onClick={() => setShowMenu(false)}
              className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-surfaceHover text-left text-text-primary"
            >
              <Info className="w-3.5 h-3.5 text-text-muted shrink-0" />
              <span className="truncate">Details öffnen</span>
            </Link>

            <button
              type="button"
              onClick={() => { onEdit(item); setShowMenu(false); }}
              className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-surfaceHover text-left text-text-primary"
            >
              <Edit2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Bearbeiten</span>
            </button>

            <button
              type="button"
              onClick={() => { onDelete(item.id); setShowMenu(false); }}
              title="In den Papierkorb verschieben (Rückgängig möglich)"
              aria-label={`${item.title} in den Papierkorb verschieben`}
              className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-rose-500/20 text-left text-rose-400"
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
            <Link
              href={`/media/${encodeURIComponent(item.id)}`}
              className={cn(
                'font-bold text-xs sm:text-sm text-text-primary transition-colors line-clamp-1 block',
                typeTextHover[item.type]
              )}
              title={item.title}
            >
              {item.title}
            </Link>
            <p className="text-[10px] sm:text-xs text-text-muted truncate mt-0.5">
              {item.creator || (item.releaseDate ? item.releaseDate.split('-')[0] : '—')}
            </p>
          </div>

          {/* Concise Status + Platform + Single Primary Score Row */}
          <div className="flex items-center justify-between gap-1.5 min-h-[22px]">
            <div className="flex items-center gap-1 min-w-0 flex-wrap">
              {(!isLiveService || item.status === 'planned') && (
                <span
                  className={cn(
                    'text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider whitespace-nowrap shrink-0',
                    statusBadge.bgClass,
                    statusBadge.colorClass
                  )}
                >
                  {statusBadge.label}
                </span>
              )}

              {platformBadge && (
                <span
                  className={cn(
                    'text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-full border inline-flex items-center gap-1 whitespace-nowrap shrink-0',
                    platformBadge.bgClass,
                    platformBadge.colorClass,
                    platformBadge.borderClass
                  )}
                  title={platformBadge.tooltip}
                >
                  <Gamepad2 className="w-2.5 h-2.5 shrink-0" />
                  <span>{platformBadge.label}</span>
                </span>
              )}
            </div>

            {/* Single Primary Score Pill */}
            {item.rating && item.rating > 0 ? (
              <span
                className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 inline-flex items-center gap-1 shrink-0 tabular-nums"
                title={combinedScoreTooltip}
              >
                <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                <span>{item.rating.toFixed(1)}</span>
              </span>
            ) : metacriticScore !== null && metacriticStyle ? (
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
            ) : item.communityRating ? (
              <span
                className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 inline-flex items-center gap-1 shrink-0 tabular-nums"
                title={combinedScoreTooltip}
              >
                <Star className="w-2.5 h-2.5 fill-sky-400 text-sky-400" />
                <span>
                  {item.type === 'anime'
                    ? `${item.communityRating > 10 ? Math.round(item.communityRating) : Math.round(item.communityRating * 10)}%`
                    : item.communityRating.toFixed(1)}
                </span>
              </span>
            ) : null}
          </div>
        </div>

        {/* Zone 3: Progress */}
        {isGame ? (
          <div className="space-y-1.5 pt-1.5 border-t border-border">
            <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-medium text-text-muted">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-purple-400 shrink-0" />
                <span>Spielzeit</span>
              </span>
              <span className="text-text-primary font-bold tabular-nums">{gamePlaytime} Std.</span>
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              {isLiveService ? (
                <span className="text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 inline-flex items-center gap-1">
                  <Infinity className="w-2.5 h-2.5 text-cyan-400" />
                  <span>Endlos</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onToggleGameStory?.(item.id); }}
                  className={cn(
                    'text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded transition-all flex items-center gap-1 border',
                    isGameStoryDone
                      ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                      : 'bg-surfaceHover text-text-muted hover:text-text-primary border-border'
                  )}
                  title="Story abgeschlossen umschalten"
                >
                  <span>Story</span>
                  <span>{isGameStoryDone ? '✓' : '—'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onToggleGame100?.(item.id); }}
                className={cn(
                  'text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded transition-all flex items-center gap-1 border',
                  isGame100Done
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : 'bg-surfaceHover text-text-muted hover:text-text-primary border-border'
                )}
                title="100% Meisterung umschalten"
              >
                <span>100%</span>
                <span>{isGame100Done ? '✓' : '—'}</span>
              </button>

              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onToggleGameAchievements?.(item.id); }}
                className={cn(
                  'text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded transition-all flex items-center gap-1 border tabular-nums',
                  isGameAchievementsDone
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : 'bg-surfaceHover text-text-muted hover:text-text-primary border-border'
                )}
                title={
                  achievements && achievements.total > 0
                    ? `${isPsn ? 'Trophäen' : 'Erfolge'}: ${achievements.current}/${achievements.total} (${achievementPercentage}%)`
                    : 'Alle Erfolge umschalten'
                }
              >
                <Trophy className={cn('w-2.5 h-2.5 shrink-0', isGameAchievementsDone ? 'text-amber-400' : 'text-text-muted')} />
                {achievements && achievements.total > 0 ? (
                  <span>
                    {achievements.current}/{achievements.total}
                  </span>
                ) : (
                  <span>{isPsn ? 'Trophäen' : 'Erfolge'}</span>
                )}
              </button>
            </div>

            <div className="w-full h-1 sm:h-1.5 bg-background rounded-full overflow-hidden">
              <div
                className={cn(
                  'h-full transition-all duration-300 rounded-full',
                  isGame100Done || isGameAchievementsDone
                    ? 'bg-amber-400'
                    : isGameStoryDone
                    ? 'bg-purple-400'
                    : 'bg-purple-500/40'
                )}
                style={{
                  width:
                    achievements && achievements.total > 0
                      ? `${achievementPercentage}%`
                      : isGame100Done || isGameAchievementsDone || isGameStoryDone
                      ? '100%'
                      : `${Math.min(100, Math.max(8, gamePlaytime * 2))}%`,
                }}
              />
            </div>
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
            <div className="w-full h-1.5 bg-background rounded-full overflow-hidden">
              <div
                className={cn('h-full transition-all duration-300 rounded-full', isCompleted ? 'bg-emerald-400' : 'bg-rose-500')}
                style={{ width: `${isCompleted ? 100 : percentage}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-1 pt-1.5 border-t border-border">
            <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-medium text-text-muted">
              <span>
                {item.type === 'show' && item.progress.totalSeasons ? (
                  <span className="text-amber-300 font-semibold">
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
                  : ''}
              </span>
            </div>
            <div className="w-full h-1.5 bg-background rounded-full overflow-hidden">
              <div
                className={cn(
                  'h-full transition-all duration-300 rounded-full',
                  isCompleted ? 'bg-emerald-400' : typeProgressColors[item.type]
                )}
                style={{ width: `${totalProgress > 0 ? percentage : Math.min(100, currentProgress * 5)}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
