import { MediaItem, SequelNotification } from '@/types/media';
import { isGameDeleted, saveStoredMedia, saveStoredSequels } from './storage';
import { getMediaMetacriticScore } from './metacritic';
import { getKnownGamePresets } from './game-presets';
import { isSequelInLibrary, isSequelDismissed } from './sequels';

export const STORAGE_STEAM_INPUT_KEY = 'omnilist_steam_input_v1';
export const STORAGE_STEAM_ONLY_PLAYED_KEY = 'omnilist_steam_only_played_v1';
export const STORAGE_PSN_NPSSO_KEY = 'omnilist_psn_npsso_v1';
export const STORAGE_GOG_USER_KEY = 'omnilist_gog_username_v1';
export const STORAGE_GOG_TOKEN_KEY = 'omnilist_gog_token_v1';

export function hasConnectedGamingAccounts(): boolean {
  if (typeof window === 'undefined') return false;
  const steam = localStorage.getItem(STORAGE_STEAM_INPUT_KEY)?.trim();
  const psn = localStorage.getItem(STORAGE_PSN_NPSSO_KEY)?.trim();
  const gogUser = localStorage.getItem(STORAGE_GOG_USER_KEY)?.trim();
  const gogToken = localStorage.getItem(STORAGE_GOG_TOKEN_KEY)?.trim();
  return Boolean(steam || psn || (gogUser && gogToken));
}

export interface QuickGamingSyncResult {
  success: boolean;
  noAccountsConfigured?: boolean;
  updatedMedia: MediaItem[];
  validSequels: SequelNotification[];
  updatedCount: number;
  newGamesCount: number;
  syncedServices: string[];
  message: string;
  errors?: string[];
}

export interface GameMergeResult {
  updatedMedia: MediaItem[];
  updatedCount: number;
  newItems: MediaItem[];
  skippedDeletedCount: number;
}

export interface SteamAchievementSummary {
  current: number;
  total: number;
  completionist100: boolean;
}

const normalizeTitle = (str: string) => (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');

function isUnconnectedGame(item: MediaItem, excludedPrefixes: string[]): boolean {
  if (item.connectedService || item.gameConnection?.service) return false;
  return !excludedPrefixes.some((prefix) => item.external_id?.startsWith(prefix));
}

interface ReconcileConfig<T> {
  currentMedia: MediaItem[];
  fetchedGames: T[];
  service: 'steam' | 'psn' | 'gog';
  excludedPrefixes: string[];
  getExternalId: (g: T) => string;
  getServiceId: (g: T) => string;
  getTitle: (g: T) => string;
  shouldIncludeNew?: (g: T) => boolean;
  skipDeleted?: boolean;
  applyUpdate: (item: MediaItem, g: T) => { item: MediaItem; changed: boolean };
  createNew: (g: T) => MediaItem;
}

function reconcilePlatformGames<T>(config: ReconcileConfig<T>): {
  updatedMedia: MediaItem[];
  matchedServiceKeys: Set<string>;
  updatedCount: number;
  newItems: MediaItem[];
  skippedDeletedCount: number;
} {
  const {
    currentMedia,
    fetchedGames,
    service,
    excludedPrefixes,
    getExternalId,
    getServiceId,
    getTitle,
    shouldIncludeNew,
    skipDeleted = true,
    applyUpdate,
    createNew,
  } = config;

  const prefix = `${service}:`;
  const matchedServiceKeys = new Set<string>();
  let updatedCount = 0;

  const matchesById = new Map<string, T>();
  for (const item of currentMedia) {
    if (item.type !== 'game') continue;
    const isThisService = item.connectedService === service || item.external_id?.startsWith(prefix);
    const isUnconnected = isUnconnectedGame(item, excludedPrefixes);
    if (!isThisService && !isUnconnected) continue;

    const itemNorm = normalizeTitle(item.title);
    const match = fetchedGames.find((g) => {
      const extId = getExternalId(g);
      const svcId = getServiceId(g);
      if (item.external_id === extId) return true;
      if (isThisService && item.gameConnection?.serviceId === svcId) return true;
      return normalizeTitle(getTitle(g)) === itemNorm;
    });

    if (match) {
      matchedServiceKeys.add(getServiceId(match));
      matchesById.set(item.id, match);
    }
  }

  const updatedMedia = currentMedia.map((item) => {
    const match = matchesById.get(item.id);
    if (!match) return item;
    const { item: nextItem, changed } = applyUpdate(item, match);
    if (changed) updatedCount++;
    return nextItem;
  });

  const existingServiceTitles = new Set(
    updatedMedia
      .filter((m) => m.type === 'game' && (m.connectedService === service || m.external_id?.startsWith(prefix)))
      .map((m) => normalizeTitle(m.title))
  );

  let skippedDeletedCount = 0;
  const newItems: MediaItem[] = [];

  for (const g of fetchedGames) {
    if (matchedServiceKeys.has(getServiceId(g))) continue;
    if (shouldIncludeNew && !shouldIncludeNew(g)) continue;
    const normTitle = normalizeTitle(getTitle(g));
    if (existingServiceTitles.has(normTitle)) continue;

    if (skipDeleted && isGameDeleted(getExternalId(g), getTitle(g))) {
      skippedDeletedCount++;
      continue;
    }

    existingServiceTitles.add(normTitle);
    newItems.push(createNew(g));
  }

  return {
    updatedMedia: [...newItems, ...updatedMedia],
    matchedServiceKeys,
    updatedCount,
    newItems,
    skippedDeletedCount,
  };
}

function buildPresetMeta(
  title: string,
  service: 'steam' | 'psn' | 'gog',
  externalId: string,
  serviceId: string
) {
  const preset = getKnownGamePresets(title);
  const score =
    getMediaMetacriticScore({
      title,
      type: 'game',
      external_id: externalId,
      gameConnection: { service, serviceId },
    } as MediaItem) || undefined;
  return { preset, score };
}

export async function fetchSteamAchievementsMap(
  steamInput: string,
  appIds: number[]
): Promise<Record<number, SteamAchievementSummary>> {
  if (appIds.length === 0) return {};
  try {
    const achRes = await fetch('/api/sync/steam', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'get-achievements',
        steamInput,
        appIds,
      }),
    });
    if (!achRes.ok) return {};
    const achData = await achRes.json();
    return achData.achievements || {};
  } catch (achErr) {
    console.warn('Steam achievements fetch warning:', achErr);
    return {};
  }
}

export function mergeSteamGamesIntoMedia(
  currentMedia: MediaItem[],
  fetchedGames: any[],
  achMap: Record<number, SteamAchievementSummary> = {},
  opts: { onlyPlayed?: boolean; skipDeleted?: boolean } = {}
): GameMergeResult {
  const { onlyPlayed = false, skipDeleted = true } = opts;
  const now = new Date().toISOString();

  const res = reconcilePlatformGames({
    currentMedia,
    fetchedGames,
    service: 'steam',
    excludedPrefixes: ['psn:', 'gog:'],
    getExternalId: (sg) => `steam:${sg.appid}`,
    getServiceId: (sg) => String(sg.appid),
    getTitle: (sg) => sg.name,
    shouldIncludeNew: (sg) => !onlyPlayed || sg.playtimeHours > 0,
    skipDeleted,
    applyUpdate: (item, sg) => {
      const ach = achMap[sg.appid];
      const currentPlaytime = item.gameTracker?.playtimeHours ?? item.progress.current;
      const currentAchCount = item.gameTracker?.achievements?.current ?? 0;
      const newPlaytime = sg.playtimeHours;
      const newAchCount = ach ? ach.current : currentAchCount;
      const resolvedMeta = item.metacritic || getMediaMetacriticScore(item) || undefined;
      const changed =
        newPlaytime !== currentPlaytime ||
        (Boolean(ach) && newAchCount !== currentAchCount) ||
        resolvedMeta !== item.metacritic;

      return {
        changed,
        item: {
          ...item,
          external_id: item.external_id?.startsWith('steam:') ? item.external_id : `steam:${sg.appid}`,
          connectedService: 'steam',
          gameConnection: {
            service: 'steam',
            serviceId: String(sg.appid),
            serviceName: 'Steam',
            lastPlayed: sg.lastPlayed || item.gameConnection?.lastPlayed,
          },
          progress: {
            ...item.progress,
            current: sg.playtimeHours,
            unit: 'hours',
          },
          gameTracker: {
            ...(item.gameTracker || {}),
            playtimeHours: sg.playtimeHours,
            achievements: ach ? { current: ach.current, total: ach.total } : item.gameTracker?.achievements,
            completionist100: ach ? ach.completionist100 : item.gameTracker?.completionist100,
            allAchievementsCompleted: ach
              ? ach.completionist100 || (ach.total > 0 && ach.current >= ach.total)
              : item.gameTracker?.allAchievementsCompleted,
          },
          metacritic: resolvedMeta,
          updatedAt: now,
        },
      };
    },
    createNew: (sg) => {
      const externalId = `steam:${sg.appid}`;
      const ach = achMap[sg.appid];
      const { preset, score } = buildPresetMeta(sg.name, 'steam', externalId, String(sg.appid));
      return {
        id: `media-steam-${sg.appid}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: sg.name,
        type: 'game',
        status: ach?.completionist100 ? 'completed' : sg.playtimeHours > 0 ? 'in_progress' : 'planned',
        isOwned: true,
        coverUrl: sg.coverUrl,
        bannerUrl: sg.headerUrl,
        external_id: externalId,
        connectedService: 'steam',
        gameConnection: {
          service: 'steam',
          serviceId: String(sg.appid),
          serviceName: 'Steam',
          lastPlayed: sg.lastPlayed,
        },
        summary: preset.summary || undefined,
        genres: preset.genres || ['Videospiel', 'PC'],
        creator: preset.creator || 'PC / Konsole',
        publisher: 'Steam',
        progress: { current: sg.playtimeHours, unit: 'hours' },
        gameTracker: {
          playtimeHours: sg.playtimeHours,
          storyCompleted: ach?.completionist100 || false,
          completionist100: ach?.completionist100 || false,
          allAchievementsCompleted: ach
            ? ach.completionist100 || (ach.total > 0 && ach.current >= ach.total)
            : false,
          achievements: ach && ach.total > 0 ? { current: ach.current, total: ach.total } : undefined,
        },
        metacritic: score,
        createdAt: now,
        updatedAt: now,
      };
    },
  });

  return {
    updatedMedia: res.updatedMedia,
    updatedCount: res.updatedCount,
    newItems: res.newItems,
    skippedDeletedCount: res.skippedDeletedCount,
  };
}

export function mergePsnGamesIntoMedia(
  currentMedia: MediaItem[],
  fetchedGames: any[],
  opts: { onlyPlayed?: boolean; skipDeleted?: boolean } = {}
): GameMergeResult {
  const { onlyPlayed = false, skipDeleted = true } = opts;
  const now = new Date().toISOString();

  const res = reconcilePlatformGames({
    currentMedia,
    fetchedGames,
    service: 'psn',
    excludedPrefixes: ['steam:', 'gog:'],
    getExternalId: (pg) => pg.id,
    getServiceId: (pg) => pg.id,
    getTitle: (pg) => pg.name,
    shouldIncludeNew: (pg) => !onlyPlayed || pg.playtimeHours > 0,
    skipDeleted,
    applyUpdate: (item, pg) => {
      const t = pg.trophies || {};
      const currentPlaytime = item.gameTracker?.playtimeHours ?? item.progress.current;
      const currentTrophies = item.gameTracker?.achievements?.current ?? 0;
      const newPlaytime = pg.playtimeHours;
      const newTrophies = t.current ?? 0;
      const resolvedMeta = item.metacritic || getMediaMetacriticScore(item) || undefined;
      const changed =
        (newPlaytime > 0 && newPlaytime !== currentPlaytime) ||
        newTrophies !== currentTrophies ||
        resolvedMeta !== item.metacritic;

      return {
        changed,
        item: {
          ...item,
          external_id: item.external_id?.startsWith('psn:') ? item.external_id : pg.id,
          connectedService: 'psn',
          gameConnection: {
            service: 'psn',
            serviceId: pg.id,
            serviceName: 'PlayStation Network',
            platform: pg.platform || item.gameConnection?.platform || 'PS5',
            lastPlayed: pg.lastPlayed || item.gameConnection?.lastPlayed,
          },
          progress: {
            ...item.progress,
            current: pg.playtimeHours > 0 ? pg.playtimeHours : item.progress.current,
            unit: 'hours',
          },
          gameTracker: {
            ...(item.gameTracker || {}),
            playtimeHours: pg.playtimeHours > 0 ? pg.playtimeHours : item.gameTracker?.playtimeHours,
            achievements: t.total > 0 ? { current: t.current, total: t.total } : item.gameTracker?.achievements,
            completionist100: t.completionist100,
            allAchievementsCompleted: t.completionist100 || (t.total > 0 && t.current >= t.total),
          },
          metacritic: resolvedMeta,
          updatedAt: now,
        },
      };
    },
    createNew: (pg) => {
      const { preset, score } = buildPresetMeta(pg.name, 'psn', pg.id, pg.id);
      return {
        id: `media-psn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: pg.name,
        type: 'game',
        status: pg.trophies?.completionist100 ? 'completed' : pg.playtimeHours > 0 ? 'in_progress' : 'planned',
        isOwned: true,
        coverUrl: pg.coverUrl || '',
        external_id: pg.id,
        connectedService: 'psn',
        gameConnection: {
          service: 'psn',
          serviceId: pg.id,
          serviceName: 'PlayStation Network',
          platform: pg.platform || 'PS5',
          lastPlayed: pg.lastPlayed,
        },
        summary: preset.summary || undefined,
        genres: preset.genres || ['Videospiel', pg.platform || 'PlayStation'],
        creator: preset.creator || 'PlayStation Studios',
        publisher: `PlayStation (${pg.platform || 'PS5'})`,
        progress: { current: pg.playtimeHours, unit: 'hours' },
        gameTracker: {
          playtimeHours: pg.playtimeHours,
          storyCompleted: pg.trophies?.completionist100,
          completionist100: pg.trophies?.completionist100,
          allAchievementsCompleted:
            pg.trophies?.completionist100 || (pg.trophies?.total > 0 && pg.trophies?.current >= pg.trophies?.total),
          achievements:
            pg.trophies?.total > 0 ? { current: pg.trophies.current, total: pg.trophies.total } : undefined,
        },
        metacritic: score,
        createdAt: now,
        updatedAt: now,
      };
    },
  });

  return {
    updatedMedia: res.updatedMedia,
    updatedCount: res.updatedCount,
    newItems: res.newItems,
    skippedDeletedCount: res.skippedDeletedCount,
  };
}

export function mergeGogGamesIntoMedia(
  currentMedia: MediaItem[],
  fetchedGames: any[],
  opts: { username?: string; onlyPlayed?: boolean; skipDeleted?: boolean } = {}
): GameMergeResult {
  const { username, onlyPlayed = false, skipDeleted = true } = opts;
  const now = new Date().toISOString();

  const res = reconcilePlatformGames({
    currentMedia,
    fetchedGames,
    service: 'gog',
    excludedPrefixes: ['steam:', 'psn:'],
    getExternalId: (gg) => gg.id,
    getServiceId: (gg) => String(gg.id),
    getTitle: (gg) => gg.title,
    shouldIncludeNew: (gg) => !onlyPlayed || gg.playtimeHours > 0,
    skipDeleted,
    applyUpdate: (item, gg) => {
      const ach = gg.achievements;
      const currentPlaytime = item.gameTracker?.playtimeHours ?? item.progress.current;
      const currentAchCount = item.gameTracker?.achievements?.current ?? 0;
      const newPlaytime = gg.playtimeHours;
      const newAchCount = ach ? ach.current : currentAchCount;
      const resolvedMeta = item.metacritic || getMediaMetacriticScore(item) || undefined;
      const changed =
        (newPlaytime > 0 && newPlaytime !== currentPlaytime) ||
        (Boolean(ach) && newAchCount !== currentAchCount) ||
        resolvedMeta !== item.metacritic;

      return {
        changed,
        item: {
          ...item,
          external_id: item.external_id?.startsWith('gog:') ? item.external_id : gg.id,
          connectedService: 'gog',
          gameConnection: {
            service: 'gog',
            serviceId: String(gg.gameId),
            serviceName: 'GOG Galaxy',
            accountUsername: username,
            playtimeMinutes: gg.playtimeMinutes,
            lastPlayed: gg.lastPlayed || item.gameConnection?.lastPlayed,
          },
          progress: {
            ...item.progress,
            current: gg.playtimeHours > 0 ? gg.playtimeHours : item.progress.current,
            unit: 'hours',
          },
          gameTracker: {
            ...(item.gameTracker || {}),
            playtimeHours: gg.playtimeHours > 0 ? gg.playtimeHours : item.gameTracker?.playtimeHours,
            achievements: ach ? { current: ach.current, total: ach.total } : item.gameTracker?.achievements,
            completionist100: ach ? ach.completionist100 : item.gameTracker?.completionist100,
            allAchievementsCompleted: ach
              ? ach.completionist100 || (ach.total > 0 && ach.current >= ach.total)
              : item.gameTracker?.allAchievementsCompleted,
          },
          metacritic: resolvedMeta,
          updatedAt: now,
        },
      };
    },
    createNew: (gg) => {
      const { preset, score } = buildPresetMeta(gg.title, 'gog', gg.id, String(gg.gameId));
      return {
        id: `media-gog-${gg.gameId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: gg.title,
        type: 'game',
        status: gg.achievements?.completionist100 ? 'completed' : gg.playtimeHours > 0 ? 'in_progress' : 'planned',
        isOwned: true,
        coverUrl: gg.coverUrl || '',
        external_id: gg.id,
        connectedService: 'gog',
        gameConnection: {
          service: 'gog',
          serviceId: String(gg.gameId),
          serviceName: 'GOG Galaxy',
          accountUsername: username,
          playtimeMinutes: gg.playtimeMinutes,
          lastPlayed: gg.lastPlayed,
        },
        summary: preset.summary || undefined,
        genres: preset.genres || ['Videospiel', 'PC'],
        creator: preset.creator || 'PC / DRM-frei',
        publisher: 'GOG.com',
        progress: { current: gg.playtimeHours, unit: 'hours' },
        gameTracker: {
          playtimeHours: gg.playtimeHours,
          storyCompleted: gg.achievements?.completionist100,
          completionist100: gg.achievements?.completionist100,
          allAchievementsCompleted:
            gg.achievements?.completionist100 ||
            (gg.achievements?.total > 0 && gg.achievements?.current >= gg.achievements?.total),
          achievements:
            gg.achievements?.total > 0 ? { current: gg.achievements.current, total: gg.achievements.total } : undefined,
        },
        metacritic: score,
        createdAt: now,
        updatedAt: now,
      };
    },
  });

  return {
    updatedMedia: res.updatedMedia,
    updatedCount: res.updatedCount,
    newItems: res.newItems,
    skippedDeletedCount: res.skippedDeletedCount,
  };
}

export async function syncSteamAccount(
  currentMedia: MediaItem[],
  steamInput: string,
  opts: { onlyPlayed?: boolean; skipDeleted?: boolean } = {}
): Promise<GameMergeResult & { totalFetched: number }> {
  const res = await fetch('/api/sync/steam', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'get-games', steamInput }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Steam Synchronisierung fehlgeschlagen');
  }

  const fetchedGames: any[] = data.games || [];
  const candidateAppIds = fetchedGames
    .filter((sg) => !opts.onlyPlayed || sg.playtimeHours > 0)
    .slice(0, 60)
    .map((sg) => sg.appid)
    .filter((id) => typeof id === 'number');

  const achMap = await fetchSteamAchievementsMap(steamInput, candidateAppIds);
  const mergeRes = mergeSteamGamesIntoMedia(currentMedia, fetchedGames, achMap, opts);
  return { ...mergeRes, totalFetched: fetchedGames.length };
}

export async function syncPsnAccount(
  currentMedia: MediaItem[],
  npsso: string,
  opts: { onlyPlayed?: boolean; skipDeleted?: boolean } = {}
): Promise<GameMergeResult & { totalFetched: number }> {
  const res = await fetch('/api/sync/psn', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'get-games', npsso }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'PSN Synchronisierung fehlgeschlagen');
  }
  const fetchedGames: any[] = data.games || [];
  const mergeRes = mergePsnGamesIntoMedia(currentMedia, fetchedGames, opts);
  return { ...mergeRes, totalFetched: fetchedGames.length };
}

export async function syncGogAccount(
  currentMedia: MediaItem[],
  username: string,
  token: string,
  opts: { onlyPlayed?: boolean; skipDeleted?: boolean } = {}
): Promise<GameMergeResult & { totalFetched: number }> {
  const res = await fetch('/api/sync/gog', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'get-games', token, username }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'GOG Synchronisierung fehlgeschlagen');
  }
  const fetchedGames: any[] = data.games || [];
  const mergeRes = mergeGogGamesIntoMedia(currentMedia, fetchedGames, { ...opts, username });
  return { ...mergeRes, totalFetched: fetchedGames.length };
}

export async function runQuickGamingSync(
  currentMedia: MediaItem[],
  unownedSequels: SequelNotification[]
): Promise<QuickGamingSyncResult> {
  if (typeof window === 'undefined') {
    return {
      success: false,
      updatedMedia: currentMedia,
      validSequels: unownedSequels,
      updatedCount: 0,
      newGamesCount: 0,
      syncedServices: [],
      message: 'Server-Umgebung, kein Browser-Storage vorhanden.',
    };
  }

  const steamInput = localStorage.getItem(STORAGE_STEAM_INPUT_KEY)?.trim();
  const steamOnlyPlayed = localStorage.getItem(STORAGE_STEAM_ONLY_PLAYED_KEY) === 'true';
  const psnNpsso = localStorage.getItem(STORAGE_PSN_NPSSO_KEY)?.trim();
  const gogUsername = localStorage.getItem(STORAGE_GOG_USER_KEY)?.trim();
  const gogToken = localStorage.getItem(STORAGE_GOG_TOKEN_KEY)?.trim();

  if (!steamInput && !psnNpsso && !gogToken) {
    return {
      success: false,
      noAccountsConfigured: true,
      updatedMedia: currentMedia,
      validSequels: unownedSequels,
      updatedCount: 0,
      newGamesCount: 0,
      syncedServices: [],
      message: 'Keine Gaming-Accounts (Steam, PSN, GOG) in den Einstellungen hinterlegt.',
    };
  }

  let workingMedia = [...currentMedia];
  let updatedCount = 0;
  let newGamesCount = 0;
  const syncedServices: string[] = [];
  const errors: string[] = [];

  if (steamInput) {
    try {
      const steamRes = await syncSteamAccount(workingMedia, steamInput, {
        onlyPlayed: steamOnlyPlayed,
        skipDeleted: true,
      });
      if (steamRes.totalFetched > 0) {
        syncedServices.push('Steam');
        workingMedia = steamRes.updatedMedia;
        updatedCount += steamRes.updatedCount;
        newGamesCount += steamRes.newItems.length;
      }
    } catch (err: any) {
      errors.push(`Steam: ${err?.message || 'Verbindungsfehler'}`);
    }
  }

  if (psnNpsso) {
    try {
      const psnRes = await syncPsnAccount(workingMedia, psnNpsso, { skipDeleted: true });
      if (psnRes.totalFetched > 0) {
        syncedServices.push('PlayStation');
        workingMedia = psnRes.updatedMedia;
        updatedCount += psnRes.updatedCount;
        newGamesCount += psnRes.newItems.length;
      }
    } catch (err: any) {
      errors.push(`PSN: ${err?.message || 'Verbindungsfehler'}`);
    }
  }

  if (gogToken) {
    try {
      const gogRes = await syncGogAccount(workingMedia, gogUsername || '', gogToken, { skipDeleted: true });
      if (gogRes.totalFetched > 0) {
        syncedServices.push('GOG');
        workingMedia = gogRes.updatedMedia;
        updatedCount += gogRes.updatedCount;
        newGamesCount += gogRes.newItems.length;
      }
    } catch (err: any) {
      errors.push(`GOG: ${err?.message || 'Verbindungsfehler'}`);
    }
  }

  const validSequels = unownedSequels.filter(
    (s) => !isSequelInLibrary(s, workingMedia) && !isSequelDismissed(s)
  );

  if (updatedCount > 0 || newGamesCount > 0) {
    saveStoredMedia(workingMedia);
    saveStoredSequels(validSequels, workingMedia);
  }

  const parts: string[] = [];
  if (updatedCount > 0) parts.push(`${updatedCount} Spielzeiten & Erfolge aktualisiert`);
  if (newGamesCount > 0) parts.push(`${newGamesCount} neue Spiele hinzugefügt`);

  let message = '';
  if (parts.length > 0) {
    message = `Bibliotheken (${syncedServices.join(', ')}): ${parts.join(', ')}.`;
  } else if (syncedServices.length > 0) {
    message = `Alle Bibliotheken (${syncedServices.join(', ')}) sind bereits auf dem neuesten Stand.`;
  } else {
    message = 'Keine Daten von den Gaming-Plattformen erhalten.';
  }

  return {
    success: syncedServices.length > 0,
    updatedMedia: workingMedia,
    validSequels,
    updatedCount,
    newGamesCount,
    syncedServices,
    message,
    errors: errors.length > 0 ? errors : undefined,
  };
}
