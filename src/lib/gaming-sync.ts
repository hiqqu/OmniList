import { MediaItem, SequelNotification, GameConnectionInfo, ConnectedGameService } from '@/types/media';
import { isGameDeleted, saveStoredMedia, saveStoredSequels, safeGetItem } from './storage';
import { getMediaMetacriticScore } from './metacritic';
import { getKnownGamePresets } from './game-presets';
import { isSequelInLibrary, isSequelDismissed } from './sequels';
import { isNonGameEntry, areSameGameEntry } from './non-game-filter';

export const STORAGE_STEAM_INPUT_KEY = 'omnilist_steam_input_v1';
export const STORAGE_STEAM_ONLY_PLAYED_KEY = 'omnilist_steam_only_played_v1';
export const STORAGE_PSN_NPSSO_KEY = 'omnilist_psn_npsso_v1';
export const STORAGE_GOG_USER_KEY = 'omnilist_gog_username_v1';
export const STORAGE_GOG_TOKEN_KEY = 'omnilist_gog_token_v1';

export function hasConnectedGamingAccounts(): boolean {
  if (typeof window === 'undefined') return false;
  const steam = safeGetItem(STORAGE_STEAM_INPUT_KEY)?.trim();
  const psn = safeGetItem(STORAGE_PSN_NPSSO_KEY)?.trim();
  const gogUser = safeGetItem(STORAGE_GOG_USER_KEY)?.trim();
  const gogToken = safeGetItem(STORAGE_GOG_TOKEN_KEY)?.trim();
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

export function getItemGameConnections(item: MediaItem): GameConnectionInfo[] {
  if (item.gameConnections && item.gameConnections.length > 0) {
    return item.gameConnections;
  }
  if (item.gameConnection) {
    return [item.gameConnection];
  }
  return [];
}

function resolveConnectionHours(conn: GameConnectionInfo): number {
  if (typeof conn.playtimeHours === 'number' && conn.playtimeHours >= 0) {
    return conn.playtimeHours;
  }
  if (typeof conn.playtimeMinutes === 'number' && conn.playtimeMinutes > 0) {
    return Math.round((conn.playtimeMinutes / 60) * 10) / 10;
  }
  return 0;
}

function isSameConnection(a: GameConnectionInfo, b: GameConnectionInfo): boolean {
  if (a.service !== b.service) return false;
  if (a.serviceId && b.serviceId) return a.serviceId === b.serviceId;
  if (a.platform && b.platform) return a.platform === b.platform;
  return !a.serviceId && !b.serviceId;
}

function pickPrimaryConnection(connections: GameConnectionInfo[]): GameConnectionInfo | undefined {
  if (connections.length === 0) return undefined;
  return [...connections].sort((a, b) => {
    const hDiff = resolveConnectionHours(b) - resolveConnectionHours(a);
    if (hDiff !== 0) return hDiff;
    const tA = a.lastPlayed ? new Date(a.lastPlayed).getTime() : 0;
    const tB = b.lastPlayed ? new Date(b.lastPlayed).getTime() : 0;
    return tB - tA;
  })[0];
}

export function mergeConnectionIntoItem(
  item: MediaItem,
  incoming: GameConnectionInfo,
  incomingMeta?: {
    coverUrl?: string;
    bannerUrl?: string;
    metacritic?: number;
    releaseDate?: string;
  }
): { item: MediaItem; changed: boolean } {
  const existingList = getItemGameConnections(item);
  // Seed legacy playtimeHours on existing single connection if missing
  const normalizedExisting = existingList.map((c) => ({
    ...c,
    playtimeHours:
      typeof c.playtimeHours === 'number'
        ? c.playtimeHours
        : existingList.length === 1
        ? item.gameTracker?.playtimeHours ?? item.progress?.current ?? resolveConnectionHours(c)
        : resolveConnectionHours(c),
    achievements:
      c.achievements ?? (existingList.length === 1 ? item.gameTracker?.achievements : undefined),
    storyCompleted:
      c.storyCompleted ?? (existingList.length === 1 ? item.gameTracker?.storyCompleted : undefined),
    completionist100:
      c.completionist100 ?? (existingList.length === 1 ? item.gameTracker?.completionist100 : undefined),
    allAchievementsCompleted:
      c.allAchievementsCompleted ??
      (existingList.length === 1 ? item.gameTracker?.allAchievementsCompleted : undefined),
  }));

  const idx = normalizedExisting.findIndex((c) => isSameConnection(c, incoming));
  const prevConn = idx >= 0 ? normalizedExisting[idx] : undefined;

  const mergedConn: GameConnectionInfo = {
    ...prevConn,
    ...incoming,
    playtimeHours:
      typeof incoming.playtimeHours === 'number'
        ? incoming.playtimeHours
        : prevConn?.playtimeHours ?? 0,
    achievements: incoming.achievements ?? prevConn?.achievements,
    storyCompleted: Boolean(incoming.storyCompleted || prevConn?.storyCompleted),
    completionist100: Boolean(incoming.completionist100 || prevConn?.completionist100),
    allAchievementsCompleted: Boolean(
      incoming.allAchievementsCompleted || prevConn?.allAchievementsCompleted
    ),
    lastPlayed: incoming.lastPlayed || prevConn?.lastPlayed,
  };

  const nextConnections =
    idx >= 0
      ? normalizedExisting.map((c, i) => (i === idx ? mergedConn : c))
      : [...normalizedExisting, mergedConn];

  const totalHours =
    Math.round(nextConnections.reduce((sum, c) => sum + resolveConnectionHours(c), 0) * 10) / 10;

  const anyStory = Boolean(
    item.gameTracker?.storyCompleted || nextConnections.some((c) => c.storyCompleted)
  );
  const any100 = Boolean(
    item.gameTracker?.completionist100 || nextConnections.some((c) => c.completionist100)
  );
  const anyAllAch = Boolean(
    item.gameTracker?.allAchievementsCompleted ||
      nextConnections.some((c) => c.allAchievementsCompleted)
  );

  // Pick best achievement ratio across connections
  const bestAchConn = nextConnections
    .filter((c) => c.achievements && c.achievements.total > 0)
    .sort((a, b) => {
      const rA = a.achievements!.current / a.achievements!.total;
      const rB = b.achievements!.current / b.achievements!.total;
      return rB - rA;
    })[0];

  const primaryConn = pickPrimaryConnection(nextConnections) || mergedConn;
  const resolvedMeta = item.metacritic || incomingMeta?.metacritic || getMediaMetacriticScore(item) || undefined;
  const prevTotalHours = item.gameTracker?.playtimeHours ?? item.progress?.current ?? 0;
  const prevAchCurrent = item.gameTracker?.achievements?.current ?? 0;
  const nextAchCurrent = bestAchConn?.achievements?.current ?? prevAchCurrent;

  const changed =
    idx < 0 ||
    totalHours !== prevTotalHours ||
    nextAchCurrent !== prevAchCurrent ||
    any100 !== Boolean(item.gameTracker?.completionist100) ||
    resolvedMeta !== item.metacritic;

  const nextStatus =
    any100 && item.status !== 'completed' && !item.isLiveService && !item.gameTracker?.isLiveService
      ? 'completed'
      : totalHours > 0 && item.status === 'planned'
      ? 'in_progress'
      : item.status;

  return {
    changed,
    item: {
      ...item,
      status: nextStatus,
      isOwned: true,
      coverUrl: item.coverUrl || incomingMeta?.coverUrl || '',
      bannerUrl: item.bannerUrl || incomingMeta?.bannerUrl,
      releaseDate: item.releaseDate || incomingMeta?.releaseDate,
      connectedService: primaryConn.service,
      gameConnection: primaryConn,
      gameConnections: nextConnections,
      progress: {
        ...item.progress,
        current: totalHours,
        unit: 'hours',
      },
      gameTracker: {
        ...(item.gameTracker || {}),
        playtimeHours: totalHours,
        achievements: bestAchConn?.achievements ?? item.gameTracker?.achievements,
        storyCompleted: anyStory,
        completionist100: any100,
        allAchievementsCompleted: anyAllAch,
      },
      metacritic: resolvedMeta,
      updatedAt: changed ? new Date().toISOString() : item.updatedAt,
    },
  };
}

interface ReconcileConfig<T> {
  currentMedia: MediaItem[];
  fetchedGames: T[];
  service: ConnectedGameService;
  getExternalId: (g: T) => string;
  getServiceId: (g: T) => string;
  getTitle: (g: T) => string;
  getReleaseDate?: (g: T) => string | undefined;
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
    getExternalId,
    getServiceId,
    getTitle,
    getReleaseDate,
    shouldIncludeNew,
    skipDeleted = true,
    applyUpdate,
    createNew,
  } = config;

  // Non-Game Filter (3DMark, Wallpaper Engine, Server, Demos, Soundtracks etc.)
  const validGames = fetchedGames.filter(
    (g) => !isNonGameEntry({ title: getTitle(g), externalId: getExternalId(g), appId: getServiceId(g) })
  );

  const matchedServiceKeys = new Set<string>();
  let updatedCount = 0;

  // Match across ALL games (including other platforms) for cross-platform deduplication
  const matchesById = new Map<string, T>();
  for (const item of currentMedia) {
    if (item.type !== 'game') continue;
    const conns = getItemGameConnections(item);

    const match = validGames.find((g) => {
      const extId = getExternalId(g);
      const svcId = getServiceId(g);
      if (matchedServiceKeys.has(svcId)) return false;
      if (item.external_id === extId) return true;
      if (conns.some((c) => c.service === service && c.serviceId === svcId)) return true;
      return areSameGameEntry(
        { title: item.title, releaseDate: item.releaseDate },
        { title: getTitle(g), releaseDate: getReleaseDate?.(g) }
      );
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

  let skippedDeletedCount = 0;
  const newItems: MediaItem[] = [];

  for (const g of validGames) {
    const svcId = getServiceId(g);
    if (matchedServiceKeys.has(svcId)) continue;
    if (shouldIncludeNew && !shouldIncludeNew(g)) continue;

    const extId = getExternalId(g);
    const title = getTitle(g);
    if (skipDeleted && isGameDeleted(extId, title)) {
      skippedDeletedCount++;
      continue;
    }

    // Also check if another newly created item in this batch already represents the same game
    const existingBatchIdx = newItems.findIndex((ni) =>
      areSameGameEntry(
        { title: ni.title, releaseDate: ni.releaseDate },
        { title, releaseDate: getReleaseDate?.(g) }
      )
    );
    if (existingBatchIdx >= 0) {
      const { item: mergedBatchItem } = applyUpdate(newItems[existingBatchIdx], g);
      newItems[existingBatchIdx] = mergedBatchItem;
      matchedServiceKeys.add(svcId);
      continue;
    }

    matchedServiceKeys.add(svcId);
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
    getExternalId: (sg) => `steam:${sg.appid}`,
    getServiceId: (sg) => String(sg.appid),
    getTitle: (sg) => sg.name,
    shouldIncludeNew: (sg) => !onlyPlayed || sg.playtimeHours > 0,
    skipDeleted,
    applyUpdate: (item, sg) => {
      const ach = achMap[sg.appid];
      const conn: GameConnectionInfo = {
        service: 'steam',
        serviceId: String(sg.appid),
        serviceName: 'Steam',
        platform: 'PC',
        playtimeHours: sg.playtimeHours,
        achievements: ach && ach.total > 0 ? { current: ach.current, total: ach.total } : undefined,
        storyCompleted: ach?.completionist100 || false,
        completionist100: ach?.completionist100 || false,
        allAchievementsCompleted: ach
          ? ach.completionist100 || (ach.total > 0 && ach.current >= ach.total)
          : false,
        lastPlayed: sg.lastPlayed,
      };
      return mergeConnectionIntoItem(item, conn, {
        coverUrl: sg.coverUrl,
        bannerUrl: sg.headerUrl,
      });
    },
    createNew: (sg) => {
      const externalId = `steam:${sg.appid}`;
      const ach = achMap[sg.appid];
      const { preset, score } = buildPresetMeta(sg.name, 'steam', externalId, String(sg.appid));
      const conn: GameConnectionInfo = {
        service: 'steam',
        serviceId: String(sg.appid),
        serviceName: 'Steam',
        platform: 'PC',
        playtimeHours: sg.playtimeHours,
        achievements: ach && ach.total > 0 ? { current: ach.current, total: ach.total } : undefined,
        storyCompleted: ach?.completionist100 || false,
        completionist100: ach?.completionist100 || false,
        allAchievementsCompleted: ach
          ? ach.completionist100 || (ach.total > 0 && ach.current >= ach.total)
          : false,
        lastPlayed: sg.lastPlayed,
      };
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
        gameConnection: conn,
        gameConnections: [conn],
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
    getExternalId: (pg) => pg.id,
    getServiceId: (pg) => pg.id,
    getTitle: (pg) => pg.name,
    shouldIncludeNew: (pg) => !onlyPlayed || pg.playtimeHours > 0,
    skipDeleted,
    applyUpdate: (item, pg) => {
      const t = pg.trophies || {};
      const conn: GameConnectionInfo = {
        service: 'psn',
        serviceId: pg.id,
        serviceName: 'PlayStation Network',
        platform: pg.platform || 'PS5',
        playtimeHours: pg.playtimeHours || 0,
        achievements: t.total > 0 ? { current: t.current, total: t.total } : undefined,
        storyCompleted: Boolean(t.completionist100),
        completionist100: Boolean(t.completionist100),
        allAchievementsCompleted: Boolean(t.completionist100 || (t.total > 0 && t.current >= t.total)),
        lastPlayed: pg.lastPlayed,
      };
      return mergeConnectionIntoItem(item, conn, {
        coverUrl: pg.coverUrl,
      });
    },
    createNew: (pg) => {
      const { preset, score } = buildPresetMeta(pg.name, 'psn', pg.id, pg.id);
      const t = pg.trophies || {};
      const conn: GameConnectionInfo = {
        service: 'psn',
        serviceId: pg.id,
        serviceName: 'PlayStation Network',
        platform: pg.platform || 'PS5',
        playtimeHours: pg.playtimeHours || 0,
        achievements: t.total > 0 ? { current: t.current, total: t.total } : undefined,
        storyCompleted: Boolean(t.completionist100),
        completionist100: Boolean(t.completionist100),
        allAchievementsCompleted: Boolean(t.completionist100 || (t.total > 0 && t.current >= t.total)),
        lastPlayed: pg.lastPlayed,
      };
      return {
        id: `media-psn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: pg.name,
        type: 'game',
        status: t.completionist100 ? 'completed' : pg.playtimeHours > 0 ? 'in_progress' : 'planned',
        isOwned: true,
        coverUrl: pg.coverUrl || '',
        external_id: pg.id,
        connectedService: 'psn',
        gameConnection: conn,
        gameConnections: [conn],
        summary: preset.summary || undefined,
        genres: preset.genres || ['Videospiel', pg.platform || 'PlayStation'],
        creator: preset.creator || 'PlayStation Studios',
        publisher: `PlayStation (${pg.platform || 'PS5'})`,
        progress: { current: pg.playtimeHours, unit: 'hours' },
        gameTracker: {
          playtimeHours: pg.playtimeHours,
          storyCompleted: Boolean(t.completionist100),
          completionist100: Boolean(t.completionist100),
          allAchievementsCompleted: Boolean(t.completionist100 || (t.total > 0 && t.current >= t.total)),
          achievements: t.total > 0 ? { current: t.current, total: t.total } : undefined,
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
    getExternalId: (gg) => gg.id,
    getServiceId: (gg) => String(gg.gameId || gg.id),
    getTitle: (gg) => gg.title,
    shouldIncludeNew: (gg) => !onlyPlayed || gg.playtimeHours > 0,
    skipDeleted,
    applyUpdate: (item, gg) => {
      const ach = gg.achievements;
      const conn: GameConnectionInfo = {
        service: 'gog',
        serviceId: String(gg.gameId || gg.id),
        serviceName: 'GOG.com',
        platform: 'PC',
        accountUsername: username,
        playtimeMinutes: gg.playtimeMinutes,
        playtimeHours: gg.playtimeHours || 0,
        achievements: ach && ach.total > 0 ? { current: ach.current, total: ach.total } : undefined,
        storyCompleted: Boolean(ach?.completionist100),
        completionist100: Boolean(ach?.completionist100),
        allAchievementsCompleted: Boolean(
          ach?.completionist100 || (ach?.total > 0 && ach?.current >= ach?.total)
        ),
        lastPlayed: gg.lastPlayed,
      };
      return mergeConnectionIntoItem(item, conn, {
        coverUrl: gg.coverUrl,
      });
    },
    createNew: (gg) => {
      const { preset, score } = buildPresetMeta(gg.title, 'gog', gg.id, String(gg.gameId));
      const ach = gg.achievements;
      const conn: GameConnectionInfo = {
        service: 'gog',
        serviceId: String(gg.gameId || gg.id),
        serviceName: 'GOG.com',
        platform: 'PC',
        accountUsername: username,
        playtimeMinutes: gg.playtimeMinutes,
        playtimeHours: gg.playtimeHours || 0,
        achievements: ach && ach.total > 0 ? { current: ach.current, total: ach.total } : undefined,
        storyCompleted: Boolean(ach?.completionist100),
        completionist100: Boolean(ach?.completionist100),
        allAchievementsCompleted: Boolean(
          ach?.completionist100 || (ach?.total > 0 && ach?.current >= ach?.total)
        ),
        lastPlayed: gg.lastPlayed,
      };
      return {
        id: `media-gog-${gg.gameId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: gg.title,
        type: 'game',
        status: ach?.completionist100 ? 'completed' : gg.playtimeHours > 0 ? 'in_progress' : 'planned',
        isOwned: true,
        coverUrl: gg.coverUrl || '',
        external_id: gg.id,
        connectedService: 'gog',
        gameConnection: conn,
        gameConnections: [conn],
        summary: preset.summary || undefined,
        genres: preset.genres || ['Videospiel', 'PC'],
        creator: preset.creator || 'PC / DRM-frei',
        publisher: 'GOG.com',
        progress: { current: gg.playtimeHours, unit: 'hours' },
        gameTracker: {
          playtimeHours: gg.playtimeHours,
          storyCompleted: Boolean(ach?.completionist100),
          completionist100: Boolean(ach?.completionist100),
          allAchievementsCompleted: Boolean(
            ach?.completionist100 || (ach?.total > 0 && ach?.current >= ach?.total)
          ),
          achievements: ach?.total > 0 ? { current: ach.current, total: ach.total } : undefined,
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

  const steamInput = safeGetItem(STORAGE_STEAM_INPUT_KEY)?.trim();
  const steamOnlyPlayed = safeGetItem(STORAGE_STEAM_ONLY_PLAYED_KEY) === 'true';
  const psnNpsso = safeGetItem(STORAGE_PSN_NPSSO_KEY)?.trim();
  const gogUsername = safeGetItem(STORAGE_GOG_USER_KEY)?.trim();
  const gogToken = safeGetItem(STORAGE_GOG_TOKEN_KEY)?.trim();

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

/**
 * Einmalige Bestandsbereinigung:
 * 1. Erkennt Non-Game-Tools (3DMark, Wallpaper Engine etc.) und sondert sie für den Papierkorb aus.
 * 2. Führt doppelte Spieleinträge (z. B. Steam + PS5) auf eine einzige Karte zusammen.
 */
export function cleanupExistingGamesLibrary(media: MediaItem[]): {
  cleanedMedia: MediaItem[];
  mergedDuplicatesCount: number;
  trashedTools: MediaItem[];
} {
  const trashedTools: MediaItem[] = [];
  const cleanedMedia: MediaItem[] = [];
  const gameItems: MediaItem[] = [];
  let mergedDuplicatesCount = 0;

  for (const item of media) {
    if (item.type === 'game' && isNonGameEntry({ title: item.title, externalId: item.external_id, appId: item.gameConnection?.serviceId })) {
      trashedTools.push(item);
      continue;
    }
    if (item.type === 'game') {
      const matchIdx = gameItems.findIndex((existing) => {
        if (existing.external_id && item.external_id && existing.external_id === item.external_id) {
          return true;
        }
        return areSameGameEntry(
          { title: existing.title, releaseDate: existing.releaseDate },
          { title: item.title, releaseDate: item.releaseDate }
        );
      });

      if (matchIdx >= 0) {
        mergedDuplicatesCount++;
        const base = gameItems[matchIdx];
        const incomingConns = getItemGameConnections(item);
        let merged = base;
        if (incomingConns.length > 0) {
          for (const conn of incomingConns) {
            const connWithHours: GameConnectionInfo = {
              ...conn,
              playtimeHours:
                typeof conn.playtimeHours === 'number'
                  ? conn.playtimeHours
                  : incomingConns.length === 1
                  ? item.gameTracker?.playtimeHours ?? item.progress?.current ?? 0
                  : 0,
              achievements:
                conn.achievements ?? (incomingConns.length === 1 ? item.gameTracker?.achievements : undefined),
              storyCompleted:
                conn.storyCompleted ?? (incomingConns.length === 1 ? item.gameTracker?.storyCompleted : undefined),
              completionist100:
                conn.completionist100 ?? (incomingConns.length === 1 ? item.gameTracker?.completionist100 : undefined),
              allAchievementsCompleted:
                conn.allAchievementsCompleted ??
                (incomingConns.length === 1 ? item.gameTracker?.allAchievementsCompleted : undefined),
            };
            merged = mergeConnectionIntoItem(merged, connWithHours, {
              coverUrl: item.coverUrl,
              bannerUrl: item.bannerUrl,
              metacritic: item.metacritic,
              releaseDate: item.releaseDate,
            }).item;
          }
        }
        // Preserve user ratings, notes, and customLists from both cards
        const mergedLists = Array.from(
          new Set([...(base.customLists || []), ...(item.customLists || [])])
        );
        const mergedNotes = [base.notes, item.notes]
          .filter((n): n is string => Boolean(n && n.trim()))
          .join('\n\n') || undefined;
        gameItems[matchIdx] = {
          ...merged,
          rating: base.rating ?? item.rating,
          notes: base.notes === item.notes ? base.notes : mergedNotes,
          customLists: mergedLists.length > 0 ? mergedLists : undefined,
        };
      } else {
        gameItems.push(item);
      }
    } else {
      cleanedMedia.push(item);
    }
  }

  // Reconstruct media preserving relative order (games first or in-place)
  const gameById = new Map(gameItems.map((g) => [g.id, g]));
  const emittedGameIds = new Set<string>();
  const finalMedia: MediaItem[] = [];

  for (const item of media) {
    if (item.type !== 'game') {
      finalMedia.push(item);
      continue;
    }
    const kept = gameById.get(item.id);
    if (kept && !emittedGameIds.has(kept.id)) {
      emittedGameIds.add(kept.id);
      finalMedia.push(kept);
    }
  }

  return { cleanedMedia: finalMedia, mergedDuplicatesCount, trashedTools };
}
