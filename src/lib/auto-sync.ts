import { MediaItem } from '@/types/media';
import { getStoredMedia, saveStoredMedia, safeGetItem, safeSetItem } from './storage';
import {
  STORAGE_STEAM_INPUT_KEY,
  STORAGE_STEAM_ONLY_PLAYED_KEY,
  STORAGE_GOG_USER_KEY,
  syncSteamAccount,
} from './gaming-sync';

export const AUTO_SYNC_ENABLED_KEY = 'omnilist_auto_sync_enabled_v1';
export const LAST_AUTO_SYNC_KEY = 'omnilist_last_auto_sync_timestamp_v1';
export { STORAGE_STEAM_INPUT_KEY, STORAGE_GOG_USER_KEY };

export function isAutoSyncEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  const val = safeGetItem(AUTO_SYNC_ENABLED_KEY);
  return val !== 'false';
}

export function setAutoSyncEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  safeSetItem(AUTO_SYNC_ENABLED_KEY, enabled ? 'true' : 'false');
}

/**
 * Runs a silent background sync on app launch if enabled and accounts exist.
 * Minimum interval: 15 minutes between auto-sync runs.
 */
export async function runBackgroundAutoSync(
  currentMedia: MediaItem[],
  onUpdated: (newMedia: MediaItem[], summary: string) => void
): Promise<void> {
  if (typeof window === 'undefined') return;
  if (!isAutoSyncEnabled()) return;

  const steamInput = safeGetItem(STORAGE_STEAM_INPUT_KEY)?.trim();
  if (!steamInput) return;

  const lastSyncStr = safeGetItem(LAST_AUTO_SYNC_KEY);
  const now = Date.now();
  if (lastSyncStr) {
    const lastSync = parseInt(lastSyncStr, 10);
    if (now - lastSync < 15 * 60 * 1000) return;
  }

  // Respect user's Steam filter setting (default true on auto-sync unless explicitly disabled)
  const storedOnlyPlayed = safeGetItem(STORAGE_STEAM_ONLY_PLAYED_KEY);
  const onlyPlayed = storedOnlyPlayed === null ? true : storedOnlyPlayed === 'true';

  try {
    const steamRes = await syncSteamAccount(currentMedia, steamInput, {
      onlyPlayed,
      skipDeleted: true,
    });

    if (steamRes.totalFetched === 0) return;
    safeSetItem(LAST_AUTO_SYNC_KEY, String(now));

    if (steamRes.updatedCount > 0 || steamRes.newItems.length > 0) {
      const latestStored = getStoredMedia();
      const baseMedia = latestStored.length > 0 ? latestStored : currentMedia;
      const updatedById = new Map(steamRes.updatedMedia.map((m) => [m.id, m]));
      const existingIds = new Set(baseMedia.map((m) => m.id));
      const existingExtIds = new Set(
        baseMedia.map((m) => m.external_id?.toLowerCase()).filter(Boolean) as string[]
      );

      const mergedLatest = baseMedia.map((item) => {
        const synced = updatedById.get(item.id);
        if (!synced) return item;
        // Only apply fresh playtime/achievements/metacritic if item wasn't manually edited to a newer timestamp
        if (item.updatedAt && synced.updatedAt && item.updatedAt > synced.updatedAt) {
          return item;
        }
        return {
          ...item,
          progress: synced.progress,
          gameTracker: synced.gameTracker,
          gameConnection: synced.gameConnection,
          metacritic: item.metacritic || synced.metacritic,
          updatedAt: synced.updatedAt,
        };
      });

      const genuinelyNew = steamRes.newItems.filter(
        (n) =>
          !existingIds.has(n.id) &&
          (!n.external_id || !existingExtIds.has(n.external_id.toLowerCase()))
      );
      const finalMedia = [...genuinelyNew, ...mergedLatest];

      saveStoredMedia(finalMedia);
      const parts: string[] = [];
      if (steamRes.updatedCount > 0) parts.push(`${steamRes.updatedCount} Spielzeiten aktualisiert`);
      if (genuinelyNew.length > 0) parts.push(`${genuinelyNew.length} neue Spiele hinzugefügt`);
      onUpdated(finalMedia, parts.join(', '));
    }
  } catch (err) {
    console.warn('Background auto-sync skipped:', err);
  }
}
