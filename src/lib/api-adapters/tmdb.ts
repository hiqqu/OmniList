import { SearchResultItem, MediaItem, SequelNotification, SeasonInfo } from '@/types/media';
import { MediaAdapter } from './types';
import {
  verifyImageUrl,
  resolveMovieCoverUrl,
  resolveShowCoverUrl,
} from '@/lib/media-cover-resolver';

const TMDB_API_KEY = process.env.TMDB_API_KEY;
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w500';
const OMDB_KEY = 'trilogy';

export interface KnownSeriesInfo {
  totalSeasons: number;
  totalEpisodes: number;
  seasons?: SeasonInfo[];
}

export const POPULAR_SERIES_EPISODES: Record<string, KnownSeriesInfo> = {
  'breaking bad': {
    totalSeasons: 5,
    totalEpisodes: 62,
    seasons: [
      { season: 1, episodes: 7, name: 'Staffel 1' },
      { season: 2, episodes: 13, name: 'Staffel 2' },
      { season: 3, episodes: 13, name: 'Staffel 3' },
      { season: 4, episodes: 13, name: 'Staffel 4' },
      { season: 5, episodes: 16, name: 'Staffel 5' },
    ],
  },
  'game of thrones': {
    totalSeasons: 8,
    totalEpisodes: 73,
    seasons: [
      { season: 1, episodes: 10, name: 'Staffel 1' },
      { season: 2, episodes: 10, name: 'Staffel 2' },
      { season: 3, episodes: 10, name: 'Staffel 3' },
      { season: 4, episodes: 10, name: 'Staffel 4' },
      { season: 5, episodes: 10, name: 'Staffel 5' },
      { season: 6, episodes: 10, name: 'Staffel 6' },
      { season: 7, episodes: 7, name: 'Staffel 7' },
      { season: 8, episodes: 6, name: 'Staffel 8' },
    ],
  },
  'better call saul': {
    totalSeasons: 6,
    totalEpisodes: 63,
  },
  'the wire': {
    totalSeasons: 5,
    totalEpisodes: 60,
  },
  'the sopranos': {
    totalSeasons: 6,
    totalEpisodes: 86,
  },
  'sopranos': {
    totalSeasons: 6,
    totalEpisodes: 86,
  },
  'stranger things': {
    totalSeasons: 4,
    totalEpisodes: 34,
  },
  'severance': {
    totalSeasons: 2,
    totalEpisodes: 19,
  },
  'the last of us': {
    totalSeasons: 1,
    totalEpisodes: 9,
  },
  'house of the dragon': {
    totalSeasons: 2,
    totalEpisodes: 18,
  },
  'arcane': {
    totalSeasons: 2,
    totalEpisodes: 18,
  },
  'chernobyl': {
    totalSeasons: 1,
    totalEpisodes: 5,
  },
  'dark': {
    totalSeasons: 3,
    totalEpisodes: 26,
  },
  'squid game': {
    totalSeasons: 2,
    totalEpisodes: 16,
  },
  'friends': {
    totalSeasons: 10,
    totalEpisodes: 236,
  },
  'the office': {
    totalSeasons: 9,
    totalEpisodes: 201,
  },
  'the office us': {
    totalSeasons: 9,
    totalEpisodes: 201,
  },
  'succession': {
    totalSeasons: 4,
    totalEpisodes: 39,
  },
  'the boys': {
    totalSeasons: 4,
    totalEpisodes: 32,
  },
  'peaky blinders': {
    totalSeasons: 6,
    totalEpisodes: 36,
  },
  'sherlock': {
    totalSeasons: 4,
    totalEpisodes: 13,
  },
  'band of brothers': {
    totalSeasons: 1,
    totalEpisodes: 10,
  },
  'fargo': {
    totalSeasons: 5,
    totalEpisodes: 51,
  },
  'true detective': {
    totalSeasons: 4,
    totalEpisodes: 30,
  },
  'black mirror': {
    totalSeasons: 6,
    totalEpisodes: 27,
  },
  'vikings': {
    totalSeasons: 6,
    totalEpisodes: 89,
  },
  'dexter': {
    totalSeasons: 8,
    totalEpisodes: 96,
  },
  'lost': {
    totalSeasons: 6,
    totalEpisodes: 121,
  },
  'prison break': {
    totalSeasons: 5,
    totalEpisodes: 90,
  },
  'the walking dead': {
    totalSeasons: 11,
    totalEpisodes: 177,
  },
  'walking dead': {
    totalSeasons: 11,
    totalEpisodes: 177,
  },
  'shogun': {
    totalSeasons: 1,
    totalEpisodes: 10,
  },
  'fallout': {
    totalSeasons: 1,
    totalEpisodes: 8,
  },
  'ted lasso': {
    totalSeasons: 3,
    totalEpisodes: 34,
  },
  'the bear': {
    totalSeasons: 3,
    totalEpisodes: 28,
  },
};

export function getKnownSeriesInfo(title: string): KnownSeriesInfo | null {
  if (!title) return null;
  const clean = title.toLowerCase().replace(/[:\-_—–,.'!?/]/g, ' ').replace(/\s+/g, ' ').trim();
  if (POPULAR_SERIES_EPISODES[clean]) return POPULAR_SERIES_EPISODES[clean];
  for (const [key, val] of Object.entries(POPULAR_SERIES_EPISODES)) {
    if (clean === key || clean.startsWith(key + ' ') || clean.includes(key)) {
      return val;
    }
  }
  return null;
}

export async function fetchSeriesSeasonInfo(
  title: string,
  tvmazeId?: number | string
): Promise<KnownSeriesInfo | null> {
  const known = getKnownSeriesInfo(title);
  if (known) return known;
  try {
    const url = tvmazeId
      ? `https://api.tvmaze.com/shows/${tvmazeId}?embed[]=seasons&embed[]=episodes`
      : `https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(title)}&embed[]=seasons&embed[]=episodes`;
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const d = await res.json();
    const seasonsList = d._embedded?.seasons || [];
    const episodesList = d._embedded?.episodes || [];
    const seasons = seasonsList.map((s: any) => ({
      season: s.number,
      episodes: s.episodeOrder || episodesList.filter((e: any) => e.season === s.number).length || 10,
      name: s.name || `Staffel ${s.number}`,
    }));
    return {
      totalSeasons: seasonsList.length || 1,
      totalEpisodes: episodesList.length || ((seasonsList.length || 1) * 10),
      seasons,
    };
  } catch {
    return null;
  }
}

function createSvgPlaceholder(title: string, type: string): string {
  const safeTitle = title.replace(/[<>&"]/g, '');
  const color = type === 'show' ? '#f59e0b' : '#ef4444';
  const label = type === 'show' ? 'SERIE' : 'FILM';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0f172a" />
        <stop offset="100%" stop-color="#020617" />
      </linearGradient>
    </defs>
    <rect width="600" height="900" fill="url(#bg)"/>
    <rect x="40" y="40" width="520" height="820" rx="24" fill="none" stroke="${color}" stroke-opacity="0.3" stroke-width="3"/>
    <rect x="70" y="80" width="80" height="32" rx="8" fill="${color}" fill-opacity="0.2"/>
    <text x="110" y="102" fill="${color}" font-family="system-ui, sans-serif" font-size="14" font-weight="bold" text-anchor="middle">${label}</text>
    <text x="300" y="450" fill="#ffffff" font-family="system-ui, sans-serif" font-size="32" font-weight="bold" text-anchor="middle">${safeTitle.slice(0, 24)}</text>
    <text x="300" y="500" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="18" text-anchor="middle">OmniList Library</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const POPULAR_TMDB_CATALOG: SearchResultItem[] = [
  {
    id: 'imdb:tt0145487',
    external_id: 'imdb:tt0145487',
    title: 'Spider-Man',
    originalTitle: 'Spider-Man (2002)',
    type: 'movie',
    coverUrl: 'https://m.media-amazon.com/images/M/MV5BZWM0OWVmNTEtNWVkOS00MzgyLTkyMzgtMmE2ZTZiNjY4MmFiXkEyXkFqcGc@._V1_QL75_UY562_CR0,0,380,562_.jpg',
    releaseDate: '2002-05-03',
    summary: 'Ein schüchterner Teenager wird von einer genetisch veränderten Spinne gebissen und nutzt seine neuen Superkräfte, um als Maskenheld gegen das Verbrechen zu kämpfen.',
    genres: ['Action', 'Sci-Fi'],
    creator: 'Sam Raimi (mit Tobey Maguire)',
    franchise_id: 'franchise:spiderman-raimi',
    collection_name: 'Spider-Man Raimi Trilogie',
    totalUnits: 121,
    unit: 'minutes',
    rating: 4.8,
  },
  {
    id: 'imdb:tt0316654',
    external_id: 'imdb:tt0316654',
    title: 'Spider-Man 2',
    originalTitle: 'Spider-Man 2 (2004)',
    type: 'movie',
    coverUrl: 'https://upload.wikimedia.org/wikipedia/en/4/4e/Spider-Man_2_USA_poster.jpg',
    releaseDate: '2004-06-30',
    summary: 'Peter Parker hadert mit seinem Doppelleben als Superheld und Student, während Dr. Otto Octavius als Doc Ock New York bedroht.',
    genres: ['Action', 'Sci-Fi'],
    creator: 'Sam Raimi',
    franchise_id: 'franchise:spiderman-raimi',
    collection_name: 'Spider-Man Raimi Trilogie',
    totalUnits: 127,
    unit: 'minutes',
    rating: 4.9,
  },
  {
    id: 'imdb:tt10872600',
    external_id: 'imdb:tt10872600',
    title: 'Spider-Man: No Way Home',
    originalTitle: 'Spider-Man: No Way Home',
    type: 'movie',
    coverUrl: 'https://image.tmdb.org/t/p/w600_and_h900_bestv2/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg',
    releaseDate: '2021-12-17',
    summary: 'Nachdem Peters Identität als Spider-Man enthüllt wurde, bittet er Doctor Strange um Hilfe – mit unvorhergesehenen Multiversums-Folgen.',
    genres: ['Action', 'Sci-Fi', 'Abenteuer'],
    creator: 'Jon Watts',
    franchise_id: 'franchise:spiderman-mcu',
    collection_name: 'Spider-Man MCU',
    totalUnits: 148,
    unit: 'minutes',
    rating: 4.9,
  },
  {
    id: 'tmdb:movie:438631',
    external_id: 'tmdb:movie:438631',
    title: 'Dune',
    originalTitle: 'Dune: Part One',
    type: 'movie',
    coverUrl: 'https://image.tmdb.org/t/p/w600_and_h900_bestv2/d5NXSklXo0qyIYkgV94XAgMIckC.jpg',
    releaseDate: '2021-09-15',
    summary: 'Paul Atreides muss auf den gefährlichsten Wüstenplaneten Arrakis reisen, um die Zukunft seines Volkes zu sichern.',
    genres: ['Sci-Fi', 'Abenteuer'],
    creator: 'Denis Villeneuve',
    franchise_id: 'tmdb:collection:726871',
    collection_name: 'Dune Filmreihe',
    totalUnits: 155,
    unit: 'minutes',
    rating: 4.7,
  },
  {
    id: 'tmdb:movie:693134',
    external_id: 'tmdb:movie:693134',
    title: 'Dune: Teil 2',
    originalTitle: 'Dune: Part Two',
    type: 'movie',
    coverUrl: 'https://image.tmdb.org/t/p/w600_and_h900_bestv2/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg',
    releaseDate: '2024-03-01',
    summary: 'Die Reise von Paul Atreides geht weiter mit den Fremen auf Arrakis im Kampf gegen das Haus Harkonnen.',
    genres: ['Sci-Fi', 'Action', 'Abenteuer'],
    creator: 'Denis Villeneuve',
    franchise_id: 'tmdb:collection:726871',
    collection_name: 'Dune Filmreihe',
    totalUnits: 166,
    unit: 'minutes',
    rating: 4.9,
  },
  {
    id: 'tmdb:tv:94605',
    external_id: 'tmdb:tv:94605',
    title: 'Arcane',
    originalTitle: 'Arcane: League of Legends',
    type: 'show',
    coverUrl: 'https://static.tvmaze.com/uploads/images/original_untouched/536/1340287.jpg',
    releaseDate: '2021-11-06',
    summary: 'Inmitten des Konflikts zwischen Piltover und Zhaun kämpfen zwei Schwestern auf entgegengesetzten Seiten.',
    genres: ['Animation', 'Sci-Fi', 'Action'],
    creator: 'Christian Linke, Alex Yee',
    franchise_id: 'tmdb:collection:arcane',
    collection_name: 'League of Legends Universe',
    totalUnits: 18,
    totalSeasons: 2,
    unit: 'episodes',
    rating: 4.9,
  },
  {
    id: 'tmdb:tv:95557',
    external_id: 'tmdb:tv:95557',
    title: 'Severance',
    originalTitle: 'Severance',
    type: 'show',
    coverUrl: 'https://static.tvmaze.com/uploads/images/original_untouched/548/1371406.jpg',
    releaseDate: '2022-02-18',
    summary: 'Mark leitet ein Team bei Lumon Industries, dessen Angestellte ihr Arbeits- und Privatgedächtnis getrennt haben.',
    genres: ['Mystery', 'Sci-Fi', 'Psychothriller'],
    creator: 'Dan Erickson',
    franchise_id: 'tmdb:collection:severance',
    collection_name: 'Severance Universe',
    totalUnits: 19,
    totalSeasons: 2,
    unit: 'episodes',
    rating: 4.8,
  },
  {
    id: 'tmdb:tv:100088',
    external_id: 'tmdb:tv:100088',
    title: 'The Last of Us',
    originalTitle: 'The Last of Us',
    type: 'show',
    coverUrl: 'https://static.tvmaze.com/uploads/images/original_untouched/563/1409008.jpg',
    releaseDate: '2023-01-15',
    summary: 'Zwanzig Jahre nach dem Zusammenbruch der Zivilisation muss Joel die 14-jährige Ellie quer durch die USA schmuggeln.',
    genres: ['Drama', 'Sci-Fi', 'Postapokalypse'],
    creator: 'Craig Mazin, Neil Druckmann',
    franchise_id: 'tmdb:collection:tlou',
    collection_name: 'The Last of Us Saga',
    totalUnits: 9,
    totalSeasons: 1,
    unit: 'episodes',
    rating: 4.8,
  },
  {
    id: 'tmdb:movie:872585',
    external_id: 'tmdb:movie:872585',
    title: 'Oppenheimer',
    originalTitle: 'Oppenheimer',
    type: 'movie',
    coverUrl: 'https://image.tmdb.org/t/p/w600_and_h900_bestv2/ptpr0kGAckfQkJeJIt8st5dglvd.jpg',
    releaseDate: '2023-07-21',
    summary: 'Die Geschichte von J. Robert Oppenheimer und die Entwicklung der Atombombe im Manhattan-Projekt.',
    genres: ['Biografie', 'Drama', 'Historie'],
    creator: 'Christopher Nolan',
    totalUnits: 180,
    unit: 'minutes',
    rating: 4.8,
  },
  {
    id: 'tmdb:movie:157336',
    external_id: 'tmdb:movie:157336',
    title: 'Interstellar',
    originalTitle: 'Interstellar',
    type: 'movie',
    coverUrl: 'https://image.tmdb.org/t/p/w600_and_h900_bestv2/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    releaseDate: '2014-11-05',
    summary: 'Ein Forscherteam reist durch ein Wurmloch, um eine neue Heimat für die bedrohte Menschheit zu finden.',
    genres: ['Sci-Fi', 'Drama', 'Abenteuer'],
    creator: 'Christopher Nolan',
    totalUnits: 169,
    unit: 'minutes',
    rating: 4.9,
  },
  {
    id: 'tmdb:movie:27205',
    external_id: 'tmdb:movie:27205',
    title: 'Inception',
    originalTitle: 'Inception',
    type: 'movie',
    coverUrl: 'https://image.tmdb.org/t/p/w600_and_h900_bestv2/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg',
    releaseDate: '2010-07-16',
    summary: 'Ein Dieb, der Geheimnisse aus Träumen stiehlt, erhält die umgekehrte Aufgabe: eine Idee in ein Unterbewusstsein einzupflanzen.',
    genres: ['Sci-Fi', 'Action', 'Heist'],
    creator: 'Christopher Nolan',
    totalUnits: 148,
    unit: 'minutes',
    rating: 4.8,
  },
  {
    id: 'tmdb:movie:155',
    external_id: 'tmdb:movie:155',
    title: 'The Dark Knight',
    originalTitle: 'The Dark Knight',
    type: 'movie',
    coverUrl: 'https://image.tmdb.org/t/p/w600_and_h900_bestv2/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
    releaseDate: '2008-07-18',
    summary: 'Batman verbündet sich mit Gordon und Dent gegen das Verbrechen in Gotham, als der Joker Chaos sät.',
    genres: ['Action', 'Krimi', 'Drama'],
    creator: 'Christopher Nolan',
    franchise_id: 'tmdb:franchise:batman',
    collection_name: 'The Dark Knight Trilogie',
    totalUnits: 152,
    unit: 'minutes',
    rating: 4.9,
  },
  {
    id: 'tmdb:tv:1396',
    external_id: 'tmdb:tv:1396',
    title: 'Breaking Bad',
    originalTitle: 'Breaking Bad',
    type: 'show',
    coverUrl: 'https://static.tvmaze.com/uploads/images/original_untouched/501/1253519.jpg',
    releaseDate: '2008-01-20',
    summary: 'Ein krebskranker Chemielehrer beginnt Meth herzustellen, um die finanzielle Zukunft seiner Familie zu sichern.',
    genres: ['Drama', 'Krimi', 'Thriller'],
    creator: 'Vince Gilligan',
    franchise_id: 'tmdb:franchise:bb',
    collection_name: 'Breaking Bad Universe',
    totalUnits: 62,
    totalSeasons: 5,
    unit: 'episodes',
    rating: 5.0,
  },
  {
    id: 'imdb:tt0944947',
    external_id: 'imdb:tt0944947',
    title: 'Game of Thrones',
    originalTitle: 'Game of Thrones',
    type: 'show',
    coverUrl: 'https://static.tvmaze.com/uploads/images/original_untouched/498/1245274.jpg',
    releaseDate: '2011-04-17',
    summary: 'Neun adlige Familien kämpfen um die Vorherrschaft über das Land Westeros, während ein uralter Feind nach Jahrtausenden zurückkehrt.',
    genres: ['Fantasy', 'Drama', 'Action'],
    creator: 'David Benioff, D.B. Weiss',
    franchise_id: 'franchise:got',
    collection_name: 'A Song of Ice and Fire Universe',
    totalUnits: 73,
    totalSeasons: 8,
    unit: 'episodes',
    rating: 4.9,
  },
  {
    id: 'tmdb:tv:66732',
    external_id: 'tmdb:tv:66732',
    title: 'Stranger Things',
    originalTitle: 'Stranger Things',
    type: 'show',
    coverUrl: 'https://static.tvmaze.com/uploads/images/original_untouched/200/501942.jpg',
    releaseDate: '2016-07-15',
    summary: 'Nach dem Verschwinden eines Jungen deckt eine Kleinstadt geheime Experimente und übernatürliche Mächte auf.',
    genres: ['Sci-Fi', 'Mystery', 'Drama'],
    creator: 'The Duffer Brothers',
    franchise_id: 'tmdb:collection:strangerthings',
    collection_name: 'Stranger Things Universe',
    totalUnits: 34,
    totalSeasons: 4,
    unit: 'episodes',
    rating: 4.7,
  },
  {
    id: 'tmdb:movie:569094',
    external_id: 'tmdb:movie:569094',
    title: 'Spider-Man: Across the Spider-Verse',
    originalTitle: 'Spider-Man: Across the Spider-Verse',
    type: 'movie',
    coverUrl: 'https://image.tmdb.org/t/p/w600_and_h900_bestv2/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg',
    releaseDate: '2023-06-02',
    summary: 'Miles Morales reist durch das Multiversum und gerät in Konflikt mit einer Vereinigung von Spider-Helden.',
    genres: ['Animation', 'Action', 'Sci-Fi'],
    creator: 'Joaquim Dos Santos, Kemp Powers',
    franchise_id: 'tmdb:franchise:spiderverse',
    collection_name: 'Spider-Verse Saga',
    totalUnits: 140,
    unit: 'minutes',
    rating: 4.9,
  },
  {
    id: 'tmdb:movie:603',
    external_id: 'tmdb:movie:603',
    title: 'Matrix',
    originalTitle: 'The Matrix',
    type: 'movie',
    coverUrl: 'https://image.tmdb.org/t/p/w600_and_h900_bestv2/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg',
    releaseDate: '1999-03-31',
    summary: 'Ein Computerhacker erfährt von mysteriösen Rebellen die schockierende Natur seiner Realität.',
    genres: ['Sci-Fi', 'Action'],
    creator: 'Lana & Lilly Wachowski',
    franchise_id: 'tmdb:franchise:matrix',
    collection_name: 'Matrix Reihe',
    totalUnits: 136,
    unit: 'minutes',
    rating: 4.8,
  },
];

export class TMDBAdapter implements MediaAdapter {
  constructor(private readonly targetType?: 'movie' | 'show') {}

  async getPopular(page = 1): Promise<SearchResultItem[]> {
    const safePage = Math.max(1, Math.floor(page));
    if (safePage === 1) {
      return this.targetType
        ? POPULAR_TMDB_CATALOG.filter((item) => item.type === this.targetType)
        : POPULAR_TMDB_CATALOG;
    }

    const items: SearchResultItem[] = [];
    const seenIds = new Set<string>();

    // 1. Live TMDB Trending (when TMDB_API_KEY is configured)
    if (TMDB_API_KEY) {
      try {
        const tmdbKind =
          this.targetType === 'movie' ? 'movie' : this.targetType === 'show' ? 'tv' : 'all';
        const res = await fetch(
          `${TMDB_BASE_URL}/trending/${tmdbKind}/week?api_key=${encodeURIComponent(TMDB_API_KEY)}&page=${safePage - 1}&language=de-DE`,
          { signal: AbortSignal.timeout(4500) }
        );
        if (res.ok) {
          const data = await res.json();
          for (const r of data.results || []) {
            const mediaType =
              tmdbKind === 'movie' ? 'movie' : tmdbKind === 'tv' ? 'tv' : r.media_type;
            if (mediaType !== 'movie' && mediaType !== 'tv') continue;
            if (!r.poster_path) continue;
            const isMovie = mediaType === 'movie';
            const external_id = `tmdb:${isMovie ? 'movie' : 'tv'}:${r.id}`;
            if (seenIds.has(external_id)) continue;
            seenIds.add(external_id);

            items.push({
              id: external_id,
              external_id,
              title: r.title || r.name || 'Unbekannter Titel',
              originalTitle: r.original_title || r.original_name,
              type: isMovie ? 'movie' : 'show',
              coverUrl: `${TMDB_IMAGE_BASE}${r.poster_path}`,
              releaseDate: r.release_date || r.first_air_date || undefined,
              summary: r.overview || undefined,
              genres: [isMovie ? 'Film' : 'Serie'],
              creator: isMovie ? 'Filmindustrie' : 'TV Studio',
              franchise_id: `tmdb:franchise:${r.id}`,
              totalUnits: isMovie ? 120 : 10,
              unit: isMovie ? 'minutes' : 'episodes',
              communityRating: typeof r.vote_average === 'number' && r.vote_average > 0
                ? Math.round(r.vote_average * 10)
                : undefined,
              communityRatingsCount: typeof r.vote_count === 'number' ? r.vote_count : undefined,
            });
          }
          if (items.length > 0) return items;
        }
      } catch (e) {
        console.warn(`TMDB trending page ${safePage} failed:`, e);
      }
    }

    // 2. Keyless fallback: iTunes Store Movies (DE) and/or TVMaze Shows (paginated)
    const movieBuckets = [
      'science fiction',
      'thriller',
      'drama',
      'fantasy',
      'action',
      'comedy',
      'crime',
      'animation',
      'horror',
      'adventure',
    ];
    const bucketIdx = (safePage - 2) % movieBuckets.length;
    const movieTerm = movieBuckets[bucketIdx];

    const wantMovies = this.targetType !== 'show';
    const wantShows = this.targetType !== 'movie';
    const perSourceLimit = this.targetType ? 14 : 10;

    const [itunesRes, tvmazeRes] = await Promise.allSettled([
      wantMovies
        ? fetch(
            `https://itunes.apple.com/search?term=${encodeURIComponent(movieTerm)}&media=movie&country=de&lang=de_de&limit=${perSourceLimit}`,
            { signal: AbortSignal.timeout(4000) }
          )
        : Promise.resolve(null),
      wantShows
        ? fetch(
            `https://api.tvmaze.com/shows?page=${safePage - 2}`,
            { signal: AbortSignal.timeout(4000) }
          )
        : Promise.resolve(null),
    ]);

    if (itunesRes.status === 'fulfilled' && itunesRes.value && itunesRes.value.ok) {
      try {
        const data = await itunesRes.value.json();
        for (const m of data.results || []) {
          if (!m.trackName || !m.artworkUrl100) continue;
          const external_id = `itunes:movie:${m.trackId}`;
          if (seenIds.has(external_id)) continue;
          seenIds.add(external_id);
          const coverUrl = String(m.artworkUrl100).replace(/100x100bb/i, '600x900bb');
          items.push({
            id: external_id,
            external_id,
            title: m.trackName,
            type: 'movie',
            coverUrl,
            releaseDate: m.releaseDate ? String(m.releaseDate).slice(0, 10) : undefined,
            summary: m.longDescription || m.shortDescription || undefined,
            genres: m.primaryGenreName ? [m.primaryGenreName, 'Film'] : ['Film'],
            creator: m.artistName || 'Filmindustrie',
            totalUnits: m.trackTimeMillis ? Math.round(m.trackTimeMillis / 60000) : 115,
            unit: 'minutes',
          });
        }
      } catch {
        // ignore parse error
      }
    }

    if (tvmazeRes.status === 'fulfilled' && tvmazeRes.value && tvmazeRes.value.ok) {
      try {
        const shows: any[] = await tvmazeRes.value.json();
        const topShows = shows
          .filter((s) => s?.name && s?.image?.original && (s.rating?.average || 0) >= 7.5)
          .sort((a, b) => (b.weight || 0) - (a.weight || 0))
          .slice(0, perSourceLimit);

        for (const s of topShows) {
          const external_id = `tvmaze:${s.id}`;
          if (seenIds.has(external_id)) continue;
          seenIds.add(external_id);
          const cleanSummary = s.summary
            ? String(s.summary).replace(/<[^>]*>?/gm, '').trim()
            : undefined;
          items.push({
            id: external_id,
            external_id,
            title: s.name,
            type: 'show',
            coverUrl: s.image.original || s.image.medium,
            releaseDate: s.premiered || undefined,
            summary: cleanSummary,
            genres: Array.isArray(s.genres) && s.genres.length > 0 ? s.genres : ['Serie'],
            creator: s.network?.name || s.webChannel?.name || 'TV Studio',
            totalUnits: 10,
            unit: 'episodes',
            communityRating: s.rating?.average ? Math.round(s.rating.average * 10) : undefined,
          });
        }
      } catch {
        // ignore parse error
      }
    }

    return items;
  }

  async search(query: string): Promise<SearchResultItem[]> {
    const rawQ = query.trim().toLowerCase();
    if (!rawQ) {
      return this.getPopular(1);
    }

    // Clean search terms like "Spider-Man 1", "Dune Teil 1" -> "Spider-Man", "Dune"
    const cleanedQ = rawQ.replace(/\s+(1|i|teil\s*1|part\s*1|staffel\s*1|season\s*1)$/i, '').trim();
    const searchTerms = cleanedQ && cleanedQ !== rawQ ? [cleanedQ, rawQ] : [rawQ];

    const items: SearchResultItem[] = [];
    const seenIds = new Set<string>();

    // 0. Live TMDB v3 API Search (when TMDB_API_KEY is configured in environment)
    if (TMDB_API_KEY) {
      try {
        const searchEndpoint =
          this.targetType === 'movie' ? 'movie' : this.targetType === 'show' ? 'tv' : 'multi';
        const tmdbRes = await fetch(
          `${TMDB_BASE_URL}/search/${searchEndpoint}?api_key=${encodeURIComponent(TMDB_API_KEY)}&query=${encodeURIComponent(cleanedQ || rawQ)}&language=de-DE&include_adult=false`,
          { signal: AbortSignal.timeout(4000) }
        );
        if (tmdbRes.ok) {
          const tmdbData = await tmdbRes.json();
          const tmdbResults = (tmdbData.results || [])
            .filter((r: any) => {
              const mt = searchEndpoint === 'multi' ? r.media_type : searchEndpoint;
              return (mt === 'movie' || mt === 'tv') && (r.poster_path || r.title || r.name);
            })
            .slice(0, 6);

          await Promise.allSettled(
            tmdbResults.map(async (r: any) => {
              const isMovie = searchEndpoint === 'movie' || (searchEndpoint === 'multi' && r.media_type === 'movie');
              const external_id = `tmdb:${isMovie ? 'movie' : 'tv'}:${r.id}`;
              if (seenIds.has(external_id)) return;
              seenIds.add(external_id);

              let runtime = 120;
              let totalSeasons: number | undefined;
              let totalEpisodes = 10;
              let seasons: SeasonInfo[] | undefined;
              let genres: string[] = [isMovie ? 'Film' : 'Serie'];
              let creator = isMovie ? 'Filmindustrie' : 'TV Studio';
              let franchise_id = `tmdb:franchise:${r.id}`;
              let collection_name: string | undefined;

              try {
                const detailRes = await fetch(
                  `${TMDB_BASE_URL}/${isMovie ? 'movie' : 'tv'}/${r.id}?api_key=${encodeURIComponent(TMDB_API_KEY)}&language=de-DE&append_to_response=credits`,
                  { signal: AbortSignal.timeout(3000) }
                );
                if (detailRes.ok) {
                  const detail = await detailRes.json();
                  if (Array.isArray(detail.genres) && detail.genres.length > 0) {
                    genres = detail.genres.map((g: any) => g.name);
                  }
                  if (isMovie) {
                    if (typeof detail.runtime === 'number' && detail.runtime > 0) {
                      runtime = detail.runtime;
                    }
                    const director = detail.credits?.crew?.find((c: any) => c.job === 'Director');
                    if (director?.name) creator = director.name;
                    if (detail.belongs_to_collection?.id) {
                      franchise_id = `tmdb:collection:${detail.belongs_to_collection.id}`;
                      collection_name = detail.belongs_to_collection.name;
                    }
                  } else {
                    const validSeasons = (detail.seasons || []).filter((s: any) => s.season_number > 0);
                    totalSeasons = detail.number_of_seasons || validSeasons.length || 1;
                    totalEpisodes = detail.number_of_episodes || (totalSeasons || 1) * 10;
                    if (validSeasons.length > 0) {
                      seasons = validSeasons.map((s: any) => ({
                        season: s.season_number,
                        episodes: s.episode_count || 10,
                        name: s.name || `Staffel ${s.season_number}`,
                      }));
                    }
                    if (detail.created_by?.[0]?.name) {
                      creator = detail.created_by.map((c: any) => c.name).slice(0, 2).join(', ');
                    } else if (detail.networks?.[0]?.name) {
                      creator = detail.networks[0].name;
                    }
                  }
                }
              } catch {
                // fallback to search summary fields
              }

              items.push({
                id: external_id,
                external_id,
                title: r.title || r.name || 'Unbekannter Titel',
                originalTitle: r.original_title || r.original_name,
                type: isMovie ? 'movie' : 'show',
                coverUrl: r.poster_path ? `${TMDB_IMAGE_BASE}${r.poster_path}` : createSvgPlaceholder(r.title || r.name || 'Titel', isMovie ? 'movie' : 'show'),
                bannerUrl: r.backdrop_path ? `https://image.tmdb.org/t/p/w1280${r.backdrop_path}` : undefined,
                releaseDate: r.release_date || r.first_air_date || undefined,
                summary: r.overview || undefined,
                genres,
                creator,
                franchise_id,
                collection_name,
                totalUnits: isMovie ? runtime : totalEpisodes,
                totalSeasons,
                seasons,
                unit: isMovie ? 'minutes' : 'episodes',
                communityRating: typeof r.vote_average === 'number' && r.vote_average > 0 ? Math.round((r.vote_average / 2) * 10) / 10 : undefined,
                communityRatingsCount: r.vote_count || undefined,
              });
            })
          );
        }
      } catch (e) {
        console.warn('TMDB live search failed, falling back to OMDb/TVmaze:', e);
      }
    }

    const omdbTypeParam =
      this.targetType === 'movie' ? '&type=movie' : this.targetType === 'show' ? '&type=series' : '';

    // 1. Live OMDB Search (Real movie & show posters from IMDb/Amazon for ANY title!)
    // 1a. Try exact title first (e.g. "Spider-Man", "Inception")
    try {
      const exactQ = cleanedQ || rawQ;
      const exactRes = await fetch(
        `https://www.omdbapi.com/?t=${encodeURIComponent(exactQ)}${omdbTypeParam}&apikey=${OMDB_KEY}`
      );
      if (exactRes.ok) {
        const exact = await exactRes.json();
        if (exact.Response !== 'False' && exact.Title && exact.Poster && exact.Poster !== 'N/A') {
          const isMovie = exact.Type !== 'series';
          const resolvedType: 'movie' | 'show' = isMovie ? 'movie' : 'show';
          if (!this.targetType || resolvedType === this.targetType) {
          const external_id = `omdb:${exact.imdbID}`;
          seenIds.add(external_id);

          let totalSeasons: number | undefined = undefined;
          const parsedRuntime = parseInt((exact.Runtime || '').replace(/\D/g, ''), 10);
          let totalUnits: number = isMovie
            ? (!isNaN(parsedRuntime) && parsedRuntime > 0 ? parsedRuntime : 120)
            : 10;
          let seasons: SeasonInfo[] | undefined = undefined;

          if (!isMovie) {
            const seriesInfo = await fetchSeriesSeasonInfo(exact.Title);
            const parsedOmdb = parseInt(exact.totalSeasons, 10);
            totalSeasons = seriesInfo?.totalSeasons || (!isNaN(parsedOmdb) && parsedOmdb > 0 ? parsedOmdb : 1);
            totalUnits = seriesInfo?.totalEpisodes || (totalSeasons ? totalSeasons * 10 : 10);
            seasons = seriesInfo?.seasons;
          }

          items.push({
            id: external_id,
            external_id,
            title: exact.Title,
            originalTitle: exact.Title,
            type: isMovie ? 'movie' : 'show',
            coverUrl: exact.Poster,
            releaseDate: exact.Year ? `${exact.Year.split('–')[0]}-01-01` : undefined,
            summary: exact.Plot && exact.Plot !== 'N/A' ? exact.Plot : `${isMovie ? 'Spielfilm' : 'Serie'} (${exact.Year}).`,
            genres: exact.Genre ? exact.Genre.split(', ') : [isMovie ? 'Film' : 'Serie'],
            creator: exact.Director && exact.Director !== 'N/A' ? exact.Director : 'Filmindustrie',
            franchise_id: `imdb:franchise:${exact.imdbID}`,
            totalUnits,
            totalSeasons,
            seasons,
            unit: isMovie ? 'minutes' : 'episodes',
            rating: exact.imdbRating && exact.imdbRating !== 'N/A' ? Math.round((parseFloat(exact.imdbRating) / 2) * 10) / 10 : 4.6,
          });
          }
        }
      }
    } catch (e) {
      console.warn('OMDb exact query failed:', e);
    }

    // 1b. Search list for terms
    for (const term of searchTerms) {
      try {
        const omdbRes = await fetch(
          `https://www.omdbapi.com/?s=${encodeURIComponent(term)}${omdbTypeParam}&apikey=${OMDB_KEY}`
        );
        if (omdbRes.ok) {
          const omdbData = await omdbRes.json();
          if (omdbData.Search && Array.isArray(omdbData.Search)) {
            for (const entry of omdbData.Search.slice(0, 6)) {
              if (!entry.Title || entry.Poster === 'N/A') continue;
              const isMovie = entry.Type !== 'series';
              const resolvedType: 'movie' | 'show' = isMovie ? 'movie' : 'show';
              if (this.targetType && resolvedType !== this.targetType) continue;
              const external_id = `omdb:${entry.imdbID}`;
              if (seenIds.has(external_id)) continue;
              seenIds.add(external_id);
              let totalSeasons: number | undefined = undefined;
              let totalUnits: number = isMovie ? 120 : 10;
              let seasons: SeasonInfo[] | undefined = undefined;

              if (!isMovie) {
                const seriesInfo = getKnownSeriesInfo(entry.Title);
                totalSeasons = seriesInfo?.totalSeasons || 1;
                totalUnits = seriesInfo?.totalEpisodes || (totalSeasons ? totalSeasons * 10 : 10);
                seasons = seriesInfo?.seasons;
              }

              items.push({
                id: external_id,
                external_id,
                title: entry.Title,
                originalTitle: entry.Title,
                type: isMovie ? 'movie' : 'show',
                coverUrl: entry.Poster,
                releaseDate: entry.Year ? `${entry.Year.split('–')[0]}-01-01` : undefined,
                summary: `${isMovie ? 'Spielfilm' : 'Serie'} (${entry.Year}).`,
                genres: [isMovie ? 'Film' : 'Serie'],
                creator: 'Filmindustrie',
                franchise_id: `imdb:franchise:${entry.imdbID}`,
                totalUnits,
                totalSeasons,
                seasons,
                unit: isMovie ? 'minutes' : 'episodes',
                rating: 4.6,
              });
            }
          }
        }
      } catch (e) {
        console.warn('OMDb query failed:', e);
      }

      if (items.length >= 4) break;
    }

    // 2. Live TVmaze Search for TV shows (Returns official series poster images)
    if (this.targetType !== 'movie') {
    for (const term of searchTerms) {
      try {
        const tvRes = await fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(term)}`);
        if (tvRes.ok) {
          const tvData = await tvRes.json();
          for (const entry of tvData.slice(0, 4)) {
            const show = entry.show;
            if (!show || !show.image) continue;

            const external_id = `tvmaze:${show.id}`;
            const coverUrl =
              show.image?.original?.replace('http://', 'https://') ||
              show.image?.medium?.replace('http://', 'https://');

            const summaryText = show.summary
              ? show.summary
                  .replace(/<br\s*[\/]?>/gi, '\n')
                  .replace(/<p\b[^>]*>/gi, '')
                  .replace(/<\/p>/gi, '\n\n')
                  .replace(/<[^>]*>?/gm, '')
                  .replace(/&quot;/g, '"')
                  .replace(/&amp;/g, '&')
                  .replace(/&#39;/g, "'")
                  .trim()
              : 'Offizielle Serie.';

            const seriesInfo = await fetchSeriesSeasonInfo(show.name, show.id);
            const totalSeasons = seriesInfo?.totalSeasons || 1;
            const totalUnits = seriesInfo?.totalEpisodes || (totalSeasons * 10);
            const seasons = seriesInfo?.seasons;

            items.push({
              id: external_id,
              external_id,
              title: show.name,
              type: 'show',
              coverUrl,
              releaseDate: show.premiered,
              summary: summaryText,
              genres: show.genres || ['Drama', 'Serie'],
              creator: show.network?.name || show.webChannel?.name || 'TV Studio',
              franchise_id: `tvmaze:franchise:${show.id}`,
              totalUnits,
              totalSeasons,
              seasons,
              unit: 'episodes',
              rating: show.rating?.average ? Math.round((show.rating.average / 2) * 10) / 10 : 4.5,
            });
          }
        }
      } catch (e) {
        console.warn('TVmaze query error:', e);
      }

      if (items.length >= 6) break;
    }
    }

    // 3. Search in popular catalog
    const catalogMatches = POPULAR_TMDB_CATALOG.filter(
      (m) =>
        (!this.targetType || m.type === this.targetType) &&
        (m.title.toLowerCase().includes(rawQ) ||
          (cleanedQ && m.title.toLowerCase().includes(cleanedQ)) ||
          (m.originalTitle && m.originalTitle.toLowerCase().includes(rawQ)) ||
          (m.creator && m.creator.toLowerCase().includes(rawQ)))
    );

    // Merge results without duplicate titles, prioritizing richer season & episode counts
    const combined: SearchResultItem[] = [];
    const seenTitles = new Set<string>();

    for (const item of [...items, ...catalogMatches]) {
      const norm = item.title.toLowerCase().trim();
      const existingIdx = combined.findIndex((c) => c.title.toLowerCase().trim() === norm);
      if (existingIdx === -1) {
        seenTitles.add(norm);
        combined.push(item);
      } else {
        const existing = combined[existingIdx];
        if (item.type === 'show') {
          const betterSeasons = Math.max(existing.totalSeasons || 1, item.totalSeasons || 1);
          const betterEpisodes = Math.max(existing.totalUnits || 0, item.totalUnits || 0);
          combined[existingIdx] = {
            ...existing,
            totalSeasons: betterSeasons,
            totalUnits: betterEpisodes > 0 ? betterEpisodes : existing.totalUnits,
            seasons: existing.seasons || item.seasons,
            coverUrl: existing.coverUrl || item.coverUrl,
            summary: existing.summary && existing.summary.length > 30 ? existing.summary : (item.summary || existing.summary),
          };
        }
      }
    }

    if (combined.length > 0) {
      // Verify and repair OMDb/Amazon or placeholder covers on top results so 404 images never reach UI
      await Promise.allSettled(
        combined.slice(0, 8).map(async (item) => {
          const isPlaceholder = !item.coverUrl || item.coverUrl.startsWith('data:image/svg+xml');
          const needsVerify = item.id.startsWith('omdb:') || item.coverUrl.includes('m.media-amazon.com');
          if (!isPlaceholder && !needsVerify) return;

          if (!isPlaceholder && (await verifyImageUrl(item.coverUrl, 1800))) {
            return;
          }

          const year = item.releaseDate?.slice(0, 4);
          const repaired =
            item.type === 'show'
              ? await resolveShowCoverUrl({ title: item.title })
              : await resolveMovieCoverUrl({ title: item.title, year });
          if (repaired) {
            item.coverUrl = repaired;
          } else if (isPlaceholder) {
            item.coverUrl = createSvgPlaceholder(item.title, item.type);
          }
        })
      );
      return combined;
    }

    return [];
  }

  async checkSequels(item: MediaItem): Promise<SequelNotification | null> {
    const titleLower = item.title.toLowerCase();

    // 1. Check Dune (Part 1 -> Part 2)
    if (
      (item.external_id === 'tmdb:movie:438631' || titleLower === 'dune' || titleLower.includes('dune (2021)')) &&
      !titleLower.includes('teil 2') &&
      !titleLower.includes('part two')
    ) {
      return {
        id: `seq-dune-2-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'movie',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'Dune: Teil 2',
        sequelType: 'movie',
        sequelCoverUrl: 'https://image.tmdb.org/t/p/w600_and_h900_bestv2/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg',
        releaseDate: '2024-03-01',
        status: 'released',
        badgeText: 'Jetzt verfügbar',
        external_id: 'tmdb:movie:693134',
        franchise_id: 'tmdb:collection:726871',
        description: 'Die Reise von Paul Atreides geht weiter mit den Fremen auf Arrakis.',
        detectedAt: new Date().toISOString(),
        genres: ['Sci-Fi', 'Action', 'Abenteuer'],
        creator: 'Denis Villeneuve',
        progressSuggestion: { current: 0, total: 166, unit: 'minutes' },
      };
    }

    // 2. Check Severance (Staffel 2)
    if (
      (item.external_id === 'tmdb:tv:95557' || titleLower.includes('severance')) &&
      (item.progress.currentSeason || 1) < 2
    ) {
      return {
        id: `seq-severance-2-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'show',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'Severance (Staffel 2)',
        sequelType: 'show',
        sequelCoverUrl: 'https://static.tvmaze.com/uploads/images/original_untouched/548/1371406.jpg',
        releaseDate: '2025-01-17',
        status: 'releasing',
        badgeText: 'Staffel 2 verfügbar',
        external_id: 'tmdb:tv:95557:s2',
        franchise_id: 'tmdb:collection:severance',
        description: 'Neue Episoden von Lumon Industries und den Geheimnissen der Trennung.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 10, unit: 'episodes', currentSeason: 2, totalSeasons: 2 },
      };
    }

    // 3. Check The Last of Us (Staffel 2)
    if (
      (item.external_id === 'tmdb:tv:100088' || titleLower.includes('the last of us')) &&
      (item.progress.currentSeason || 1) < 2
    ) {
      return {
        id: `seq-tlou-2-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'show',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'The Last of Us (Staffel 2)',
        sequelType: 'show',
        sequelCoverUrl: 'https://static.tvmaze.com/uploads/images/original_untouched/563/1409008.jpg',
        releaseDate: '2025-04-01',
        status: 'announced',
        badgeText: 'Neu angekündigt',
        external_id: 'tmdb:tv:100088:s2',
        franchise_id: 'tmdb:collection:tlou',
        description: 'Fünf Jahre nach den Ereignissen in Salt Lake City – Abby und die Abrechnung.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 7, unit: 'episodes', currentSeason: 2, totalSeasons: 2 },
      };
    }

    // 4. Check Arcane (Staffel 2)
    if (
      (item.external_id === 'tmdb:tv:94605' || titleLower.includes('arcane')) &&
      (item.progress.currentSeason || 1) < 2
    ) {
      return {
        id: `seq-arcane-2-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'show',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'Arcane: Staffel 2',
        sequelType: 'show',
        sequelCoverUrl: 'https://static.tvmaze.com/uploads/images/original_untouched/536/1340287.jpg',
        releaseDate: '2024-11-09',
        status: 'released',
        badgeText: 'Staffel 2 verfügbar',
        external_id: 'tmdb:tv:94605:s2',
        franchise_id: 'tmdb:collection:arcane',
        description: 'Das explosive Finale der Saga zwischen Piltover und Zhaun.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 9, unit: 'episodes', currentSeason: 2, totalSeasons: 2 },
      };
    }

    // 5. Check Stranger Things (Staffel 5)
    if (
      (item.external_id === 'tmdb:tv:66732' || titleLower.includes('stranger things')) &&
      (item.progress.currentSeason || 1) < 5
    ) {
      return {
        id: `seq-stranger-5-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'show',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'Stranger Things (Staffel 5 - Finale)',
        sequelType: 'show',
        sequelCoverUrl: 'https://static.tvmaze.com/uploads/images/original_untouched/200/501942.jpg',
        releaseDate: '2025-10-31',
        status: 'announced',
        badgeText: 'Startet demnächst',
        external_id: 'tmdb:tv:66732:s5',
        franchise_id: 'tmdb:collection:strangerthings',
        description: 'Das epische finale Kapitel in Hawkins gegen das Upside Down.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 8, unit: 'episodes', currentSeason: 5, totalSeasons: 5 },
      };
    }

    // 6. Live TMDB API Sequel / New Season Check (when TMDB_API_KEY is configured)
    if (TMDB_API_KEY) {
      try {
        if (item.type === 'show' && item.external_id.startsWith('tmdb:tv:')) {
          const tmdbId = item.external_id.replace('tmdb:tv:', '').split(':')[0];
          const tvRes = await fetch(
            `${TMDB_BASE_URL}/tv/${tmdbId}?api_key=${encodeURIComponent(TMDB_API_KEY)}&language=de-DE`,
            { signal: AbortSignal.timeout(3500) }
          );
          if (tvRes.ok) {
            const tv = await tvRes.json();
            const currentTotalSeasons = item.progress.totalSeasons || item.progress.currentSeason || 1;
            const latestSeasons = (tv.seasons || []).filter((s: any) => s.season_number > 0);
            const newest = latestSeasons[latestSeasons.length - 1];
            const nextAir = tv.next_episode_to_air;

            if (newest && newest.season_number > currentTotalSeasons) {
              return {
                id: `seq-tmdb-tv-${tmdbId}-s${newest.season_number}`,
                parentMediaId: item.id,
                parentMediaTitle: item.title,
                parentMediaType: 'show',
                parentCoverUrl: item.coverUrl,
                sequelTitle: `${item.title} (Staffel ${newest.season_number})`,
                sequelType: 'show',
                sequelCoverUrl: newest.poster_path ? `${TMDB_IMAGE_BASE}${newest.poster_path}` : item.coverUrl,
                releaseDate: newest.air_date || nextAir?.air_date || undefined,
                status: nextAir ? 'releasing' : 'released',
                badgeText: `Staffel ${newest.season_number} verfügbar`,
                external_id: `tmdb:tv:${tmdbId}:s${newest.season_number}`,
                franchise_id: item.franchise_id,
                genres: item.genres,
                creator: item.creator,
                description: newest.overview || tv.overview || `Neue Staffel ${newest.season_number} verfügbar.`,
                detectedAt: new Date().toISOString(),
                progressSuggestion: {
                  current: 0,
                  total: newest.episode_count || 10,
                  unit: 'episodes',
                  currentSeason: newest.season_number,
                  totalSeasons: tv.number_of_seasons || newest.season_number,
                },
              };
            }
          }
        } else if (item.type === 'movie' && item.external_id.startsWith('tmdb:movie:')) {
          const movieId = item.external_id.replace('tmdb:movie:', '');
          const movRes = await fetch(
            `${TMDB_BASE_URL}/movie/${movieId}?api_key=${encodeURIComponent(TMDB_API_KEY)}&language=de-DE`,
            { signal: AbortSignal.timeout(3500) }
          );
          if (movRes.ok) {
            const mov = await movRes.json();
            const colId = mov.belongs_to_collection?.id;
            if (colId) {
              const colRes = await fetch(
                `${TMDB_BASE_URL}/collection/${colId}?api_key=${encodeURIComponent(TMDB_API_KEY)}&language=de-DE`,
                { signal: AbortSignal.timeout(3500) }
              );
              if (colRes.ok) {
                const col = await colRes.json();
                const parts = (col.parts || [])
                  .filter((p: any) => p.release_date)
                  .sort((a: any, b: any) => a.release_date.localeCompare(b.release_date));
                const idx = parts.findIndex((p: any) => String(p.id) === movieId);
                const nextPart = idx >= 0 ? parts[idx + 1] : undefined;
                if (nextPart) {
                  const isReleased = new Date(nextPart.release_date).getTime() <= Date.now();
                  return {
                    id: `seq-tmdb-movie-${nextPart.id}`,
                    parentMediaId: item.id,
                    parentMediaTitle: item.title,
                    parentMediaType: 'movie',
                    parentCoverUrl: item.coverUrl,
                    sequelTitle: nextPart.title || nextPart.original_title,
                    sequelType: 'movie',
                    sequelCoverUrl: nextPart.poster_path ? `${TMDB_IMAGE_BASE}${nextPart.poster_path}` : item.coverUrl,
                    releaseDate: nextPart.release_date,
                    status: isReleased ? 'released' : 'announced',
                    badgeText: isReleased ? 'Jetzt verfügbar' : `Startet am: ${nextPart.release_date}`,
                    external_id: `tmdb:movie:${nextPart.id}`,
                    franchise_id: `tmdb:collection:${colId}`,
                    genres: item.genres,
                    creator: item.creator,
                    description: nextPart.overview || `Fortsetzung aus der Reihe "${col.name}".`,
                    detectedAt: new Date().toISOString(),
                    progressSuggestion: { current: 0, total: 120, unit: 'minutes' },
                  };
                }
              }
            }
          }
        }
      } catch (e) {
        console.warn('TMDB live sequel check failed:', e);
      }
    }

    return null;
  }
}
