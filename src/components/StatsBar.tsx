'use client';

import React from 'react';
import {
  Library,
  Film,
  Tv,
  Sparkles,
  BookOpen,
  Gamepad2,
  CheckCircle2,
  Clock,
  Radar,
  Flame,
} from 'lucide-react';
import { MediaItem, SequelNotification, MediaType, MediaStatus } from '@/types/media';
import { cn } from '@/lib/utils';
import { isSequelInLibrary, isSequelDismissed } from '@/lib/sequels';

interface StatsBarProps {
  media: MediaItem[];
  sequels: SequelNotification[];
  selectedType?: MediaType | 'all';
  activeStatuses?: MediaStatus[];
  selectedStatus?: MediaStatus | 'all';
  onSelectStatus?: (status: MediaStatus | 'all') => void;
  onOpenSequelRadar: () => void;
}

export const StatsBar: React.FC<StatsBarProps> = React.memo(({
  media,
  sequels,
  selectedType = 'all',
  activeStatuses,
  selectedStatus,
  onSelectStatus,
  onOpenSequelRadar,
}) => {
  const isAllType = selectedType === 'all';

  const { totalCount, inProgressCount, completedCount } = React.useMemo(() => {
    let total = 0;
    let inProgress = 0;
    let completed = 0;

    for (const m of media) {
      if (!isAllType && m.type !== selectedType) continue;
      total++;
      if (m.status === 'in_progress') inProgress++;
      else if (m.status === 'completed') completed++;
    }

    return {
      totalCount: total,
      inProgressCount: inProgress,
      completedCount: completed,
    };
  }, [media, isAllType, selectedType]);

  const isStatusSelected = (status: MediaStatus | 'all') => {
    if (activeStatuses) {
      return status === 'all' ? activeStatuses.length === 0 : activeStatuses.includes(status);
    }
    return selectedStatus === status;
  };

  const isSequelActive = (s: SequelNotification) =>
    !s.isDismissed && !s.isAdded && !isSequelDismissed(s) && !isSequelInLibrary(s, media);

  const sequelCount = isAllType
    ? sequels.filter(isSequelActive).length
    : sequels.filter(
        (s) => isSequelActive(s) && (s.parentMediaType === selectedType || s.sequelType === selectedType)
      ).length;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 mb-3 sm:mb-6">
      {/* Slot 1: Gesamt (category-aware icon) */}
      <button
        type="button"
        onClick={() => onSelectStatus?.('all')}
        aria-pressed={isStatusSelected('all')}
        className={cn(
          'p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-surface border flex items-center gap-2 sm:gap-3.5 transition-all text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
          onSelectStatus && 'cursor-pointer hover:border-primary',
          isStatusSelected('all') && onSelectStatus ? 'ring-1 ring-primary border-primary bg-surfaceHover' : 'border-border'
        )}
      >
        <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-full bg-background border border-border flex items-center justify-center text-text-primary shrink-0">
          {selectedType === 'movie' ? (
            <Film className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-rose-600 dark:text-rose-400" />
          ) : selectedType === 'show' ? (
            <Tv className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-amber-600 dark:text-amber-400" />
          ) : selectedType === 'anime' ? (
            <Sparkles className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-sky-600 dark:text-sky-400" />
          ) : selectedType === 'book' ? (
            <BookOpen className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-orange-600 dark:text-orange-400" />
          ) : selectedType === 'game' ? (
            <Gamepad2 className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-purple-600 dark:text-purple-400" />
          ) : (
            <Library className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          )}
        </div>
        <div className="min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold text-text-muted uppercase tracking-wider block truncate">
            Gesamt
          </span>
          <span className="font-display text-xl sm:text-3xl font-extrabold text-text-primary tracking-tight tabular-nums leading-none">
            {totalCount}
          </span>
        </div>
      </button>

      {/* Slot 2: Currently In Progress */}
      <button
        type="button"
        onClick={() => onSelectStatus?.('in_progress')}
        aria-pressed={isStatusSelected('in_progress')}
        className={cn(
          'p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-surface border border-border flex items-center gap-2 sm:gap-3.5 transition-all text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
          onSelectStatus && 'cursor-pointer hover:border-primary',
          isStatusSelected('in_progress') && onSelectStatus && 'ring-1 ring-primary border-primary bg-surfaceHover'
        )}
      >
        <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-700 dark:text-emerald-300 shrink-0">
          <Clock className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold text-text-muted uppercase tracking-wider block truncate">
            Gerade dabei
          </span>
          <span className="font-display text-xl sm:text-3xl font-extrabold text-emerald-700 dark:text-emerald-300 tracking-tight tabular-nums leading-none">
            {inProgressCount}
          </span>
        </div>
      </button>

      {/* Slot 3: Completed */}
      <button
        type="button"
        onClick={() => onSelectStatus?.('completed')}
        aria-pressed={isStatusSelected('completed')}
        className={cn(
          'p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-surface border border-border flex items-center gap-2 sm:gap-3.5 transition-all text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
          onSelectStatus && 'cursor-pointer hover:border-primary',
          isStatusSelected('completed') && onSelectStatus && 'ring-1 ring-primary border-primary bg-surfaceHover'
        )}
      >
        <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-full bg-background border border-border flex items-center justify-center text-text-primary shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold text-text-muted uppercase tracking-wider block truncate">
            Beendet
          </span>
          <span className="font-display text-xl sm:text-3xl font-extrabold text-text-primary tracking-tight tabular-nums leading-none">
            {completedCount}
          </span>
        </div>
      </button>

      {/* Slot 4: Sequel Radar Alert Card */}
      <button
        type="button"
        onClick={onOpenSequelRadar}
        className={cn(
          'p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border flex items-center justify-between cursor-pointer transition-all group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
          sequelCount > 0
            ? 'bg-accent/25 hover:bg-accent/40 border-primary/30 hover:border-primary'
            : 'bg-surface hover:bg-surfaceHover border-border hover:border-primary'
        )}
      >
        <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-full bg-[#0a0a0a] text-[#c8e636] border border-border flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
            <Radar className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] sm:text-[11px] font-bold text-text-primary uppercase tracking-wider flex items-center gap-1 truncate">
              {sequelCount > 0 && <Flame className="w-3 h-3 text-rose-600 dark:text-rose-400 shrink-0" />}
              Sequel Radar
            </span>
            <span className="font-display text-xl sm:text-3xl font-extrabold text-text-primary tracking-tight tabular-nums leading-none">
              {sequelCount > 0 ? `${sequelCount} Treffer` : 'Aktuell'}
            </span>
          </div>
        </div>
        <span className="text-xs font-bold text-text-primary group-hover:translate-x-0.5 transition-transform shrink-0 ml-1">
          &rarr;
        </span>
      </button>
    </div>
  );
});
StatsBar.displayName = 'StatsBar';
