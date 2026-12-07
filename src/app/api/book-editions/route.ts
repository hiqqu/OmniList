import { NextRequest, NextResponse } from 'next/server';
import { searchDnb, GERMAN_PUBLISHER_REGEX } from '@/lib/dnb';
import { formatIsbn } from '@/lib/api-adapters/googlebooks';
import { verifyImageUrl } from '@/lib/book-cover-resolver';

export const dynamic = 'force-dynamic';

export interface BookEditionItem {
  id: string;
  title: string;
  subtitle?: string;
  publisher: string;
  year?: string;
  isbn?: string;
  formattedIsbn?: string;
  pages: number;
  coverUrl: string;
  language?: string;
  isGerman?: boolean;
}

interface CandidateEdition extends Omit<BookEditionItem, 'coverUrl'> {
  coverUrl?: string;
  openLibraryCoverId?: number | string;
}

function normalizeCoverUrl(rawUrl?: string): string | undefined {
  if (!rawUrl || typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith('data:image/svg+xml')) return undefined;
  return trimmed.replace(/^http:\/\//i, 'https://').replace('&edge=curl', '');
}

function normalizeTitleForMatch(s: string): string {
  return (s || '')
    .toLowerCase()
    .replace(/[^a-z0-9äöüß]+/g, ' ')
    .trim();
}

function isMatchingTitle(targetTitle: string, candidateTitle: string): boolean {
  const a = normalizeTitleForMatch(targetTitle);
  const b = normalizeTitleForMatch(candidateTitle);
  if (!a || !b) return false;
  if (a === b || b.includes(a) || a.includes(b)) return true;
  const wordsA = a.split(' ').filter((w) => w.length > 2);
  if (wordsA.length === 0) return false;
  const hits = wordsA.filter((w) => b.includes(w)).length;
  return hits / wordsA.length >= 0.6;
}

function formatPublisherName(raw: string): string {
  const clean = raw.trim();
  if (!clean) return 'Apple Books Ausgabe';
  return clean
    .split(/(\s+|-)/)
    .map((part) => (/^[a-zäöüß]/i.test(part) ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join('');
}

async function fetchGoogleBooksCoverByIsbn(cleanIsbn: string): Promise<string | undefined> {
  try {
    const apiKey = process.env.GOOGLE_BOOKS_API_KEY;
    const keyParam = apiKey ? `&key=${encodeURIComponent(apiKey)}` : '';
    const res = await fetch(
      `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(`isbn:${cleanIsbn}`)}&maxResults=1${keyParam}`,
      { signal: AbortSignal.timeout(2000) }
    );
    if (!res.ok) return undefined;
    const data = await res.json();
    const links = data?.items?.[0]?.volumeInfo?.imageLinks;
    if (!links) return undefined;
    return normalizeCoverUrl(
      links.extraLarge || links.large || links.medium || links.thumbnail || links.smallThumbnail
    );
  } catch {
    return undefined;
  }
}

async function resolveCandidateCover(candidate: CandidateEdition): Promise<string | undefined> {
  if (candidate.coverUrl && !candidate.coverUrl.startsWith('data:image/svg+xml')) {
    return candidate.coverUrl;
  }

  if (candidate.isbn) {
    const clean = candidate.isbn.replace(/[-\s]/g, '').trim();
    if (clean) {
      // 1. DNB MVB Cover (official German publisher covers, fast & unmetered)
      const dnbUrl = `https://portal.dnb.de/opac/mvb/cover?isbn=${encodeURIComponent(clean)}`;
      if (await verifyImageUrl(dnbUrl, 2000)) {
        return dnbUrl;
      }

      // 2. Open Library coverId if available
      if (candidate.openLibraryCoverId && String(candidate.openLibraryCoverId) !== '0') {
        const idUrl = `https://covers.openlibrary.org/b/id/${candidate.openLibraryCoverId}-L.jpg?default=false`;
        if (await verifyImageUrl(idUrl, 2000)) {
          return idUrl;
        }
      }

      // 3. Open Library ISBN cover
      const isbnUrl = `https://covers.openlibrary.org/b/isbn/${clean}-L.jpg?default=false`;
      if (await verifyImageUrl(isbnUrl, 2000)) {
        return isbnUrl;
      }

      // 4. Google Books ISBN fallback
      const gbCover = await fetchGoogleBooksCoverByIsbn(clean);
      if (gbCover) {
        return gbCover;
      }
    }
  } else if (candidate.openLibraryCoverId && String(candidate.openLibraryCoverId) !== '0') {
    const idUrl = `https://covers.openlibrary.org/b/id/${candidate.openLibraryCoverId}-L.jpg?default=false`;
    if (await verifyImageUrl(idUrl, 2000)) {
      return idUrl;
    }
  }

  return undefined;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const rawWorkKey = searchParams.get('workKey') || '';
    const title = (searchParams.get('title') || '').trim();
    const author = (searchParams.get('author') || '').trim();
    const publisherQuery = (searchParams.get('publisher') || '').trim().toLowerCase();

    const candidates: CandidateEdition[] = [];
    const seenIsbns = new Set<string>();
    const seenMetaKeys = new Set<string>();

    const registerCandidate = (item: CandidateEdition) => {
      const cleanIsbn = item.isbn?.replace(/[-\s]/g, '').trim();
      if (cleanIsbn) {
        if (seenIsbns.has(cleanIsbn)) return;
        seenIsbns.add(cleanIsbn);
      } else {
        const metaKey = `${item.publisher.toLowerCase().trim()}|${item.title.toLowerCase().trim()}|${item.year || ''}`;
        if (seenMetaKeys.has(metaKey)) return;
        seenMetaKeys.add(metaKey);
      }
      candidates.push({ ...item, isbn: cleanIsbn });
    };

    // 1. Fetch German Editions from Deutsche Nationalbibliothek (DNB)
    if (title) {
      const dnbSearchTerm = publisherQuery
        ? `${title} ${publisherQuery}`
        : author
        ? `${title} ${author}`
        : title;

      const dnbRecords = await searchDnb(dnbSearchTerm, 15);
      for (const rec of dnbRecords) {
        if (!rec.title) continue;
        const cleanIsbn = rec.isbn?.replace(/[-\s]/g, '');
        const publisherName = rec.publisher || 'Deutscher Verlag';

        registerCandidate({
          id: cleanIsbn ? `isbn:${cleanIsbn}` : `dnb:${Date.now()}:${Math.random().toString(36).slice(2, 6)}`,
          title: rec.title,
          subtitle: rec.subtitle,
          publisher: publisherName,
          year: rec.year,
          isbn: cleanIsbn,
          formattedIsbn: cleanIsbn ? formatIsbn(cleanIsbn) : undefined,
          pages: rec.pages || 350,
          language: 'de',
          isGerman: true,
        });
      }
    }

    // 2. Fetch Editions from Apple Books DE (unmetered, high hit rate for German classics)
    if (title) {
      try {
        const cleanAuthor = author && author !== 'Autor' ? author.split(',')[0].trim() : '';
        const abTerm = publisherQuery
          ? `${title} ${publisherQuery}`
          : cleanAuthor
          ? `${title} ${cleanAuthor}`
          : title;
        const abRes = await fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(abTerm)}&media=ebook&country=de&limit=15`,
          { headers: { 'User-Agent': 'OmniList/1.0' }, signal: AbortSignal.timeout(3000) }
        );
        if (abRes.ok) {
          const abData = await abRes.json();
          const results: any[] = Array.isArray(abData?.results) ? abData.results : [];
          for (const r of results) {
            if (!r?.trackName || !isMatchingTitle(title, r.trackName)) continue;
            if (!r.artworkUrl100) continue;

            const coverUrl = normalizeCoverUrl(
              String(r.artworkUrl100).replace(/100x100bb/i, '600x900bb')
            );
            if (!coverUrl) continue;

            const isbnMatch = String(r.artworkUrl100).match(/\b(97[89]\d{10})\b/);
            const cleanIsbn = isbnMatch ? isbnMatch[1] : undefined;

            const pubText = `${r.trackName || ''} ${r.description || ''}`;
            const pubMatch = pubText.match(GERMAN_PUBLISHER_REGEX);
            const publisherName = pubMatch ? formatPublisherName(pubMatch[1]) : 'Apple Books Ausgabe';

            const yearMatch = String(r.releaseDate || '').match(/\b(19\d{2}|20\d{2})\b/);
            const parsedYear = yearMatch ? parseInt(yearMatch[1], 10) : 0;
            const year = parsedYear >= 1900 && parsedYear <= 2030 ? String(parsedYear) : undefined;

            registerCandidate({
              id: cleanIsbn ? `isbn:${cleanIsbn}` : `ab:${r.trackId || Math.random().toString(36).slice(2, 8)}`,
              title: String(r.trackName),
              publisher: publisherName,
              year,
              isbn: cleanIsbn,
              formattedIsbn: cleanIsbn ? formatIsbn(cleanIsbn) : undefined,
              pages: 350,
              coverUrl,
              language: 'de',
              isGerman: true,
            });
          }
        }
      } catch (e) {
        console.warn('Apple Books editions retrieval failed:', e);
      }
    }

    // 3. Fetch Editions from Google Books Volumes API
    if (title) {
      try {
        const apiKey = process.env.GOOGLE_BOOKS_API_KEY;
        const keyParam = apiKey ? `&key=${encodeURIComponent(apiKey)}` : '';
        const gbQuery = publisherQuery
          ? `${title} ${publisherQuery}`
          : author
          ? `${title} ${author}`
          : title;
        const gbRes = await fetch(
          `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(gbQuery)}&maxResults=15${keyParam}`,
          { signal: AbortSignal.timeout(3000) }
        );
        if (gbRes.ok) {
          const gbData = await gbRes.json();
          const items: any[] = Array.isArray(gbData?.items) ? gbData.items : [];
          for (const vol of items) {
            const info = vol?.volumeInfo;
            if (!info?.title) continue;

            const links = info.imageLinks;
            const coverUrl = links
              ? normalizeCoverUrl(
                  links.extraLarge || links.large || links.medium || links.thumbnail || links.smallThumbnail
                )
              : undefined;
            if (!coverUrl) continue;

            const identifiers: any[] = Array.isArray(info.industryIdentifiers) ? info.industryIdentifiers : [];
            const isbn13 = identifiers.find((id) => id?.type === 'ISBN_13')?.identifier;
            const isbn10 = identifiers.find((id) => id?.type === 'ISBN_10')?.identifier;
            const cleanIsbn = (isbn13 || isbn10 || '').replace(/[-\s]/g, '').trim() || undefined;

            const publisherName = info.publisher || 'Verlag';
            const yearMatch = String(info.publishedDate || '').match(/\b(19\d{2}|20\d{2})\b/);
            const year = yearMatch ? yearMatch[1] : undefined;
            const lang = typeof info.language === 'string' ? info.language.toLowerCase() : undefined;
            const isGerman = lang === 'de' || GERMAN_PUBLISHER_REGEX.test(publisherName);

            registerCandidate({
              id: cleanIsbn ? `isbn:${cleanIsbn}` : `gb:${vol.id || Math.random().toString(36).slice(2, 8)}`,
              title: info.title,
              subtitle: info.subtitle,
              publisher: publisherName,
              year,
              isbn: cleanIsbn,
              formattedIsbn: cleanIsbn ? formatIsbn(cleanIsbn) : undefined,
              pages: typeof info.pageCount === 'number' && info.pageCount > 0 ? info.pageCount : 350,
              coverUrl,
              language: lang,
              isGerman,
            });
          }
        }
      } catch (e) {
        console.warn('Google Books editions retrieval failed:', e);
      }
    }

    // 4. Fetch Editions from Open Library Work Editions Endpoint
    let workKey = rawWorkKey;
    if (!workKey && title) {
      try {
        const olSearchRes = await fetch(
          `https://openlibrary.org/search.json?q=${encodeURIComponent(title)}&fields=key,title&limit=1`,
          { headers: { 'User-Agent': 'OmniList/1.0' } }
        );
        if (olSearchRes.ok) {
          const sData = await olSearchRes.json();
          workKey = sData.docs?.[0]?.key || '';
        }
      } catch (e) {
        console.warn('Open Library workKey search failed:', e);
      }
    }

    if (workKey) {
      const normalizedKey = workKey.startsWith('/') ? workKey : `/${workKey}`;
      try {
        const edRes = await fetch(
          `https://openlibrary.org${normalizedKey}/editions.json?limit=40`,
          { headers: { 'User-Agent': 'OmniList/1.0' } }
        );
        if (edRes.ok) {
          const edData = await edRes.json();
          for (const e of edData.entries || []) {
            const pubName = e.publishers?.[0] || 'Internationaler Verlag';
            const rawIsbn = e.isbn_13?.[0] || e.isbn_10?.[0];
            const cleanIsbn = rawIsbn ? rawIsbn.replace(/[-\s]/g, '') : undefined;

            const isGerLang =
              e.languages?.some((l: { key: string }) => l.key?.includes('ger') || l.key?.includes('deu')) ||
              GERMAN_PUBLISHER_REGEX.test(pubName);

            const coverId = e.covers?.[0];
            const yearMatch = (e.publish_date || '').match(/\b(19\d{2}|20\d{2})\b/);
            const year = yearMatch ? yearMatch[1] : undefined;

            registerCandidate({
              id: cleanIsbn ? `isbn:${cleanIsbn}` : `ol:${e.key?.replace('/books/', '') || Math.random()}`,
              title: e.title || title || 'Buchausgabe',
              subtitle: e.subtitle,
              publisher: pubName,
              year,
              isbn: cleanIsbn,
              formattedIsbn: cleanIsbn ? formatIsbn(cleanIsbn) : undefined,
              pages: e.number_of_pages || 350,
              openLibraryCoverId: coverId,
              language: isGerLang ? 'de' : e.languages?.[0]?.key?.replace('/languages/', ''),
              isGerman: isGerLang,
            });
          }
        }
      } catch (e) {
        console.warn('Open Library editions retrieval failed:', e);
      }
    }

    // Prioritize candidates before verification cap (top 36)
    const prioritized = candidates.sort((a, b) => {
      if (publisherQuery) {
        const aMatches = a.publisher.toLowerCase().includes(publisherQuery);
        const bMatches = b.publisher.toLowerCase().includes(publisherQuery);
        if (aMatches && !bMatches) return -1;
        if (!aMatches && bMatches) return 1;
      }
      if (a.coverUrl && !b.coverUrl) return -1;
      if (!a.coverUrl && b.coverUrl) return 1;
      const aHasOlCover = Boolean(a.openLibraryCoverId && String(a.openLibraryCoverId) !== '0');
      const bHasOlCover = Boolean(b.openLibraryCoverId && String(b.openLibraryCoverId) !== '0');
      if (aHasOlCover && !bHasOlCover) return -1;
      if (!aHasOlCover && bHasOlCover) return 1;
      const aGerIsbn = Boolean(a.isGerman && a.isbn);
      const bGerIsbn = Boolean(b.isGerman && b.isbn);
      if (aGerIsbn && !bGerIsbn) return -1;
      if (!aGerIsbn && bGerIsbn) return 1;
      if (a.isbn && !b.isbn) return -1;
      if (!a.isbn && b.isbn) return 1;
      return 0;
    });

    const toVerify = prioritized.slice(0, 36);
    const resolved = await Promise.all(
      toVerify.map(async (candidate): Promise<BookEditionItem | null> => {
        const verifiedCover = await resolveCandidateCover(candidate);
        if (!verifiedCover || verifiedCover.startsWith('data:image/svg+xml')) {
          return null;
        }
        return {
          id: candidate.id,
          title: candidate.title,
          subtitle: candidate.subtitle,
          publisher: candidate.publisher,
          year: candidate.year,
          isbn: candidate.isbn,
          formattedIsbn: candidate.formattedIsbn,
          pages: candidate.pages,
          coverUrl: verifiedCover,
          language: candidate.language,
          isGerman: candidate.isGerman,
        };
      })
    );

    const editions = resolved.filter((item): item is BookEditionItem => item !== null);

    // Final sort:
    // 1. Matches with requested publisher first
    // 2. German editions first
    // 3. Editions with ISBNs first
    const sorted = editions.sort((a, b) => {
      if (publisherQuery) {
        const aMatches = a.publisher.toLowerCase().includes(publisherQuery);
        const bMatches = b.publisher.toLowerCase().includes(publisherQuery);
        if (aMatches && !bMatches) return -1;
        if (!aMatches && bMatches) return 1;
      }
      if (a.isGerman && !b.isGerman) return -1;
      if (!a.isGerman && b.isGerman) return 1;
      if (a.isbn && !b.isbn) return -1;
      if (!a.isbn && b.isbn) return 1;
      return 0;
    });

    return NextResponse.json({
      editions: sorted,
      count: sorted.length,
      title,
      workKey,
    });
  } catch (error) {
    console.error('Error in /api/book-editions:', error);
    return NextResponse.json(
      { error: 'Fehler beim Laden der Buch-Editionen', editions: [] },
      { status: 500 }
    );
  }
}
