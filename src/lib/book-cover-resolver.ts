const COVER_CACHE = new Map<string, string | null>();
const MAX_CACHE_SIZE = 300;
const USER_AGENT = 'OmniList/1.0 (https://github.com/hiqqu/OmniList)';

function setCached(key: string, value: string | null) {
  if (COVER_CACHE.size >= MAX_CACHE_SIZE) {
    const oldestKey = COVER_CACHE.keys().next().value;
    if (oldestKey !== undefined) COVER_CACHE.delete(oldestKey);
  }
  COVER_CACHE.set(key, value);
}

export function isPlaceholderOrMissingCover(url?: string): boolean {
  if (!url || !url.trim()) return true;
  if (url.startsWith('data:image/svg+xml')) return true;
  if (url.includes('covers.openlibrary.org/b/isbn/')) return true;
  return false;
}

export async function verifyImageUrl(url: string, timeoutMs = 2000): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.ok) {
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      const cl = parseInt(res.headers.get('content-length') || '0', 10);
      if (ct.startsWith('image/') && (Number.isNaN(cl) || cl === 0 || cl > 1000)) {
        return true;
      }
    }
    // Fallback small range GET for servers rejecting HEAD
    const getRes = await fetch(url, {
      method: 'GET',
      headers: { 'User-Agent': USER_AGENT, Range: 'bytes=0-1023' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!getRes.ok) return false;
    const ct = (getRes.headers.get('content-type') || '').toLowerCase();
    const cl = parseInt(getRes.headers.get('content-length') || '0', 10);
    return ct.startsWith('image/') && (Number.isNaN(cl) || cl === 0 || cl > 1000);
  } catch {
    return false;
  }
}

function normalizeForMatch(s: string): string {
  return (s || '')
    .toLowerCase()
    .replace(/[^a-z0-9äöüß]+/g, ' ')
    .trim();
}

function isReasonableTitleMatch(targetTitle: string, candidateTitle: string): boolean {
  const a = normalizeForMatch(targetTitle);
  const b = normalizeForMatch(candidateTitle);
  if (!a || !b) return false;
  if (a === b || b.includes(a) || a.includes(b)) return true;
  const wordsA = a.split(' ').filter((w) => w.length > 2);
  if (wordsA.length === 0) return false;
  const hits = wordsA.filter((w) => b.includes(w)).length;
  return hits / wordsA.length >= 0.6;
}

const STUDY_GUIDE_REGEX =
  /\b(lekt[uü]rehilfe|zusammenfassung|analyse|interpretation|study guide|summary|k[oö]nigs erl[aä]uterungen|filmische mittel)\b/i;

function matchesAuthorLastName(author: string, candidateAuthor?: string): boolean {
  if (!author || !candidateAuthor) return false;
  const parts = normalizeForMatch(author).split(' ').filter(Boolean);
  const lastName = parts[parts.length - 1];
  if (!lastName || lastName.length < 2) return false;
  return normalizeForMatch(candidateAuthor).includes(lastName);
}

async function resolveFromAppleBooks(title: string, author?: string): Promise<string | null> {
  const cleanAuthor = author && author !== 'Autor' ? author.split(',')[0].trim() : '';
  const term = cleanAuthor ? `${title} ${cleanAuthor}` : title;
  const titleWantsGuide = STUDY_GUIDE_REGEX.test(title);

  for (const country of ['de', 'us']) {
    try {
      const res = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=ebook&country=${country}&limit=8`,
        { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(2500) }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const results: any[] = Array.isArray(data?.results) ? data.results : [];
      const titleMatches = results.filter((r) => {
        if (!r?.trackName || !r?.artworkUrl100) return false;
        if (!titleWantsGuide && STUDY_GUIDE_REGEX.test(r.trackName)) return false;
        return isReasonableTitleMatch(title, r.trackName);
      });
      const match =
        (cleanAuthor
          ? titleMatches.find((r) => matchesAuthorLastName(cleanAuthor, r.artistName))
          : undefined) || titleMatches[0];

      if (match?.artworkUrl100) {
        return String(match.artworkUrl100)
          .replace(/100x100bb/i, '600x900bb')
          .replace(/^http:\/\//i, 'https://');
      }
    } catch {
      // ignore Apple Books timeout
    }
  }
  return null;
}

async function resolveFromGoogleBooks(title: string, author?: string, isbn?: string): Promise<string | null> {
  const apiKey = process.env.GOOGLE_BOOKS_API_KEY;
  const keyParam = apiKey ? `&key=${encodeURIComponent(apiKey)}` : '';
  const cleanIsbn = isbn ? isbn.replace(/[-\s]/g, '').trim() : '';
  const cleanAuthor = author && author !== 'Autor' ? author.split(',')[0].trim() : '';

  const queries = cleanIsbn
    ? [`isbn:${cleanIsbn}`, `${title}${cleanAuthor ? ` ${cleanAuthor}` : ''}`]
    : [`${title}${cleanAuthor ? ` ${cleanAuthor}` : ''}`];

  for (const q of queries) {
    try {
      const res = await fetch(
        `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=5${keyParam}`,
        { signal: AbortSignal.timeout(2500) }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const items: any[] = Array.isArray(data?.items) ? data.items : [];
      for (const vol of items) {
        const info = vol?.volumeInfo;
        const links = info?.imageLinks;
        if (!links) continue;
        if (!cleanIsbn && info?.title && !isReasonableTitleMatch(title, info.title)) continue;
        const rawUrl =
          links.extraLarge ||
          links.large ||
          links.medium ||
          links.thumbnail ||
          links.smallThumbnail;
        if (rawUrl) {
          return String(rawUrl)
            .replace(/^http:\/\//i, 'https://')
            .replace('&edge=curl', '');
        }
      }
    } catch {
      // ignore Google Books timeout
    }
  }
  return null;
}

export async function resolveFromDnb(isbn?: string): Promise<string | null> {
  if (!isbn) return null;
  const clean = isbn.replace(/[-\s]/g, '').trim();
  if (!clean) return null;
  const dnbUrl = `https://portal.dnb.de/opac/mvb/cover?isbn=${encodeURIComponent(clean)}`;
  if (await verifyImageUrl(dnbUrl, 2000)) return dnbUrl;
  return null;
}

async function resolveFromOpenLibrary(
  isbn?: string,
  openLibraryCoverId?: number | string
): Promise<string | null> {
  if (openLibraryCoverId && String(openLibraryCoverId) !== '0') {
    const idUrl = `https://covers.openlibrary.org/b/id/${openLibraryCoverId}-L.jpg?default=false`;
    if (await verifyImageUrl(idUrl)) return idUrl;
  }
  if (isbn) {
    const clean = isbn.replace(/[-\s]/g, '').trim();
    if (clean) {
      const isbnUrl = `https://covers.openlibrary.org/b/isbn/${clean}-L.jpg?default=false`;
      if (await verifyImageUrl(isbnUrl)) return isbnUrl;
    }
  }
  return null;
}

async function resolveFromWikipedia(title: string): Promise<string | null> {
  const cleanTitle = title.replace(/\s*\([^)]*\)/g, '').trim();
  if (!cleanTitle) return null;

  for (const lang of ['de', 'en']) {
    try {
      const res = await fetch(
        `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanTitle)}`,
        { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(2000) }
      );
      if (!res.ok) continue;
      const data = await res.json();
      if (data?.type === 'standard') {
        const src = data?.originalimage?.source || data?.thumbnail?.source;
        if (src && typeof src === 'string') return src;
      }
    } catch {
      // ignore Wiki timeout
    }
  }
  return null;
}

/**
 * Löst ein echtes, verifiziertes Buch-Cover über mehrere Quellen auf:
 * 1. Apple Books / iTunes (sehr hohe Trefferquote für DE/EN-Ausgaben)
 * 2. Google Books Volumes API (ohne langRestrict-Sperre)
 * 3. Verifiziertes Open Library Cover (verhindert 404s bei deutschen ISBNs)
 * 4. Wikipedia Summary Thumbnail
 */
export async function resolveBookCoverUrl(opts: {
  title: string;
  author?: string;
  isbn?: string;
  openLibraryCoverId?: number | string;
}): Promise<string | null> {
  const cleanIsbn = opts.isbn ? opts.isbn.replace(/[-\s]/g, '').trim() : '';
  const cacheKey = `${cleanIsbn}|${normalizeForMatch(opts.title)}|${normalizeForMatch(opts.author || '')}|${opts.openLibraryCoverId || ''}`;
  if (COVER_CACHE.has(cacheKey)) {
    return COVER_CACHE.get(cacheKey) ?? null;
  }

  const [dnbCover, appleCover, gbCover, olCover] = await Promise.all([
    resolveFromDnb(cleanIsbn),
    resolveFromAppleBooks(opts.title, opts.author),
    resolveFromGoogleBooks(opts.title, opts.author, cleanIsbn),
    resolveFromOpenLibrary(cleanIsbn, opts.openLibraryCoverId),
  ]);

  const resolved = dnbCover || appleCover || gbCover || olCover || (await resolveFromWikipedia(opts.title));
  setCached(cacheKey, resolved || null);
  return resolved || null;
}
