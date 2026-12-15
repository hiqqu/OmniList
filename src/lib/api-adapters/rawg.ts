import { SearchResultItem, MediaItem, SequelNotification } from '@/types/media';
import { MediaAdapter } from './types';
import { createNoCoverSvg } from '../book-cover';
import { CatalogGameItem, normalizeGameQuery, POPULAR_GAMES_CATALOG } from '@/data/popular-games';

export type { CatalogGameItem };
export { normalizeGameQuery, POPULAR_GAMES_CATALOG };

const RAWG_API_KEY = process.env.RAWG_API_KEY;
const RAWG_BASE_URL = 'https://api.rawg.io/api';

async function searchWikipediaGames(query: string): Promise<SearchResultItem[]> {
  const items: SearchResultItem[] = [];
  try {
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      query
    )}&srlimit=6&format=json&origin=*`;
    const sRes = await fetch(searchUrl, {
      headers: { 'User-Agent': 'OmniList/1.0 (https://github.com/hiqqu/OmniList)' },
      signal: AbortSignal.timeout(4000),
    });
    if (!sRes.ok) return [];
    const sData = await sRes.json();
    const hits = sData.query?.search || [];

    for (const h of hits) {
      try {
        const sumUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(h.title)}`;
        const sumRes = await fetch(sumUrl, {
          headers: { 'User-Agent': 'OmniList/1.0 (https://github.com/hiqqu/OmniList)' },
          signal: AbortSignal.timeout(3000),
        });
        if (!sumRes.ok) continue;
        const sumData = await sumRes.json();
        const desc = (sumData.description || '').toLowerCase();
        const extract = (sumData.extract || '').toLowerCase();

        const isGame =
          (desc.includes('video game') ||
            desc.includes('arcade game') ||
            desc.includes('role-playing game') ||
            desc.includes('platform game') ||
            desc.includes('action-adventure') ||
            extract.includes('video game developed') ||
            extract.includes('action-adventure game') ||
            extract.includes('game developed and published') ||
            extract.includes('gameplay')) &&
          !desc.includes('film') &&
          !desc.includes('television') &&
          !desc.includes('director') &&
          !desc.includes('producer') &&
          !desc.includes('designer') &&
          !desc.includes('composer') &&
          !desc.includes('programmer') &&
          !desc.includes('executive') &&
          !desc.includes('born ') &&
          !desc.includes('fictional character') &&
          !desc.includes('soundtrack');

        const coverUrl = sumData.thumbnail?.source || sumData.originalimage?.source;

        if (isGame && coverUrl) {
          const yearMatch = sumData.description?.match(/\b(19\d\d|20\d\d)\b/);
          items.push({
            id: `wiki:${sumData.pageid || h.title}`,
            external_id: `wiki:${sumData.pageid || h.title}`,
            title: sumData.title,
            type: 'game',
            coverUrl: coverUrl,
            releaseDate: yearMatch ? `${yearMatch[0]}-01-01` : undefined,
            summary: sumData.extract
              ? sumData.extract.trim()
              : `Videospiel (${sumData.description || 'Konsole & PC'}).`,
            genres: ['Videospiel', sumData.description ? sumData.description.replace(/\b\d{4}\b/, '').trim() : 'Konsole & PC'],
            creator: sumData.description || 'Multiplattform',
            totalUnits: 30,
            unit: 'hours',
            rating: 4.8,
          });
        }
      } catch (err) {
        // Continue to next hit
      }
      if (items.length >= 4) break;
    }
  } catch (e) {
    console.warn('Wikipedia game search error:', e);
  }
  return items;
}

export class RAWGAdapter implements MediaAdapter {
  async getPopular(page = 1): Promise<SearchResultItem[]> {
    const safePage = Math.max(1, Math.floor(page));
    const PAGE_SIZE = 14;
    const startIdx = (safePage - 1) * PAGE_SIZE;

    if (startIdx < POPULAR_GAMES_CATALOG.length) {
      const slice = POPULAR_GAMES_CATALOG.slice(startIdx, startIdx + PAGE_SIZE);
      if (slice.length >= 6) {
        return slice;
      }
      // If the tail slice is very small, top it up from live Steam/RAWG
      const extra = await this.fetchLivePopularGames(1);
      const seen = new Set(slice.map((g) => g.title.toLowerCase()));
      return [...slice, ...extra.filter((g) => !seen.has(g.title.toLowerCase()))];
    }

    const catalogPages = Math.ceil(POPULAR_GAMES_CATALOG.length / PAGE_SIZE);
    const livePage = Math.max(1, safePage - catalogPages + 1);
    return this.fetchLivePopularGames(livePage);
  }

  private async fetchLivePopularGames(livePage: number): Promise<SearchResultItem[]> {
    // 1. Live RAWG API (when RAWG_API_KEY is configured)
    if (RAWG_API_KEY) {
      try {
        const res = await fetch(
          `${RAWG_BASE_URL}/games?ordering=-added&key=${RAWG_API_KEY}&page=${livePage}&page_size=14`,
          { signal: AbortSignal.timeout(4500) }
        );
        if (res.ok) {
          const data = await res.json();
          const mapped: SearchResultItem[] = (data.results || [])
            .filter((g: any) => g?.name && g?.background_image)
            .map((game: any): SearchResultItem => {
              const external_id = `rawg:${game.id}`;
              return {
                id: external_id,
                external_id,
                title: game.name,
                type: 'game',
                coverUrl: game.background_image,
                releaseDate: game.released || undefined,
                summary: `Plattformen: ${game.platforms?.map((p: any) => p.platform.name).join(', ') || 'PC, Konsolen'}`,
                genres: game.genres?.map((g: any) => g.name) || ['Videospiel'],
                creator: game.developers?.[0]?.name || 'Entwicklerstudio',
                franchise_id: `rawg:franchise:${game.slug}`,
                totalUnits: game.playtime || 30,
                unit: 'hours',
                communityRating: game.rating ? Math.round(game.rating * 20) : undefined,
                metacritic: game.metacritic ? Math.round(game.metacritic) : undefined,
              };
            });
          if (mapped.length > 0) return mapped;
        }
      } catch (e) {
        console.warn(`RAWG popular page ${livePage} failed:`, e);
      }
    }

    // 2. Keyless fallback: Steam Store Search by rotating genres/themes
    const steamThemes = [
      'rpg',
      'action',
      'adventure',
      'indie',
      'strategy',
      'roguelike',
      'horror',
      'simulation',
      'puzzle',
      'shooter',
      'platformer',
      'survival',
    ];
    const theme = steamThemes[(livePage - 1) % steamThemes.length];
    try {
      const steamRes = await fetch(
        `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(theme)}&l=german&cc=DE`,
        { headers: { 'User-Agent': 'OmniList/1.0' }, signal: AbortSignal.timeout(4500) }
      );
      if (!steamRes.ok) return [];
      const data = await steamRes.json();
      const results: SearchResultItem[] = [];
      const seen = new Set<string>();
      for (const game of (data.items || []).slice(0, 14)) {
        if (!game?.name || !game?.id) continue;
        const external_id = `steam:${game.id}`;
        if (seen.has(external_id)) continue;
        seen.add(external_id);
        results.push({
          id: external_id,
          external_id,
          title: game.name,
          type: 'game',
          coverUrl: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${game.id}/library_600x900_2x.jpg`,
          genres: ['Videospiel', theme.charAt(0).toUpperCase() + theme.slice(1)],
          creator: 'PC / Konsole',
          franchise_id: `steam:franchise:${game.id}`,
          totalUnits: 30,
          unit: 'hours',
          metacritic: game.metascore ? parseInt(game.metascore, 10) : undefined,
        });
      }
      return results;
    } catch (e) {
      console.warn(`Steam popular theme "${theme}" failed:`, e);
      return [];
    }
  }

  async search(query: string): Promise<SearchResultItem[]> {
    const rawLower = query.trim().toLowerCase();
    if (!rawLower) {
      return POPULAR_GAMES_CATALOG;
    }

    const queryVariants = normalizeGameQuery(rawLower);

    // Multi-search target collection (handles compound searches like "Batman arkham city arkham asylum" or "batman arkham city und arkham asylum")
    const searchTargets: string[] = [];
    const parts = rawLower
      .split(/\s+(?:und|and|&|\+|\/)\s+|,\s*/i)
      .map((p) => p.trim())
      .filter((p) => p.length > 1);

    if (parts.length > 1) {
      for (const p of parts) {
        if (rawLower.includes('batman') && !p.includes('batman')) {
          searchTargets.push(`batman ${p}`);
        } else {
          searchTargets.push(p);
        }
      }
    } else if (rawLower.includes('arkham city') && rawLower.includes('arkham asylum')) {
      searchTargets.push('batman: arkham asylum', 'batman: arkham city');
    } else {
      searchTargets.push(queryVariants[1] || queryVariants[0]);
    }

    const catalogMatches: SearchResultItem[] = [];

    // 1. Check popular and curated console catalog with alias and substring intelligence
    for (const game of POPULAR_GAMES_CATALOG) {
      const isMatch = queryVariants.some((v) => {
        if (game.title.toLowerCase().includes(v)) return true;
        if (game.originalTitle?.toLowerCase().includes(v)) return true;
        if (game.creator?.toLowerCase().includes(v)) return true;
        if (game.publisher?.toLowerCase().includes(v)) return true;
        if (game.collection_name?.toLowerCase().includes(v)) return true;
        if (game.aliases && game.aliases.some((a) => a.toLowerCase().includes(v) || v.includes(a.toLowerCase()))) {
          return true;
        }

        // Check if all words of the variant match anywhere in title or aliases
        const words = v.split(/\s+/).filter((w) => w.length > 1);
        if (words.length > 0) {
          const haystack = (
            game.title +
            ' ' +
            (game.originalTitle || '') +
            ' ' +
            (game.aliases ? game.aliases.join(' ') : '')
          ).toLowerCase();
          if (words.every((w) => haystack.includes(w))) return true;
        }
        return false;
      });

      if (isMatch) {
        catalogMatches.push(game);
      }
    }

    const items: SearchResultItem[] = [...catalogMatches];
    const seenTitles = new Set<string>(items.map((i) => i.title.toLowerCase()));

    // Helper for Lutris search per target
    const fetchLutrisGames = async (target: string): Promise<SearchResultItem[]> => {
      try {
        const lutrisRes = await fetch(
          `https://lutris.net/api/games?search=${encodeURIComponent(target)}`,
          { headers: { 'User-Agent': 'OmniList/1.0' }, signal: AbortSignal.timeout(4000) }
        );
        if (!lutrisRes.ok) return [];
        const lutrisData = await lutrisRes.json();
        const qLower = target.toLowerCase().trim();
        const validGames = (lutrisData.results || [])
          .filter((g: any) => g.name && g.coverart)
          .sort((a: any, b: any) => {
            const aLower = a.name.toLowerCase();
            const bLower = b.name.toLowerCase();
            if (aLower === qLower && bLower !== qLower) return -1;
            if (bLower === qLower && aLower !== qLower) return 1;
            const aStarts = aLower.startsWith(qLower);
            const bStarts = bLower.startsWith(qLower);
            if (aStarts && !bStarts) return -1;
            if (!aStarts && bStarts) return 1;
            const aIsMod = aLower.includes('mod') || aLower.includes('edition');
            const bIsMod = bLower.includes('mod') || bLower.includes('edition');
            if (!aIsMod && bIsMod) return -1;
            if (aIsMod && !bIsMod) return 1;
            return 0;
          })
          .slice(0, 6);

        return validGames.map((game: any): SearchResultItem => {
          const external_id = `lutris:${game.slug || game.id}`;
          const platformsStr = game.platforms?.map((p: any) => p.name).join(', ');
          return {
            id: external_id,
            external_id,
            title: game.name,
            type: 'game',
            coverUrl: game.coverart,
            releaseDate: game.year ? `${game.year}-01-01` : undefined,
            summary: platformsStr
              ? `Plattformen: ${platformsStr}`
              : 'Videospiel in der offenen Spieledatenbank.',
            genres: ['Videospiel', platformsStr ? platformsStr.split(', ')[0] : 'Multiplattform'],
            creator: platformsStr || 'Videospiel',
            franchise_id: `lutris:franchise:${game.slug || game.id}`,
            totalUnits: 30,
            unit: 'hours',
            rating: 4.7,
          };
        });
      } catch (e) {
        console.warn('Lutris search failed for target:', target, e);
        return [];
      }
    };

    // Helper for Steam Store search per target
    const fetchSteamStoreGames = async (target: string): Promise<SearchResultItem[]> => {
      try {
        const steamRes = await fetch(
          `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(target)}&l=german&cc=DE`,
          { headers: { 'User-Agent': 'OmniList/1.0' }, signal: AbortSignal.timeout(4000) }
        );
        if (!steamRes.ok) return [];
        const data = await steamRes.json();
        const results: SearchResultItem[] = [];
        for (const game of (data.items || []).slice(0, 4)) {
          if (!game.name || !game.id) continue;
          const external_id = `steam:${game.id}`;
          const norm = game.name.toLowerCase();
          const coverUrl = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${game.id}/library_600x900_2x.jpg`;
          const knownMatch = POPULAR_GAMES_CATALOG.find((k) => k.title.toLowerCase() === norm);
          results.push({
            id: external_id,
            external_id,
            title: game.name,
            type: 'game',
            coverUrl,
            summary: knownMatch?.summary || undefined,
            genres: knownMatch?.genres || ['Videospiel', 'PC / Konsole'],
            creator: knownMatch?.creator || 'PC / Konsole',
            publisher: knownMatch?.publisher,
            franchise_id: `steam:franchise:${game.id}`,
            totalUnits: 40,
            unit: 'hours',
            rating: 4.6,
            metacritic: game.metascore ? parseInt(game.metascore, 10) : undefined,
          });
        }
        return results;
      } catch (e) {
        console.warn('Steam Store Search failed for target:', target, e);
        return [];
      }
    };

    // Helper for optional RAWG live API search
    const fetchRawgLiveGames = async (): Promise<SearchResultItem[]> => {
      if (!RAWG_API_KEY) return [];
      try {
        const res = await fetch(
          `${RAWG_BASE_URL}/games?search=${encodeURIComponent(queryVariants[0])}&key=${RAWG_API_KEY}&page_size=8`,
          { signal: AbortSignal.timeout(4000) }
        );
        if (!res.ok) return [];
        const data = await res.json();
        return (data.results || []).map((game: any): SearchResultItem => {
          const external_id = `rawg:${game.id}`;
          return {
            id: external_id,
            external_id,
            title: game.name,
            type: 'game',
            coverUrl: game.background_image || createNoCoverSvg(game.name, 'game'),
            releaseDate: game.released,
            summary: `Plattformen: ${game.platforms?.map((p: any) => p.platform.name).join(', ') || 'PC, Konsolen'}`,
            genres: game.genres?.map((g: any) => g.name) || ['Game'],
            creator: game.developers?.[0]?.name || 'Entwicklerstudio',
            franchise_id: `rawg:franchise:${game.slug}`,
            totalUnits: game.playtime || 40,
            unit: 'hours',
            rating: game.rating ? Math.round(game.rating * 10) / 10 : 4.5,
            metacritic: game.metacritic ? Math.round(game.metacritic) : undefined,
          };
        });
      } catch (e) {
        console.warn('RAWG live search failed:', e);
        return [];
      }
    };

    // Run Wikipedia, Lutris, Steam Store, and RAWG API searches in parallel
    const [wikiBatches, lutrisBatches, steamBatches, rawgResult] = await Promise.all([
      Promise.allSettled(searchTargets.map((target) => searchWikipediaGames(target))),
      Promise.allSettled(searchTargets.map((target) => fetchLutrisGames(target))),
      Promise.allSettled(searchTargets.map((target) => fetchSteamStoreGames(target))),
      fetchRawgLiveGames(),
    ]);

    const appendUnique = (list: SearchResultItem[]) => {
      for (const game of list) {
        const norm = game.title.toLowerCase();
        if (!seenTitles.has(norm)) {
          seenTitles.add(norm);
          items.push(game);
        }
      }
    };

    for (const res of wikiBatches) {
      if (res.status === 'fulfilled') appendUnique(res.value);
    }
    for (const res of lutrisBatches) {
      if (res.status === 'fulfilled') appendUnique(res.value);
    }
    for (const res of steamBatches) {
      if (res.status === 'fulfilled') appendUnique(res.value);
    }
    appendUnique(rawgResult);

    if (items.length > 0) {
      return items;
    }

    // Dynamic fallback with dark no-cover placeholder
    const capitalized = query.trim().replace(/\b\w/g, (c) => c.toUpperCase());
    return [
      {
        id: `custom:game:${Date.now()}`,
        external_id: `custom:game:${Date.now()}`,
        title: capitalized,
        type: 'game',
        coverUrl: createNoCoverSvg(capitalized, 'game'),
        releaseDate: new Date().toISOString().split('T')[0],
        summary: undefined,
        genres: ['Action', 'Videospiel'],
        creator: 'Game Studio',
        totalUnits: 40,
        unit: 'hours',
        rating: 4.5,
      },
    ];
  }

  async checkSequels(item: MediaItem): Promise<SequelNotification | null> {
    const titleLower = item.title.toLowerCase();

    // 1. Uncharted 1 -> Uncharted 2
    if (
      (item.external_id === 'playstation:uncharted-1' || titleLower.includes('drakes schicksal') || (titleLower.includes('uncharted') && (titleLower.includes('fortune') || titleLower.includes(' 1')))) &&
      !titleLower.includes('among thieves') &&
      !titleLower.includes('uncharted 2')
    ) {
      return {
        id: `seq-uncharted-2-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'game',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'Uncharted 2: Among Thieves',
        sequelType: 'game',
        sequelCoverUrl: 'https://lutris.net/media/igdb/cover_big/co1tnb.jpg',
        releaseDate: '2009-10-13',
        status: 'released',
        badgeText: 'Jetzt verfügbar',
        external_id: 'playstation:uncharted-2',
        franchise_id: 'playstation:franchise:uncharted',
        description: 'Das gefeierte Sequel: Nathan Drake folgt Marco Polos Spuren nach Shambhala.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 11, unit: 'hours' },
      };
    }

    // 2. Uncharted 2 -> Uncharted 3
    if (
      (item.external_id === 'playstation:uncharted-2' || (titleLower.includes('uncharted') && (titleLower.includes('among thieves') || titleLower.includes(' 2')))) &&
      !titleLower.includes('deception') &&
      !titleLower.includes('uncharted 3')
    ) {
      return {
        id: `seq-uncharted-3-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'game',
        parentCoverUrl: item.coverUrl,
        sequelTitle: "Uncharted 3: Drake's Deception",
        sequelType: 'game',
        sequelCoverUrl: 'https://lutris.net/media/igdb/cover_big/co1tp8.jpg',
        releaseDate: '2011-11-01',
        status: 'released',
        badgeText: 'Jetzt verfügbar',
        external_id: 'playstation:uncharted-3',
        franchise_id: 'playstation:franchise:uncharted',
        description: 'Nathan Drake und Sully durchqueren die Wüste auf der Suche nach dem Atlantis des Sandes.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 11, unit: 'hours' },
      };
    }

    // 3. Astro's Playroom -> Astro Bot (2024)
    if (
      (item.external_id === 'playstation:astros-playroom' || titleLower.includes('playroom')) &&
      !titleLower.includes('2024') &&
      item.title !== 'Astro Bot'
    ) {
      return {
        id: `seq-astro-bot-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'game',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'Astro Bot (PS5)',
        sequelType: 'game',
        sequelCoverUrl: 'https://lutris.net/media/igdb/cover_big/co8aad.jpg',
        releaseDate: '2024-09-06',
        status: 'released',
        badgeText: 'Jetzt verfügbar',
        external_id: 'playstation:astro-bot-2024',
        franchise_id: 'playstation:franchise:astrobot',
        description: 'Das große 3D-Plattformer-Meisterwerk von Team ASOBI mit über 300 VIP-Bots.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 15, unit: 'hours' },
      };
    }

    // 4. Spider-Man -> Spider-Man 2
    if (
      (item.external_id === 'playstation:spiderman-ps4' || item.external_id === 'playstation:spiderman-remastered' || (titleLower.includes('spider-man') && !titleLower.includes(' 2') && !titleLower.includes('miles'))) &&
      !titleLower.includes('spider-man 2') &&
      !titleLower.includes('spiderman 2')
    ) {
      return {
        id: `seq-spiderman-2-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'game',
        parentCoverUrl: item.coverUrl,
        sequelTitle: "Marvel's Spider-Man 2",
        sequelType: 'game',
        sequelCoverUrl: 'https://lutris.net/media/igdb/cover_big/co3swf.jpg',
        releaseDate: '2023-10-20',
        status: 'released',
        badgeText: 'Jetzt verfügbar',
        external_id: 'playstation:spiderman-2',
        franchise_id: 'playstation:franchise:spiderman',
        description: 'Peter Parker und Miles Morales kämpfen gemeinsam gegen Venom und Kraven den Jäger.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 20, unit: 'hours' },
      };
    }

    // 5. The Last of Us -> The Last of Us Part II
    if (
      (item.external_id === 'playstation:tlou-original' || item.external_id === 'playstation:tlou-remastered' || item.external_id === 'playstation:tlou-part-1' || (titleLower.includes('last of us') && !titleLower.includes('part ii') && !titleLower.includes('part 2') && !titleLower.includes('part 1'))) &&
      !titleLower.includes('part 2') &&
      !titleLower.includes('part ii')
    ) {
      return {
        id: `seq-tlou-2-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'game',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'The Last of Us Part II',
        sequelType: 'game',
        sequelCoverUrl: 'https://lutris.net/media/igdb/cover_big/co1r0o.jpg',
        releaseDate: '2020-06-19',
        status: 'released',
        badgeText: 'Jetzt verfügbar',
        external_id: 'playstation:tlou-part-2',
        franchise_id: 'playstation:franchise:tlou',
        description: 'Fünf Jahre später: Ellie begibt sich auf einen unerbittlichen Vergeltungszug durch Seattle.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 25, unit: 'hours' },
      };
    }

    // 6. Elden Ring -> Shadow of the Erdtree
    if (
      (item.external_id === 'rawg:eldenring' || titleLower.includes('elden ring')) &&
      !titleLower.includes('shadow of the erdtree')
    ) {
      return {
        id: `seq-er-erdtree-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'game',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'Elden Ring: Shadow of the Erdtree (Erweiterung)',
        sequelType: 'game',
        sequelCoverUrl:
          'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2778580/library_600x900_2x.jpg',
        releaseDate: '2024-06-21',
        status: 'released',
        badgeText: 'Jetzt verfügbar',
        external_id: 'rawg:er-erdtree',
        franchise_id: 'rawg:franchise:eldenring',
        description: 'Im Schattenland folgen Spieler den Spuren von Miquella in das finsterste Geheimnis des Erdbaums.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 45, unit: 'hours' },
      };
    }

    // 7a. God of War (2018) -> God of War Ragnarök
    const isGow2018 =
      item.external_id === 'playstation:gow-2018' ||
      titleLower === 'god of war' ||
      titleLower === 'god of war (2018)' ||
      titleLower === 'god of war pc' ||
      (titleLower.includes('god of war') &&
        !titleLower.includes('iii') &&
        !titleLower.includes(' 3') &&
        !titleLower.includes('ii') &&
        !titleLower.includes(' 2') &&
        !titleLower.includes(' 1') &&
        !titleLower.includes('ascension') &&
        !titleLower.includes('chains') &&
        !titleLower.includes('ghost') &&
        !titleLower.includes('ragnar'));

    if (
      isGow2018 &&
      !titleLower.includes('ragnarok') &&
      !titleLower.includes('ragnarök')
    ) {
      return {
        id: `seq-gow-ragnarok-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'game',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'God of War Ragnarök',
        sequelType: 'game',
        sequelCoverUrl: 'https://lutris.net/media/igdb/cover_big/co3swk.jpg',
        releaseDate: '2022-11-09',
        status: 'released',
        badgeText: 'Jetzt verfügbar',
        external_id: 'playstation:gow-ragnarok',
        franchise_id: 'playstation:franchise:gow',
        description: 'Kratos und Atreus reisen durch die Neun Welten vor Beginn von Ragnarök.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 40, unit: 'hours' },
      };
    }

    // 7b. God of War III -> God of War (2018)
    if (
      titleLower.includes('god of war') &&
      (titleLower.includes('iii') || titleLower.includes(' 3')) &&
      !titleLower.includes('ragnar')
    ) {
      return {
        id: `seq-gow-2018-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'game',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'God of War',
        sequelType: 'game',
        sequelCoverUrl: 'https://lutris.net/media/igdb/cover_big/co1tmu.jpg',
        releaseDate: '2018-04-20',
        status: 'released',
        badgeText: 'Jetzt verfügbar',
        external_id: 'playstation:gow-2018',
        franchise_id: 'playstation:franchise:gow',
        description: 'Kratos hat den Göttern des Olymps den Rücken gekehrt und lebt im Reich der nordischen Götter und Monster.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 30, unit: 'hours' },
      };
    }

    // 8. The Witcher 3 -> The Witcher 4: Polaris
    if (
      (item.external_id === 'rawg:witcher3' || titleLower.includes('witcher 3')) &&
      !titleLower.includes('witcher 4') &&
      !titleLower.includes('polaris')
    ) {
      return {
        id: `seq-witcher4-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'game',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'The Witcher 4: Polaris',
        sequelType: 'game',
        sequelCoverUrl:
          'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/292030/library_600x900_2x.jpg',
        releaseDate: '2026-11-15',
        status: 'announced',
        badgeText: 'Neu angekündigt',
        external_id: 'rawg:witcher-4',
        franchise_id: 'rawg:franchise:witcher',
        description: 'Der Beginn einer neuen Hexer-Trilogie auf Basis der Unreal Engine 5 von CD Projekt RED.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 80, unit: 'hours' },
      };
    }

    // 9. Hollow Knight -> Silksong
    if (
      (item.external_id === 'rawg:hollowknight' || titleLower.includes('hollow knight')) &&
      !titleLower.includes('silksong')
    ) {
      return {
        id: `seq-silksong-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'game',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'Hollow Knight: Silksong',
        sequelType: 'game',
        sequelCoverUrl:
          'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/367520/library_600x900_2x.jpg',
        releaseDate: '2025-06-01',
        status: 'announced',
        badgeText: 'Neu angekündigt',
        external_id: 'rawg:silksong',
        franchise_id: 'rawg:franchise:hollowknight',
        description: 'Schlüpfe in die Rolle von Hornet, Prinzessin und Beschützerin von Hallownest.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 35, unit: 'hours' },
      };
    }

    // 10. GTA V -> GTA VI
    if (
      (item.external_id === 'rawg:gta5' || titleLower.includes('gta 5') || titleLower.includes('grand theft auto v')) &&
      !titleLower.includes('vi') &&
      !titleLower.includes('gta 6')
    ) {
      return {
        id: `seq-gta6-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'game',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'Grand Theft Auto VI',
        sequelType: 'game',
        sequelCoverUrl:
          'https://lutris.net/media/igdb/cover_big/co7g61.jpg',
        releaseDate: '2025-10-01',
        status: 'announced',
        badgeText: 'Startet im Herbst 2025',
        external_id: 'rawg:gta6',
        franchise_id: 'rawg:franchise:gta',
        description: 'Willkommen im sonnigen Vice City! Die lang erwartete Fortsetzung von Rockstar Games.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 70, unit: 'hours' },
      };
    }

    // 11. Batman: Arkham Asylum -> Batman: Arkham City
    if (
      (item.external_id === 'warner:batman-arkham-asylum' || (titleLower.includes('arkham') && titleLower.includes('asylum'))) &&
      !titleLower.includes('city') &&
      !titleLower.includes('knight')
    ) {
      return {
        id: `seq-arkham-city-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'game',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'Batman: Arkham City',
        sequelType: 'game',
        sequelCoverUrl: 'https://lutris.net/media/igdb/cover_big/co1voh.jpg',
        releaseDate: '2011-10-18',
        status: 'released',
        badgeText: 'Jetzt verfügbar',
        external_id: 'warner:batman-arkham-city',
        franchise_id: 'warner:franchise:batman-arkham',
        description: 'Das gefeierte Meisterwerk: Batman wird in den offenen Gefängnis-Superdistrikt Arkham City eingeschleust.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 15, unit: 'hours' },
      };
    }

    // 12. Batman: Arkham City -> Batman: Arkham Knight
    if (
      (item.external_id === 'warner:batman-arkham-city' || (titleLower.includes('arkham') && titleLower.includes('city'))) &&
      !titleLower.includes('knight') &&
      !titleLower.includes('origins')
    ) {
      return {
        id: `seq-arkham-knight-${item.id}`,
        parentMediaId: item.id,
        parentMediaTitle: item.title,
        parentMediaType: 'game',
        parentCoverUrl: item.coverUrl,
        sequelTitle: 'Batman: Arkham Knight',
        sequelType: 'game',
        sequelCoverUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/208650/library_600x900_2x.jpg',
        releaseDate: '2015-06-23',
        status: 'released',
        badgeText: 'Jetzt verfügbar',
        external_id: 'warner:batman-arkham-knight',
        franchise_id: 'warner:franchise:batman-arkham',
        description: 'Das finale Kapitel der Rocksteady-Trilogie: Scarecrow und der Arkham Knight greifen ganz Gotham City an.',
        detectedAt: new Date().toISOString(),
        progressSuggestion: { current: 0, total: 20, unit: 'hours' },
      };
    }

    // 13. Live RAWG game-series check when RAWG_API_KEY is configured
    if (RAWG_API_KEY && item.external_id.startsWith('rawg:') && !isNaN(Number(item.external_id.replace('rawg:', '')))) {
      try {
        const rawgId = item.external_id.replace('rawg:', '');
        const res = await fetch(
          `${RAWG_BASE_URL}/games/${rawgId}/game-series?key=${RAWG_API_KEY}&page_size=8`,
          { signal: AbortSignal.timeout(3500) }
        );
        if (res.ok) {
          const data = await res.json();
          const currentRelease = item.releaseDate || '';
          const newer = (data.results || [])
            .filter((g: any) => g.released && (!currentRelease || g.released > currentRelease))
            .sort((a: any, b: any) => a.released.localeCompare(b.released))[0];

          if (newer) {
            const isReleased = new Date(newer.released).getTime() <= Date.now();
            return {
              id: `seq-live-rawg-${newer.id}`,
              parentMediaId: item.id,
              parentMediaTitle: item.title,
              parentMediaType: 'game',
              parentCoverUrl: item.coverUrl,
              sequelTitle: newer.name,
              sequelType: 'game',
              sequelCoverUrl: newer.background_image || item.coverUrl,
              releaseDate: newer.released,
              status: isReleased ? 'released' : 'announced',
              badgeText: isReleased ? 'Jetzt verfügbar' : `Startet am: ${newer.released}`,
              external_id: `rawg:${newer.id}`,
              franchise_id: item.franchise_id,
              genres: newer.genres?.map((g: any) => g.name) || item.genres,
              metacritic: newer.metacritic ? Math.round(newer.metacritic) : undefined,
              description: `Nachfolger / Serienteil zu ${item.title} via RAWG.`,
              detectedAt: new Date().toISOString(),
              progressSuggestion: { current: 0, total: newer.playtime || 30, unit: 'hours' },
            };
          }
        }
      } catch (e) {
        console.warn('RAWG live sequel check failed:', e);
      }
    }

    return null;
  }
}
