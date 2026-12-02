'use client';

import React from 'react';
import Link from 'next/link';
import {
  Film,
  CheckCircle2,
  Clock,
  Radar,
  Flame,
  BookmarkCheck,
  BarChart3,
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

export const StatsBar: React.FC<StatsBarProps> = ({
  media,
  sequels,
  selectedType = 'all',
  activeStatuses,
  selectedStatus,
  onSelectStatus,
  onOpenSequelRadar,
}) => {
  const isAllType = selectedType === 'all';
  const relevantMedia = isAllType ? media : media.filter((m) => m.type === selectedType);

  const plannedCount = relevantMedia.filter((m) => m.status === 'planned').length;
  const inProgressCount = relevantMedia.filter((m) => m.status === 'in_progress').length;
  const completedCount = relevantMedia.filter((m) => m.status === 'completed').length;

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
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 mb-4 sm:mb-6">
      {/* Slot 1: Gesamt (All) OR Geplant (Specific Category) */}
      {isAllType ? (
        <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-surface border border-border flex items-center justify-between gap-2 transition-all">
          <button
            type="button"
            onClick={() => onSelectStatus?.('all')}
            className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 text-left flex-1"
          >
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-background border border-border flex items-center justify-center text-text-primary shrink-0">
              <Film className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] sm:text-[11px] font-bold text-text-muted uppercase tracking-wider block truncate">
                Gesamt
              </span>
              <span className="font-display text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight tabular-nums leading-none">
                {relevantMedia.length}
              </span>
            </div>
          </button>

          <Link
            href="/stats"
            title="Ausführliche Statistiken öffnen"
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-background hover:bg-surfaceHover border border-border text-[10px] font-semibold text-text-primary transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            <BarChart3 className="w-3 h-3 text-text-primary" />
            <span>Statistik</span>
          </Link>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onSelectStatus?.('planned')}
          className={cn(
            'p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-surface border border-border flex items-center gap-2.5 sm:gap-3.5 transition-all text-left',
            onSelectStatus && 'cursor-pointer hover:border-primary',
            isStatusSelected('planned') && onSelectStatus && 'ring-1 ring-primary border-primary bg-surfaceHover'
          )}
        >
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-sky-100 border border-sky-300 flex items-center justify-center text-sky-700 shrink-0">
            <BookmarkCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] sm:text-[11px] font-bold text-text-muted uppercase tracking-wider block truncate">
              Geplant
            </span>
            <span className="font-display text-2xl sm:text-3xl font-extrabold text-sky-700 tracking-tight tabular-nums leading-none">
              {plannedCount}
            </span>
          </div>
        </button>
      )}

      {/* Slot 2: Currently In Progress */}
      <button
        type="button"
        onClick={() => onSelectStatus?.('in_progress')}
        className={cn(
          'p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-surface border border-border flex items-center gap-2.5 sm:gap-3.5 transition-all text-left',
          onSelectStatus && 'cursor-pointer hover:border-primary',
          isStatusSelected('in_progress') && onSelectStatus && 'ring-1 ring-primary border-primary bg-surfaceHover'
        )}
      >
        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-700 shrink-0">
          <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold text-text-muted uppercase tracking-wider block truncate">
            Gerade dabei
          </span>
          <span className="font-display text-2xl sm:text-3xl font-extrabold text-emerald-700 tracking-tight tabular-nums leading-none">
            {inProgressCount}
          </span>
        </div>
      </button>

      {/* Slot 3: Completed */}
      <button
        type="button"
        onClick={() => onSelectStatus?.('completed')}
        className={cn(
          'p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-surface border border-border flex items-center gap-2.5 sm:gap-3.5 transition-all text-left',
          onSelectStatus && 'cursor-pointer hover:border-primary',
          isStatusSelected('completed') && onSelectStatus && 'ring-1 ring-primary border-primary bg-surfaceHover'
        )}
      >
        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-background border border-border flex items-center justify-center text-text-primary shrink-0">
          <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold text-text-muted uppercase tracking-wider block truncate">
            Beendet
          </span>
          <span className="font-display text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight tabular-nums leading-none">
            {completedCount}
          </span>
        </div>
      </button>

      {/* Slot 4: Sequel Radar Alert Card */}
      <button
        type="button"
        onClick={onOpenSequelRadar}
        className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-accent/25 hover:bg-accent/40 border border-primary/30 hover:border-primary flex items-center justify-between cursor-pointer transition-all group text-left"
      >
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#0a0a0a] text-[#c8e636] border border-border flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
            <Radar className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] sm:text-[11px] font-bold text-text-primary uppercase tracking-wider flex items-center gap-1 truncate">
              <Flame className="w-3 h-3 text-rose-600 shrink-0" />
              Radar
            </span>
            <span className="font-display text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight tabular-nums leading-none">
              {sequelCount} Treffer
            </span>
          </div>
        </div>
        <span className="text-xs font-bold text-text-primary group-hover:translate-x-0.5 transition-transform shrink-0 ml-1">
          &rarr;
        </span>
      </button>
    </div>
  );
};
