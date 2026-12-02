import { MediaItem } from '@/types/media';
import { saveStoredMedia } from './storage';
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
  const val = localStorage.getItem(AUTO_SYNC_ENABLED_KEY);
  return val !== 'false';
}

export function setAutoSyncEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(AUTO_SYNC_ENABLED_KEY, enabled ? 'true' : 'false');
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

  const steamInput = localStorage.getItem(STORAGE_STEAM_INPUT_KEY)?.trim();
  if (!steamInput) return;

  const lastSyncStr = localStorage.getItem(LAST_AUTO_SYNC_KEY);
  const now = Date.now();
  if (lastSyncStr) {
    const lastSync = parseInt(lastSyncStr, 10);
    if (now - lastSync < 15 * 60 * 1000) return;
  }

  // Respect user's Steam filter setting (default true on auto-sync unless explicitly disabled)
  const storedOnlyPlayed = localStorage.getItem(STORAGE_STEAM_ONLY_PLAYED_KEY);
  const onlyPlayed = storedOnlyPlayed === null ? true : storedOnlyPlayed === 'true';

  try {
    const steamRes = await syncSteamAccount(currentMedia, steamInput, {
      onlyPlayed,
      skipDeleted: true,
    });

    if (steamRes.totalFetched === 0) return;
    localStorage.setItem(LAST_AUTO_SYNC_KEY, String(now));

    if (steamRes.updatedCount > 0 || steamRes.newItems.length > 0) {
      saveStoredMedia(steamRes.updatedMedia);
      const parts: string[] = [];
      if (steamRes.updatedCount > 0) parts.push(`${steamRes.updatedCount} Spielzeiten aktualisiert`);
      if (steamRes.newItems.length > 0) parts.push(`${steamRes.newItems.length} neue Spiele hinzugefügt`);
      onUpdated(steamRes.updatedMedia, parts.join(', '));
    }
  } catch (err) {
    console.warn('Background auto-sync skipped:', err);
  }
}
