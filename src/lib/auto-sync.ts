import { MediaItem, SequelNotification } from '@/types/media';
import {
  getStoredMedia,
  saveStoredMedia,
  mergeMediaLibraries,
  migrateMediaItems,
  getStoredCustomLists,
  saveStoredCustomLists,
  safeGetItem,
  safeSetItem,
} from './storage';
import {
  getDismissedSequelKeys,
  addDismissedSequelKey,
  isSequelInLibrary,
  isSequelDismissed,
} from './sequels';
import {
  isEncryptedEnvelope,
  encryptServiceCredentials,
  decryptServiceCredentials,
  CloudServiceIntegrations,
} from './crypto-sync';
import {
  STORAGE_STEAM_INPUT_KEY,
  STORAGE_PSN_NPSSO_KEY,
  STORAGE_GOG_USER_KEY,
  STORAGE_GOG_TOKEN_KEY,
  hasConnectedGamingAccounts,
  runQuickGamingSync,
} from './gaming-sync';

export const AUTO_SYNC_ENABLED_KEY = 'omnilist_auto_sync_enabled_v1';
export const LAST_AUTO_SYNC_KEY = 'omnilist_last_auto_sync_timestamp_v1';
export const LAST_GAMING_SYNC_MAP_KEY = 'omnilist_last_gaming_sync_map_v1';

export const CLOUD_AUTO_SYNC_ENABLED_KEY = 'omnilist_cloud_auto_sync_enabled_v1';
export const CLOUD_SYNC_HAS_PASSPHRASE_KEY = 'omnilist_cloud_sync_has_passphrase_v1';
export const CLOUD_SYNC_INCLUDE_TOKENS_KEY = 'omnilist_cloud_sync_include_tokens_v1';
export const STORAGE_SYNC_CODE_KEY = 'omnilist_last_sync_code_v1';
export const LEGACY_STORAGE_SYNC_CODE_KEY = 'omnitrack_last_sync_code_v1';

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

export function isCloudAutoSyncEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  return safeGetItem(CLOUD_AUTO_SYNC_ENABLED_KEY) === 'true';
}

export function setCloudAutoSyncEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  safeSetItem(CLOUD_AUTO_SYNC_ENABLED_KEY, enabled ? 'true' : 'false');
}

export function isCloudIncludeTokensEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  return safeGetItem(CLOUD_SYNC_INCLUDE_TOKENS_KEY) === 'true';
}

export function setCloudIncludeTokensEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  safeSetItem(CLOUD_SYNC_INCLUDE_TOKENS_KEY, enabled ? 'true' : 'false');
}

export function getLastGamingSyncMap(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = safeGetItem(LAST_GAMING_SYNC_MAP_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function recordGamingSyncTimestamps(services: string[]): void {
  if (typeof window === 'undefined' || services.length === 0) return;
  const now = Date.now();
  const map = getLastGamingSyncMap();
  for (const s of services) {
    const key = s.toLowerCase();
    if (key.includes('steam')) map.steam = now;
    else if (key.includes('playstation') || key.includes('psn')) map.psn = now;
    else if (key.includes('gog')) map.gog = now;
  }
  safeSetItem(LAST_GAMING_SYNC_MAP_KEY, JSON.stringify(map));
}

export function getStoredCloudSyncCode(): string {
  if (typeof window === 'undefined') return '';
  return (
    safeGetItem(STORAGE_SYNC_CODE_KEY) ||
    safeGetItem(LEGACY_STORAGE_SYNC_CODE_KEY) ||
    ''
  )
    .trim()
    .toUpperCase();
}

/**
 * Gleicht alle verbundenen Gaming-Accounts (Steam + PSN + GOG) still im Hintergrund ab.
 * Mindestintervall: 15 Minuten. Meldet nur tatsächliche Änderungen oder Token-Probleme.
 */
export async function runBackgroundAutoSync(
  currentMedia: MediaItem[],
  currentSequels: SequelNotification[],
  onUpdated: (newMedia: MediaItem[], summary: string) => void,
  onNotice?: (message: string) => void
): Promise<void> {
  if (typeof window === 'undefined') return;
  if (!isAutoSyncEnabled()) return;
  if (!hasConnectedGamingAccounts()) return;

  const lastSyncStr = safeGetItem(LAST_AUTO_SYNC_KEY);
  const now = Date.now();
  if (lastSyncStr) {
    const lastSync = parseInt(lastSyncStr, 10);
    if (!Number.isNaN(lastSync) && now - lastSync < 15 * 60 * 1000) return;
  }

  try {
    const latestStored = getStoredMedia();
    const baseMedia = latestStored.length > 0 ? latestStored : currentMedia;
    const res = await runQuickGamingSync(baseMedia, currentSequels);
    safeSetItem(LAST_AUTO_SYNC_KEY, String(now));

    if (res.syncedServices.length > 0) {
      recordGamingSyncTimestamps(res.syncedServices);
    }

    if (res.updatedCount > 0 || res.newGamesCount > 0) {
      const parts: string[] = [];
      if (res.updatedCount > 0) parts.push(`${res.updatedCount} Spielzeiten/Erfolge aktualisiert`);
      if (res.newGamesCount > 0) parts.push(`${res.newGamesCount} neue Spiele hinzugefügt`);
      onUpdated(res.updatedMedia, `${res.syncedServices.join(', ')}: ${parts.join(', ')}`);
    }

    if (res.errors && res.errors.length > 0 && onNotice) {
      const tokenExpired = res.errors.find(
        (e) => e.toLowerCase().includes('abgelaufen') || e.toLowerCase().includes('npsso') || e.toLowerCase().includes('token')
      );
      if (tokenExpired) {
        onNotice(tokenExpired);
      }
    }
  } catch (err) {
    console.warn('Background gaming auto-sync skipped:', err);
  }
}

/**
 * Zieht beim Start automatisch Änderungen aus der Cloud, wenn Cloud-Auto-Sync aktiviert ist.
 */
export async function runBackgroundCloudPull(
  currentMedia: MediaItem[],
  currentSequels: SequelNotification[],
  onPulled: (mergedMedia: MediaItem[], mergedSequels: SequelNotification[], summary: string) => void
): Promise<void> {
  if (typeof window === 'undefined') return;
  if (!isCloudAutoSyncEnabled()) return;

  const cleanCode = getStoredCloudSyncCode();
  if (!cleanCode || cleanCode.length < 4) return;

  try {
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'pull', code: cleanCode }),
    });
    if (!res.ok) return;
    const data = await res.json();
    if (!data?.success || !data?.data) return;

    let payloadData = data.data;
    while (typeof payloadData === 'string') {
      try {
        payloadData = JSON.parse(payloadData);
      } catch {
        break;
      }
    }

    // Verschlüsselte Backups nicht ohne Passwort anfassen
    if (isEncryptedEnvelope(payloadData)) {
      safeSetItem(CLOUD_SYNC_HAS_PASSPHRASE_KEY, 'true');
      return;
    }

    const rawPulledMedia = Array.isArray(payloadData?.media) ? payloadData.media : [];
    if (rawPulledMedia.length === 0) return;

    const latestStored = getStoredMedia();
    const baseMedia = latestStored.length > 0 ? latestStored : currentMedia;
    const migratedPulled = migrateMediaItems(rawPulledMedia);
    const { merged: mergedMedia, added: addedCount, updated: updatedCount } = mergeMediaLibraries(
      baseMedia,
      migratedPulled.items
    );

    if (Array.isArray(payloadData.customLists) && payloadData.customLists.length > 0) {
      const mergedLists = Array.from(new Set([...getStoredCustomLists(), ...payloadData.customLists]));
      saveStoredCustomLists(mergedLists);
    }
    if (Array.isArray(payloadData.dismissedSequels) && payloadData.dismissedSequels.length > 0) {
      addDismissedSequelKey(payloadData.dismissedSequels);
    }

    if (payloadData?.integrations) {
      const pulledIntegrations = await decryptServiceCredentials(payloadData.integrations, cleanCode);
      if (pulledIntegrations?.steam?.steamInput) {
        safeSetItem(STORAGE_STEAM_INPUT_KEY, pulledIntegrations.steam.steamInput);
      }
      if (pulledIntegrations?.psn?.npsso) {
        safeSetItem(STORAGE_PSN_NPSSO_KEY, pulledIntegrations.psn.npsso);
      }
      if (pulledIntegrations?.gog?.username) {
        safeSetItem(STORAGE_GOG_USER_KEY, pulledIntegrations.gog.username);
      }
      if (pulledIntegrations?.gog?.token) {
        safeSetItem(STORAGE_GOG_TOKEN_KEY, pulledIntegrations.gog.token);
      }
    }

    const rawPulledSequels: SequelNotification[] = Array.isArray(payloadData?.sequels) ? payloadData.sequels : [];
    const sequelMap = new Map<string, SequelNotification>();
    for (const s of [...currentSequels, ...rawPulledSequels]) {
      if (s?.id) sequelMap.set(s.id, s);
    }
    const mergedSequels = Array.from(sequelMap.values()).filter(
      (s) => !isSequelInLibrary(s, mergedMedia) && !isSequelDismissed(s)
    );

    const changed = addedCount > 0 || updatedCount > 0;
    if (changed) {
      saveStoredMedia(mergedMedia);
      onPulled(
        mergedMedia,
        mergedSequels,
        addedCount > 0
          ? `${addedCount} neue Einträge aus Cloud-Sync (${cleanCode}) übernommen.`
          : `Sammlung mit Cloud-Sync (${cleanCode}) abgeglichen.`
      );
    }
  } catch (err) {
    console.warn('Background cloud pull skipped:', err);
  }
}

/**
 * Schiebt Änderungen still in die Cloud, wenn Cloud-Auto-Sync aktiv und kein Passwort gesetzt ist.
 */
export async function runBackgroundCloudPush(
  media: MediaItem[],
  sequels: SequelNotification[]
): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (!isCloudAutoSyncEnabled()) return false;
  if (safeGetItem(CLOUD_SYNC_HAS_PASSPHRASE_KEY) === 'true') return false;

  const cleanCode = getStoredCloudSyncCode();
  if (!cleanCode || cleanCode.length < 4) return false;

  try {
    const pushPayload: Record<string, any> = {
      media,
      sequels,
      customLists: getStoredCustomLists(),
      dismissedSequels: getDismissedSequelKeys(),
    };

    if (isCloudIncludeTokensEnabled()) {
      const steamInput = (safeGetItem(STORAGE_STEAM_INPUT_KEY) || '').trim();
      const npsso = (safeGetItem(STORAGE_PSN_NPSSO_KEY) || '').trim();
      const gogUser = (safeGetItem(STORAGE_GOG_USER_KEY) || '').trim();
      const gogToken = (safeGetItem(STORAGE_GOG_TOKEN_KEY) || '').trim();
      if (steamInput || npsso || gogUser || gogToken) {
        const integrations: CloudServiceIntegrations = {
          steam: { steamInput },
          psn: { npsso },
          gog: { username: gogUser, token: gogToken },
        };
        pushPayload.integrations = await encryptServiceCredentials(integrations, cleanCode);
      }
    }

    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'push',
        code: cleanCode,
        data: pushPayload,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
