import { SearchResultItem, MediaItem, SequelNotification } from '@/types/media';
import { MediaAdapter } from './types';
import { lookupDnbByIsbn, searchDnb, GERMAN_PUBLISHER_REGEX } from '@/lib/dnb';
import { createBookSvgCover, getOpenLibraryCoverUrl } from '@/lib/book-cover';
import { resolveBookCoverUrl, isPlaceholderOrMissingCover } from '@/lib/book-cover-resolver';

const GOOGLE_BOOKS_API_KEY = process.env.GOOGLE_BOOKS_API_KEY;


export const POPULAR_BOOKS_CATALOG: SearchResultItem[] = [
  {
    id: 'googlebooks:dune1',
    external_id: 'googlebooks:dune1',
    title: 'Dune: Der Wüstenplanet',
    originalTitle: 'Dune',
    type: 'book',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Publication221/v4/d3/24/36/d3243637-6d61-f9d3-f682-83c80206f664/9783641173081.jpg/600x900bb.jpg',
    releaseDate: '1965-08-01',
    summary: 'Auf dem Wüstenplaneten Arrakis entbrennt ein gnadenloser Krieg um das Spice, die kostbarste Substanz des bekannten Universums.',
    genres: ['Science-Fiction', 'Klassiker'],
    creator: 'Frank Herbert',
    franchise_id: 'googlebooks:franchise:dune',
    collection_name: 'Dune Romanreihe',
    totalUnits: 800,
    unit: 'pages',
    rating: undefined,
    communityRating: 4.8,
  },
  {
    id: 'googlebooks:3body',
    external_id: 'googlebooks:3body',
    title: 'Die drei Sonnen',
    originalTitle: 'The Three-Body Problem',
    type: 'book',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Publication126/v4/9a/4a/91/9a4a91ed-555f-5251-cb27-dbffd39df65b/9783641173074.jpg/600x900bb.jpg',
    releaseDate: '2008-01-01',
    summary: 'Während der Kulturrevolution sendet eine chinesische Wissenschaftlerin ein Signal ins All – mit unabsehbaren Folgen für die Menschheit.',
    genres: ['Hard Sci-Fi', 'Thriller'],
    creator: 'Cixin Liu',
    franchise_id: 'googlebooks:franchise:trisolarians',
    collection_name: 'Trisolaris Trilogie',
    totalUnits: 592,
    unit: 'pages',
    rating: undefined,
    communityRating: 4.7,
  },
  {
    id: 'googlebooks:lotr1',
    external_id: 'googlebooks:lotr1',
    title: 'Der Herr der Ringe: Die Gefährten',
    originalTitle: 'The Fellowship of the Ring',
    type: 'book',
    coverUrl: 'https://portal.dnb.de/opac/mvb/cover?isbn=9783608939811',
    releaseDate: '1954-07-29',
    summary: 'Frodo Beutlin erhält die gefahrvolle Bürde, den Einen Ring des Dunklen Herrschers Sauron zu den Schicksalsklüften zu bringen.',
    genres: ['High Fantasy', 'Epos'],
    creator: 'J.R.R. Tolkien',
    franchise_id: 'googlebooks:franchise:lotr',
    collection_name: 'Der Herr der Ringe',
    totalUnits: 608,
    unit: 'pages',
    rating: undefined,
    communityRating: 4.9,
  },
  {
    id: 'googlebooks:habits',
    external_id: 'googlebooks:habits',
    title: 'Atomic Habits: Die 1%-Methode',
    originalTitle: 'Atomic Habits',
    type: 'book',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Publication122/v4/fb/e1/cf/fbe1cf92-94da-449c-dad7-3e64804503fa/9783641252410.jpg/600x900bb.jpg',
    releaseDate: '2018-10-16',
    summary: 'Minimale Veränderungen, beachtliche Wirkung: Wie kleine Gewohnheiten unser Leben und unsere Produktivität revolutionieren.',
    genres: ['Sachbuch', 'Psychologie', 'Produktivität'],
    creator: 'James Clear',
    totalUnits: 320,
    unit: 'pages',
    rating: undefined,
    communityRating: 4.8,
  },
  {
    id: 'googlebooks:hp1',
    external_id: 'googlebooks:hp1',
    title: 'Harry Potter und der Stein der Weisen',
    originalTitle: "Harry Potter and the Philosopher's Stone",
    type: 'book',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Publication211/v4/cb/cb/b6/cbcbb619-4139-d0aa-9d51-748811c2fdf0/9781781105917.jpg/600x900bb.jpg',
    releaseDate: '1997-06-26',
    summary: 'An seinem elften Geburtstag erfährt der Waisenjunge Harry Potter, dass er ein Zauberer ist und nach Hogwarts eingeladen wird.',
    genres: ['Fantasy', 'Jugendbuch'],
    creator: 'J.K. Rowling',
    franchise_id: 'googlebooks:franchise:hp',
    collection_name: 'Harry Potter Saga',
    totalUnits: 336,
    unit: 'pages',
    rating: undefined,
    communityRating: 4.9,
  },
  {
    id: 'googlebooks:1984',
    external_id: 'googlebooks:1984',
    title: '1984',
    originalTitle: 'Nineteen Eighty-Four',
    type: 'book',
    coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Publication112/v4/de/e2/2b/dee22b83-aea8-65ce-2bc7-4dca9756656b/1034170256.jpg/600x900bb.jpg',
    releaseDate: '1949-06-08',
    summary: 'Winston Smith lebt in einem totalitären Überwachungsstaat, in dem der Große Bruder jede Regung der Bürger kontrolliert.',
    genres: ['Dystopie', 'Klassiker'],
    creator: 'George Orwell',
    totalUnits: 320,
    unit: 'pages',
    rating: undefined,
    communityRating: 4.8,
  },
];

export function extractIsbn(query: string): string | null {
  const clean = query.replace(/^isbn[:\s]*/i, '').replace(/[-\s]/g, '').trim().toUpperCase();
  const isIsbn10 = /^[0-9]{9}[0-9X]$/.test(clean);
  const isIsbn13 = /^(978|979)[0-9]{10}$/.test(clean);
  return isIsbn10 || isIsbn13 ? clean : null;
}

export function formatIsbn(isbn: string): string {
  const clean = isbn.replace(/[-\s]/g, '').trim().toUpperCase();
  if (clean.length === 13) {
    return `${clean.slice(0, 3)}-${clean.slice(3, 4)}-${clean.slice(4, 7)}-${clean.slice(7, 12)}-${clean.slice(12)}`;
  }
  if (clean.length === 10) {
    return `${clean.slice(0, 1)}-${clean.slice(1, 4)}-${clean.slice(4, 9)}-${clean.slice(9)}`;
  }
  return isbn;
}

export class GoogleBooksAdapter implements MediaAdapter {
  async getPopular(page = 1): Promise<SearchResultItem[]> {
    const safePage = Math.max(1, Math.floor(page));
    if (safePage === 1) {
      const extra = await this.fetchPopularBookTopic(0);
      const seen = new Set(POPULAR_BOOKS_CATALOG.map((b) => b.title.toLowerCase()));
      return [...POPULAR_BOOKS_CATALOG, ...extra.filter((b) => !seen.has(b.title.toLowerCase()))];
    }

    return this.fetchPopularBookTopic(safePage - 1);
  }

  private async fetchPopularBookTopic(topicIndex: number): Promise<SearchResultItem[]> {
    const topics = [
      'bestseller roman',
      'fantasy roman',
      'science fiction roman',
      'thriller bestseller',
      'sachbuch psychologie',
      'krimi bestseller',
      'klassiker literatur',
      'historischer roman',
      'biografie bestseller',
      'philosophie sachbuch',
      'abenteuer roman',
      'dystopie roman',
    ];
    const term = topics[topicIndex % topics.length];
    const items: SearchResultItem[] = [];
    const seenIds = new Set<string>();

    try {
      const res = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=ebook&country=de&lang=de_de&limit=14`,
        { signal: AbortSignal.timeout(4500) }
      );
      if (res.ok) {
        const data = await res.json();
        for (const b of data.results || []) {
          if (!b?.trackName || !b?.artworkUrl100) continue;
          const external_id = `itunes:book:${b.trackId}`;
          if (seenIds.has(external_id)) continue;
          seenIds.add(external_id);
          const coverUrl = String(b.artworkUrl100).replace(/100x100bb/i, '600x900bb');
          const cleanDesc = b.description
            ? String(b.description).replace(/<[^>]*>?/gm, '').trim()
            : undefined;
          items.push({
            id: external_id,
            external_id,
            title: b.trackName,
            type: 'book',
            coverUrl,
            releaseDate: b.releaseDate ? String(b.releaseDate).slice(0, 10) : undefined,
            summary: cleanDesc,
            genres: Array.isArray(b.genres) && b.genres.length > 0 ? b.genres.slice(0, 3) : ['Buch'],
            creator: b.artistName || 'Autor',
            totalUnits: 320,
            unit: 'pages',
            communityRating: typeof b.averageUserRating === 'number' ? Math.round(b.averageUserRating * 20) : undefined,
            communityRatingsCount: typeof b.userRatingCount === 'number' ? b.userRatingCount : undefined,
          });
        }
      }
    } catch (e) {
      console.warn(`Popular books fetch failed for topic "${term}":`, e);
    }

    return items;
  }

  async lookupByIsbn(isbn: string): Promise<SearchResultItem | null> {
    const formatted = formatIsbn(isbn);

    // 1. Open Library Books Data API (Exact edition + high-res cover scan + publisher + pages)
    try {
      const res = await fetch(
        `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`,
        { headers: { 'User-Agent': 'OmniList/1.0 (https://github.com)' } }
      );
      if (res.ok) {
        const data = await res.json();
        const item = data[`ISBN:${isbn}`];
        if (item && item.title) {
          const publisher = item.publishers?.[0]?.name;
          const authorNames = item.authors ? item.authors.map((a: { name: string }) => a.name).join(', ') : 'Autor';
          const coverUrl =
            item.cover?.large ||
            item.cover?.medium ||
            (await resolveBookCoverUrl({ title: item.title, author: authorNames, isbn })) ||
            createBookSvgCover(item.title, authorNames, publisher);

          const subtitle = item.subtitle ? `${item.subtitle}` : undefined;
          const editionLabel = publisher ? `${publisher} (${formatted})` : `ISBN ${formatted}`;

          return {
            id: `isbn:${isbn}`,
            external_id: `isbn:${isbn}`,
            title: item.title,
            originalTitle: subtitle ? `${subtitle} • ${editionLabel}` : editionLabel,
            type: 'book',
            coverUrl,
            releaseDate: item.publish_date,
            summary: undefined,
            genres: item.subjects ? item.subjects.slice(0, 4).map((s: { name: string }) => s.name) : ['Literatur', 'Buch'],
            creator: authorNames,
            publisher: publisher || undefined,
            isbn,
            franchise_id: `book:publisher:${publisher ? publisher.toLowerCase().replace(/\s+/g, '-') : 'edition'}`,
            collection_name: publisher ? `${publisher} Ausgabe` : 'Exakte Buch-Edition',
            totalUnits: item.number_of_pages || 350,
            unit: 'pages',
            rating: undefined,
          };
        }
      }
    } catch (e) {
      console.warn('Open Library ISBN lookup failed:', e);
    }

    // 2. Deutsche Nationalbibliothek (DNB) Lookup (100% accurate for German editions & publishers)
    try {
      const dnbRec = await lookupDnbByIsbn(isbn);
      if (dnbRec && dnbRec.title) {
        const publisher = dnbRec.publisher;
        const editionLabel = publisher ? `${publisher} (${formatted})` : `ISBN ${formatted}`;
        const coverUrl =
          (await resolveBookCoverUrl({ title: dnbRec.title, author: dnbRec.author, isbn })) ||
          createBookSvgCover(dnbRec.title, dnbRec.author, publisher);

        return {
          id: `isbn:${isbn}`,
          external_id: `isbn:${isbn}`,
          title: dnbRec.title,
          originalTitle: dnbRec.subtitle ? `${dnbRec.subtitle} • ${editionLabel}` : editionLabel,
          type: 'book',
          coverUrl,
          releaseDate: dnbRec.year ? `${dnbRec.year}-01-01` : undefined,
          summary: undefined,
          genres: ['Literatur', 'Buch'],
          creator: dnbRec.author || 'Autor',
          publisher: publisher || undefined,
          isbn,
          franchise_id: `book:publisher:${publisher ? publisher.toLowerCase().replace(/\s+/g, '-') : 'edition'}`,
          collection_name: publisher ? `${publisher} Ausgabe` : 'Exakte Buch-Edition',
          totalUnits: dnbRec.pages || 350,
          unit: 'pages',
          rating: undefined,
        };
      }
    } catch (e) {
      console.warn('DNB ISBN lookup failed:', e);
    }

    // 3. Open Library Search by ISBN
    try {
      const searchRes = await fetch(`https://openlibrary.org/search.json?isbn=${isbn}`);
      if (searchRes.ok) {
        const sData = await searchRes.json();
        const doc = sData.docs?.[0];
        if (doc && doc.title) {
          const publisher = doc.publisher?.[0];
          const author = doc.author_name ? doc.author_name.slice(0, 2).join(', ') : 'Autor';
          const coverUrl =
            (await resolveBookCoverUrl({ title: doc.title, author, isbn, openLibraryCoverId: doc.cover_i })) ||
            createBookSvgCover(doc.title, author, publisher);

          return {
            id: `isbn:${isbn}`,
            external_id: `isbn:${isbn}`,
            title: doc.title,
            originalTitle: publisher ? `${publisher} (ISBN ${formatted})` : `ISBN ${formatted}`,
            type: 'book',
            coverUrl,
            releaseDate: doc.first_publish_year ? `${doc.first_publish_year}-01-01` : undefined,
            summary: undefined,
            genres: doc.subject ? doc.subject.slice(0, 3) : ['Literatur'],
            creator: author,
            publisher: publisher || undefined,
            isbn,
            franchise_id: 'book:isbn',
            collection_name: publisher ? `${publisher} Ausgabe` : 'Buch-Edition',
            totalUnits: doc.number_of_pages_median || 350,
            unit: 'pages',
            rating: undefined,
          };
        }
      }
    } catch (e) {
      console.warn('Open Library search by ISBN failed:', e);
    }

    // 4. Fallback via multi-source cover resolver or SVG cover (never unverified Open Library URL)
    const fallbackCover =
      (await resolveBookCoverUrl({ title: `ISBN ${formatted}`, isbn })) ||
      createBookSvgCover(`Buch (ISBN ${formatted})`, 'Autor');
    return {
      id: `isbn:${isbn}`,
      external_id: `isbn:${isbn}`,
      title: `Buch (ISBN ${formatted})`,
      originalTitle: `ISBN ${formatted}`,
      type: 'book',
      coverUrl: fallbackCover,
      summary: undefined,
      genres: ['Buch'],
      creator: 'Autor',
      isbn,
      totalUnits: 350,
      unit: 'pages',
      rating: undefined,
    };
  }

  async search(query: string): Promise<SearchResultItem[]> {
    const raw = query.trim();
    if (!raw) {
      return POPULAR_BOOKS_CATALOG;
    }

    // Check if query is an ISBN (10- or 13-digit)
    const detectedIsbn = extractIsbn(raw);
    if (detectedIsbn) {
      const isbnItem = await this.lookupByIsbn(detectedIsbn);
      if (isbnItem) {
        return [isbnItem];
      }
    }

    const q = raw.toLowerCase();
    const items: SearchResultItem[] = [];
    const seenIsbns = new Set<string>();

    // 1. DNB Live Search for German Publisher Editions (e.g. "Faust Reclam", "Insel Klassik", "Dune Heyne")
    try {
      const dnbMatches = await searchDnb(raw, 10);
      for (const dnb of dnbMatches) {
        if (!dnb.title) continue;
        const cleanIsbn = dnb.isbn ? dnb.isbn.replace(/[-\s]/g, '') : undefined;
        if (cleanIsbn && seenIsbns.has(cleanIsbn)) continue;
        if (cleanIsbn) seenIsbns.add(cleanIsbn);

        const external_id = cleanIsbn ? `isbn:${cleanIsbn}` : `dnb:${Date.now()}:${Math.random().toString(36).slice(2, 6)}`;
        const coverUrl =
          getOpenLibraryCoverUrl(cleanIsbn) ||
          createBookSvgCover(dnb.title, dnb.author, dnb.publisher);

        items.push({
          id: external_id,
          external_id,
          title: dnb.title,
          originalTitle: dnb.subtitle || (dnb.publisher ? `${dnb.publisher}${dnb.year ? ` (${dnb.year})` : ''}` : undefined),
          type: 'book',
          coverUrl,
          releaseDate: dnb.year ? `${dnb.year}-01-01` : undefined,
          summary: undefined,
          genres: ['Literatur', 'Buch'],
          creator: dnb.author || 'Autor',
          publisher: dnb.publisher,
          isbn: cleanIsbn,
          collection_name: dnb.publisher ? `${dnb.publisher} Ausgabe` : undefined,
          totalUnits: dnb.pages || 350,
          unit: 'pages',
          rating: undefined,
        });
      }
    } catch (e) {
      console.warn('DNB search failed:', e);
    }

    // 2. Live Open Library Search with detailed fields (Editions, Publishers, Cover IDs, Work Key)
    try {
      const openLibRes = await fetch(
        `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&fields=key,title,subtitle,author_name,isbn,publisher,publish_date,number_of_pages,number_of_pages_median,cover_i,language,edition_count,ratings_average,ratings_count&limit=8`,
        { headers: { 'User-Agent': 'OmniList/1.0' } }
      );
      if (openLibRes.ok) {
        const data = await openLibRes.json();
        for (const doc of data.docs || []) {
          if (!doc.title) continue;

          // Check if user search matches any specific publisher in this work
          const queryWords = q.split(/\s+/).filter((w) => w.length > 2);
          const matchingPublisher = doc.publisher?.find((p: string) =>
            queryWords.some((w) => p.toLowerCase().includes(w))
          );

          // Find German publisher or matching publisher if available
          const germanPublisher = doc.publisher?.find((p: string) =>
            GERMAN_PUBLISHER_REGEX.test(p)
          );

          const chosenPublisher = matchingPublisher || germanPublisher || doc.publisher?.[0];

          // Pick German ISBN if available, otherwise first ISBN
          const germanIsbn = doc.isbn?.find((i: string) => {
            const c = i.replace(/[-\s]/g, '');
            return c.startsWith('9783') || (c.length === 10 && c.startsWith('3'));
          });
          const primaryIsbn = (matchingPublisher || germanPublisher) ? (germanIsbn || doc.isbn?.[0]) : doc.isbn?.[0];

          if (primaryIsbn && seenIsbns.has(primaryIsbn)) continue;
          if (primaryIsbn) seenIsbns.add(primaryIsbn);

          const external_id = primaryIsbn
            ? `isbn:${primaryIsbn}`
            : `openlibrary:${doc.key?.replace('/works/', '') || doc.cover_edition_key || Math.random()}`;

          const author = doc.author_name ? doc.author_name.slice(0, 2).join(', ') : 'Autor';
          const coverUrl =
            getOpenLibraryCoverUrl(primaryIsbn, doc.cover_i) ||
            createBookSvgCover(doc.title, author, chosenPublisher);

          const editionLabel = chosenPublisher
            ? `${chosenPublisher}${primaryIsbn ? ` (${formatIsbn(primaryIsbn)})` : ''}`
            : primaryIsbn
            ? `ISBN ${formatIsbn(primaryIsbn)}`
            : undefined;

          items.push({
            id: external_id,
            external_id,
            title: doc.title,
            originalTitle: doc.subtitle ? `${doc.subtitle} • ${editionLabel || ''}` : editionLabel,
            type: 'book',
            coverUrl,
            releaseDate: doc.first_publish_year ? `${doc.first_publish_year}-01-01` : undefined,
            summary: undefined,
            genres: doc.subject ? doc.subject.slice(0, 3) : ['Literatur'],
            creator: author,
            publisher: chosenPublisher,
            isbn: primaryIsbn,
            editionKey: doc.key,
            editionCount: doc.edition_count,
            franchise_id: `book:franchise:${doc.author_name?.[0] || 'general'}`,
            collection_name: chosenPublisher ? `${chosenPublisher} Ausgabe` : undefined,
            totalUnits: doc.number_of_pages_median || 350,
            unit: 'pages',
            communityRating: doc.ratings_average ? Math.round(doc.ratings_average * 10) / 10 : undefined,
            communityRatingsCount: doc.ratings_count || undefined,
            rating: undefined,
          });
        }
      }
    } catch (e) {
      console.warn('Open Library search failed:', e);
    }

    // 3. Google Books Volumes API (for rich German/international summaries, ISBNs & page counts)
    try {
      const gbKeyParam = GOOGLE_BOOKS_API_KEY ? `&key=${encodeURIComponent(GOOGLE_BOOKS_API_KEY)}` : '';
      const gbRes = await fetch(
        `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(raw)}&maxResults=8${gbKeyParam}`,
        { signal: AbortSignal.timeout(3500) }
      );
      if (gbRes.ok) {
        const gbData = await gbRes.json();
        for (const vol of gbData.items || []) {
          const info = vol.volumeInfo;
          if (!info?.title) continue;
          const identifiers: { type: string; identifier: string }[] = info.industryIdentifiers || [];
          const isbn13 = identifiers.find((id) => id.type === 'ISBN_13')?.identifier;
          const isbn10 = identifiers.find((id) => id.type === 'ISBN_10')?.identifier;
          const cleanIsbn = (isbn13 || isbn10)?.replace(/[-\s]/g, '');
          const thumb = info.imageLinks?.extraLarge || info.imageLinks?.large || info.imageLinks?.medium || info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail;
          const gbCoverUrl = thumb ? String(thumb).replace('http://', 'https://').replace('&edge=curl', '') : undefined;

          if (cleanIsbn && seenIsbns.has(cleanIsbn)) {
            // Backfill missing summary or placeholder cover on existing DNB/OL item
            const existing = items.find((it) => it.isbn === cleanIsbn);
            if (existing) {
              if (!existing.summary && info.description) {
                existing.summary = info.description;
              }
              if (gbCoverUrl && isPlaceholderOrMissingCover(existing.coverUrl)) {
                existing.coverUrl = gbCoverUrl;
              }
            }
            continue;
          }
          if (cleanIsbn) seenIsbns.add(cleanIsbn);

          const external_id = cleanIsbn ? `isbn:${cleanIsbn}` : `googlebooks:${vol.id}`;
          const author = Array.isArray(info.authors) ? info.authors.slice(0, 2).join(', ') : 'Autor';
          const coverUrl =
            gbCoverUrl ||
            getOpenLibraryCoverUrl(cleanIsbn) ||
            createBookSvgCover(info.title, author, info.publisher);

          items.push({
            id: external_id,
            external_id,
            title: info.title,
            originalTitle: info.subtitle || undefined,
            type: 'book',
            coverUrl,
            releaseDate: info.publishedDate || undefined,
            summary: info.description || undefined,
            genres: Array.isArray(info.categories) && info.categories.length > 0 ? info.categories.slice(0, 3) : ['Buch'],
            creator: author,
            publisher: info.publisher || undefined,
            isbn: cleanIsbn,
            collection_name: info.publisher ? `${info.publisher} Ausgabe` : undefined,
            totalUnits: info.pageCount || 350,
            unit: 'pages',
            communityRating: typeof info.averageRating === 'number' ? info.averageRating : undefined,
            communityRatingsCount: typeof info.ratingsCount === 'number' ? info.ratingsCount : undefined,
          });
        }
      }
    } catch (e) {
      console.warn('Google Books search failed:', e);
    }

    // 4. Search in local catalog
    const catalogMatches = POPULAR_BOOKS_CATALOG.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        (m.creator && m.creator.toLowerCase().includes(q)) ||
        (m.genres && m.genres.some((g) => g.toLowerCase().includes(q)))
    );

    const combined = [...items];
    for (const match of catalogMatches) {
      if (!combined.some((x) => x.title.toLowerCase() === match.title.toLowerCase())) {
        combined.push(match);
      }
    }

    if (combined.length > 0) {
      const capped = combined.slice(0, 12);
      // Verifizierte echte Buch-Cover für alle Ergebnisse ohne echtes Cover nachladen
      const toResolve = capped.filter((it) => isPlaceholderOrMissingCover(it.coverUrl));
      if (toResolve.length > 0) {
        await Promise.allSettled(
          toResolve.map(async (it) => {
            const realCover = await resolveBookCoverUrl({
              title: it.title,
              author: it.creator,
              isbn: it.isbn,
            });
            if (realCover) {
              it.coverUrl = realCover;
            } else if (it.coverUrl?.includes('covers.openlibrary.org/b/isbn/')) {
              it.coverUrl = createBookSvgCover(it.title, it.creator, it.publisher);
            }
          })
        );
      }
      return capped;
    }

    // 4. Dynamic fallback with dedicated book artwork (Never shows the wrong cover!)
    const capitalized = query.trim().replace(/\b\w/g, (c) => c.toUpperCase());
    return [
      {
        id: `custom:book:${Date.now()}`,
        external_id: `custom:book:${Date.now()}`,
        title: capitalized,
        type: 'book',
        coverUrl: createBookSvgCover(capitalized, 'Autor', 'OmniList Library'),
        releaseDate: new Date().toISOString().split('T')[0],
        summary: undefined,
        genres: ['Buch', 'Literatur'],
        creator: 'Autor',
        totalUnits: 350,
        unit: 'pages',
      },
    ];
  }

  async checkSequels(item: MediaItem): Promise<SequelNotification | null> {
    const titleLower = item.title.toLowerCase();

    // 1. Dune -> Der Herr des Wüstenplaneten (Dune Messiah)
    if (
      (item.external_id === 'googlebooks:dune1' || titleLower.includes('wüstenplanet') || titleLower === 'dune') &&
      !titleLower.includes('messiah') &&
      !titleLower.includes('herr des wüstenplaneten')
    ) {
      return {
        id: `seq-dune-messiah-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'book',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'Dune: Der Herr des Wüstenplaneten (Teil 2)',
        sequelType: 'book',
        sequelCoverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Publication124/v4/c5/57/ba/c557bab9-7b7f-bb69-630d-d2f6f5b21586/9783641228248.jpg/600x900bb.jpg',
        releaseDate: '1969-07-01',
        status: 'released',
        badgeText: 'Jetzt verfügbar',
        external_id: 'googlebooks:dune-messiah',
        franchise_id: 'googlebooks:franchise:dune',
        description: 'Zwölf Jahre nach Paul Muad’Dibs Herrschaftsantritt: Die dunkle Kehrseite des Heiligen Krieges.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 320, unit: 'pages' },
      };
    }

    // 2. Die drei Sonnen -> Der dunkle Wald
    if (
      (item.external_id === 'googlebooks:3body' || titleLower.includes('drei sonnen')) &&
      !titleLower.includes('dunkle wald')
    ) {
      return {
        id: `seq-dark-forest-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'book',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'Der dunkle Wald (Trisolaris 2)',
        sequelType: 'book',
        sequelCoverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Publication116/v4/32/69/2b/32692b9f-37b5-3960-16e2-d2c3b10ec5df/9783641174583.jpg/600x900bb.jpg',
        releaseDate: '2008-05-01',
        status: 'released',
        badgeText: 'Jetzt verfügbar',
        external_id: 'googlebooks:dark-forest',
        franchise_id: 'googlebooks:franchise:trisolarians',
        description: 'Band 2 der Trisolaris-Trilogie: Das kosmische Schweigen und das Projekt der Wandschauer.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 680, unit: 'pages' },
      };
    }

    // 3. Die Gefährten -> Die zwei Türme
    if (
      (item.external_id === 'googlebooks:lotr1' || titleLower.includes('die gefährten')) &&
      !titleLower.includes('zwei türme')
    ) {
      return {
        id: `seq-lotr-twotowers-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'book',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'Der Herr der Ringe: Die zwei Türme',
        sequelType: 'book',
        sequelCoverUrl: 'https://portal.dnb.de/opac/mvb/cover?isbn=9783608939828',
        releaseDate: '1954-11-11',
        status: 'released',
        badgeText: 'Jetzt verfügbar',
        external_id: 'googlebooks:lotr-2',
        franchise_id: 'googlebooks:franchise:lotr',
        description: 'Die Gefährten sind getrennt: Frodo und Sam ziehen mit Gollum nach Mordor.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 520, unit: 'pages' },
      };
    }

    return null;
  }
}
