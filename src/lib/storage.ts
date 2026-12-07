import { MediaItem, SequelNotification, MediaStatus, ProgressUnit, ConnectedGameService } from '@/types/media';
import { INITIAL_MEDIA_ITEMS, INITIAL_SEQUEL_NOTIFICATIONS, LEGACY_DEMO_MEDIA_IDS, LEGACY_DEMO_SEQUEL_IDS } from './seed-data';
import { getMediaCoverFallback } from './book-cover';
import { getKnownGamePresets } from './game-presets';
import { findCuratedAnimeFallback } from '@/data/curated-fallbacks';
import { calculateShowSeason, toIsoDateString } from './utils';
import {
  isSequelInLibrary,
  isSequelDismissed,
  addDismissedSequelKey,
  removeDismissedSequelKey,
  getDismissedSequelKeys,
  clearDismissedSequels,
  normalizeSequelMatchKey,
  getSequelTitleVariants,
  cleanStaleSequels,
} from './sequels';

const MEDIA_STORAGE_KEY = 'omnilist_media_library_v1';
const LEGACY_MEDIA_STORAGE_KEY = 'omnitrack_media_library_v1';
const SEQUELS_STORAGE_KEY = 'omnilist_sequels_v1';
const LEGACY_SEQUELS_STORAGE_KEY = 'omnitrack_sequels_v1';
const DEMO_CLEARED_FLAG_KEY = 'omnilist_demo_cleared_v1';
const SCHEMA_MIGRATED_KEY = 'omnilist_schema_version_v2';
const CUSTOM_LISTS_KEY = 'omnilist_custom_lists_v1';

let sessionMediaMigrated = false;

function emitStorageError(message: string): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') {
    window.dispatchEvent(new CustomEvent('omnilist:storage-error', { detail: { message } }));
  }
}

export function safeGetItem(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(key);
  } catch (e) {
    console.error(`Failed to read localStorage key "${key}":`, e);
    return null;
  }
}

export function safeSetItem(key: string, value: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e: any) {
    console.error(`Failed to write localStorage key "${key}":`, e);
    const isQuota =
      e?.name === 'QuotaExceededError' ||
      e?.code === 22 ||
      e?.code === 1014 ||
      String(e?.message || '').toLowerCase().includes('quota');
    emitStorageError(
      isQuota
        ? 'Browser-Speicherlimit (localStorage) erreicht! Bitte exportiere ein JSON-Backup und bereinige den Papierkorb oder große Einträge.'
        : 'Änderungen konnten nicht im Browser gespeichert werden.'
    );
    return false;
  }
}

/**
 * Pure migration & normalization pass for MediaItem lists.
 * Runs once on initial app load or when importing external/cloud backups.
 */
export function migrateMediaItems(items: MediaItem[]): { items: MediaItem[]; migrated: boolean } {
  let hasMigrated = false;

  const upgraded = items.map((rawItem) => {
    let item = rawItem;

    // Fix Spider-Man saved with old Dune/Severance placeholder from earlier searches
    if (
      item.title.toLowerCase().includes('spider-man') &&
      item.coverUrl &&
      (item.coverUrl.includes('d5NXSklXo0qyIYkgV94XAgMIckC') ||
        item.coverUrl.includes('1553b93b') ||
        item.coverUrl.includes('995400'))
    ) {
      hasMigrated = true;
      item = {
        ...item,
        coverUrl:
          'https://m.media-amazon.com/images/M/MV5BZWM0OWVmNTEtNWVkOS00MzgyLTkyMzgtMmE2ZTZiNjY4MmFiXkEyXkFqcGc@._V1_QL75_UY562_CR0,0,380,562_.jpg',
      };
    }

    if (item.coverUrl && item.coverUrl.includes('images.unsplash.com')) {
      hasMigrated = true;
      item = { ...item, coverUrl: getMediaCoverFallback(item) };
    }

    if (
      item.type === 'book' &&
      item.coverUrl &&
      item.coverUrl.includes('covers.openlibrary.org') &&
      !item.coverUrl.includes('default=false')
    ) {
      hasMigrated = true;
      const sep = item.coverUrl.includes('?') ? '&' : '?';
      item = { ...item, coverUrl: `${item.coverUrl}${sep}default=false` };
    }

    if (item.id === 'media-habits-1' && item.rating === 4.8 && item.status === 'in_progress') {
      hasMigrated = true;
      item = { ...item, rating: undefined, communityRating: 4.8 };
    }

    // Migrate legacy status 'owned' to regular status 'planned' with isOwned: true
    if (item.status === 'owned') {
      hasMigrated = true;
      item = {
        ...item,
        status: 'planned' as MediaStatus,
        isOwned: true,
      };
    }

    // Auto-set current to total if status is completed and total exists
    if (
      item.status === 'completed' &&
      item.progress?.total &&
      item.progress.total > 0 &&
      item.progress.current < item.progress.total
    ) {
      hasMigrated = true;
      item = {
        ...item,
        progress: {
          ...item.progress,
          current: item.progress.total,
        },
      };
    }

    // Auto-clamp progress to total if it exceeds total
    if (
      item.progress?.total &&
      item.progress.total > 0 &&
      item.progress.current > item.progress.total
    ) {
      hasMigrated = true;
      item = {
        ...item,
        progress: {
          ...item.progress,
          current: item.progress.total,
        },
        status: 'completed' as MediaStatus,
      };
    }

    // Migrate movies from 'hours' to 'minutes'
    if (item.type === 'movie' && item.progress?.unit === 'hours') {
      hasMigrated = true;
      item = {
        ...item,
        progress: {
          ...item.progress,
          unit: 'minutes' as ProgressUnit,
        },
      };
    }

    // Fix cross-platform collision: e.g. PlayStation game hijacked by Steam sync
    if (
      item.type === 'game' &&
      item.connectedService === 'steam' &&
      (item.publisher?.toLowerCase().includes('playstation') ||
        item.title.toLowerCase().includes('arkham knight'))
    ) {
      hasMigrated = true;
      const currentPlaytime =
        item.gameTracker?.playtimeHours && item.gameTracker.playtimeHours > 0
          ? item.gameTracker.playtimeHours
          : item.progress.current > 0
          ? item.progress.current
          : 80;
      item = {
        ...item,
        connectedService: 'psn' as const,
        publisher: item.publisher?.toLowerCase().includes('playstation')
          ? item.publisher
          : 'PlayStation (PS4)',
        status: 'completed' as MediaStatus,
        gameTracker: {
          ...(item.gameTracker || {}),
          storyCompleted: true,
          completionist100: true,
          allAchievementsCompleted: true,
          playtimeHours: currentPlaytime,
        },
        progress: {
          ...item.progress,
          current: currentPlaytime,
          unit: 'hours' as const,
        },
        gameConnection: {
          service: 'psn' as const,
          serviceName: 'PlayStation Network',
          platform: item.gameConnection?.platform || 'PS4',
        },
      };
    }

    // Sanitize false 'lastPlayed' generated during sync for games not actually played today
    if (
      item.type === 'game' &&
      item.gameConnection?.lastPlayed &&
      (item.title.toLowerCase().includes('disco elysium') ||
        (item.gameConnection.service === 'psn' &&
          item.gameConnection.lastPlayed.startsWith('2026-10-29')))
    ) {
      hasMigrated = true;
      item = {
        ...item,
        gameConnection: {
          ...item.gameConnection,
          lastPlayed: undefined,
        },
      };
    }

    // Migrate games: remove artificial max playtime and initialize gameTracker
    if (item.type === 'game') {
      let changed = false;
      let tracker = item.gameTracker;
      if (!tracker) {
        changed = true;
        const isComp = item.status === 'completed';
        tracker = {
          storyCompleted: isComp,
          completionist100: isComp,
          allAchievementsCompleted: isComp,
          playtimeHours: item.progress.current,
        };
      } else if (
        tracker.achievements &&
        tracker.achievements.total > 0 &&
        tracker.achievements.current >= tracker.achievements.total &&
        !tracker.allAchievementsCompleted
      ) {
        changed = true;
        tracker = {
          ...tracker,
          allAchievementsCompleted: true,
        };
      }
      let progressObj = item.progress;
      if (progressObj?.total) {
        changed = true;
        progressObj = {
          ...progressObj,
          total: undefined,
        };
      }
      if (changed) {
        hasMigrated = true;
        item = {
          ...item,
          progress: progressObj,
          gameTracker: tracker,
        };
      }
    }

    // Clean up legacy auto-generated placeholder notes and summaries
    if (
      item.summary &&
      (item.summary.startsWith('Exakte Buch-Ausgabe') ||
        item.summary.startsWith('Buch-Ausgabe mit ISBN') ||
        item.summary.startsWith('Buchausgabe für ISBN') ||
        item.summary.startsWith('Eigener Eintrag zu') ||
        item.summary.startsWith('Plattformen:') ||
        item.summary.startsWith('Videospiel auf Steam (App-ID:') ||
        item.summary.startsWith('Videospiel in der offenen Spieledatenbank') ||
        item.summary.includes('in OmniList erfassen') ||
        item.summary.includes('in OmniTrack erfassen') ||
        item.summary.includes('Verfolge Staffeln und Episoden') ||
        item.summary.includes('Jetzt zur Sammlung hinzufügen'))
    ) {
      hasMigrated = true;
      item = {
        ...item,
        summary: undefined,
      };
    }

    // Self-heal known video games missing summaries via shared presets
    if (item.type === 'game' && (!item.summary || item.summary.trim() === '')) {
      const preset = getKnownGamePresets(item.title);
      if (preset.summary) {
        hasMigrated = true;
        item = {
          ...item,
          summary: preset.summary,
          genres: item.genres && item.genres.length > 1 ? item.genres : preset.genres || item.genres,
          creator: item.creator || preset.creator,
        };
      }
    }

    // Self-heal anime items missing community ratings or having cut off summaries
    if (item.type === 'anime') {
      const curated = findCuratedAnimeFallback(item.title);
      if (curated) {
        const updates: Partial<MediaItem> = {};
        let changedAnime = false;

        if (!item.communityRating || item.communityRating <= 0) {
          updates.communityRating = curated.rating;
          updates.communityRatingsCount = curated.count;
          updates.metacritic = Math.round(curated.mal * 10);
          changedAnime = true;
        }

        if (
          item.summary &&
          item.summary.length <= 310 &&
          (item.summary.endsWith('...') ||
            item.summary.endsWith('…') ||
            item.summary.length === 300)
        ) {
          updates.summary = curated.shortSummary;
          changedAnime = true;
        }

        if (changedAnime) {
          hasMigrated = true;
          item = { ...item, ...updates };
        }
      }
    }

    return item;
  });

  return { items: upgraded, migrated: hasMigrated };
}

export function getStoredMedia(): MediaItem[] {
  if (typeof window === 'undefined') return INITIAL_MEDIA_ITEMS;

  try {
    const raw = localStorage.getItem(MEDIA_STORAGE_KEY);
    const legacyRaw = !raw ? localStorage.getItem(LEGACY_MEDIA_STORAGE_KEY) : null;
    const sourceRaw = raw || legacyRaw;
    if (!sourceRaw) {
      safeSetItem(MEDIA_STORAGE_KEY, JSON.stringify([]));
      safeSetItem(DEMO_CLEARED_FLAG_KEY, 'true');
      sessionMediaMigrated = true;
      return [];
    }

    const parsed: MediaItem[] = JSON.parse(sourceRaw);
    if (!Array.isArray(parsed)) return [];

    // Fast path: skip heavy migration scan if already migrated in this session and key is current
    const schemaDone = localStorage.getItem(SCHEMA_MIGRATED_KEY) === '2';
    if (sessionMediaMigrated && schemaDone && !legacyRaw) {
      return parsed;
    }

    let hasMigrated = Boolean(legacyRaw);
    let workingList = parsed;
    if (!localStorage.getItem(DEMO_CLEARED_FLAG_KEY)) {
      workingList = parsed.filter((item) => !LEGACY_DEMO_MEDIA_IDS.has(item.id));
      safeSetItem(DEMO_CLEARED_FLAG_KEY, 'true');
      hasMigrated = true;
    }

    const { items: upgraded, migrated } = migrateMediaItems(workingList);
    if (migrated) hasMigrated = true;

    if (hasMigrated) {
      safeSetItem(MEDIA_STORAGE_KEY, JSON.stringify(upgraded));
    }
    safeSetItem(SCHEMA_MIGRATED_KEY, '2');
    sessionMediaMigrated = true;

    return upgraded;
  } catch (e) {
    console.error('Failed to load media from localStorage', e);
    return INITIAL_MEDIA_ITEMS;
  }
}

export function saveStoredMedia(items: MediaItem[]): boolean {
  if (typeof window === 'undefined') return false;
  const ok = safeSetItem(MEDIA_STORAGE_KEY, JSON.stringify(items));

  try {
    const rawSequels = localStorage.getItem(SEQUELS_STORAGE_KEY);
    if (rawSequels) {
      const existingSequels: SequelNotification[] = JSON.parse(rawSequels);
      const dismissedSet = new Set(getDismissedSequelKeys());
      const cleaned = existingSequels.filter(
        (s) => !isSequelInLibrary(s, items) && !isSequelDismissed(s, dismissedSet)
      );
      if (cleaned.length !== existingSequels.length) {
        safeSetItem(SEQUELS_STORAGE_KEY, JSON.stringify(cleaned));
      }
    }
  } catch (e) {
    console.error('Failed to prune sequels while saving media', e);
  }
  return ok;
}

export function getStoredSequels(currentMedia?: MediaItem[]): SequelNotification[] {
  if (typeof window === 'undefined') return INITIAL_SEQUEL_NOTIFICATIONS;

  try {
    const raw = localStorage.getItem(SEQUELS_STORAGE_KEY);
    const legacyRaw = !raw ? localStorage.getItem(LEGACY_SEQUELS_STORAGE_KEY) : null;
    const sourceRaw = raw || legacyRaw;

    if (legacyRaw) {
      localStorage.removeItem(LEGACY_SEQUELS_STORAGE_KEY);
    }

    if (!sourceRaw) {
      safeSetItem(SEQUELS_STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    const parsed: SequelNotification[] = JSON.parse(sourceRaw);

    let hasMigrated = Boolean(legacyRaw);
    const nonDemoSequels = parsed.filter((s) => !LEGACY_DEMO_SEQUEL_IDS.has(s.id));
    if (nonDemoSequels.length !== parsed.length) {
      hasMigrated = true;
    }

    if (hasMigrated) {
      safeSetItem(SEQUELS_STORAGE_KEY, JSON.stringify(nonDemoSequels));
    }

    const library = currentMedia ?? getStoredMedia();
    const activeSequels = cleanStaleSequels(nonDemoSequels, library);

    if (activeSequels.length !== parsed.length) {
      safeSetItem(SEQUELS_STORAGE_KEY, JSON.stringify(activeSequels));
    }

    return activeSequels;
  } catch (e) {
    console.error('Failed to load sequels from localStorage', e);
    return INITIAL_SEQUEL_NOTIFICATIONS;
  }
}

export function saveStoredSequels(sequels: SequelNotification[], currentMedia?: MediaItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    const library = currentMedia ?? getStoredMedia();
    const valid = cleanStaleSequels(sequels, library);
    safeSetItem(SEQUELS_STORAGE_KEY, JSON.stringify(valid));
    localStorage.removeItem(LEGACY_SEQUELS_STORAGE_KEY);
  } catch (e) {
    console.error('Failed to save sequels to localStorage', e);
  }
}

export function dismissAllSequels(sequels?: SequelNotification[]): void {
  if (typeof window === 'undefined') return;
  try {
    const list = sequels || getStoredSequels();
    for (const s of list) {
      dismissSequel(s);
    }
    saveStoredSequels([]);
  } catch (e) {
    console.error('Failed to dismiss all sequels', e);
  }
}

export function addMediaItem(
  item: Omit<MediaItem, 'id' | 'createdAt' | 'updatedAt'>
): MediaItem {
  const current = getStoredMedia();
  const today = toIsoDateString();
  const nowIso = new Date().toISOString();

  // Auto-sync season for shows if episodes & seasons exist
  let progress = { ...item.progress };
  if (item.type === 'show' && progress.seasons && progress.seasons.length > 0) {
    progress.currentSeason = calculateShowSeason(
      progress.current,
      progress.seasons,
      progress.totalSeasons,
      progress.total
    );
  }

  const newItem: MediaItem = {
    ...item,
    progress,
    startedAt:
      item.startedAt ??
      (item.status === 'in_progress' || item.status === 'completed' || (progress.current > 0 && item.status !== 'planned')
        ? today
        : undefined),
    finishedAt: item.finishedAt ?? (item.status === 'completed' ? today : undefined),
    id: `media-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  if (item.type === 'game') {
    if (item.external_id) removeDeletedGameKey(item.external_id);
    if (item.title) {
      const norm = item.title.toLowerCase().replace(/[:\-_—–,.'!?/]/g, ' ').replace(/\s+/g, ' ').trim();
      removeDeletedGameKey(`title:${norm}`);
    }
  }

  const updated = [newItem, ...current];
  saveStoredMedia(updated);
  return newItem;
}

export function updateMediaItem(
  id: string,
  updates: Partial<MediaItem>
): MediaItem | null {
  const current = getStoredMedia();
  const index = current.findIndex((m) => m.id === id);
  if (index === -1) return null;

  const existing = current[index];
  const newStatus = updates.status !== undefined ? updates.status : existing.status;

  let sanitizedProgress = updates.progress ? { ...updates.progress } : { ...existing.progress };

  if (newStatus === 'completed' && sanitizedProgress && sanitizedProgress.total && sanitizedProgress.total > 0) {
    if (!updates.progress || sanitizedProgress.current < sanitizedProgress.total) {
      sanitizedProgress = {
        ...sanitizedProgress,
        current: sanitizedProgress.total,
      };
    }
  }

  if (
    sanitizedProgress &&
    sanitizedProgress.total &&
    sanitizedProgress.total > 0 &&
    sanitizedProgress.current > sanitizedProgress.total
  ) {
    sanitizedProgress = {
      ...sanitizedProgress,
      current: sanitizedProgress.total,
    };
  }

  // Auto-calculate active season for TV shows when episode count changed (unless caller explicitly changed currentSeason)
  if (
    existing.type === 'show' &&
    updates.progress &&
    updates.progress.current !== undefined &&
    updates.progress.current !== existing.progress.current &&
    updates.progress.currentSeason === existing.progress.currentSeason
  ) {
    sanitizedProgress.currentSeason = calculateShowSeason(
      sanitizedProgress.current,
      sanitizedProgress.seasons,
      sanitizedProgress.totalSeasons,
      sanitizedProgress.total
    );
  }

  // Auto-manage startedAt / finishedAt dates if not explicitly provided
  const today = toIsoDateString();
  let startedAt = updates.startedAt !== undefined ? updates.startedAt : existing.startedAt;
  let finishedAt = updates.finishedAt !== undefined ? updates.finishedAt : existing.finishedAt;

  if (!startedAt && (newStatus === 'in_progress' || newStatus === 'completed')) {
    startedAt = today;
  }
  if (updates.status !== undefined) {
    if (newStatus === 'completed' && !finishedAt) {
      finishedAt = today;
    } else if (newStatus !== 'completed' && existing.status === 'completed' && updates.finishedAt === undefined) {
      finishedAt = undefined;
    }
  }

  const updatedItem: MediaItem = {
    ...existing,
    ...updates,
    startedAt,
    finishedAt,
    progress: sanitizedProgress,
    updatedAt: new Date().toISOString(),
  };

  current[index] = updatedItem;
  saveStoredMedia(current);
  return updatedItem;
}

export const DELETED_GAMES_STORAGE_KEY = 'omnilist_deleted_game_external_ids_v1';
export const STORAGE_DEDUP_CLEANUP_VERSION_KEY = 'omnilist_game_dedup_v1';

export function getDeletedGameKeys(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DELETED_GAMES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveDeletedGameKeys(keys: string[]): void {
  if (typeof window === 'undefined') return;
  safeSetItem(DELETED_GAMES_STORAGE_KEY, JSON.stringify(Array.from(new Set(keys))));
}

export function addDeletedGameKey(key: string): void {
  if (typeof window === 'undefined' || !key) return;
  try {
    const existing = new Set(getDeletedGameKeys());
    existing.add(key.toLowerCase().trim());
    safeSetItem(DELETED_GAMES_STORAGE_KEY, JSON.stringify(Array.from(existing)));
  } catch (e) {
    console.error('Failed to add deleted game key', e);
  }
}

export function removeDeletedGameKey(key: string): void {
  if (typeof window === 'undefined' || !key) return;
  try {
    const existing = new Set(getDeletedGameKeys());
    existing.delete(key.toLowerCase().trim());
    safeSetItem(DELETED_GAMES_STORAGE_KEY, JSON.stringify(Array.from(existing)));
  } catch (e) {
    console.error('Failed to remove deleted game key', e);
  }
}

export function clearDeletedGameKeys(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(DELETED_GAMES_STORAGE_KEY);
  } catch (e) {
    console.error('Failed to clear deleted game keys', e);
  }
}

export function isGameDeleted(externalId?: string, title?: string): boolean {
  if (typeof window === 'undefined') return false;
  const deletedSet = new Set(getDeletedGameKeys());
  if (deletedSet.size === 0) return false;

  if (externalId && deletedSet.has(externalId.toLowerCase().trim())) {
    return true;
  }
  if (title) {
    const norm = title.toLowerCase().replace(/[:\-_—–,.'!?/]/g, ' ').replace(/\s+/g, ' ').trim();
    if (deletedSet.has(`title:${norm}`)) {
      return true;
    }
  }
  return false;
}

export interface TrashItem {
  id: string;
  itemType?: 'media' | 'sequel';
  item?: MediaItem;
  sequel?: SequelNotification;
  deletedAt: string;
}

export const TRASH_STORAGE_KEY = 'omnilist_trash_media_v1';
const MAX_TRASH_ITEMS = 100;

export function getStoredTrash(): TrashItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(TRASH_STORAGE_KEY);
    if (!raw) return [];
    const parsed: TrashItem[] = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error('Failed to get trash items', e);
    return [];
  }
}

export function saveStoredTrash(items: TrashItem[]): void {
  if (typeof window === 'undefined') return;
  const capped = items.slice(0, MAX_TRASH_ITEMS);
  safeSetItem(TRASH_STORAGE_KEY, JSON.stringify(capped));
}

export function addSequelToTrash(sequel: SequelNotification): void {
  if (typeof window === 'undefined' || !sequel) return;
  const trash = getStoredTrash();
  const existingIndex = trash.findIndex(
    (t) => t.id === sequel.id || (t.sequel && t.sequel.id === sequel.id)
  );
  const newTrashItem: TrashItem = {
    id: sequel.id,
    itemType: 'sequel',
    sequel,
    deletedAt: new Date().toISOString(),
  };
  if (existingIndex >= 0) {
    trash[existingIndex] = newTrashItem;
  } else {
    trash.unshift(newTrashItem);
  }
  saveStoredTrash(trash);
}

export function restoreTrashSequel(id: string): SequelNotification | null {
  const trash = getStoredTrash();
  const targetEntry = trash.find((t) => t.id === id);
  if (!targetEntry || !targetEntry.sequel) return null;

  const sequel = targetEntry.sequel;

  const remainingTrash = trash.filter((t) => t.id !== id);
  saveStoredTrash(remainingTrash);

  const keysToRemove: string[] = [];
  if (sequel.id) keysToRemove.push(sequel.id);
  if (sequel.external_id) keysToRemove.push(sequel.external_id);
  if (sequel.franchise_id) keysToRemove.push(sequel.franchise_id);
  if (sequel.sequelTitle) {
    for (const v of getSequelTitleVariants(sequel.sequelTitle)) {
      keysToRemove.push(v);
      if (sequel.parentMediaId) keysToRemove.push(`parent:${sequel.parentMediaId}:${v}`);
      if (sequel.parentMediaTitle) {
        const pNorm = normalizeSequelMatchKey(sequel.parentMediaTitle);
        if (pNorm) keysToRemove.push(`parenttitle:${pNorm}:${v}`);
      }
    }
  }
  removeDismissedSequelKey(keysToRemove);

  const currentSequels = getStoredSequels();
  const exists = currentSequels.some(
    (s) =>
      s.id === sequel.id ||
      normalizeSequelMatchKey(s.sequelTitle) === normalizeSequelMatchKey(sequel.sequelTitle)
  );
  if (!exists) {
    saveStoredSequels([sequel, ...currentSequels]);
  }

  return sequel;
}

export function removePlatformConnectionFromItem(
  itemId: string,
  service: ConnectedGameService,
  serviceId?: string,
  platform?: string
): MediaItem | null {
  const current = getStoredMedia();
  const idx = current.findIndex((m) => m.id === itemId);
  if (idx === -1) return null;

  const target = current[idx];
  const existingConns =
    target.gameConnections && target.gameConnections.length > 0
      ? target.gameConnections
      : target.gameConnection
      ? [target.gameConnection]
      : [];

  const remaining = existingConns.filter((c) => {
    if (c.service !== service) return true;
    if (serviceId && c.serviceId) return c.serviceId !== serviceId;
    if (platform && c.platform) return c.platform !== platform;
    return false;
  });

  if (serviceId) {
    addDeletedGameKey(`${service}:${serviceId}`);
  }

  const totalHours =
    Math.round(
      remaining.reduce((sum, c) => {
        if (typeof c.playtimeHours === 'number') return sum + c.playtimeHours;
        if (typeof c.playtimeMinutes === 'number') return sum + c.playtimeMinutes / 60;
        return sum;
      }, 0) * 10
    ) / 10;

  const primary = remaining[0];
  const updated: MediaItem = {
    ...target,
    connectedService: primary?.service,
    gameConnection: primary,
    gameConnections: remaining,
    progress: {
      ...target.progress,
      current: totalHours,
    },
    gameTracker: {
      ...(target.gameTracker || {}),
      playtimeHours: totalHours,
    },
    updatedAt: new Date().toISOString(),
  };

  current[idx] = updated;
  saveStoredMedia(current);
  return updated;
}

export function deleteMediaItem(id: string): MediaItem | null {
  const current = getStoredMedia();
  const target = current.find((m) => m.id === id);
  const filtered = current.filter((m) => m.id !== id);
  saveStoredMedia(filtered);

  if (target) {
    const trash = getStoredTrash();
    const existingIndex = trash.findIndex((t) => t.id === id);
    const newTrashItem: TrashItem = {
      id: target.id,
      itemType: 'media',
      item: target,
      deletedAt: new Date().toISOString(),
    };
    if (existingIndex >= 0) {
      trash[existingIndex] = newTrashItem;
    } else {
      trash.unshift(newTrashItem);
    }
    saveStoredTrash(trash);

    if (target.type === 'game') {
      if (target.external_id) {
        addDeletedGameKey(target.external_id);
      }
      if (target.title) {
        const norm = target.title.toLowerCase().replace(/[:\-_—–,.'!?/]/g, ' ').replace(/\s+/g, ' ').trim();
        addDeletedGameKey(`title:${norm}`);
      }
      if (target.gameConnection?.service && target.gameConnection?.serviceId) {
        addDeletedGameKey(`${target.gameConnection.service}:${target.gameConnection.serviceId}`);
      }
      if (target.gameConnections && target.gameConnections.length > 0) {
        for (const conn of target.gameConnections) {
          if (conn.service && conn.serviceId) {
            addDeletedGameKey(`${conn.service}:${conn.serviceId}`);
          }
        }
      }
    }
  }

  if (typeof window !== 'undefined') {
    try {
      const rawSequels = localStorage.getItem(SEQUELS_STORAGE_KEY);
      if (rawSequels) {
        const sequels: SequelNotification[] = JSON.parse(rawSequels);
        const updatedSequels = sequels.filter((s) => {
          if (s.parentMediaId === id) return false;
          if (
            target &&
            s.parentMediaTitle &&
            s.parentMediaTitle.trim().toLowerCase() === target.title.trim().toLowerCase()
          ) {
            return false;
          }
          return true;
        });
        saveStoredSequels(updatedSequels, filtered);
      }
    } catch (e) {
      console.error('Failed to prune sequels on deleteMediaItem', e);
    }
  }

  return target || null;
}

export function restoreTrashItem(id: string): MediaItem | null {
  const trash = getStoredTrash();
  const targetEntry = trash.find((t) => t.id === id);
  if (!targetEntry) return null;

  if (targetEntry.itemType === 'sequel' || targetEntry.sequel) {
    restoreTrashSequel(id);
    return null;
  }

  if (!targetEntry.item) return null;

  const remainingTrash = trash.filter((t) => t.id !== id);
  saveStoredTrash(remainingTrash);

  const currentMedia = getStoredMedia();
  const filtered = currentMedia.filter((m) => m.id !== id);
  const restoredItem: MediaItem = {
    ...targetEntry.item,
    updatedAt: new Date().toISOString(),
  };
  saveStoredMedia([restoredItem, ...filtered]);

  if (restoredItem.type === 'game') {
    if (restoredItem.external_id) {
      removeDeletedGameKey(restoredItem.external_id);
    }
    if (restoredItem.title) {
      const norm = restoredItem.title.toLowerCase().replace(/[:\-_—–,.'!?/]/g, ' ').replace(/\s+/g, ' ').trim();
      removeDeletedGameKey(`title:${norm}`);
    }
    if (restoredItem.gameConnection?.service && restoredItem.gameConnection?.serviceId) {
      removeDeletedGameKey(`${restoredItem.gameConnection.service}:${restoredItem.gameConnection.serviceId}`);
    }
  }

  return restoredItem;
}

export function permanentlyDeleteTrashItem(id: string): void {
  const trash = getStoredTrash();
  const remaining = trash.filter((t) => t.id !== id);
  saveStoredTrash(remaining);
}

export function clearTrash(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(TRASH_STORAGE_KEY);
  } catch (e) {
    console.error('Failed to clear trash', e);
  }
}

export function restoreAllTrash(): { media: MediaItem[]; sequels: SequelNotification[] } {
  const trash = getStoredTrash();
  if (trash.length === 0) return { media: [], sequels: [] };

  const restoredMedia: MediaItem[] = [];
  const restoredSequels: SequelNotification[] = [];

  const currentMedia = getStoredMedia();
  const currentMap = new Map(currentMedia.map((m) => [m.id, m]));
  const currentSequels = getStoredSequels(currentMedia);
  const sequelSet = new Set(currentSequels.map((s) => s.id));

  const allSequelDismissKeysToRemove: string[] = [];

  for (const entry of trash) {
    if (entry.itemType === 'sequel' || entry.sequel) {
      const s = entry.sequel;
      if (s) {
        if (!sequelSet.has(s.id)) {
          currentSequels.push(s);
          sequelSet.add(s.id);
        }
        restoredSequels.push(s);

        if (s.id) allSequelDismissKeysToRemove.push(s.id);
        if (s.external_id) allSequelDismissKeysToRemove.push(s.external_id);
        if (s.franchise_id) allSequelDismissKeysToRemove.push(s.franchise_id);
        if (s.sequelTitle) {
          for (const v of getSequelTitleVariants(s.sequelTitle)) {
            allSequelDismissKeysToRemove.push(v);
            if (s.parentMediaId) allSequelDismissKeysToRemove.push(`parent:${s.parentMediaId}:${v}`);
            if (s.parentMediaTitle) {
              const pNorm = normalizeSequelMatchKey(s.parentMediaTitle);
              if (pNorm) allSequelDismissKeysToRemove.push(`parenttitle:${pNorm}:${v}`);
            }
          }
        }
      }
    } else if (entry.item) {
      const item = { ...entry.item, updatedAt: new Date().toISOString() };
      currentMap.set(item.id, item);
      restoredMedia.push(item);

      if (item.type === 'game') {
        if (item.external_id) {
          removeDeletedGameKey(item.external_id);
        }
        if (item.title) {
          const norm = item.title.toLowerCase().replace(/[:\-_—–,.'!?/]/g, ' ').replace(/\s+/g, ' ').trim();
          removeDeletedGameKey(`title:${norm}`);
        }
        if (item.gameConnection?.service && item.gameConnection?.serviceId) {
          removeDeletedGameKey(`${item.gameConnection.service}:${item.gameConnection.serviceId}`);
        }
      }
    }
  }

  if (allSequelDismissKeysToRemove.length > 0) {
    removeDismissedSequelKey(allSequelDismissKeysToRemove);
  }

  const nextMedia = Array.from(currentMap.values());
  saveStoredMedia(nextMedia);
  saveStoredSequels(currentSequels, nextMedia);
  clearTrash();

  return { media: restoredMedia, sequels: restoredSequels };
}

export function dismissSequel(
  sequelOrId: SequelNotification | string,
  extraExternalId?: string,
  extraTitle?: string
): void {
  if (typeof window === 'undefined') return;

  const currentMedia = getStoredMedia();
  const current = getStoredSequels(currentMedia);
  const targetId = typeof sequelOrId === 'string' ? sequelOrId : sequelOrId?.id;
  const targetExtId = (typeof sequelOrId === 'object' ? sequelOrId.external_id : extraExternalId)?.trim().toLowerCase();
  const targetFranchiseId = (typeof sequelOrId === 'object' ? sequelOrId.franchise_id : undefined)?.trim().toLowerCase();
  const targetParentMediaId = (typeof sequelOrId === 'object' ? sequelOrId.parentMediaId : undefined)?.trim();
  const targetParentTitle = (typeof sequelOrId === 'object' ? sequelOrId.parentMediaTitle : undefined)?.trim();
  const targetTitle = typeof sequelOrId === 'object' ? sequelOrId.sequelTitle : extraTitle;

  const keysToDismiss: string[] = [];
  if (targetId) keysToDismiss.push(targetId.trim().toLowerCase());
  if (targetExtId) keysToDismiss.push(targetExtId);
  if (targetFranchiseId) keysToDismiss.push(targetFranchiseId);

  if (targetTitle) {
    const variants = getSequelTitleVariants(targetTitle);
    for (const v of variants) {
      keysToDismiss.push(v);
      if (targetParentMediaId) {
        keysToDismiss.push(`parent:${targetParentMediaId}:${v}`);
      }
      if (targetParentTitle) {
        const pNorm = normalizeSequelMatchKey(targetParentTitle);
        if (pNorm) keysToDismiss.push(`parenttitle:${pNorm}:${v}`);
      }
    }
  }

  for (const s of current) {
    const idMatch = targetId ? s.id === targetId : false;
    const extMatch = targetExtId && s.external_id ? s.external_id.trim().toLowerCase() === targetExtId : false;
    const titleMatch =
      targetTitle && s.sequelTitle
        ? normalizeSequelMatchKey(s.sequelTitle) === normalizeSequelMatchKey(targetTitle)
        : false;
    if (idMatch || extMatch || titleMatch) {
      if (s.id) keysToDismiss.push(s.id.trim().toLowerCase());
      if (s.external_id) keysToDismiss.push(s.external_id.trim().toLowerCase());
      if (s.franchise_id) keysToDismiss.push(s.franchise_id.trim().toLowerCase());
      if (s.parentMediaId && s.sequelTitle) {
        keysToDismiss.push(`parent:${s.parentMediaId}:${normalizeSequelMatchKey(s.sequelTitle)}`);
      }
      if (s.sequelTitle) {
        for (const v of getSequelTitleVariants(s.sequelTitle)) {
          keysToDismiss.push(v);
        }
      }
    }
  }

  addDismissedSequelKey(keysToDismiss);

  const dismissedSet = new Set(getDismissedSequelKeys());
  const filtered = current.filter((s) => !isSequelDismissed(s, dismissedSet));

  saveStoredSequels(filtered, currentMedia);
  try {
    localStorage.removeItem(LEGACY_SEQUELS_STORAGE_KEY);
  } catch {
    // ignore storage access error
  }
}

export function acceptSequel(
  sequel: SequelNotification,
  targetStatus: MediaStatus = 'planned'
): MediaItem {
  const currentMedia = getStoredMedia();
  const today = toIsoDateString();
  const nowIso = new Date().toISOString();

  const newItem: MediaItem = {
    id: `media-seq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: sequel.sequelTitle,
    type: sequel.sequelType,
    status: targetStatus,
    coverUrl: sequel.sequelCoverUrl,
    releaseDate: sequel.releaseDate,
    summary: sequel.description || `Offizielle Fortsetzung zu ${sequel.parentMediaTitle}`,
    genres: sequel.genres || [],
    creator: sequel.creator,
    metacritic: sequel.metacritic,
    startedAt: targetStatus === 'in_progress' ? today : undefined,
    progress: sequel.progressSuggestion || {
      current: 0,
      total: sequel.sequelType === 'game' ? undefined : 10,
      unit:
        sequel.sequelType === 'book'
          ? 'pages'
          : sequel.sequelType === 'game'
          ? 'hours'
          : sequel.sequelType === 'movie'
          ? 'minutes'
          : 'episodes',
    },
    external_id: sequel.external_id,
    franchise_id: sequel.franchise_id,
    collection_name: sequel.parentMediaTitle,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const nextMedia = [newItem, ...currentMedia];
  saveStoredMedia(nextMedia);
  dismissSequel(sequel);

  return newItem;
}

export function resetLibraryToDefault(): { media: MediaItem[]; sequels: SequelNotification[] } {
  if (typeof window !== 'undefined') {
    safeSetItem(DEMO_CLEARED_FLAG_KEY, 'true');
    clearDismissedSequels();
    clearDeletedGameKeys();
    saveStoredTrash([]);
    try {
      localStorage.removeItem(LEGACY_SEQUELS_STORAGE_KEY);
    } catch {
      // ignore storage access error
    }
  }
  saveStoredMedia([]);
  saveStoredSequels([], []);
  return {
    media: [],
    sequels: [],
  };
}

export function getStoredCustomLists(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CUSTOM_LISTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string' && x.trim()) : [];
  } catch {
    return [];
  }
}

export function saveStoredCustomLists(lists: string[]): void {
  if (typeof window === 'undefined') return;
  const unique = Array.from(new Set(lists.map((l) => l.trim()).filter(Boolean)));
  safeSetItem(CUSTOM_LISTS_KEY, JSON.stringify(unique));
}

/**
 * Merges a remote/cloud library with the local library by ID and external_id,
 * preferring whichever item has the newer `updatedAt` timestamp while preserving personal notes/ratings.
 */
export function mergeMediaLibraries(
  localItems: MediaItem[],
  remoteItems: MediaItem[]
): { merged: MediaItem[]; added: number; updated: number } {
  const resultMap = new Map<string, MediaItem>();
  const extKeyToId = new Map<string, string>();

  for (const item of localItems) {
    resultMap.set(item.id, item);
    if (item.external_id) {
      extKeyToId.set(`${item.type}:${item.external_id.toLowerCase()}`, item.id);
    }
  }

  let added = 0;
  let updated = 0;

  for (const remote of remoteItems) {
    const extKey = remote.external_id ? `${remote.type}:${remote.external_id.toLowerCase()}` : '';
    const existingId = resultMap.has(remote.id)
      ? remote.id
      : extKey && extKeyToId.has(extKey)
      ? extKeyToId.get(extKey)!
      : null;

    if (!existingId) {
      resultMap.set(remote.id, remote);
      if (extKey) extKeyToId.set(extKey, remote.id);
      added++;
      continue;
    }

    const local = resultMap.get(existingId)!;
    const localTs = new Date(local.updatedAt || local.createdAt || 0).getTime();
    const remoteTs = new Date(remote.updatedAt || remote.createdAt || 0).getTime();

    if (remoteTs > localTs) {
      resultMap.set(existingId, {
        ...local,
        ...remote,
        id: local.id,
        notes: remote.notes || local.notes,
        rating: remote.rating ?? local.rating,
        customLists: Array.from(new Set([...(local.customLists || []), ...(remote.customLists || [])])),
      });
      updated++;
    } else if (remote.customLists && remote.customLists.length > 0) {
      const combinedLists = Array.from(new Set([...(local.customLists || []), ...remote.customLists]));
      if (combinedLists.length !== (local.customLists || []).length) {
        resultMap.set(existingId, { ...local, customLists: combinedLists });
      }
    }
  }

  const merged = Array.from(resultMap.values());
  return { merged, added, updated };
}
