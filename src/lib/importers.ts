import { MediaItem, MediaStatus, SequelNotification } from '@/types/media';
import { migrateMediaItems } from './storage';

function parseDateString(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('0000')) return undefined;
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
  const parsed = new Date(trimmed);
  if (isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString().split('T')[0];
}

export type ImportFormat =
  | 'auto'
  | 'omnilist-json'
  | 'letterboxd-csv'
  | 'imdb-csv'
  | 'goodreads-csv'
  | 'mal-json'
  | 'anilist-json';

export interface ImportParseResult {
  items: MediaItem[];
  sequels?: SequelNotification[];
  dismissedSequels?: string[];
  integrations?: {
    steam?: { steamInput?: string };
    psn?: { npsso?: string };
    gog?: { username?: string; token?: string };
  };
  detectedFormat: string;
  warnings: string[];
}

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/** RFC-4180 compliant CSV parser supporting quoted fields, escaped quotes, and BOM */
export function parseCsvRecords(rawText: string): { headers: string[]; rows: Record<string, string>[] } {
  const text = stripBom(rawText).trim();
  if (!text) return { headers: [], rows: [] };

  const matrix: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        matrix.push(row);
      }
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) {
    matrix.push(row);
  }

  if (matrix.length < 2) {
    return { headers: matrix[0] || [], rows: [] };
  }

  const headers = matrix[0].map((h) => h.trim());
  const rows: Record<string, string>[] = [];
  for (let r = 1; r < matrix.length; r++) {
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = matrix[r][c] ?? '';
    }
    rows.push(obj);
  }

  return { headers, rows };
}

function makeImportId(prefix: string, index: number): string {
  return `media-${prefix}-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`;
}

function cleanExcelFormulaValue(val?: string): string | undefined {
  if (!val) return undefined;
  const cleaned = val.replace(/^="?/, '').replace(/"?$/, '').trim();
  return cleaned || undefined;
}

function parseLetterboxdCsv(rows: Record<string, string>[]): MediaItem[] {
  const now = new Date().toISOString();
  const seen = new Set<string>();
  const items: MediaItem[] = [];

  rows.forEach((row, idx) => {
    const title = (row['Name'] || row['Title'] || '').trim();
    if (!title) return;

    const year = (row['Year'] || '').trim();
    const uri = (row['Letterboxd URI'] || '').trim();
    const dedupeKey = `${title.toLowerCase()}::${year}`;
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);

    const rawRating = parseFloat(row['Rating'] || row['Rating10'] || '');
    const rating = !isNaN(rawRating) && rawRating > 0 ? Math.min(5, rawRating > 5 ? rawRating / 2 : rawRating) : undefined;

    const watchedDate = parseDateString(row['Watched Date'] || row['Date']);
    const hasWatched = Boolean(watchedDate || rating !== undefined || row['Rewatch']);
    const status: MediaStatus = hasWatched ? 'completed' : 'planned';

    items.push({
      id: makeImportId('lb', idx),
      title,
      type: 'movie',
      status,
      isOwned: false,
      coverUrl: '',
      external_id: uri
        ? `letterboxd:${uri.split('/').filter(Boolean).pop() || idx}`
        : `letterboxd:${title.toLowerCase().replace(/[^a-z0-9]/g, '')}:${year || idx}`,
      releaseDate: /^\d{4}$/.test(year) ? `${year}-01-01` : undefined,
      rating,
      progress: {
        current: status === 'completed' ? 120 : 0,
        total: 120,
        unit: 'minutes',
      },
      genres: ['Film'],
      finishedAt: status === 'completed' ? watchedDate || undefined : undefined,
      rewatchCount: row['Rewatch']?.toLowerCase() === 'yes' ? 1 : undefined,
      createdAt: now,
      updatedAt: now,
    });
  });

  return items;
}

function parseImdbCsv(rows: Record<string, string>[]): MediaItem[] {
  const now = new Date().toISOString();
  const items: MediaItem[] = [];

  rows.forEach((row, idx) => {
    const title = (row['Title'] || '').trim();
    if (!title) return;

    const titleType = (row['Title Type'] || '').toLowerCase();
    const isShow = titleType.includes('series') || titleType.includes('tv mini') || titleType.includes('episode');
    const type = isShow ? 'show' : 'movie';

    const yourRatingRaw = parseFloat(row['Your Rating'] || '');
    const imdbRatingRaw = parseFloat(row['IMDb Rating'] || '');
    const rating = !isNaN(yourRatingRaw) && yourRatingRaw > 0 ? Math.round((yourRatingRaw / 2) * 10) / 10 : undefined;
    const communityRating = !isNaN(imdbRatingRaw) && imdbRatingRaw > 0 ? Math.round(imdbRatingRaw * 10) / 10 : undefined;

    const runtime = parseInt(row['Runtime (mins)'] || '', 10);
    const totalUnits = !isNaN(runtime) && runtime > 0 ? runtime : undefined;
    const year = parseInt(row['Year'] || '', 10);
    const dateRated = parseDateString(row['Date Rated']);
    const hasRating = rating !== undefined || Boolean(dateRated);
    const status: MediaStatus = hasRating ? 'completed' : 'planned';

    const genres = (row['Genres'] || '')
      .split(',')
      .map((g) => g.trim())
      .filter(Boolean);

    const imdbId = (row['Const'] || '').trim();

    items.push({
      id: makeImportId('imdb', idx),
      title,
      originalTitle: (row['Original Title'] || '').trim() || undefined,
      type,
      status,
      isOwned: false,
      coverUrl: '',
      external_id: imdbId ? `imdb:${imdbId}` : `imdb:${title.toLowerCase().replace(/[^a-z0-9]/g, '')}:${idx}`,
      creator: (row['Directors'] || '').trim() || undefined,
      genres: genres.length > 0 ? genres : undefined,
      releaseDate: parseDateString(row['Release Date']) || (!isNaN(year) ? `${year}-01-01` : undefined),
      rating,
      communityRating,
      progress: {
        current: status === 'completed' ? (type === 'movie' ? totalUnits || 120 : 1) : 0,
        total: type === 'movie' ? totalUnits : undefined,
        unit: type === 'movie' ? 'minutes' : 'episodes',
      },
      finishedAt: status === 'completed' ? dateRated || undefined : undefined,
      createdAt: now,
      updatedAt: now,
    });
  });

  return items;
}

function parseGoodreadsCsv(rows: Record<string, string>[]): MediaItem[] {
  const now = new Date().toISOString();
  const items: MediaItem[] = [];

  rows.forEach((row, idx) => {
    const title = (row['Title'] || '').trim();
    if (!title) return;

    const shelf = (row['Exclusive Shelf'] || '').toLowerCase();
    let status: MediaStatus = 'planned';
    if (shelf === 'read') status = 'completed';
    else if (shelf === 'currently-reading') status = 'in_progress';

    const myRating = parseFloat(row['My Rating'] || '');
    const avgRating = parseFloat(row['Average Rating'] || '');
    const pages = parseInt(row['Number of Pages'] || '', 10);
    const totalPages = !isNaN(pages) && pages > 0 ? pages : undefined;
    const isbn = cleanExcelFormulaValue(row['ISBN13']) || cleanExcelFormulaValue(row['ISBN']);
    const pubYear = parseInt(row['Original Publication Year'] || row['Year Published'] || '', 10);
    const dateRead = parseDateString(row['Date Read']);
    const dateAdded = parseDateString(row['Date Added']);

    const readCount = parseInt(row['Read Count'] || '', 10);

    items.push({
      id: makeImportId('gr', idx),
      title,
      type: 'book',
      status,
      isOwned: Boolean(row['Owned Copies'] && parseInt(row['Owned Copies'], 10) > 0),
      coverUrl: '',
      external_id: isbn ? `isbn:${isbn}` : `goodreads:${title.toLowerCase().replace(/[^a-z0-9]/g, '')}:${idx}`,
      isbn,
      creator: (row['Author'] || row['Author l-f'] || '').trim() || undefined,
      publisher: (row['Publisher'] || '').trim() || undefined,
      releaseDate: !isNaN(pubYear) ? `${pubYear}-01-01` : undefined,
      rating: !isNaN(myRating) && myRating > 0 ? Math.min(5, myRating) : undefined,
      communityRating: !isNaN(avgRating) && avgRating > 0 ? Math.round(avgRating * 2 * 10) / 10 : undefined,
      notes: (row['My Review'] || row['Private Notes'] || '').trim() || undefined,
      progress: {
        current: status === 'completed' ? totalPages || 0 : 0,
        total: totalPages,
        unit: 'pages',
      },
      genres: ['Buch'],
      startedAt: dateAdded || undefined,
      finishedAt: status === 'completed' ? dateRead || undefined : undefined,
      rewatchCount: !isNaN(readCount) && readCount > 1 ? readCount - 1 : undefined,
      createdAt: now,
      updatedAt: now,
    });
  });

  return items;
}

function mapAnimeStatus(raw: string | number | undefined): MediaStatus {
  const s = String(raw || '').toLowerCase();
  if (s === 'completed' || s === '2') return 'completed';
  if (s === 'watching' || s === 'current' || s === '1') return 'in_progress';
  if (s === 'paused' || s === 'on-hold' || s === 'on_hold' || s === '3') return 'paused';
  if (s === 'dropped' || s === '4') return 'dropped';
  return 'planned';
}

function parseAniListOrMalJson(parsed: any): { items: MediaItem[]; detectedFormat: string } {
  const now = new Date().toISOString();

  // Case 1: AniList list array or MediaListCollection
  const aniLists = parsed?.data?.MediaListCollection?.lists || parsed?.lists;
  if (Array.isArray(aniLists)) {
    const items: MediaItem[] = [];
    let idx = 0;
    for (const listGroup of aniLists) {
      const entries = listGroup.entries || [];
      for (const entry of entries) {
        const m = entry.media || entry;
        const title = m?.title?.userPreferred || m?.title?.english || m?.title?.romaji || m?.title;
        if (!title || typeof title !== 'string') continue;

        const scoreRaw = typeof entry.score === 'number' ? entry.score : 0;
        const rating = scoreRaw > 0 ? Math.round((scoreRaw > 5 ? scoreRaw / 2 : scoreRaw) * 10) / 10 : undefined;

        items.push({
          id: makeImportId('al', idx++),
          title,
          originalTitle: m?.title?.native || m?.title?.romaji || undefined,
          type: 'anime',
          format: m?.format || undefined,
          status: mapAnimeStatus(entry.status || listGroup.name),
          isOwned: false,
          coverUrl: m?.coverImage?.extraLarge || m?.coverImage?.large || '',
          bannerUrl: m?.bannerImage || undefined,
          external_id: m?.id ? `anilist:${m.id}` : `anilist:${title.toLowerCase().replace(/[^a-z0-9]/g, '')}:${idx}`,
          genres: Array.isArray(m?.genres) ? m.genres.slice(0, 4) : ['Anime'],
          rating,
          notes: typeof entry.notes === 'string' && entry.notes.trim() ? entry.notes.trim() : undefined,
          progress: {
            current: typeof entry.progress === 'number' ? entry.progress : 0,
            total: typeof m?.episodes === 'number' ? m.episodes : undefined,
            unit: 'episodes',
          },
          rewatchCount: typeof entry.repeat === 'number' && entry.repeat > 0 ? entry.repeat : undefined,
          createdAt: now,
          updatedAt: now,
        });
      }
    }
    return { items, detectedFormat: 'AniList JSON' };
  }

  // Case 2: MyAnimeList JSON export ({ anime: [...] } or array with series_title)
  const malList = Array.isArray(parsed?.anime)
    ? parsed.anime
    : Array.isArray(parsed) && parsed[0]?.series_title
    ? parsed
    : null;

  if (malList) {
    const items: MediaItem[] = malList
      .map((entry: any, idx: number): MediaItem | null => {
        const title = String(entry.series_title || '').trim();
        if (!title) return null;
        const rawScore = Number(entry.my_score || 0);
        const total = Number(entry.series_episodes || 0);
        const watched = Number(entry.my_watched_episodes || 0);
        const status = mapAnimeStatus(entry.my_status);

        return {
          id: makeImportId('mal', idx),
          title,
          type: 'anime',
          status,
          isOwned: false,
          coverUrl: '',
          external_id: entry.series_animedb_id ? `mal:${entry.series_animedb_id}` : `mal:${title.toLowerCase().replace(/[^a-z0-9]/g, '')}:${idx}`,
          rating: rawScore > 0 ? Math.min(5, Math.round((rawScore / 2) * 10) / 10) : undefined,
          notes: typeof entry.my_comments === 'string' && entry.my_comments.trim() ? entry.my_comments.trim() : undefined,
          progress: {
            current: watched,
            total: total > 0 ? total : undefined,
            unit: 'episodes',
          },
          genres: ['Anime'],
          startedAt: parseDateString(entry.my_start_date),
          finishedAt: status === 'completed' ? parseDateString(entry.my_finish_date) : undefined,
          rewatchCount: Number(entry.my_times_watched || 0) > 0 ? Number(entry.my_times_watched) : undefined,
          createdAt: now,
          updatedAt: now,
        };
      })
      .filter((x: MediaItem | null): x is MediaItem => x !== null);

    return { items, detectedFormat: 'MyAnimeList JSON' };
  }

  return { items: [], detectedFormat: 'Unbekanntes JSON' };
}

export function parseImportFile(
  rawContent: string,
  filename: string,
  formatHint: ImportFormat = 'auto'
): ImportParseResult {
  const warnings: string[] = [];
  const lowerName = filename.toLowerCase();
  const trimmed = stripBom(rawContent).trim();

  if (!trimmed) {
    throw new Error('Die ausgewählte Datei ist leer.');
  }

  // Try JSON formats first if filename ends with .json or content starts with { / [
  const looksJson =
    formatHint === 'omnilist-json' ||
    formatHint === 'mal-json' ||
    formatHint === 'anilist-json' ||
    lowerName.endsWith('.json') ||
    trimmed.startsWith('{') ||
    trimmed.startsWith('[');

  if (looksJson && formatHint !== 'letterboxd-csv' && formatHint !== 'imdb-csv' && formatHint !== 'goodreads-csv') {
    const parsed = JSON.parse(trimmed);

    // Check AniList / MAL first when requested or matching signature
    if (
      formatHint === 'anilist-json' ||
      formatHint === 'mal-json' ||
      parsed?.data?.MediaListCollection ||
      Array.isArray(parsed?.anime) ||
      (Array.isArray(parsed) && parsed[0]?.series_title)
    ) {
      const aniRes = parseAniListOrMalJson(parsed);
      return {
        items: migrateMediaItems(aniRes.items).items,
        detectedFormat: aniRes.detectedFormat,
        warnings,
      };
    }

    // Standard OmniList JSON backup
    const rawMedia = Array.isArray(parsed) ? parsed : parsed?.media;
    if (!Array.isArray(rawMedia)) {
      throw new Error('JSON-Struktur wird nicht erkannt (kein "media"-Array, AniList- oder MAL-Export gefunden).');
    }

    return {
      items: migrateMediaItems(rawMedia).items,
      sequels: Array.isArray(parsed?.sequels) ? parsed.sequels : undefined,
      dismissedSequels: Array.isArray(parsed?.dismissedSequels) ? parsed.dismissedSequels : undefined,
      integrations: parsed?.integrations,
      detectedFormat: 'OmniList JSON',
      warnings,
    };
  }

  // CSV formats (Letterboxd, IMDb, Goodreads)
  const { headers, rows } = parseCsvRecords(trimmed);
  if (rows.length === 0) {
    throw new Error('CSV enthält keine importierbaren Datenzeilen.');
  }

  const headerSet = new Set(headers.map((h) => h.trim()));

  if (
    formatHint === 'letterboxd-csv' ||
    (formatHint === 'auto' && headerSet.has('Letterboxd URI'))
  ) {
    return {
      items: migrateMediaItems(parseLetterboxdCsv(rows)).items,
      detectedFormat: 'Letterboxd CSV',
      warnings,
    };
  }

  if (
    formatHint === 'imdb-csv' ||
    (formatHint === 'auto' && (headerSet.has('IMDb Rating') || headerSet.has('Title Type') || headerSet.has('Const')))
  ) {
    return {
      items: migrateMediaItems(parseImdbCsv(rows)).items,
      detectedFormat: 'IMDb CSV',
      warnings,
    };
  }

  if (
    formatHint === 'goodreads-csv' ||
    (formatHint === 'auto' && (headerSet.has('Exclusive Shelf') || headerSet.has('Book Id') || headerSet.has('ISBN13')))
  ) {
    return {
      items: migrateMediaItems(parseGoodreadsCsv(rows)).items,
      detectedFormat: 'Goodreads CSV',
      warnings,
    };
  }

  // Generic fallback for simple Letterboxd-like CSV (Name + Year)
  if (headerSet.has('Name')) {
    warnings.push('Format anhand von Spalte "Name" als Film-CSV interpretiert.');
    return {
      items: migrateMediaItems(parseLetterboxdCsv(rows)).items,
      detectedFormat: 'Film CSV',
      warnings,
    };
  }

  throw new Error(
    `CSV-Spalten nicht erkannt (${headers.slice(0, 5).join(', ')}). Unterstützt: Letterboxd, IMDb, Goodreads.`
  );
}
