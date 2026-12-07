import {
  MediaItem,
  MediaType,
  MediaStatus,
  GalaxySortKey,
  GalaxyGroupKey,
  GalaxyFilterState,
} from '@/types/media';
import { getMediaMetacriticScore } from '@/lib/metacritic';
import { isLiveServiceGame } from '@/lib/live-service';
import {
  resolveGamePlatform,
  resolveGamePlatforms,
  resolveGameConsoles,
  GalaxyPlatformFilter,
} from '@/lib/game-import';

export const DEFAULT_FILTERS: GalaxyFilterState = {
  platforms: [],
  consoles: [],
  activity: [],
  ratings: [],
  tags: [],
  statuses: [],
  ownership: [],
  eras: [],
  formats: [],
  bookFormats: [],
  pageLengths: [],
  types: [],
  customLists: [],
};

export function getAchievementsPct(item: MediaItem): number {
  if (item.gameTracker?.achievements?.total && item.gameTracker.achievements.total > 0) {
    return (item.gameTracker.achievements.current / item.gameTracker.achievements.total) * 100;
  }
  if (item.gameTracker?.completionist100 || item.gameTracker?.allAchievementsCompleted) return 100;
  if (item.progress?.total && item.progress.total > 0) {
    return (item.progress.current / item.progress.total) * 100;
  }
  return 0;
}

export function getPlaytimeHours(item: MediaItem): number {
  if (item.gameTracker?.playtimeHours && item.gameTracker.playtimeHours > 0) {
    return item.gameTracker.playtimeHours;
  }
  if (item.progress?.unit === 'hours' && item.progress.current > 0) {
    return item.progress.current;
  }
  if (item.gameConnection?.playtimeMinutes && item.gameConnection.playtimeMinutes > 0) {
    return Math.round((item.gameConnection.playtimeMinutes / 60) * 10) / 10;
  }
  return 0;
}

export function getLastPlayedTime(item: MediaItem): number {
  if (item.gameConnection?.lastPlayed) {
    const t = new Date(item.gameConnection.lastPlayed).getTime();
    if (!isNaN(t) && t > 0) return t;
  }
  return 0;
}

export function getReleaseDateTime(item: MediaItem): number {
  if (item.releaseDate) {
    const t = new Date(item.releaseDate).getTime();
    if (!isNaN(t)) return t;
  }
  return 0;
}

export function isAnyFilterActive(
  selectedType: MediaType | 'all',
  filters: GalaxyFilterState,
  groupBy: GalaxyGroupKey
): boolean {
  if (selectedType !== 'all') return true;
  if (groupBy !== 'none') return true;
  return Object.values(filters).some((arr) => Array.isArray(arr) && arr.length > 0);
}

export function filterAndSortMedia(
  media: MediaItem[],
  options: {
    selectedType: MediaType | 'all';
    searchQuery: string;
    sortBy: GalaxySortKey;
    sortDirection: 'asc' | 'desc';
    filters: GalaxyFilterState;
  }
): MediaItem[] {
  const { selectedType, searchQuery, sortBy, sortDirection, filters } = options;
  const q = searchQuery.toLowerCase().trim();

  const filtered = media.filter((item) => {
    if (selectedType !== 'all' && item.type !== selectedType) {
      return false;
    }

    // Unified multi-select status filter (shared by Sidebar, StatsBar & GogFilterDropdown)
    if (filters.statuses.length > 0) {
      const isLive = isLiveServiceGame(item);
      const matchesStatus = filters.statuses.some((st) => {
        if (st === 'owned') return Boolean(item.isOwned || item.status === 'owned');
        if (st === 'live_service') return isLive;
        if (st === 'completed') return !isLive && item.status === 'completed';
        if (st === 'in_progress') {
          if (isLive) return item.status !== 'planned' && item.status !== 'not_interested';
          return item.status === 'in_progress';
        }
        return item.status === st;
      });
      if (!matchesStatus) return false;
    }

    // Platform filter (only applies to games — matches if any linked platform matches)
    if (filters.platforms.length > 0) {
      if (item.type !== 'game') return false;
      const platforms = resolveGamePlatforms(item);
      if (!platforms.some((p) => filters.platforms.includes(p))) {
        return false;
      }
    }

    // OS & consoles filter (only applies to games — matches if any linked console matches)
    if (filters.consoles.length > 0) {
      if (item.type !== 'game') return false;
      const consoles = resolveGameConsoles(item);
      if (!consoles.some((c) => filters.consoles.includes(c))) {
        return false;
      }
    }

    // Activity & Playtime filter (only applies to games)
    if (filters.activity && filters.activity.length > 0) {
      if (item.type !== 'game') return false;
      const playtime = getPlaytimeHours(item);
      const hasPlaytime = playtime > 0;
      const lastPlayedTime = getLastPlayedTime(item);

      const matchesActivity = filters.activity.some((act) => {
        if (act === 'has_playtime') return hasPlaytime;
        if (act === 'recent_activity') return lastPlayedTime > 0;
        if (act === 'unplayed') return !hasPlaytime;
        return false;
      });
      if (!matchesActivity) return false;
    }

    // Media types filter (when browsing all media)
    if (filters.types && filters.types.length > 0) {
      if (!filters.types.includes(item.type)) {
        return false;
      }
    }

    // Ownership filter
    if (filters.ownership && filters.ownership.length > 0) {
      const isOwned = item.isOwned === true || item.status === 'owned';
      const matchesOwnership = filters.ownership.some((o) => {
        if (o === 'owned') return isOwned;
        if (o === 'wishlist') return !isOwned;
        return false;
      });
      if (!matchesOwnership) return false;
    }

    // Custom Lists filter
    if (filters.customLists && filters.customLists.length > 0) {
      const itemLists = item.customLists || [];
      if (!filters.customLists.some((l) => itemLists.includes(l))) {
        return false;
      }
    }

    // Release Era filter
    if (filters.eras && filters.eras.length > 0) {
      const year = item.releaseDate ? parseInt(item.releaseDate.split('-')[0], 10) : 0;
      const matchesEra = filters.eras.some((e) => {
        if (e === '2020s') return year >= 2020;
        if (e === '2010s') return year >= 2010 && year <= 2019;
        if (e === '2000s') return year >= 2000 && year <= 2009;
        if (e === '1990s') return year >= 1990 && year <= 1999;
        if (e === 'classic') return year > 0 && year < 1990;
        return false;
      });
      if (!matchesEra) return false;
    }

    // Format filter (shows & anime)
    if (filters.formats && filters.formats.length > 0) {
      const seasons = item.progress?.totalSeasons || 1;
      const fmtUpper = (item.format || '').toUpperCase();
      const matchesFormat = filters.formats.some((f) => {
        if (f === 'miniseries') return item.type === 'show' && seasons === 1;
        if (f === 'compact') return item.type === 'show' && seasons >= 2 && seasons <= 4;
        if (f === 'longrunning') return item.type === 'show' && seasons >= 5;
        if (f === 'anime_tv') {
          if (item.type !== 'anime') return false;
          if (fmtUpper) return fmtUpper === 'TV' || fmtUpper === 'TV_SHORT' || fmtUpper === 'ONA';
          return seasons >= 1 || item.progress?.unit === 'episodes';
        }
        if (f === 'anime_movie') {
          if (item.type !== 'anime') return false;
          if (fmtUpper) return fmtUpper === 'MOVIE';
          return item.progress?.unit === 'minutes' || item.genres?.some((g) => /film|movie/i.test(g));
        }
        if (f === 'anime_ova') {
          if (item.type !== 'anime') return false;
          if (fmtUpper) return fmtUpper === 'OVA' || fmtUpper === 'SPECIAL';
          return item.genres?.some((g) => /ova|special/i.test(g));
        }
        return false;
      });
      if (!matchesFormat) return false;
    }

    // Book Format filter
    if (filters.bookFormats && filters.bookFormats.length > 0) {
      const pubLower = (item.publisher || '').toLowerCase();
      const fmtLower = (item.format || '').toLowerCase();
      const matchesBookFormat = filters.bookFormats.some((bf) => {
        if (bf === 'audiobook') {
          return fmtLower === 'audiobook' || item.progress?.unit === 'hours' || /audible|audio|hörbuch/i.test(pubLower);
        }
        if (bf === 'ebook') {
          return fmtLower === 'ebook' || /kindle|ebook|e-book/i.test(pubLower) || Boolean(item.isbn?.startsWith('B0'));
        }
        if (bf === 'physical') {
          return (
            fmtLower === 'physical' ||
            (!fmtLower &&
              !item.isbn?.startsWith('B0') &&
              item.progress?.unit !== 'hours' &&
              !/audible|audio|hörbuch|kindle|ebook|e-book/i.test(pubLower))
          );
        }
        return false;
      });
      if (!matchesBookFormat) return false;
    }

    // Page Length filter
    if (filters.pageLengths && filters.pageLengths.length > 0) {
      const pages = item.progress?.total || item.progress?.current || 0;
      const matchesLength = filters.pageLengths.some((pl) => {
        if (pl === 'short') return pages > 0 && pages < 200;
        if (pl === 'medium') return pages >= 200 && pages <= 500;
        if (pl === 'long') return pages > 500;
        return false;
      });
      if (!matchesLength) return false;
    }

    // Rating filter
    if (filters.ratings.length > 0) {
      const score = getMediaMetacriticScore(item) ?? 0;
      const userRating = item.rating ?? 0;
      const matchesRating = filters.ratings.some((r) => {
        if (r === '90') return score >= 90;
        if (r === '80') return score >= 80;
        if (r === '70') return score >= 70;
        if (r === 'stars5') return userRating >= 4.8;
        if (r === 'stars4') return userRating >= 3.8;
        if (r === 'stars3') return userRating >= 2.8;
        return false;
      });
      if (!matchesRating) return false;
    }

    // Tags / Genre filter
    if (filters.tags.length > 0) {
      const hasTag = item.genres?.some((g) => filters.tags.includes(g.trim()));
      if (!hasTag) return false;
    }

    // Instant search filter
    if (q) {
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchOriginal = item.originalTitle?.toLowerCase().includes(q);
      const matchCreator = item.creator?.toLowerCase().includes(q);
      const matchPublisher = item.publisher?.toLowerCase().includes(q);
      const matchGenres = item.genres?.some((g) => g.toLowerCase().includes(q));
      const matchCollection = item.collection_name?.toLowerCase().includes(q);
      const matchCustomLists = item.customLists?.some((l) => l.toLowerCase().includes(q));

      if (
        !matchTitle &&
        !matchOriginal &&
        !matchCreator &&
        !matchPublisher &&
        !matchGenres &&
        !matchCollection &&
        !matchCustomLists
      ) {
        return false;
      }
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    let diff = 0;
    switch (sortBy) {
      case 'achievements': {
        diff = getAchievementsPct(b) - getAchievementsPct(a);
        break;
      }
      case 'critics_rating': {
        const scoreA = getMediaMetacriticScore(a) ?? -1;
        const scoreB = getMediaMetacriticScore(b) ?? -1;
        diff = scoreB - scoreA;
        break;
      }
      case 'date_added': {
        const tA = new Date(a.createdAt || a.updatedAt).getTime();
        const tB = new Date(b.createdAt || b.updatedAt).getTime();
        diff = tB - tA;
        break;
      }
      case 'game_time': {
        diff = getPlaytimeHours(b) - getPlaytimeHours(a);
        break;
      }
      case 'genre': {
        const gA = a.genres?.[0] || 'zzz';
        const gB = b.genres?.[0] || 'zzz';
        diff = gA.localeCompare(gB);
        break;
      }
      case 'last_played': {
        diff = getLastPlayedTime(b) - getLastPlayedTime(a);
        if (diff === 0) {
          diff = getPlaytimeHours(b) - getPlaytimeHours(a);
        }
        break;
      }
      case 'platform': {
        diff = resolveGamePlatform(a).localeCompare(resolveGamePlatform(b));
        break;
      }
      case 'rating': {
        const rA = a.rating ?? -1;
        const rB = b.rating ?? -1;
        diff = rB - rA;
        break;
      }
      case 'release_date': {
        diff = getReleaseDateTime(b) - getReleaseDateTime(a);
        break;
      }
      case 'size_on_disk':
        diff = a.title.localeCompare(b.title);
        break;
      case 'tags': {
        const tA = a.collection_name || a.genres?.[0] || 'zzz';
        const tB = b.collection_name || b.genres?.[0] || 'zzz';
        diff = tA.localeCompare(tB);
        break;
      }
      case 'type': {
        const typeOrder: Record<MediaType, string> = {
          movie: 'Film',
          show: 'Serie',
          anime: 'Anime',
          book: 'Buch',
          game: 'Videospiel',
        };
        diff = (typeOrder[a.type] || a.type).localeCompare(typeOrder[b.type] || b.type, 'de');
        break;
      }
      case 'status': {
        const statusOrder: Record<MediaStatus, number> = {
          in_progress: 0,
          live_service: 1,
          planned: 2,
          paused: 3,
          completed: 4,
          dropped: 5,
          not_interested: 6,
          owned: 7,
        };
        diff = (statusOrder[a.status] ?? 99) - (statusOrder[b.status] ?? 99);
        break;
      }
      case 'progress': {
        const ratio = (item: MediaItem) => {
          const cur = item.type === 'game' ? item.gameTracker?.playtimeHours ?? item.progress.current : item.progress.current;
          const total = item.progress.total || 0;
          if (total > 0) return Math.min(1, cur / total);
          return cur > 0 ? 0.5 : 0;
        };
        diff = ratio(b) - ratio(a);
        break;
      }
      case 'title':
      default:
        diff = a.title.localeCompare(b.title);
        break;
    }

    if (diff === 0) {
      diff = a.title.localeCompare(b.title);
    }

    const naturallyAscending = ['title', 'genre', 'platform', 'tags', 'type', 'status'].includes(sortBy);
    if (naturallyAscending) {
      return sortDirection === 'asc' ? diff : -diff;
    }
    return sortDirection === 'desc' ? diff : -diff;
  });
}

export function groupMediaItems(
  items: MediaItem[],
  groupBy: GalaxyGroupKey
): { key: string; label: string; items: MediaItem[] }[] {
  if (groupBy === 'none') {
    return [{ key: 'all', label: '', items }];
  }

  const groupsMap = new Map<string, { label: string; items: MediaItem[] }>();

  if (groupBy === 'platform') {
    const platformOrder: { id: GalaxyPlatformFilter; label: string }[] = [
      { id: 'steam', label: 'Steam' },
      { id: 'psn', label: 'PlayStation' },
      { id: 'gog', label: 'GOG.com' },
      { id: 'other', label: 'Andere Plattformen' },
    ];
    for (const p of platformOrder) {
      groupsMap.set(p.id, { label: p.label, items: [] });
    }
    for (const item of items) {
      const p = resolveGamePlatform(item);
      const group = groupsMap.get(p) || groupsMap.get('other')!;
      group.items.push(item);
    }
  } else if (groupBy === 'status') {
    const statusOrder: { id: MediaStatus; label: string }[] = [
      { id: 'in_progress', label: 'Gerade dabei' },
      { id: 'live_service', label: 'Live-Service' },
      { id: 'completed', label: 'Beendet' },
      { id: 'planned', label: 'Geplant' },
      { id: 'paused', label: 'Pausiert' },
      { id: 'dropped', label: 'Abgebrochen' },
      { id: 'not_interested', label: 'Kein Interesse' },
    ];
    for (const s of statusOrder) {
      groupsMap.set(s.id, { label: s.label, items: [] });
    }
    for (const item of items) {
      const isLive = isLiveServiceGame(item);
      const key = isLive
        ? item.status === 'planned'
          ? 'planned'
          : item.status === 'not_interested'
          ? 'not_interested'
          : 'live_service'
        : item.status;
      const group = groupsMap.get(key) || groupsMap.get('in_progress')!;
      group.items.push(item);
    }
  } else if (groupBy === 'genre') {
    for (const item of items) {
      const genre = item.genres?.[0] || 'Ohne Genre';
      if (!groupsMap.has(genre)) {
        groupsMap.set(genre, { label: genre, items: [] });
      }
      groupsMap.get(genre)!.items.push(item);
    }
  } else if (groupBy === 'release_year') {
    for (const item of items) {
      let year = 'Unbekannt';
      if (item.releaseDate) {
        const match = item.releaseDate.match(/\b(19\d\d|20\d\d)\b/);
        if (match) year = match[1];
      }
      if (!groupsMap.has(year)) {
        groupsMap.set(year, { label: year, items: [] });
      }
      groupsMap.get(year)!.items.push(item);
    }
  }

  return Array.from(groupsMap.entries())
    .filter(([_, g]) => g.items.length > 0)
    .map(([key, g]) => ({ key, label: g.label, items: g.items }));
}

export interface LibraryAnalytics {
  totalItems: number;
  ownedCount: number;
  completedCount: number;
  inProgressCount: number;
  plannedCount: number;
  completionRate: number;
  ratedCount: number;
  averageUserRating: number;
  totalGameHours: number;
  totalPagesRead: number;
  totalEpisodesWatched: number;
  totalMovieMinutes: number;
  totalRewatches: number;
  byType: Record<MediaType, { count: number; completed: number; inProgress: number; avgRating: number }>;
  byPlatform: { steam: number; psn: number; gog: number; other: number };
  topGenres: { genre: string; count: number }[];
  completedByYear: { year: string; count: number }[];
}

export function computeLibraryStats(media: MediaItem[]): LibraryAnalytics {
  const byType: LibraryAnalytics['byType'] = {
    movie: { count: 0, completed: 0, inProgress: 0, avgRating: 0 },
    show: { count: 0, completed: 0, inProgress: 0, avgRating: 0 },
    anime: { count: 0, completed: 0, inProgress: 0, avgRating: 0 },
    book: { count: 0, completed: 0, inProgress: 0, avgRating: 0 },
    game: { count: 0, completed: 0, inProgress: 0, avgRating: 0 },
  };
  const typeRatingSums: Record<MediaType, { sum: number; n: number }> = {
    movie: { sum: 0, n: 0 },
    show: { sum: 0, n: 0 },
    anime: { sum: 0, n: 0 },
    book: { sum: 0, n: 0 },
    game: { sum: 0, n: 0 },
  };

  let ownedCount = 0;
  let completedCount = 0;
  let inProgressCount = 0;
  let plannedCount = 0;
  let ratingSum = 0;
  let ratedCount = 0;
  let totalGameHours = 0;
  let totalPagesRead = 0;
  let totalEpisodesWatched = 0;
  let totalMovieMinutes = 0;
  let totalRewatches = 0;

  const byPlatform = { steam: 0, psn: 0, gog: 0, other: 0 };
  const genreCounts = new Map<string, number>();
  const yearCounts = new Map<string, number>();

  for (const item of media) {
    const t = byType[item.type];
    if (t) {
      t.count++;
      if (item.status === 'completed') t.completed++;
      if (item.status === 'in_progress') t.inProgress++;
    }

    if (item.isOwned || item.status === 'owned') ownedCount++;
    if (item.status === 'completed') completedCount++;
    if (item.status === 'in_progress') inProgressCount++;
    if (item.status === 'planned') plannedCount++;
    if (item.rewatchCount && item.rewatchCount > 0) totalRewatches += item.rewatchCount;

    if (typeof item.rating === 'number' && item.rating > 0) {
      ratingSum += item.rating;
      ratedCount++;
      typeRatingSums[item.type].sum += item.rating;
      typeRatingSums[item.type].n++;
    }

    if (item.type === 'game') {
      totalGameHours += getPlaytimeHours(item);
      for (const p of resolveGamePlatforms(item)) {
        byPlatform[p]++;
      }
    } else if (item.type === 'book') {
      totalPagesRead += item.progress?.current || 0;
    } else if (item.type === 'show' || item.type === 'anime') {
      totalEpisodesWatched += item.progress?.current || 0;
    } else if (item.type === 'movie') {
      totalMovieMinutes += item.progress?.current || 0;
    }

    if (item.genres) {
      for (const g of item.genres) {
        const clean = g.trim();
        if (!clean || clean === 'Videospiel' || clean === 'PC / Konsole') continue;
        genreCounts.set(clean, (genreCounts.get(clean) || 0) + 1);
      }
    }

    if (item.finishedAt && item.status === 'completed') {
      const m = item.finishedAt.match(/\b(19\d\d|20\d\d)\b/);
      if (m) {
        yearCounts.set(m[1], (yearCounts.get(m[1]) || 0) + 1);
      }
    }
  }

  (Object.keys(byType) as MediaType[]).forEach((k) => {
    const r = typeRatingSums[k];
    byType[k].avgRating = r.n > 0 ? Math.round((r.sum / r.n) * 10) / 10 : 0;
  });

  const topGenres = Array.from(genreCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([genre, count]) => ({ genre, count }));

  const completedByYear = Array.from(yearCounts.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-8)
    .map(([year, count]) => ({ year, count }));

  return {
    totalItems: media.length,
    ownedCount,
    completedCount,
    inProgressCount,
    plannedCount,
    completionRate: media.length > 0 ? Math.round((completedCount / media.length) * 100) : 0,
    ratedCount,
    averageUserRating: ratedCount > 0 ? Math.round((ratingSum / ratedCount) * 10) / 10 : 0,
    totalGameHours: Math.round(totalGameHours * 10) / 10,
    totalPagesRead,
    totalEpisodesWatched,
    totalMovieMinutes,
    totalRewatches,
    byType,
    byPlatform,
    topGenres,
    completedByYear,
  };
}
