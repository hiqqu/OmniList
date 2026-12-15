import { MediaType, SearchResultItem, MediaItem, SequelNotification } from '@/types/media';
import { MediaAdapter } from './types';
import { TMDBAdapter, POPULAR_TMDB_CATALOG } from './tmdb';
import { AniListAdapter } from './anilist';
import { GoogleBooksAdapter, POPULAR_BOOKS_CATALOG } from './googlebooks';
import { RAWGAdapter, POPULAR_GAMES_CATALOG } from './rawg';
import { searchCache } from '../cache';
import { isSequelInLibrary, isSequelDismissed, cleanStaleSequels } from '../sequels';

const tmdbMovieAdapter = new TMDBAdapter('movie');
const tmdbShowAdapter = new TMDBAdapter('show');
const anilistAdapter = new AniListAdapter();
const booksAdapter = new GoogleBooksAdapter();
const rawgAdapter = new RAWGAdapter();

export function getAdapter(type: MediaType): MediaAdapter {
  switch (type) {
    case 'movie':
      return tmdbMovieAdapter;
    case 'show':
      return tmdbShowAdapter;
    case 'anime':
      return anilistAdapter;
    case 'book':
      return booksAdapter;
    case 'game':
      return rawgAdapter;
    default:
      return tmdbMovieAdapter;
  }
}

export async function searchMedia(
  query: string,
  type: MediaType,
  page = 1
): Promise<SearchResultItem[]> {
  const qClean = (query || '').toLowerCase().trim();
  const safePage = Math.max(1, Math.min(20, Math.floor(page || 1)));

  if (!qClean) {
    const cacheKey = `popular:${type}:p${safePage}`;
    const cached = searchCache.get<SearchResultItem[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const adapter = getAdapter(type);
    let results: SearchResultItem[] = [];
    if (adapter.getPopular) {
      results = await adapter.getPopular(safePage);
    } else if (type === 'movie' || type === 'show') {
      results = safePage === 1 ? POPULAR_TMDB_CATALOG : [];
    } else if (type === 'book') {
      results = safePage === 1 ? POPULAR_BOOKS_CATALOG : [];
    } else if (type === 'game') {
      results = safePage === 1 ? POPULAR_GAMES_CATALOG : [];
    } else if (type === 'anime') {
      results = safePage === 1 ? await adapter.search('') : [];
    }

    if (results.length > 0) {
      searchCache.set(cacheKey, results);
    }
    return results;
  }

  const cacheKey = `search:${type}:${qClean}`;
  const cached = searchCache.get<SearchResultItem[]>(cacheKey);
  if (cached) {
    return cached;
  }

  const adapter = getAdapter(type);
  const results = await adapter.search(qClean);

  searchCache.set(cacheKey, results);
  return results;
}

export async function checkSequelsForLibrary(
  items: MediaItem[],
  dismissedKeys?: string[]
): Promise<SequelNotification[]> {
  const notifications: SequelNotification[] = [];
  const dismissedSet =
    dismissedKeys && dismissedKeys.length > 0
      ? new Set(dismissedKeys.map((k) => k.trim().toLowerCase()))
      : undefined;

  const eligible = items.filter(
    (item) => item.status === 'completed' || item.status === 'in_progress'
  );

  // Process in bounded batches of 5 to avoid timeouts while avoiding API rate spikes
  const BATCH_SIZE = 5;
  for (let i = 0; i < eligible.length; i += BATCH_SIZE) {
    const batch = eligible.slice(i, i + BATCH_SIZE);
    const settled = await Promise.allSettled(
      batch.map(async (item) => {
        const adapter = getAdapter(item.type);
        return adapter.checkSequels(item);
      })
    );

    settled.forEach((res, idx) => {
      if (res.status === 'fulfilled' && res.value) {
        const sequel = res.value;
        if (!isSequelInLibrary(sequel, items) && !isSequelDismissed(sequel, dismissedSet)) {
          notifications.push(sequel);
        }
      } else if (res.status === 'rejected') {
        console.warn(`Sequel check failed for item ${batch[idx]?.title}:`, res.reason);
      }
    });
  }

  return cleanStaleSequels(notifications, items, dismissedSet);
}
