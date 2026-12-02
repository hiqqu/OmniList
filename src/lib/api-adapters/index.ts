import { MediaType, SearchResultItem, MediaItem, SequelNotification } from '@/types/media';
import { MediaAdapter } from './types';
import { TMDBAdapter, POPULAR_TMDB_CATALOG } from './tmdb';
import { AniListAdapter } from './anilist';
import { GoogleBooksAdapter, POPULAR_BOOKS_CATALOG } from './googlebooks';
import { RAWGAdapter, POPULAR_GAMES_CATALOG } from './rawg';
import { searchCache } from '../cache';
import { isSequelInLibrary, isSequelDismissed, cleanStaleSequels } from '../sequels';

const tmdbAdapter = new TMDBAdapter();
const anilistAdapter = new AniListAdapter();
const booksAdapter = new GoogleBooksAdapter();
const rawgAdapter = new RAWGAdapter();

export function getAdapter(type: MediaType): MediaAdapter {
  switch (type) {
    case 'movie':
    case 'show':
      return tmdbAdapter;
    case 'anime':
      return anilistAdapter;
    case 'book':
      return booksAdapter;
    case 'game':
      return rawgAdapter;
    default:
      return tmdbAdapter;
  }
}

export async function searchMedia(query: string, type: MediaType): Promise<SearchResultItem[]> {
  const qClean = (query || '').toLowerCase().trim();

  if (!qClean) {
    if (type === 'movie' || type === 'show') return POPULAR_TMDB_CATALOG;
    if (type === 'book') return POPULAR_BOOKS_CATALOG;
    if (type === 'game') return POPULAR_GAMES_CATALOG;
    if (type === 'anime') return await getAdapter('anime').search('');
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
