import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { MediaType, MediaStatus, MediaItem, SeasonInfo } from '@/types/media';
import { isLiveServiceGame } from './live-service';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getMediaTypeBadge(type: MediaType): { label: string; colorClass: string; bgClass: string; borderClass: string } {
  switch (type) {
    case 'movie':
      return {
        label: 'Film',
        colorClass: 'text-rose-900 dark:text-rose-200',
        bgClass: 'bg-rose-100 dark:bg-rose-950/70',
        borderClass: 'border-rose-300 dark:border-rose-700/60',
      };
    case 'show':
      return {
        label: 'Serie',
        colorClass: 'text-amber-900 dark:text-amber-200',
        bgClass: 'bg-amber-100 dark:bg-amber-950/70',
        borderClass: 'border-amber-300 dark:border-amber-700/60',
      };
    case 'anime':
      return {
        label: 'Anime',
        colorClass: 'text-sky-900 dark:text-sky-200',
        bgClass: 'bg-sky-100 dark:bg-sky-950/70',
        borderClass: 'border-sky-300 dark:border-sky-700/60',
      };
    case 'book':
      return {
        label: 'Buch',
        colorClass: 'text-orange-900 dark:text-orange-200',
        bgClass: 'bg-orange-100 dark:bg-orange-950/70',
        borderClass: 'border-orange-300 dark:border-orange-700/60',
      };
    case 'game':
      return {
        label: 'Spiel',
        colorClass: 'text-purple-900 dark:text-purple-200',
        bgClass: 'bg-purple-100 dark:bg-purple-950/70',
        borderClass: 'border-purple-300 dark:border-purple-700/60',
      };
  }
}

export function getMediaStatusBadge(status: MediaStatus): { label: string; colorClass: string; bgClass: string } {
  switch (status) {
    case 'in_progress':
      return { label: 'Gerade dabei', colorClass: 'text-emerald-900 dark:text-emerald-200', bgClass: 'bg-emerald-100 dark:bg-emerald-950/70' };
    case 'planned':
      return { label: 'Geplant', colorClass: 'text-sky-900 dark:text-sky-200', bgClass: 'bg-sky-100 dark:bg-sky-950/70' };
    case 'completed':
      return { label: 'Beendet', colorClass: 'text-indigo-900 dark:text-indigo-200', bgClass: 'bg-indigo-100 dark:bg-indigo-950/70' };
    case 'paused':
      return { label: 'Pausiert', colorClass: 'text-amber-900 dark:text-amber-200', bgClass: 'bg-amber-100 dark:bg-amber-950/70' };
    case 'dropped':
      return { label: 'Abgebrochen', colorClass: 'text-red-900 dark:text-red-200', bgClass: 'bg-red-100 dark:bg-red-950/70' };
    case 'not_interested':
      return { label: 'Kein Interesse', colorClass: 'text-neutral-800 dark:text-neutral-200', bgClass: 'bg-neutral-200 dark:bg-neutral-800' };
    case 'owned':
      return { label: 'Im Besitz', colorClass: 'text-emerald-900 dark:text-emerald-200', bgClass: 'bg-emerald-100 dark:bg-emerald-950/70' };
    case 'live_service':
      return { label: 'Live-Service', colorClass: 'text-cyan-900 dark:text-cyan-200', bgClass: 'bg-cyan-100 dark:bg-cyan-950/70' };
  }
}

export function getEffectiveMediaStatusBadge(item: MediaItem): {
  label: string;
  colorClass: string;
  bgClass: string;
  isLiveService?: boolean;
} {
  const isLive = item.type === 'game' && isLiveServiceGame(item);
  if (isLive && item.status !== 'planned' && item.status !== 'not_interested') {
    return {
      label: 'Live-Service',
      colorClass: 'text-cyan-900 dark:text-cyan-200',
      bgClass: 'bg-cyan-100 dark:bg-cyan-950/70',
      isLiveService: true,
    };
  }
  return getMediaStatusBadge(item.status);
}

export function getUnitIncrement(type: MediaType, unit?: string): { amount: number; label: string } {
  if (type === 'movie' || unit === 'minutes') {
    return { amount: 15, label: '+15 Min.' };
  }
  if (type === 'book' || unit === 'pages') {
    return { amount: 10, label: '+10 S.' };
  }
  if (type === 'game' || unit === 'hours') {
    return { amount: 1, label: '+1 Std.' };
  }
  return { amount: 1, label: '+1 Ep.' };
}

export function getProgressUnitLabel(type: MediaType, unit?: string): string {
  if (type === 'movie' || unit === 'minutes') return 'Min.';
  if (type === 'book' || unit === 'pages') return 'Seiten';
  if (type === 'game' || unit === 'hours') return 'Std.';
  if (unit === 'chapters') return 'Kapitel';
  if (unit === 'seasons') return 'Staffeln';
  return 'Episoden';
}

/**
 * Calculates the active season number (1-based) from cumulative episode progress.
 */
export function calculateShowSeason(
  currentEpisodes: number,
  seasons?: SeasonInfo[],
  totalSeasons?: number,
  totalEpisodes?: number
): number {
  if (currentEpisodes <= 0) return 1;

  if (seasons && seasons.length > 0) {
    let accumulated = 0;
    for (const s of seasons) {
      const epCount = Math.max(1, s.episodes || 10);
      accumulated += epCount;
      if (currentEpisodes <= accumulated) {
        return s.season;
      }
    }
    return seasons[seasons.length - 1].season;
  }

  if (totalSeasons && totalSeasons > 1 && totalEpisodes && totalEpisodes > 0) {
    const avgPerSeason = totalEpisodes / totalSeasons;
    const estimated = Math.ceil(currentEpisodes / avgPerSeason);
    return Math.min(totalSeasons, Math.max(1, estimated));
  }

  return 1;
}

/**
 * Returns the cumulative episode count right at the end of the previous season (start of targetSeason).
 */
export function getSeasonStartEpisode(targetSeason: number, seasons?: SeasonInfo[]): number {
  if (!seasons || seasons.length === 0 || targetSeason <= 1) return 0;
  let accumulated = 0;
  for (const s of seasons) {
    if (s.season >= targetSeason) break;
    accumulated += Math.max(0, s.episodes || 0);
  }
  return accumulated;
}

export function toIsoDateString(date: Date = new Date()): string {
  return date.toISOString().split('T')[0];
}


