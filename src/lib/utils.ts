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
        colorClass: 'text-rose-400',
        bgClass: 'bg-rose-500/15',
        borderClass: 'border-rose-500/30',
      };
    case 'show':
      return {
        label: 'Serie',
        colorClass: 'text-amber-400',
        bgClass: 'bg-amber-500/15',
        borderClass: 'border-amber-500/30',
      };
    case 'anime':
      return {
        label: 'Anime',
        colorClass: 'text-sky-400',
        bgClass: 'bg-sky-500/15',
        borderClass: 'border-sky-500/30',
      };
    case 'book':
      return {
        label: 'Buch',
        colorClass: 'text-orange-400',
        bgClass: 'bg-orange-500/15',
        borderClass: 'border-orange-500/30',
      };
    case 'game':
      return {
        label: 'Spiel',
        colorClass: 'text-purple-400',
        bgClass: 'bg-purple-500/15',
        borderClass: 'border-purple-500/30',
      };
  }
}

export function getMediaStatusBadge(status: MediaStatus): { label: string; colorClass: string; bgClass: string } {
  switch (status) {
    case 'in_progress':
      return { label: 'Gerade dabei', colorClass: 'text-emerald-400', bgClass: 'bg-emerald-500/15' };
    case 'planned':
      return { label: 'Geplant', colorClass: 'text-sky-400', bgClass: 'bg-sky-500/15' };
    case 'completed':
      return { label: 'Beendet', colorClass: 'text-indigo-400', bgClass: 'bg-indigo-500/15' };
    case 'paused':
      return { label: 'Pausiert', colorClass: 'text-amber-400', bgClass: 'bg-amber-500/15' };
    case 'dropped':
      return { label: 'Abgebrochen', colorClass: 'text-red-400', bgClass: 'bg-red-500/15' };
    case 'not_interested':
      return { label: 'Kein Interesse', colorClass: 'text-zinc-400', bgClass: 'bg-zinc-700/30' };
    case 'owned':
      return { label: 'Im Besitz', colorClass: 'text-emerald-300', bgClass: 'bg-emerald-500/15' };
    case 'live_service':
      return { label: 'Live-Service', colorClass: 'text-cyan-300', bgClass: 'bg-cyan-500/15' };
  }
}

export function getEffectiveMediaStatusBadge(item: MediaItem): {
  label: string;
  colorClass: string;
  bgClass: string;
  isLiveService?: boolean;
} {
  const isLive = item.type === 'game' && isLiveServiceGame(item);
  if (isLive && item.status !== 'planned') {
    return {
      label: 'Live-Service',
      colorClass: 'text-cyan-300',
      bgClass: 'bg-cyan-500/15',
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


