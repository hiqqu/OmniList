'use client';

import React from 'react';
import { Sparkles, Calendar, Plus, Play, X, Flame } from 'lucide-react';
import { SequelNotification, MediaStatus, MediaItem } from '@/types/media';
import { getMediaTypeBadge, cn } from '@/lib/utils';
import { getMediaCoverFallback } from '@/lib/book-cover';

interface SequelCardProps {
  sequel: SequelNotification;
  onAccept: (sequel: SequelNotification, status: MediaStatus) => void;
  onDismiss: (sequel: SequelNotification) => void;
}

export const SequelCard: React.FC<SequelCardProps> = ({ sequel, onAccept, onDismiss }) => {
  const typeBadge = getMediaTypeBadge(sequel.sequelType);

  const isAvailableNow =
    sequel.status === 'released' ||
    sequel.badgeText.toLowerCase().includes('verfügbar') ||
    sequel.badgeText.toLowerCase().includes('erschienen');

  const isAnnounced =
    sequel.status === 'announced' ||
    sequel.badgeText.toLowerCase().includes('angekündigt');

  const fallbackCover = getMediaCoverFallback({
    title: sequel.sequelTitle,
    type: sequel.sequelType,
  } as MediaItem);
  const coverSrc = sequel.sequelCoverUrl || sequel.parentCoverUrl || fallbackCover;

  return (
    <div className="relative group bg-surface rounded-2xl overflow-hidden border border-border hover:border-rose-500/40 shadow-xl hover:shadow-2xl hover:shadow-rose-950/20 transition-all duration-300 flex flex-col sm:flex-row">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-500 via-amber-500 to-indigo-500" />

      {/* Poster */}
      <div className="relative w-full sm:w-40 md:w-48 h-44 sm:h-auto aspect-[16/9] sm:aspect-poster sm:min-h-[200px] flex-shrink-0 overflow-hidden bg-background">
        <img
          src={coverSrc}
          alt={sequel.sequelTitle}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          onError={(e) => {
            (e.target as HTMLImageElement).src = fallbackCover;
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent sm:hidden" />

        <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3">
          <span
            className={cn(
              'px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-bold tracking-wider uppercase shadow-md backdrop-blur border',
              typeBadge.bgClass,
              typeBadge.colorClass,
              typeBadge.borderClass
            )}
          >
            {typeBadge.label}
          </span>
        </div>
      </div>

      {/* Content Area */}
      <div className="p-3.5 sm:p-4 md:p-5 flex-1 flex flex-col justify-between gap-2.5 sm:gap-3">
        <div>
          <div className="flex items-start justify-between gap-2.5">
            <div className="space-y-0.5 sm:space-y-1 min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-rose-700 dark:text-rose-300 font-semibold tracking-wide truncate">
                <Sparkles className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                <span className="truncate">Fortsetzung zu: {sequel.parentMediaTitle}</span>
              </div>

              <h2 className="text-sm sm:text-base md:text-lg font-bold text-text-primary group-hover:text-primary transition-colors line-clamp-1">
                {sequel.sequelTitle}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onDismiss(sequel)}
              className="w-9 h-9 sm:w-8 sm:h-8 rounded-full bg-surfaceHover hover:bg-border text-text-muted hover:text-text-primary flex items-center justify-center transition-colors flex-shrink-0"
              title="Ignorieren"
              aria-label={`${sequel.sequelTitle} ignorieren`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-1.5 sm:mt-2">
            <span
              className={cn(
                'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-bold tracking-wide border',
                isAvailableNow
                  ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/40 shadow-sm'
                  : isAnnounced
                  ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40 shadow-sm'
                  : 'bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-500/40 shadow-sm'
              )}
            >
              <Flame className="w-3 h-3 text-current" />
              {sequel.badgeText}
            </span>

            {sequel.releaseDate && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-medium bg-background text-text-muted border border-border tabular-nums">
                <Calendar className="w-3 h-3 text-text-muted" />
                {sequel.releaseDate}
              </span>
            )}

            {sequel.metacritic && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 font-mono">
                Metacritic {sequel.metacritic}
              </span>
            )}
          </div>

          {sequel.description && (
            <p className="text-[11px] sm:text-xs text-text-muted mt-2 line-clamp-2 md:line-clamp-3 leading-relaxed">
              {sequel.description}
            </p>
          )}
        </div>

        <div className="pt-2.5 sm:pt-3 border-t border-border flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onAccept(sequel, 'planned')}
            className="flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs shadow-sm transition-all active:scale-95"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Zu &quot;Geplant&quot;</span>
          </button>

          <button
            type="button"
            onClick={() => onAccept(sequel, 'in_progress')}
            className="flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full bg-surfaceHover hover:bg-border text-text-primary font-semibold text-xs border border-border transition-all active:scale-95"
          >
            <Play className="w-3 h-3 text-emerald-600 dark:text-emerald-400 fill-emerald-600 dark:fill-emerald-400" />
            <span>Direkt starten</span>
          </button>
        </div>
      </div>
    </div>
  );
};
