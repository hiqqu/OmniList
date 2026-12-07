import { NextRequest, NextResponse } from 'next/server';
import { normalizeMetacriticKey, getMediaMetacriticScore } from '@/lib/metacritic';
import { fetchMetacriticFromWeb } from '@/lib/metacritic-server';
import { POPULAR_GAMES_CATALOG } from '@/lib/api-adapters/rawg';
import { findCuratedAnimeFallback } from '@/data/curated-fallbacks';
import {
  resolveBookCoverUrl,
  resolveMovieCoverUrl,
  resolveShowCoverUrl,
  resolveAnimeCoverUrl,
  verifyImageUrl,
} from '@/lib/media-cover-resolver';

export const dynamic = 'force-dynamic';

function cleanHtmlText(text?: string): string {
  if (!text) return '';
  return text
    .replace(/<br\s*[\/]?>/gi, '\n')
    .replace(/<p\b[^>]*>/gi, '')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]*>?/gm, '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'")
    .replace(/&rsquo;/g, "'")
    .replace(/&lsquo;/g, "'")
    .replace(/&ldquo;/g, '"')
    .replace(/&rdquo;/g, '"')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'game';
    const rawTitle = searchParams.get('title') || '';
    const externalId = searchParams.get('externalId') || '';
    const appIdParam = searchParams.get('appId') || '';
    const isbn = searchParams.get('isbn') || '';
    const author = (searchParams.get('author') || '').trim() || undefined;

    const title = rawTitle.trim();
    if (!title && !externalId && !appIdParam && !isbn) {
      return NextResponse.json({ error: 'Fehlende Parameter' }, { status: 400 });
    }

    // ==========================================
    // 1. VIDEOGAMES ENRICHMENT
    // ==========================================
    if (type === 'game') {
      let steamAppId = appIdParam.replace(/\D/g, '');
      if (!steamAppId && externalId.startsWith('steam:')) {
        steamAppId = externalId.replace('steam:', '').trim();
      }

      // If we don't have a Steam AppId yet, search Steam store by title
      if (!steamAppId && title) {
        try {
          const cleanSearch = normalizeMetacriticKey(title) || title;
          const searchRes = await fetch(
            `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(cleanSearch)}&l=german&cc=DE`,
            {
              headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
              signal: AbortSignal.timeout(3500),
            }
          );
          if (searchRes.ok) {
            const data = await searchRes.json();
            if (data?.items && data.items.length > 0) {
              steamAppId = String(data.items[0].id);
            }
          }
        } catch (e) {
          // Storesearch timeout / error
        }
      }

      let summary: string = '';
      let genres: string[] = [];
      let creator: string | undefined = undefined;
      let publisher: string | undefined = undefined;
      let metacritic: number | undefined = undefined;
      let communityRating: number | undefined = undefined;
      let communityRatingsCount: number | undefined = undefined;
      let releaseDate: string | undefined = undefined;
      let source = 'unknown';

      // 1. If Steam AppId is known, fetch full appdetails (German) and Steam User Reviews
      if (steamAppId) {
        try {
          const [appRes, reviewsRes] = await Promise.all([
            fetch(`https://store.steampowered.com/api/appdetails?appids=${steamAppId}&l=german`, {
              headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
              signal: AbortSignal.timeout(4000),
            }).catch(() => null),
            fetch(`https://store.steampowered.com/appreviews/${steamAppId}?json=1&language=all&purchase_type=all`, {
              headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
              signal: AbortSignal.timeout(4000),
            }).catch(() => null),
          ]);

          if (appRes && appRes.ok) {
            const appData = await appRes.json();
            const gameData = appData?.[steamAppId]?.data;
            if (gameData) {
              summary = cleanHtmlText(gameData.short_description || gameData.detailed_description);
              genres = Array.isArray(gameData.genres)
                ? gameData.genres.map((g: { description: string }) => g.description)
                : [];
              creator = gameData.developers?.[0] || undefined;
              publisher = gameData.publishers?.[0] || undefined;
              if (gameData.metacritic?.score) {
                const s = Number(gameData.metacritic.score);
                if (!isNaN(s) && s > 0 && s <= 100) metacritic = s;
              }
              releaseDate = gameData.release_date?.date || undefined;
              source = 'steam_store';
            }
          }

          if (reviewsRes && reviewsRes.ok) {
            const revData = await reviewsRes.json();
            const qs = revData?.query_summary;
            if (qs && qs.total_reviews > 0) {
              communityRatingsCount = qs.total_reviews;
              // Map 0-100% positive reviews to 0-5.0 scale
              const ratio = qs.total_positive / qs.total_reviews;
              communityRating = Math.round(ratio * 50) / 10;
            }
          }
        } catch (e) {
          // Steam requests failed
        }
      }

      // 2. Check local curated popular games catalog (especially for console exclusives)
      const normKey = normalizeMetacriticKey(title);
      const catalogMatch = POPULAR_GAMES_CATALOG.find((g) => {
        if (externalId && (g.id === externalId || g.external_id === externalId)) return true;
        if (g.title.toLowerCase() === title.toLowerCase()) return true;
        if (normalizeMetacriticKey(g.title) === normKey) return true;
        if (g.aliases?.some((a) => a.toLowerCase() === title.toLowerCase() || normalizeMetacriticKey(a) === normKey)) return true;
        return false;
      });

      if (catalogMatch) {
        if (!summary || summary.length < 20) summary = catalogMatch.summary || '';
        if (genres.length === 0 && catalogMatch.genres) genres = catalogMatch.genres;
        if (!creator) creator = catalogMatch.creator;
        if (!publisher) publisher = catalogMatch.publisher;
        if (!communityRating && catalogMatch.rating) communityRating = catalogMatch.rating;
        if (!releaseDate) releaseDate = catalogMatch.releaseDate;
        if (source === 'unknown') source = 'catalog';
      }

      // 3. Fallback: Wikipedia Summary (German, then English) if description is still missing
      if ((!summary || summary.length < 20) && title) {
        try {
          const cleanWikiTitle = title
            .replace(/\s*\([^)]*\)/g, '')
            .replace(/[™®©]/g, '')
            .trim();

          const wikiRes = await fetch(
            `https://de.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanWikiTitle)}`,
            {
              headers: { 'User-Agent': 'OmniList/1.0 (https://github.com/hiqqu/OmniList)' },
              signal: AbortSignal.timeout(3000),
            }
          );
          if (wikiRes.ok) {
            const wikiData = await wikiRes.json();
            if (wikiData.extract && wikiData.type === 'standard' && wikiData.extract.length > 40) {
              summary = wikiData.extract.trim();
              if (genres.length === 0) genres = ['Videospiel', 'Action-Adventure'];
              if (source === 'unknown') source = 'wikipedia_de';
            }
          }

          if ((!summary || summary.length < 20)) {
            const wikiEnRes = await fetch(
              `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanWikiTitle)}`,
              {
                headers: { 'User-Agent': 'OmniList/1.0 (https://github.com/hiqqu/OmniList)' },
                signal: AbortSignal.timeout(3000),
              }
            );
            if (wikiEnRes.ok) {
              const wikiEnData = await wikiEnRes.json();
              if (wikiEnData.extract && wikiEnData.type === 'standard' && wikiEnData.extract.length > 40) {
                summary = wikiEnData.extract.trim();
                if (genres.length === 0) genres = ['Videospiel'];
                if (source === 'unknown') source = 'wikipedia_en';
              }
            }
          }
        } catch (e) {
          // Wiki timeout
        }
      }

      // 4. Resolve Metacritic Score
      if (!metacritic || metacritic <= 0) {
        // First try local curated dictionary and ID mappings
        const localScore = getMediaMetacriticScore({
          title,
          type: 'game',
          external_id: externalId || (steamAppId ? `steam:${steamAppId}` : undefined),
        } as any);

        if (localScore !== null) {
          metacritic = localScore;
        } else {
          // Scrape live from Metacritic.com website
          const webResult = await fetchMetacriticFromWeb(title);
          if (webResult && webResult.metascore > 0) {
            metacritic = webResult.metascore;
          }
        }
      }

      if (summary || metacritic || communityRating) {
        return NextResponse.json({
          success: true,
          source,
          summary: summary || undefined,
          genres,
          creator,
          publisher,
          metacritic,
          communityRating,
          communityRatingsCount,
          releaseDate,
          appId: steamAppId || undefined,
        });
      }

      return NextResponse.json({ success: false, error: 'Keine Spieledetails gefunden' }, { status: 404 });
    }

    // ==========================================
    // 2. ANIME ENRICHMENT
    // ==========================================
    if (type === 'anime') {
      let anilistMediaId: number | undefined = undefined;
      if (externalId.startsWith('anilist:')) {
        const parsed = parseInt(externalId.replace('anilist:', ''), 10);
        if (!isNaN(parsed) && parsed > 0) anilistMediaId = parsed;
      }

      // Query AniList GraphQL
      const gqlQuery = anilistMediaId
        ? `
          query ($id: Int) {
            Media(id: $id, type: ANIME) {
              id
              title { english romaji native }
              description(asHtml: false)
              coverImage { extraLarge large }
              averageScore
              meanScore
              popularity
              format
              genres
              episodes
              studios(isMain: true) { nodes { name } }
            }
          }
        `
        : `
          query ($search: String) {
            Media(search: $search, type: ANIME, sort: POPULARITY_DESC) {
              id
              title { english romaji native }
              description(asHtml: false)
              coverImage { extraLarge large }
              averageScore
              meanScore
              popularity
              format
              genres
              episodes
              studios(isMain: true) { nodes { name } }
            }
          }
        `;

      try {
        const aniRes = await fetch('https://graphql.anilist.co', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            query: gqlQuery,
            variables: anilistMediaId ? { id: anilistMediaId } : { search: title },
          }),
          signal: AbortSignal.timeout(4000),
        });

        if (aniRes.ok) {
          const json = await aniRes.json();
          const media = json?.data?.Media;
          if (media) {
            const rawDesc = media.description || '';
            const summary = cleanHtmlText(rawDesc);
            const averageScore = media.averageScore || media.meanScore || undefined;
            const popularity = media.popularity || undefined;
            const genres: string[] = media.genres || ['Anime'];
            const creator = media.studios?.nodes?.[0]?.name || undefined;
            const totalUnits = media.episodes || undefined;

            // Fetch MyAnimeList score via Jikan for critics score
            let malScore: number | undefined = undefined;
            let jikanCover: string | undefined = undefined;
            try {
              const jikanRes = await fetch(
                `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(media.title?.romaji || title)}&limit=1`,
                { signal: AbortSignal.timeout(2500) }
              );
              if (jikanRes.ok) {
                const jikanData = await jikanRes.json();
                const jikanAnime = jikanData?.data?.[0];
                if (jikanAnime?.score && typeof jikanAnime.score === 'number') {
                  malScore = jikanAnime.score;
                }
                jikanCover = jikanAnime?.images?.jpg?.large_image_url || undefined;
              }
            } catch {
              // Jikan optional fallback
            }

            const animeCoverUrl =
              media.coverImage?.extraLarge || media.coverImage?.large || jikanCover || undefined;

            return NextResponse.json({
              success: true,
              source: 'anilist',
              coverUrl: animeCoverUrl,
              summary: summary || undefined,
              communityRating: averageScore, // 0 - 100 AniList percentage score
              communityRatingsCount: popularity,
              metacritic: malScore ? Math.round(malScore * 10) : undefined,
              criticsScore: malScore ? `${malScore.toFixed(2)} / 10` : undefined,
              criticsLabel: malScore ? 'MyAnimeList' : undefined,
              genres,
              format: media.format || undefined,
              creator,
              totalUnits,
              externalId: `anilist:${media.id}`,
            });
          }
        }
      } catch (e) {
        // AniList failed
      }

      // Check curated anime catalog fallbacks
      const curatedAnime = findCuratedAnimeFallback(title);
      if (curatedAnime) {
        const animeCoverUrl = await resolveAnimeCoverUrl({ title });
        return NextResponse.json({
          success: true,
          source: 'curated_anime',
          coverUrl: animeCoverUrl || undefined,
          summary: curatedAnime.summary,
          communityRating: curatedAnime.rating,
          communityRatingsCount: curatedAnime.count,
          metacritic: Math.round(curatedAnime.mal * 10),
          criticsScore: `${curatedAnime.mal.toFixed(2)} / 10`,
          criticsLabel: 'MyAnimeList #1',
          genres: curatedAnime.genres || ['Fantasy', 'Abenteuer', 'Drama'],
        });
      }

      return NextResponse.json({ success: false, error: 'Keine Anime-Details gefunden' }, { status: 404 });
    }

    // ==========================================
    // 3. BOOKS ENRICHMENT
    // ==========================================
    if (type === 'book') {
      const q = isbn ? `isbn:${isbn}` : title;
      const [olResult, resolvedCover] = await Promise.all([
        (async () => {
          try {
            const olRes = await fetch(
              `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&fields=key,ratings_average,ratings_count,number_of_pages_median,subject,cover_i,author_name&limit=1`,
              { headers: { 'User-Agent': 'OmniList/1.0 (https://github.com/hiqqu/OmniList)' }, signal: AbortSignal.timeout(3500) }
            );
            if (olRes.ok) {
              const data = await olRes.json();
              return data.docs?.[0] || null;
            }
          } catch {
            // OpenLibrary error
          }
          return null;
        })(),
        resolveBookCoverUrl({ title, author, isbn }),
      ]);

      let olVerifiedCover: string | undefined;
      if (!resolvedCover && olResult?.cover_i) {
        const olUrl = `https://covers.openlibrary.org/b/id/${olResult.cover_i}-L.jpg?default=false`;
        if (await verifyImageUrl(olUrl, 1800)) olVerifiedCover = olUrl;
      }
      const finalCover = resolvedCover || olVerifiedCover;

      if (olResult || finalCover) {
        return NextResponse.json({
          success: true,
          source: olResult ? 'openlibrary' : 'book_cover_resolver',
          coverUrl: finalCover || undefined,
          communityRating: olResult?.ratings_average ? Math.round(olResult.ratings_average * 10) / 10 : undefined,
          communityRatingsCount: olResult?.ratings_count || undefined,
          totalUnits: olResult?.number_of_pages_median || undefined,
          genres: olResult?.subject ? olResult.subject.slice(0, 4) : undefined,
        });
      }
    }

    // ==========================================
    // 4. MOVIES & SHOWS ENRICHMENT
    // ==========================================
    if (type === 'movie' || type === 'show') {
      const tmdbKey = process.env.TMDB_API_KEY;
      if (tmdbKey) {
        try {
          const endpoint = type === 'movie' ? 'movie' : 'tv';
          const searchRes = await fetch(
            `https://api.themoviedb.org/3/search/${endpoint}?api_key=${encodeURIComponent(tmdbKey)}&query=${encodeURIComponent(title)}&language=de-DE`,
            { signal: AbortSignal.timeout(3500) }
          );
          if (searchRes.ok) {
            const searchData = await searchRes.json();
            const hit = searchData.results?.[0];
            if (hit?.id) {
              const detailRes = await fetch(
                `https://api.themoviedb.org/3/${endpoint}/${hit.id}?api_key=${encodeURIComponent(tmdbKey)}&language=de-DE&append_to_response=credits`,
                { signal: AbortSignal.timeout(3500) }
              );
              if (detailRes.ok) {
                const detail = await detailRes.json();
                const genres = Array.isArray(detail.genres)
                  ? detail.genres.map((g: { name?: string }) => g.name).filter(Boolean).slice(0, 4)
                  : undefined;
                const totalUnits =
                  type === 'movie'
                    ? detail.runtime || undefined
                    : detail.number_of_episodes || undefined;
                const directors = Array.isArray(detail.credits?.crew)
                  ? detail.credits.crew
                      .filter((c: { job?: string }) => c.job === 'Director')
                      .map((c: { name?: string }) => c.name)
                      .filter(Boolean)
                  : [];
                const creators = Array.isArray(detail.created_by)
                  ? detail.created_by.map((c: { name?: string }) => c.name).filter(Boolean)
                  : [];
                return NextResponse.json({
                  success: true,
                  source: 'tmdb',
                  coverUrl: detail.poster_path
                    ? `https://image.tmdb.org/t/p/w600_and_h900_bestv2${detail.poster_path}`
                    : undefined,
                  communityRating: detail.vote_average ? Math.round(detail.vote_average * 10) / 10 : undefined,
                  communityRatingsCount: detail.vote_count || undefined,
                  totalUnits,
                  totalSeasons: type === 'show' ? detail.number_of_seasons || undefined : undefined,
                  genres: genres && genres.length > 0 ? genres : undefined,
                  description: detail.overview || undefined,
                  creator: (directors[0] || creators[0]) || undefined,
                  bannerUrl: detail.backdrop_path
                    ? `https://image.tmdb.org/t/p/w1280${detail.backdrop_path}`
                    : undefined,
                });
              }
            }
          }
        } catch {
          // TMDB fallback below
        }
      }

      if (type === 'show') {
        try {
          const tvRes = await fetch(
            `https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(title)}&embed=episodes`,
            { signal: AbortSignal.timeout(3500) }
          );
          if (tvRes.ok) {
            const tv = await tvRes.json();
            const episodes = tv._embedded?.episodes;
            const totalUnits = Array.isArray(episodes) && episodes.length > 0 ? episodes.length : undefined;
            const genres = Array.isArray(tv.genres) && tv.genres.length > 0 ? tv.genres.slice(0, 4) : undefined;
            const description = typeof tv.summary === 'string'
              ? tv.summary.replace(/<[^>]+>/g, '').trim() || undefined
              : undefined;
            const tvCover = tv.image?.original?.replace('http://', 'https://') || tv.image?.medium?.replace('http://', 'https://') || undefined;
            return NextResponse.json({
              success: true,
              source: 'tvmaze',
              coverUrl: tvCover,
              communityRating: tv.rating?.average ? Math.round(tv.rating.average * 10) / 10 : undefined,
              totalUnits,
              genres,
              description,
            });
          }
        } catch {
          // TVmaze error, try OMDb
        }
      }

      try {
        const omdbKey = process.env.OMDB_API_KEY || 'trilogy';
        const omdbType = type === 'movie' ? 'movie' : 'series';
        const omdbRes = await fetch(
          `https://www.omdbapi.com/?apikey=${encodeURIComponent(omdbKey)}&t=${encodeURIComponent(title)}&type=${omdbType}`,
          { signal: AbortSignal.timeout(3500) }
        );
        if (omdbRes.ok) {
          const omdb = await omdbRes.json();
          if (omdb.Response === 'True') {
            const runtimeMatch = typeof omdb.Runtime === 'string' ? omdb.Runtime.match(/(\d+)/) : null;
            const totalUnits = type === 'movie' && runtimeMatch ? parseInt(runtimeMatch[1], 10) : undefined;
            const genres = typeof omdb.Genre === 'string' && omdb.Genre !== 'N/A'
              ? omdb.Genre.split(',').map((g: string) => g.trim()).filter(Boolean).slice(0, 4)
              : undefined;
            const parsedRating = parseFloat(omdb.imdbRating);
            const parsedVotes = typeof omdb.imdbVotes === 'string'
              ? parseInt(omdb.imdbVotes.replace(/,/g, ''), 10)
              : NaN;
            const fallbackCover =
              type === 'movie'
                ? await resolveMovieCoverUrl({ title })
                : await resolveShowCoverUrl({ title });
            return NextResponse.json({
              success: true,
              source: 'omdb',
              coverUrl: fallbackCover || undefined,
              communityRating: !isNaN(parsedRating) ? Math.round(parsedRating * 10) / 10 : undefined,
              communityRatingsCount: !isNaN(parsedVotes) ? parsedVotes : undefined,
              totalUnits,
              genres,
              description: omdb.Plot && omdb.Plot !== 'N/A' ? omdb.Plot : undefined,
              creator: omdb.Director && omdb.Director !== 'N/A' ? omdb.Director : undefined,
            });
          }
        }
      } catch {
        // OMDb error
      }
    }

    return NextResponse.json({ success: false, error: 'Nicht unterstützt' }, { status: 400 });
  } catch (error: any) {
    console.error('Error in /api/enrich:', error);
    return NextResponse.json({ error: error.message || 'Interner Fehler' }, { status: 500 });
  }
}
