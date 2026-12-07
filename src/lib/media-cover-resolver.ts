import {
  verifyImageUrl,
  resolveBookCoverUrl,
  isPlaceholderOrMissingCover,
} from './book-cover-resolver';

export { verifyImageUrl, resolveBookCoverUrl, isPlaceholderOrMissingCover };

const USER_AGENT = 'OmniList/1.0 (https://github.com/hiqqu/OmniList)';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 400;

const MEDIA_COVER_CACHE = new Map<string, { url: string | null; expiresAt: number }>();

function getCachedCover(key: string): string | null | undefined {
  const entry = MEDIA_COVER_CACHE.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    MEDIA_COVER_CACHE.delete(key);
    return undefined;
  }
  return entry.url;
}

function setCachedCover(key: string, url: string | null): void {
  if (MEDIA_COVER_CACHE.size >= MAX_CACHE_ENTRIES) {
    const oldest = MEDIA_COVER_CACHE.keys().next().value;
    if (oldest !== undefined) MEDIA_COVER_CACHE.delete(oldest);
  }
  MEDIA_COVER_CACHE.set(key, { url, expiresAt: Date.now() + CACHE_TTL_MS });
}

function normalizeTitle(s: string): string {
  return (s || '')
    .toLowerCase()
    .replace(/[^a-z0-9äöüß]+/g, ' ')
    .trim();
}

function isStrictTitleMatch(target: string, candidate?: string): boolean {
  if (!candidate) return false;
  const a = normalizeTitle(target);
  const b = normalizeTitle(candidate);
  if (!a || !b) return false;
  if (a === b || b.includes(a) || a.includes(b)) return true;
  const wordsA = a.split(' ').filter((w) => w.length > 2);
  if (wordsA.length === 0) return false;
  const hits = wordsA.filter((w) => b.includes(w)).length;
  return hits / wordsA.length >= 0.65;
}

async function resolveWikipediaPoster(title: string): Promise<string | null> {
  const cleanTitle = title.replace(/\s*\([^)]*\)/g, '').trim();
  if (!cleanTitle) return null;
  for (const lang of ['de', 'en']) {
    try {
      const res = await fetch(
        `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanTitle)}`,
        { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(2200) }
      );
      if (!res.ok) continue;
      const data = await res.json();
      if (data?.type === 'standard') {
        const src = data?.originalimage?.source || data?.thumbnail?.source;
        if (src && typeof src === 'string') {
          const cleanSrc = src.split('?')[0];
          if (await verifyImageUrl(cleanSrc, 2000)) return cleanSrc;
        }
      }
    } catch {
      // ignore timeout
    }
  }
  return null;
}

export async function resolveMovieCoverUrl(opts: {
  title: string;
  year?: string;
}): Promise<string | null> {
  const cacheKey = `movie|${normalizeTitle(opts.title)}|${opts.year || ''}`;
  const cached = getCachedCover(cacheKey);
  if (cached !== undefined) return cached;

  const tmdbKey = process.env.TMDB_API_KEY;
  if (tmdbKey) {
    try {
      const yearParam = opts.year ? `&year=${encodeURIComponent(opts.year)}` : '';
      const res = await fetch(
        `https://api.themoviedb.org/3/search/movie?api_key=${encodeURIComponent(tmdbKey)}&query=${encodeURIComponent(opts.title)}&language=de-DE${yearParam}`,
        { signal: AbortSignal.timeout(2500) }
      );
      if (res.ok) {
        const data = await res.json();
        const hit = (data.results || []).find(
          (r: any) => r?.poster_path && isStrictTitleMatch(opts.title, r.title || r.original_title)
        );
        if (hit?.poster_path) {
          const url = `https://image.tmdb.org/t/p/w600_and_h900_bestv2${hit.poster_path}`;
          setCachedCover(cacheKey, url);
          return url;
        }
      }
    } catch {
      // fallback
    }
  }

  for (const country of ['de', 'us']) {
    try {
      const res = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(opts.title)}&media=movie&country=${country}&limit=5`,
        { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(2500) }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const match = (data.results || []).find(
        (r: any) =>
          r?.artworkUrl100 &&
          isStrictTitleMatch(opts.title, r.trackName) &&
          (!opts.year || String(r.releaseDate || '').startsWith(opts.year))
      );
      if (match?.artworkUrl100) {
        const url = String(match.artworkUrl100)
          .replace(/100x100bb/i, '600x900bb')
          .replace(/^http:\/\//i, 'https://');
        setCachedCover(cacheKey, url);
        return url;
      }
    } catch {
      // fallback
    }
  }

  try {
    const omdbKey = process.env.OMDB_API_KEY || 'trilogy';
    const yearParam = opts.year ? `&y=${encodeURIComponent(opts.year)}` : '';
    const res = await fetch(
      `https://www.omdbapi.com/?apikey=${encodeURIComponent(omdbKey)}&t=${encodeURIComponent(opts.title)}&type=movie${yearParam}`,
      { signal: AbortSignal.timeout(2500) }
    );
    if (res.ok) {
      const data = await res.json();
      if (data?.Response === 'True' && data?.Poster && data.Poster !== 'N/A') {
        if (await verifyImageUrl(data.Poster, 2000)) {
          setCachedCover(cacheKey, data.Poster);
          return data.Poster;
        }
      }
    }
  } catch {
    // fallback
  }

  const wiki = await resolveWikipediaPoster(opts.title);
  setCachedCover(cacheKey, wiki);
  return wiki;
}

export async function resolveShowCoverUrl(opts: {
  title: string;
  tvmazeId?: string | number;
}): Promise<string | null> {
  const cacheKey = `show|${normalizeTitle(opts.title)}|${opts.tvmazeId || ''}`;
  const cached = getCachedCover(cacheKey);
  if (cached !== undefined) return cached;

  try {
    const tvUrl = opts.tvmazeId
      ? `https://api.tvmaze.com/shows/${opts.tvmazeId}`
      : `https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(opts.title)}`;
    const res = await fetch(tvUrl, { signal: AbortSignal.timeout(2500) });
    if (res.ok) {
      const show = await res.json();
      if (
        show?.image &&
        (opts.tvmazeId || isStrictTitleMatch(opts.title, show.name))
      ) {
        const img = (show.image.original || show.image.medium || '').replace(/^http:\/\//i, 'https://');
        if (img) {
          setCachedCover(cacheKey, img);
          return img;
        }
      }
    }
  } catch {
    // fallback
  }

  const tmdbKey = process.env.TMDB_API_KEY;
  if (tmdbKey) {
    try {
      const res = await fetch(
        `https://api.themoviedb.org/3/search/tv?api_key=${encodeURIComponent(tmdbKey)}&query=${encodeURIComponent(opts.title)}&language=de-DE`,
        { signal: AbortSignal.timeout(2500) }
      );
      if (res.ok) {
        const data = await res.json();
        const hit = (data.results || []).find(
          (r: any) => r?.poster_path && isStrictTitleMatch(opts.title, r.name || r.original_name)
        );
        if (hit?.poster_path) {
          const url = `https://image.tmdb.org/t/p/w600_and_h900_bestv2${hit.poster_path}`;
          setCachedCover(cacheKey, url);
          return url;
        }
      }
    } catch {
      // fallback
    }
  }

  for (const country of ['de', 'us']) {
    try {
      const res = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(opts.title)}&media=tvShow&country=${country}&limit=5`,
        { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(2500) }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const match = (data.results || []).find(
        (r: any) => r?.artworkUrl100 && isStrictTitleMatch(opts.title, r.collectionName || r.artistName)
      );
      if (match?.artworkUrl100) {
        const url = String(match.artworkUrl100)
          .replace(/100x100bb/i, '600x900bb')
          .replace(/^http:\/\//i, 'https://');
        setCachedCover(cacheKey, url);
        return url;
      }
    } catch {
      // fallback
    }
  }

  setCachedCover(cacheKey, null);
  return null;
}

export async function resolveAnimeCoverUrl(opts: {
  title: string;
  anilistId?: number;
}): Promise<string | null> {
  const cacheKey = `anime|${normalizeTitle(opts.title)}|${opts.anilistId || ''}`;
  const cached = getCachedCover(cacheKey);
  if (cached !== undefined) return cached;

  try {
    const query = opts.anilistId
      ? `query ($id: Int) { Media(id: $id, type: ANIME) { coverImage { extraLarge large } } }`
      : `query ($search: String) { Media(search: $search, type: ANIME, sort: POPULARITY_DESC) { title { romaji english } coverImage { extraLarge large } } }`;
    const res = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        query,
        variables: opts.anilistId ? { id: opts.anilistId } : { search: opts.title },
      }),
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const json = await res.json();
      const media = json?.data?.Media;
      const img = media?.coverImage?.extraLarge || media?.coverImage?.large;
      if (img) {
        setCachedCover(cacheKey, img);
        return img;
      }
    }
  } catch {
    // fallback
  }

  try {
    const res = await fetch(
      `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(opts.title)}&limit=3`,
      { signal: AbortSignal.timeout(2500) }
    );
    if (res.ok) {
      const data = await res.json();
      const hit = (data.data || []).find(
        (m: any) =>
          m?.images?.jpg?.large_image_url &&
          (isStrictTitleMatch(opts.title, m.title) || isStrictTitleMatch(opts.title, m.title_english))
      );
      const url = hit?.images?.jpg?.large_image_url || data.data?.[0]?.images?.jpg?.large_image_url;
      if (url) {
        setCachedCover(cacheKey, url);
        return url;
      }
    }
  } catch {
    // ignore
  }

  setCachedCover(cacheKey, null);
  return null;
}
