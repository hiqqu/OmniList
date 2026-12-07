'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  MediaItem,
  MediaStatus,
  SequelNotification,
  ConnectedGameService,
} from '@/types/media';
import { ToastContainer, ToastMessage } from '@/components/Toast';
import {
  getStoredMedia,
  saveStoredMedia,
  getStoredSequels,
  saveStoredSequels,
  addMediaItem,
  updateMediaItem,
  deleteMediaItem,
  removePlatformConnectionFromItem,
  getStoredTrash,
  saveStoredTrash,
  getDeletedGameKeys,
  saveDeletedGameKeys,
  restoreTrashItem,
  addSequelToTrash,
  dismissSequel,
  dismissAllSequels,
  acceptSequel,
  resetLibraryToDefault,
  getStoredCustomLists,
  saveStoredCustomLists,
  migrateMediaItems,
  STORAGE_DEDUP_CLEANUP_VERSION_KEY,
  safeGetItem,
  safeSetItem,
  TrashItem,
} from '@/lib/storage';
import {
  isSequelInLibrary,
  isSequelDismissed,
  normalizeSequelMatchKey,
  getDismissedSequelKeys,
  addDismissedSequelKey,
  clearDismissedSequels,
  cleanStaleSequels,
} from '@/lib/sequels';
import { getKnownSeriesInfo } from '@/lib/api-adapters/tmdb';
import { getMediaMetacriticScore } from '@/lib/metacritic';
import { isLiveServiceGame } from '@/lib/live-service';
import { getUnitIncrement } from '@/lib/utils';
import {
  runBackgroundAutoSync,
  runBackgroundCloudPull,
  runBackgroundCloudPush,
} from '@/lib/auto-sync';
import {
  runQuickGamingSync,
  hasConnectedGamingAccounts,
  cleanupExistingGamesLibrary,
} from '@/lib/gaming-sync';

export interface LibraryContextValue {
  media: MediaItem[];
  sequels: SequelNotification[];
  unownedSequels: SequelNotification[];
  trashCount: number;
  customLists: string[];
  isLoaded: boolean;
  isCheckingSequels: boolean;
  isQuickGamingSyncing: boolean;
  toasts: ToastMessage[];
  addToast: (
    type: 'success' | 'info' | 'warning' | 'error',
    title: string,
    description?: string,
    action?: { label: string; onClick: () => void }
  ) => void;
  dismissToast: (id: string) => void;
  refreshFromStorage: () => void;
  addMedia: (item: Omit<MediaItem, 'id' | 'createdAt' | 'updatedAt'>) => MediaItem;
  saveEdit: (id: string, updates: Partial<MediaItem>, options?: { silent?: boolean }) => MediaItem | null;
  deleteMedia: (id: string, options?: { silent?: boolean }) => void;
  unlinkGamePlatform: (
    itemId: string,
    service: ConnectedGameService,
    serviceId?: string,
    platform?: string
  ) => MediaItem | null;
  quickIncrement: (id: string, customAmount?: number, options?: { silent?: boolean }) => MediaItem | null;
  quickDecrement: (id: string, customAmount?: number) => MediaItem | null;
  updateStatus: (id: string, newStatus: MediaStatus, options?: { silent?: boolean }) => MediaItem | null;
  toggleOwned: (id: string, options?: { silent?: boolean }) => MediaItem | null;
  toggleLiveService: (id: string, options?: { silent?: boolean }) => MediaItem | null;
  toggleGameStory: (id: string, options?: { silent?: boolean }) => MediaItem | null;
  toggleGame100: (id: string, options?: { silent?: boolean }) => MediaItem | null;
  toggleGameAchievements: (id: string, options?: { silent?: boolean }) => MediaItem | null;
  setRating: (id: string, ratingValue: number) => MediaItem | null;
  saveNotes: (id: string, notes: string) => MediaItem | null;
  bulkUpdateStatus: (ids: string[], newStatus: MediaStatus) => void;
  bulkSetOwned: (ids: string[], isOwned: boolean) => void;
  bulkAssignList: (ids: string[], listName: string) => void;
  bulkDeleteMedia: (ids: string[]) => void;
  createCustomList: (name: string) => void;
  deleteCustomList: (name: string) => void;
  toggleItemCustomList: (itemId: string, listName: string) => MediaItem | null;
  acceptSequelItem: (sequel: SequelNotification, targetStatus?: MediaStatus) => MediaItem;
  dismissSequelItem: (sequelOrId: SequelNotification | string) => void;
  dismissAllSequelItems: (list: SequelNotification[]) => void;
  checkSequels: () => Promise<void>;
  quickGamingSync: (onMissingAccounts?: () => void) => Promise<void>;
  applySync: (syncedMedia: MediaItem[], syncedSequels?: SequelNotification[]) => void;
  resetLibrary: () => void;
  handleItemRestored: () => void;
  handleSequelRestored: () => void;
  handleAllRestored: () => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export const LibraryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [sequels, setSequels] = useState<SequelNotification[]>([]);
  const [trashCount, setTrashCount] = useState(0);
  const [customLists, setCustomLists] = useState<string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isCheckingSequels, setIsCheckingSequels] = useState(false);
  const [isQuickGamingSyncing, setIsQuickGamingSyncing] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastTimersRef = useRef<Map<string, { timer: ReturnType<typeof setTimeout> | null; duration: number }>>(new Map());
  const skipNextCloudPushRef = useRef(true);
  const cloudPushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleToastRemoval = useCallback((id: string, duration: number) => {
    const entry = toastTimersRef.current.get(id);
    if (entry?.timer) clearTimeout(entry.timer);
    const timer = setTimeout(() => {
      toastTimersRef.current.delete(id);
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
    toastTimersRef.current.set(id, { timer, duration });
  }, []);

  const addToast = useCallback(
    (
      type: 'success' | 'info' | 'warning' | 'error',
      title: string,
      description?: string,
      action?: { label: string; onClick: () => void }
    ) => {
      const id = `toast-${Date.now()}-${Math.random()}`;
      const duration = action ? 6500 : 4000;
      setToasts((prev) => [...prev, { id, type, title, description, action }]);
      scheduleToastRemoval(id, duration);
    },
    [scheduleToastRemoval]
  );

  const pauseToast = useCallback((id: string) => {
    const entry = toastTimersRef.current.get(id);
    if (entry?.timer) {
      clearTimeout(entry.timer);
      entry.timer = null;
    }
  }, []);

  const resumeToast = useCallback(
    (id: string) => {
      const entry = toastTimersRef.current.get(id);
      if (entry && entry.timer === null) {
        scheduleToastRemoval(id, entry.duration);
      }
    },
    [scheduleToastRemoval]
  );

  const dismissToast = useCallback((id: string) => {
    const entry = toastTimersRef.current.get(id);
    if (entry?.timer) clearTimeout(entry.timer);
    toastTimersRef.current.delete(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Listen for storage quota warnings
  useEffect(() => {
    const handleStorageError = (ev: Event) => {
      const detail = (ev as CustomEvent<{ message?: string }>).detail;
      addToast('error', 'Speicherwarnung', detail?.message || 'Speicherfehler im Browser.');
    };
    window.addEventListener('omnilist:storage-error', handleStorageError);
    return () => window.removeEventListener('omnilist:storage-error', handleStorageError);
  }, [addToast]);

  const refreshFromStorage = useCallback(() => {
    const loaded = getStoredMedia();
    setMedia(loaded);
    setSequels(getStoredSequels(loaded));
    setTrashCount(getStoredTrash().length);
    setCustomLists(getStoredCustomLists());
  }, []);

  // Initialize on mount
  useEffect(() => {
    const loadedMedia = getStoredMedia();
    const loadedSequels = getStoredSequels(loadedMedia);
    setTrashCount(getStoredTrash().length);

    // Collect all custom lists from stored list registry + existing items
    const storedLists = getStoredCustomLists();
    const listSet = new Set(storedLists);
    for (const m of loadedMedia) {
      m.customLists?.forEach((l) => listSet.add(l));
    }
    const mergedLists = Array.from(listSet);
    if (mergedLists.length !== storedLists.length) {
      saveStoredCustomLists(mergedLists);
    }
    setCustomLists(mergedLists);

    // Auto-backfill Metacritic scores, known series info, and Live-Service game status
    let hasBackfill = false;
    const backfilledMedia = loadedMedia.map((item) => {
      let updatedItem = item;
      if (item.type === 'game') {
        const isLive = isLiveServiceGame(item);
        if (isLive && item.status !== 'planned' && item.status !== 'in_progress' && item.status !== 'not_interested') {
          hasBackfill = true;
          updatedItem = { ...updatedItem, status: 'in_progress' };
        }
        if (item.publisher && !item.gameConnection?.platform) {
          const match = item.publisher.match(/PlayStation\s*\(([^)]+)\)/i);
          if (match && match[1]) {
            hasBackfill = true;
            updatedItem = {
              ...updatedItem,
              gameConnection: {
                ...(updatedItem.gameConnection || { service: 'psn', serviceName: 'PlayStation Network' }),
                platform: match[1].trim(),
              },
            };
          }
        }
        if (!item.metacritic || item.metacritic <= 0) {
          const score = getMediaMetacriticScore(updatedItem);
          if (score !== null) {
            hasBackfill = true;
            updatedItem = { ...updatedItem, metacritic: score };
          }
        }
      } else if (item.type === 'show') {
        const known = getKnownSeriesInfo(item.title);
        if (known) {
          const needsFix =
            !item.progress.totalSeasons ||
            item.progress.totalSeasons !== known.totalSeasons ||
            item.progress.total === 10 ||
            !item.progress.total ||
            item.progress.total !== known.totalEpisodes;
          if (needsFix) {
            hasBackfill = true;
            const isCompleted = item.status === 'completed';
            updatedItem = {
              ...updatedItem,
              progress: {
                ...updatedItem.progress,
                totalSeasons: known.totalSeasons,
                total: known.totalEpisodes,
                current: isCompleted ? known.totalEpisodes : updatedItem.progress.current,
                currentSeason: updatedItem.progress.currentSeason || 1,
                seasons: known.seasons || updatedItem.progress.seasons,
              },
            };
          }
        }
      }
      return updatedItem;
    });

    let activeMedia = hasBackfill ? backfilledMedia : loadedMedia;
    if (hasBackfill) {
      saveStoredMedia(activeMedia);
    }

    // Einmalige Bestandsbereinigung: Duplikate zusammenführen & Non-Game-Tools (3DMark etc.) in Papierkorb verschieben
    if (safeGetItem(STORAGE_DEDUP_CLEANUP_VERSION_KEY) !== 'done') {
      const { cleanedMedia, mergedDuplicatesCount, trashedTools } = cleanupExistingGamesLibrary(activeMedia);
      if (mergedDuplicatesCount > 0 || trashedTools.length > 0) {
        activeMedia = cleanedMedia;
        saveStoredMedia(activeMedia);
        if (trashedTools.length > 0) {
          const existingTrash = getStoredTrash();
          const newTrashEntries: TrashItem[] = trashedTools.map((tool) => ({
            id: tool.id,
            itemType: 'media',
            item: tool,
            deletedAt: new Date().toISOString(),
          }));
          saveStoredTrash([...newTrashEntries, ...existingTrash]);
          setTrashCount(existingTrash.length + newTrashEntries.length);
        }
        const summaryParts: string[] = [];
        if (mergedDuplicatesCount > 0) {
          summaryParts.push(`${mergedDuplicatesCount} doppelte Spiele zusammengeführt`);
        }
        if (trashedTools.length > 0) {
          summaryParts.push(`${trashedTools.length} Tools/Software in den Papierkorb verschoben`);
        }
        addToast('info', 'Sammlung aufgeräumt', summaryParts.join(', ') + '.');
      }
      safeSetItem(STORAGE_DEDUP_CLEANUP_VERSION_KEY, 'done');
    }

    setMedia(activeMedia);

    const cleanedSequels = cleanStaleSequels(loadedSequels, activeMedia);
    if (cleanedSequels.length !== loadedSequels.length) {
      saveStoredSequels(cleanedSequels, activeMedia);
    }
    setSequels(cleanedSequels);
    setIsLoaded(true);

    let cancelled = false;
    const controller = new AbortController();

    // Silent background auto-sync for ALL connected game accounts (Steam + PSN + GOG)
    runBackgroundAutoSync(
      activeMedia,
      cleanedSequels,
      (syncedMedia, summary) => {
        if (cancelled) return;
        setMedia(syncedMedia);
        addToast('info', 'Hintergrund-Sync', summary);
      },
      (notice) => {
        if (cancelled) return;
        addToast('warning', 'Sync-Hinweis', notice);
      }
    );

    // Opt-in background Cloud-Sync Pull on startup
    runBackgroundCloudPull(activeMedia, cleanedSequels, (mergedMedia, mergedSequels, summary) => {
      if (cancelled) return;
      skipNextCloudPushRef.current = true;
      setMedia(mergedMedia);
      setSequels(mergedSequels);
      addToast('info', 'Cloud-Sync', summary);
    });

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !cancelled) {
        runBackgroundAutoSync(
          getStoredMedia(),
          getStoredSequels(getStoredMedia()),
          (syncedMedia, summary) => {
            if (cancelled) return;
            setMedia(syncedMedia);
            addToast('info', 'Hintergrund-Sync', summary);
          }
        );
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Background enrichment for games missing Metacritic score & books missing real cover art
    const unratedGames = activeMedia.filter(
      (m) => m.type === 'game' && (!m.metacritic || m.metacritic <= 0)
    );
    const booksNeedingCovers = activeMedia.filter(
      (m) =>
        m.type === 'book' &&
        (!m.coverUrl ||
          m.coverUrl.startsWith('data:image/svg+xml') ||
          m.coverUrl.includes('covers.openlibrary.org/b/isbn/'))
    );
    if (unratedGames.length > 0 || booksNeedingCovers.length > 0) {
      Promise.all([
        ...unratedGames.slice(0, 8).map(async (g) => {
          try {
            const query = new URLSearchParams({
              type: 'game',
              title: g.title,
              ...(g.external_id ? { externalId: g.external_id } : {}),
            });
            const res = await fetch(`/api/enrich?${query.toString()}`, {
              signal: controller.signal,
            });
            if (cancelled) return;
            if (res.ok) {
              const data = await res.json();
              if (cancelled) return;
              if (data?.metacritic || data?.communityRating) {
                const updates: Partial<MediaItem> = {};
                if (data.metacritic) updates.metacritic = data.metacritic;
                if (data.communityRating && !g.communityRating) {
                  updates.communityRating = data.communityRating;
                  if (data.communityRatingsCount) updates.communityRatingsCount = data.communityRatingsCount;
                }
                const updated = updateMediaItem(g.id, updates);
                if (updated && !cancelled) {
                  setMedia((prev) => prev.map((item) => (item.id === g.id ? updated : item)));
                }
              }
            }
          } catch {
            // ignore optional background enrichment error / abort
          }
        }),
        ...booksNeedingCovers.slice(0, 8).map(async (b) => {
          try {
            const query = new URLSearchParams({
              type: 'book',
              title: b.title,
              ...(b.isbn ? { isbn: b.isbn } : {}),
            });
            const res = await fetch(`/api/enrich?${query.toString()}`, {
              signal: controller.signal,
            });
            if (cancelled || !res.ok) return;
            const data = await res.json();
            if (cancelled || !data?.coverUrl) return;
            const updated = updateMediaItem(b.id, { coverUrl: data.coverUrl });
            if (updated && !cancelled) {
              setMedia((prev) => prev.map((item) => (item.id === b.id ? updated : item)));
            }
          } catch {
            // ignore optional background cover backfill error
          }
        }),
      ]);
    }

    return () => {
      cancelled = true;
      controller.abort();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [addToast]);

  // Opt-in debounced background Cloud-Sync Push on local media changes
  useEffect(() => {
    if (!isLoaded) return;
    if (skipNextCloudPushRef.current) {
      skipNextCloudPushRef.current = false;
      return;
    }
    if (cloudPushTimerRef.current) clearTimeout(cloudPushTimerRef.current);
    cloudPushTimerRef.current = setTimeout(() => {
      runBackgroundCloudPush(media, sequels);
    }, 4000);
    return () => {
      if (cloudPushTimerRef.current) clearTimeout(cloudPushTimerRef.current);
    };
  }, [media, sequels, isLoaded]);

  const unownedSequels = useMemo(() => {
    return cleanStaleSequels(sequels, media);
  }, [sequels, media]);

  const addMedia = useCallback(
    (newItemData: Omit<MediaItem, 'id' | 'createdAt' | 'updatedAt'>): MediaItem => {
      const created = addMediaItem(newItemData);
      const updatedMedia = [created, ...media];
      setMedia(updatedMedia);

      if (created.customLists && created.customLists.length > 0) {
        const nextLists = Array.from(new Set([...customLists, ...created.customLists]));
        if (nextLists.length !== customLists.length) {
          setCustomLists(nextLists);
          saveStoredCustomLists(nextLists);
        }
      }

      if (created.external_id || created.title) {
        dismissSequel(created.id, created.external_id, created.title);
      }
      setSequels((prev) => {
        const filtered = prev.filter((s) => !isSequelInLibrary(s, updatedMedia) && !isSequelDismissed(s));
        if (filtered.length !== prev.length) {
          saveStoredSequels(filtered, updatedMedia);
        }
        return filtered;
      });

      const isGame = created.type === 'game';
      const is100 = created.gameTracker?.completionist100;
      const isAchievements = Boolean(
        created.gameTracker?.allAchievementsCompleted ||
          (created.gameTracker?.achievements &&
            created.gameTracker.achievements.total > 0 &&
            created.gameTracker.achievements.current >= created.gameTracker.achievements.total)
      );

      let statusLabel = 'deiner Mediensammlung';
      if (isGame && isAchievements) statusLabel = '„Alle Erfolge“';
      else if (isGame && is100) statusLabel = '„100% Meisterung“';
      else if (created.status === 'in_progress') statusLabel = '„Gerade dabei“';
      else if (created.status === 'planned') statusLabel = '„Geplant“';
      else if (created.status === 'completed') statusLabel = '„Beendet“';
      else if (created.status === 'paused') statusLabel = '„Pausiert“';
      else if (created.status === 'live_service') statusLabel = '„Live-Service“';
      else if (created.status === 'dropped') statusLabel = '„Abgebrochen“';
      else if (created.status === 'not_interested') statusLabel = '„Kein Interesse“';

      addToast('success', 'Hinzugefügt!', `"${created.title}" wurde zu ${statusLabel} hinzugefügt.`);
      return created;
    },
    [media, customLists, addToast]
  );

  const saveEdit = useCallback(
    (id: string, updates: Partial<MediaItem>, options?: { silent?: boolean }): MediaItem | null => {
      const updated = updateMediaItem(id, updates);
      if (updated) {
        setMedia((prev) => prev.map((m) => (m.id === id ? updated : m)));
        if (updated.customLists && updated.customLists.length > 0) {
          const nextLists = Array.from(new Set([...customLists, ...updated.customLists]));
          if (nextLists.length !== customLists.length) {
            setCustomLists(nextLists);
            saveStoredCustomLists(nextLists);
          }
        }
        if (!options?.silent) {
          addToast('success', `Änderungen gespeichert: ${updated.title}`);
        }
      }
      return updated;
    },
    [customLists, addToast]
  );

  const deleteMedia = useCallback(
    (id: string, options?: { silent?: boolean }) => {
      const target = media.find((m) => m.id === id);
      deleteMediaItem(id);
      setMedia((prev) => prev.filter((m) => m.id !== id));
      setTrashCount(getStoredTrash().length);
      setSequels((prev) =>
        prev.filter(
          (s) =>
            s.parentMediaId !== id &&
            (!target || s.parentMediaTitle.trim().toLowerCase() !== target.title.trim().toLowerCase())
        )
      );
      if (target && !options?.silent) {
        addToast(
          'info',
          'In den Papierkorb verschoben',
          `"${target.title}" kann jederzeit wiederhergestellt werden.`,
          {
            label: 'Rückgängig',
            onClick: () => {
              const restored = restoreTrashItem(target.id);
              if (restored) {
                const restoredList = getStoredMedia();
                setMedia(restoredList);
                setSequels(getStoredSequels(restoredList));
                setTrashCount(getStoredTrash().length);
                addToast('success', 'Wiederhergestellt', `"${restored.title}" ist wieder in der Sammlung.`);
              }
            },
          }
        );
      }
    },
    [media, addToast]
  );

  const quickIncrement = useCallback(
    (id: string, customAmount?: number, options?: { silent?: boolean }): MediaItem | null => {
      const item = media.find((m) => m.id === id);
      if (!item) return null;

      if (item.type === 'game') {
        const step = customAmount ?? 1;
        const currentHours = item.gameTracker?.playtimeHours ?? item.progress.current;
        const nextHours = currentHours + step;
        const updated = updateMediaItem(id, {
          progress: { ...item.progress, current: nextHours, total: undefined },
          gameTracker: { ...(item.gameTracker || {}), playtimeHours: nextHours },
          status: item.status === 'planned' ? 'in_progress' : item.status,
        });
        if (updated) {
          setMedia((prev) => prev.map((m) => (m.id === id ? updated : m)));
          if (!options?.silent) {
            addToast('success', `${item.title}: +${step} Std. Spielzeit`, `${nextHours} Std. insgesamt geloggt`, {
              label: 'Rückgängig',
              onClick: () => {
                const reverted = updateMediaItem(id, {
                  progress: item.progress,
                  gameTracker: item.gameTracker,
                  status: item.status,
                });
                if (reverted) {
                  setMedia((prev) => prev.map((m) => (m.id === id ? reverted : m)));
                }
              },
            });
          }
        }
        return updated;
      }

      const total = item.progress.total;
      if (total && total > 0 && item.progress.current >= total) {
        if (!options?.silent) {
          addToast('info', item.title, 'Bereits alle Einheiten abgeschlossen!');
        }
        return null;
      }

      const defaultInc = getUnitIncrement(item.type, item.progress.unit);
      const step = customAmount ?? defaultInc.amount;
      const nextCurrent = item.progress.current + step;
      const newCurrent = total && total > 0 ? Math.min(total, nextCurrent) : nextCurrent;
      const isNowCompleted = total ? newCurrent >= total : false;

      const updated = updateMediaItem(id, {
        progress: { ...item.progress, current: newCurrent },
        status: isNowCompleted
          ? 'completed'
          : item.status === 'planned'
          ? 'in_progress'
          : item.status,
      });

      if (updated) {
        setMedia((prev) => prev.map((m) => (m.id === id ? updated : m)));
        if (!options?.silent) {
          addToast(
            'success',
            `${item.title}: ${customAmount ? `+${step}` : defaultInc.label}`,
            isNowCompleted ? 'Status automatisch auf "Beendet" gesetzt!' : undefined,
            {
              label: 'Rückgängig',
              onClick: () => {
                const reverted = updateMediaItem(id, {
                  progress: item.progress,
                  status: item.status,
                });
                if (reverted) {
                  setMedia((prev) => prev.map((m) => (m.id === id ? reverted : m)));
                }
              },
            }
          );
        }
      }
      return updated;
    },
    [media, addToast]
  );

  const quickDecrement = useCallback(
    (id: string, customAmount?: number): MediaItem | null => {
      const item = media.find((m) => m.id === id);
      if (!item) return null;

      if (item.type === 'game') {
        const currentHours = item.gameTracker?.playtimeHours ?? item.progress.current;
        if (currentHours <= 0) return null;
        const step = customAmount ?? 1;
        const nextHours = Math.max(0, currentHours - step);
        const updated = updateMediaItem(id, {
          progress: { ...item.progress, current: nextHours, total: undefined },
          gameTracker: { ...(item.gameTracker || {}), playtimeHours: nextHours },
        });
        if (updated) {
          setMedia((prev) => prev.map((m) => (m.id === id ? updated : m)));
        }
        return updated;
      }

      if (item.progress.current <= 0) return null;
      const step = customAmount ?? getUnitIncrement(item.type, item.progress.unit).amount;
      const total = item.progress.total || 0;
      const newCurrent = Math.max(0, item.progress.current - step);
      const updated = updateMediaItem(id, {
        progress: { ...item.progress, current: newCurrent },
        status:
          item.status === 'completed' && ((total > 0 && newCurrent < total) || total === 0)
            ? 'in_progress'
            : item.status,
      });
      if (updated) {
        setMedia((prev) => prev.map((m) => (m.id === id ? updated : m)));
      }
      return updated;
    },
    [media]
  );

  const updateStatus = useCallback(
    (id: string, newStatus: MediaStatus, options?: { silent?: boolean }): MediaItem | null => {
      const item = media.find((m) => m.id === id);
      if (!item) return null;

      const isLive = isLiveServiceGame(item);
      const effectiveStatus: MediaStatus = isLive
        ? newStatus === 'planned' || newStatus === 'not_interested'
          ? newStatus
          : 'in_progress'
        : newStatus;
      const isCompleted = !isLive && effectiveStatus === 'completed';
      const total = item.progress?.total;

      const updated = updateMediaItem(id, {
        status: effectiveStatus,
        progress: isCompleted && total && total > 0 ? { ...item.progress, current: total } : item.progress,
      });

      if (updated) {
        setMedia((prev) => prev.map((m) => (m.id === id ? updated : m)));
        if (!options?.silent) {
          addToast(
            'info',
            `Status aktualisiert: ${updated.title}`,
            effectiveStatus === 'dropped'
              ? 'Medium als abgebrochen markiert.'
              : effectiveStatus === 'not_interested'
              ? 'Medium als „Kein Interesse“ markiert.'
              : isCompleted && total
              ? `Alle ${total} Einheiten als abgeschlossen markiert.`
              : undefined
          );
        }
      }
      return updated;
    },
    [media, addToast]
  );

  const toggleOwned = useCallback(
    (id: string, options?: { silent?: boolean }): MediaItem | null => {
      const item = media.find((m) => m.id === id);
      if (!item) return null;
      const newOwned = !item.isOwned;
      const updated = updateMediaItem(id, { isOwned: newOwned });
      if (updated) {
        setMedia((prev) => prev.map((m) => (m.id === id ? updated : m)));
        if (!options?.silent) {
          addToast(
            'info',
            newOwned ? 'Im Besitz' : 'Besitzstatus entfernt',
            `${item.title} ${newOwned ? 'als gekauft markiert' : 'nicht mehr als gekauft markiert'}`
          );
        }
      }
      return updated;
    },
    [media, addToast]
  );

  const toggleLiveService = useCallback(
    (id: string, options?: { silent?: boolean }): MediaItem | null => {
      const item = media.find((m) => m.id === id);
      if (!item) return null;
      const nextIsLive = !isLiveServiceGame(item);
      const newStatus: MediaStatus =
        item.status === 'planned' || item.status === 'not_interested' ? item.status : 'in_progress';
      const updated = updateMediaItem(id, {
        isLiveService: nextIsLive,
        status: nextIsLive ? newStatus : item.status,
        gameTracker: {
          ...(item.gameTracker || {}),
          isLiveService: nextIsLive,
          storyCompleted: nextIsLive ? false : item.gameTracker?.storyCompleted,
        },
      });
      if (updated) {
        setMedia((prev) => prev.map((m) => (m.id === id ? updated : m)));
        if (!options?.silent) {
          addToast('info', item.title, nextIsLive ? 'Als Live-Service-Spiel markiert' : 'Live-Service-Modus deaktiviert');
        }
      }
      return updated;
    },
    [media, addToast]
  );

  const toggleGameStory = useCallback(
    (id: string, options?: { silent?: boolean }): MediaItem | null => {
      const item = media.find((m) => m.id === id);
      if (!item || isLiveServiceGame(item)) return null;
      const newStory = !item.gameTracker?.storyCompleted;
      const updated = updateMediaItem(id, {
        gameTracker: { ...(item.gameTracker || {}), storyCompleted: newStory },
        status: newStory ? 'completed' : item.status,
      });
      if (updated) {
        setMedia((prev) => prev.map((m) => (m.id === id ? updated : m)));
        if (!options?.silent) {
          addToast('info', item.title, newStory ? 'Hauptstory als beendet markiert' : 'Story-Status auf offen gesetzt');
        }
      }
      return updated;
    },
    [media, addToast]
  );

  const toggleGame100 = useCallback(
    (id: string, options?: { silent?: boolean }): MediaItem | null => {
      const item = media.find((m) => m.id === id);
      if (!item) return null;
      const isLive = isLiveServiceGame(item);
      const new100 = !item.gameTracker?.completionist100;
      const updated = updateMediaItem(id, {
        gameTracker: {
          ...(item.gameTracker || {}),
          completionist100: new100,
          storyCompleted: isLive ? false : new100 ? true : item.gameTracker?.storyCompleted,
        },
        status: !isLive && new100 ? 'completed' : item.status,
      });
      if (updated) {
        setMedia((prev) => prev.map((m) => (m.id === id ? updated : m)));
        if (!options?.silent) {
          addToast('info', item.title, new100 ? '100%-Meisterung erreicht!' : '100%-Status zurückgesetzt');
        }
      }
      return updated;
    },
    [media, addToast]
  );

  const toggleGameAchievements = useCallback(
    (id: string, options?: { silent?: boolean }): MediaItem | null => {
      const item = media.find((m) => m.id === id);
      if (!item) return null;
      const isLive = isLiveServiceGame(item);
      const isCurrentlyDone = Boolean(
        item.gameTracker?.allAchievementsCompleted ||
          (item.gameTracker?.achievements &&
            item.gameTracker.achievements.total > 0 &&
            item.gameTracker.achievements.current >= item.gameTracker.achievements.total)
      );
      const newDone = !isCurrentlyDone;
      const updated = updateMediaItem(id, {
        gameTracker: {
          ...(item.gameTracker || {}),
          allAchievementsCompleted: newDone,
          achievements: item.gameTracker?.achievements
            ? {
                ...item.gameTracker.achievements,
                current: newDone ? item.gameTracker.achievements.total : item.gameTracker.achievements.current,
              }
            : undefined,
          completionist100: newDone ? true : item.gameTracker?.completionist100,
          storyCompleted: isLive ? false : newDone ? true : item.gameTracker?.storyCompleted,
        },
        status: !isLive && newDone ? 'completed' : item.status,
      });
      if (updated) {
        setMedia((prev) => prev.map((m) => (m.id === id ? updated : m)));
        if (!options?.silent) {
          addToast(
            'info',
            item.title,
            newDone ? 'Alle Erfolge als freigeschaltet markiert' : 'Erfolgs-Status zurückgesetzt'
          );
        }
      }
      return updated;
    },
    [media, addToast]
  );

  const setRating = useCallback(
    (id: string, ratingValue: number): MediaItem | null => {
      const item = media.find((m) => m.id === id);
      if (!item) return null;
      const newRating = ratingValue <= 0 || item.rating === ratingValue ? undefined : ratingValue;
      const updated = updateMediaItem(id, { rating: newRating });
      if (updated) {
        setMedia((prev) => prev.map((m) => (m.id === id ? updated : m)));
      }
      return updated;
    },
    [media]
  );

  const saveNotes = useCallback((id: string, notes: string): MediaItem | null => {
    const updated = updateMediaItem(id, { notes: notes.trim() || undefined });
    if (updated) {
      setMedia((prev) => prev.map((m) => (m.id === id ? updated : m)));
    }
    return updated;
  }, []);

  // Bulk Actions
  const bulkUpdateStatus = useCallback(
    (ids: string[], newStatus: MediaStatus) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      const affectedBefore = new Map(media.filter((m) => idSet.has(m.id)).map((m) => [m.id, m]));
      const next = media.map((m) => {
        if (!idSet.has(m.id)) return m;
        const isLive = isLiveServiceGame(m);
        const resolvedStatus: MediaStatus = isLive
          ? newStatus === 'planned' || newStatus === 'not_interested'
            ? newStatus
            : 'in_progress'
          : newStatus;
        const total = m.progress?.total;
        return {
          ...m,
          status: resolvedStatus,
          progress:
            !isLive && resolvedStatus === 'completed' && total && total > 0
              ? { ...m.progress, current: total }
              : m.progress,
          updatedAt: new Date().toISOString(),
        };
      });
      saveStoredMedia(next);
      setMedia(next);
      addToast('success', `${ids.length} Einträge aktualisiert`, 'Status für Auswahl geändert.', {
        label: 'Rückgängig',
        onClick: () => {
          const latest = getStoredMedia();
          const restored = latest.map((m) => affectedBefore.get(m.id) ?? m);
          saveStoredMedia(restored);
          setMedia(restored);
        },
      });
    },
    [media, addToast]
  );

  const bulkSetOwned = useCallback(
    (ids: string[], isOwned: boolean) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      const affectedBefore = new Map(media.filter((m) => idSet.has(m.id)).map((m) => [m.id, m]));
      const next = media.map((m) =>
        idSet.has(m.id) ? { ...m, isOwned, updatedAt: new Date().toISOString() } : m
      );
      saveStoredMedia(next);
      setMedia(next);
      addToast(
        'success',
        `${ids.length} Einträge aktualisiert`,
        isOwned ? 'Als "Im Besitz" markiert.' : 'Besitz entfernt.',
        {
          label: 'Rückgängig',
          onClick: () => {
            const latest = getStoredMedia();
            const restored = latest.map((m) => affectedBefore.get(m.id) ?? m);
            saveStoredMedia(restored);
            setMedia(restored);
          },
        }
      );
    },
    [media, addToast]
  );

  const bulkAssignList = useCallback(
    (ids: string[], listName: string) => {
      const clean = listName.trim();
      if (!clean || ids.length === 0) return;
      const idSet = new Set(ids);
      const affectedBefore = new Map(media.filter((m) => idSet.has(m.id)).map((m) => [m.id, m]));
      const previousLists = customLists;
      const next = media.map((m) => {
        if (!idSet.has(m.id)) return m;
        const existing = m.customLists || [];
        if (existing.includes(clean)) return m;
        return { ...m, customLists: [...existing, clean], updatedAt: new Date().toISOString() };
      });
      saveStoredMedia(next);
      setMedia(next);
      const nextLists = Array.from(new Set([...customLists, clean]));
      if (nextLists.length !== customLists.length) {
        setCustomLists(nextLists);
        saveStoredCustomLists(nextLists);
      }
      addToast('success', `Liste "${clean}"`, `${ids.length} Einträge zur Liste hinzugefügt.`, {
        label: 'Rückgängig',
        onClick: () => {
          const latest = getStoredMedia();
          const restored = latest.map((m) => affectedBefore.get(m.id) ?? m);
          saveStoredMedia(restored);
          setMedia(restored);
          setCustomLists(previousLists);
          saveStoredCustomLists(previousLists);
        },
      });
    },
    [media, customLists, addToast]
  );

  const bulkDeleteMedia = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      const deletedItems = media.filter((m) => idSet.has(m.id));
      const previousSequels = sequels;
      const previousTrash = getStoredTrash();
      const previousDeletedKeys = getDeletedGameKeys();
      for (const id of ids) {
        deleteMediaItem(id);
      }
      const next = getStoredMedia();
      setMedia(next);
      setSequels(getStoredSequels(next));
      setTrashCount(getStoredTrash().length);
      addToast('info', 'In den Papierkorb verschoben', `${ids.length} Einträge wurden in den Papierkorb verschoben.`, {
        label: 'Rückgängig',
        onClick: () => {
          const latest = getStoredMedia();
          const existingIds = new Set(latest.map((m) => m.id));
          const toRestore = deletedItems.filter((m) => !existingIds.has(m.id));
          const restored = [...toRestore, ...latest];
          saveStoredMedia(restored);
          setMedia(restored);
          saveStoredSequels(previousSequels, restored);
          setSequels(previousSequels);
          saveStoredTrash(previousTrash);
          setTrashCount(previousTrash.length);
          saveDeletedGameKeys(previousDeletedKeys);
        },
      });
    },
    [media, sequels, addToast]
  );

  // Custom Lists
  const createCustomList = useCallback(
    (name: string) => {
      const clean = name.trim();
      if (!clean) return;
      if (customLists.includes(clean)) {
        addToast('info', 'Liste existiert bereits', `Die Liste "${clean}" ist bereits vorhanden.`);
        return;
      }
      const next = [...customLists, clean];
      setCustomLists(next);
      saveStoredCustomLists(next);
      addToast('success', 'Liste erstellt', `Eigene Liste "${clean}" wurde angelegt.`);
    },
    [customLists, addToast]
  );

  const deleteCustomList = useCallback(
    (name: string) => {
      const previousLists = customLists;
      const affectedBefore = new Map(
        media.filter((m) => m.customLists?.includes(name)).map((m) => [m.id, m])
      );
      const nextLists = customLists.filter((l) => l !== name);
      setCustomLists(nextLists);
      saveStoredCustomLists(nextLists);
      const nextMedia = media.map((m) =>
        m.customLists?.includes(name)
          ? { ...m, customLists: m.customLists.filter((l) => l !== name), updatedAt: new Date().toISOString() }
          : m
      );
      saveStoredMedia(nextMedia);
      setMedia(nextMedia);
      addToast('info', 'Liste entfernt', `Liste "${name}" wurde gelöscht.`, {
        label: 'Rückgängig',
        onClick: () => {
          setCustomLists(previousLists);
          saveStoredCustomLists(previousLists);
          const latest = getStoredMedia();
          const restored = latest.map((m) => affectedBefore.get(m.id) ?? m);
          saveStoredMedia(restored);
          setMedia(restored);
        },
      });
    },
    [customLists, media, addToast]
  );

  const toggleItemCustomList = useCallback(
    (itemId: string, listName: string): MediaItem | null => {
      const clean = listName.trim();
      const item = media.find((m) => m.id === itemId);
      if (!item || !clean) return null;
      const current = item.customLists || [];
      const exists = current.includes(clean);
      const nextItemLists = exists ? current.filter((l) => l !== clean) : [...current, clean];
      const updated = updateMediaItem(itemId, { customLists: nextItemLists });
      if (updated) {
        setMedia((prev) => prev.map((m) => (m.id === itemId ? updated : m)));
        if (!exists && !customLists.includes(clean)) {
          const nextLists = [...customLists, clean];
          setCustomLists(nextLists);
          saveStoredCustomLists(nextLists);
        }
      }
      return updated;
    },
    [media, customLists]
  );

  // Sequel Radar Actions
  const acceptSequelItem = useCallback(
    (sequel: SequelNotification, targetStatus: MediaStatus = 'planned'): MediaItem => {
      const created = acceptSequel(sequel, targetStatus);
      const updatedMedia = [created, ...media];
      setMedia(updatedMedia);
      setSequels((prev) => {
        const filtered = prev.filter(
          (s) =>
            s.id !== sequel.id &&
            (!sequel.external_id || !s.external_id || s.external_id !== sequel.external_id) &&
            normalizeSequelMatchKey(s.sequelTitle) !== normalizeSequelMatchKey(sequel.sequelTitle) &&
            !isSequelInLibrary(s, updatedMedia) &&
            !isSequelDismissed(s)
        );
        saveStoredSequels(filtered, updatedMedia);
        return filtered;
      });
      addToast(
        'success',
        'Fortsetzung übernommen!',
        `"${created.title}" wurde zu "${targetStatus === 'in_progress' ? 'Gerade dabei' : 'Geplant'}" hinzugefügt.`
      );
      return created;
    },
    [media, addToast]
  );

  const dismissSequelItem = useCallback(
    (sequelOrId: SequelNotification | string) => {
      const sequelObj =
        typeof sequelOrId === 'object' ? sequelOrId : sequels.find((s) => s.id === sequelOrId);
      const previousSequels = sequels;
      const previousTrash = getStoredTrash();
      const previousDismissed = getDismissedSequelKeys();
      dismissSequel(sequelObj || sequelOrId);
      if (sequelObj) {
        addSequelToTrash(sequelObj);
        setTrashCount(getStoredTrash().length);
      }
      const targetId = typeof sequelOrId === 'string' ? sequelOrId : sequelOrId?.id;
      const targetTitle = sequelObj ? normalizeSequelMatchKey(sequelObj.sequelTitle) : '';
      setSequels((prev) => {
        const filtered = prev.filter((s) => {
          if (targetId && s.id === targetId) return false;
          if (targetTitle && normalizeSequelMatchKey(s.sequelTitle) === targetTitle) return false;
          return !isSequelDismissed(s);
        });
        saveStoredSequels(filtered, media);
        return filtered;
      });
      addToast(
        'info',
        'In den Papierkorb verschoben',
        `"${sequelObj?.sequelTitle || 'Fortsetzung'}" kann im Papierkorb wiederhergestellt werden.`,
        {
          label: 'Rückgängig',
          onClick: () => {
            saveStoredTrash(previousTrash);
            setTrashCount(previousTrash.length);
            clearDismissedSequels();
            if (previousDismissed.length > 0) {
              addDismissedSequelKey(previousDismissed);
            }
            saveStoredSequels(previousSequels, media);
            setSequels(previousSequels);
          },
        }
      );
    },
    [sequels, media, addToast]
  );

  const dismissAllSequelItems = useCallback(
    (list: SequelNotification[]) => {
      if (list.length === 0) return;
      const previousSequels = sequels;
      const previousTrash = getStoredTrash();
      const previousDismissed = getDismissedSequelKeys();
      for (const s of list) {
        addSequelToTrash(s);
      }
      dismissAllSequels(list);
      setSequels([]);
      saveStoredSequels([], media);
      setTrashCount(getStoredTrash().length);
      addToast(
        'info',
        'In den Papierkorb verschoben',
        `${list.length} Fortsetzungsvorschläge wurden in den Papierkorb verschoben.`,
        {
          label: 'Rückgängig',
          onClick: () => {
            saveStoredTrash(previousTrash);
            setTrashCount(previousTrash.length);
            clearDismissedSequels();
            if (previousDismissed.length > 0) {
              addDismissedSequelKey(previousDismissed);
            }
            saveStoredSequels(previousSequels, media);
            setSequels(previousSequels);
          },
        }
      );
    },
    [sequels, media, addToast]
  );

  const checkSequels = useCallback(async () => {
    if (isCheckingSequels) return;
    setIsCheckingSequels(true);
    addToast('info', 'Sequel Radar aktiv', 'Prüfe Kataloge auf neue Staffeln & Fortsetzungen...');
    try {
      const storedNow = getStoredMedia();
      const mediaToScan = storedNow.length > 0 ? storedNow : media;
      const dismissedKeys = getDismissedSequelKeys();
      const res = await fetch('/api/check-sequels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: mediaToScan, dismissedKeys }),
      });

      if (res.ok) {
        const data = await res.json();
        const detectedSequels: SequelNotification[] = data.sequels || [];
        const currentDismissed = new Set(getDismissedSequelKeys());
        const freshSequels = getStoredSequels(mediaToScan);
        const combined = [...detectedSequels, ...freshSequels];
        const merged = cleanStaleSequels(combined, mediaToScan, currentDismissed);

        const newCount = merged.filter((m) => !freshSequels.some((f) => f.id === m.id)).length;
        setSequels(merged);
        saveStoredSequels(merged, mediaToScan);

        if (newCount > 0) {
          addToast(
            'success',
            `${newCount} neue Fortsetzung(en) gefunden!`,
            'Der Radar hat neue Releases für deine Bibliothek erkannt.'
          );
        } else {
          addToast('info', 'Bibliothek aktuell', 'Keine neuen Fortsetzungen gefunden.');
        }
      } else {
        addToast('error', 'Sequel Radar Fehler', 'Die Fortsetzungsprüfung konnte nicht abgeschlossen werden.');
      }
    } catch (e) {
      console.error('Error during sequel check:', e);
      addToast('warning', 'Fehler beim Abgleich', 'Fortsetzungsprüfung konnte nicht abgeschlossen werden.');
    } finally {
      setIsCheckingSequels(false);
    }
  }, [isCheckingSequels, media, addToast]);

  const quickGamingSync = useCallback(
    async (onMissingAccounts?: () => void) => {
      if (isQuickGamingSyncing) return;

      if (!hasConnectedGamingAccounts()) {
        addToast(
          'info',
          'Keine Gaming-Accounts verknüpft',
          'Bitte hinterlege deine Steam-, PSN- oder GOG-Daten unter „Sync & Import“, um den Schnellabgleich zu nutzen.'
        );
        onMissingAccounts?.();
        return;
      }

      setIsQuickGamingSyncing(true);
      addToast('info', 'Gaming-Sync aktiv', 'Prüfe verknüpfte Plattformen auf neue Spiele, Spielzeiten & Erfolge...');
      try {
        const res = await runQuickGamingSync(media, unownedSequels);
        if (res.updatedCount > 0 || res.newGamesCount > 0) {
          setMedia(res.updatedMedia);
          setSequels(res.validSequels);
          addToast('success', 'Gaming-Sync erfolgreich', res.message);
        } else if (res.success) {
          addToast('info', 'Bibliotheken aktuell', res.message);
        } else {
          addToast('error', 'Gaming-Sync fehlgeschlagen', res.message);
        }
      } catch (err: any) {
        addToast('error', 'Fehler beim Gaming-Sync', err?.message || 'Verbindung fehlgeschlagen');
      } finally {
        setIsQuickGamingSyncing(false);
      }
    },
    [isQuickGamingSyncing, media, unownedSequels, addToast]
  );

  const applySync = useCallback(
    (syncedMedia: MediaItem[], syncedSequels?: SequelNotification[]) => {
      const { items: migratedMedia } = migrateMediaItems(syncedMedia);
      saveStoredMedia(migratedMedia);
      setMedia(migratedMedia);

      const listSet = new Set(customLists);
      migratedMedia.forEach((m) => m.customLists?.forEach((l) => listSet.add(l)));
      const nextLists = Array.from(listSet);
      if (nextLists.length !== customLists.length) {
        setCustomLists(nextLists);
        saveStoredCustomLists(nextLists);
      }

      if (syncedSequels && syncedSequels.length > 0) {
        const validSequels = syncedSequels.filter(
          (s) => !isSequelInLibrary(s, migratedMedia) && !isSequelDismissed(s)
        );
        saveStoredSequels(validSequels, migratedMedia);
        setSequels(validSequels);
      }
    },
    [customLists]
  );

  const resetLibrary = useCallback(() => {
    const reset = resetLibraryToDefault();
    setMedia(reset.media);
    setSequels(reset.sequels);
    setTrashCount(0);
    setCustomLists([]);
    saveStoredCustomLists([]);
    addToast('info', 'Sammlung geleert', 'Deine Mediensammlung wurde vollständig zurückgesetzt.');
  }, [addToast]);

  const unlinkGamePlatform = useCallback(
    (
      itemId: string,
      service: ConnectedGameService,
      serviceId?: string,
      platform?: string
    ): MediaItem | null => {
      const updated = removePlatformConnectionFromItem(itemId, service, serviceId, platform);
      if (updated) {
        setMedia((prev) => prev.map((m) => (m.id === itemId ? updated : m)));
        addToast(
          'info',
          'Plattform getrennt',
          `${platform || service.toUpperCase()} wurde von „${updated.title}“ entfernt und für künftige Syncs ignoriert.`
        );
      }
      return updated;
    },
    [addToast]
  );

  const handleItemRestored = useCallback(() => {
    const loaded = getStoredMedia();
    setMedia(loaded);
    setTrashCount(getStoredTrash().length);
  }, []);

  const handleSequelRestored = useCallback(() => {
    setSequels(getStoredSequels(media));
    setTrashCount(getStoredTrash().length);
  }, [media]);

  const handleAllRestored = useCallback(() => {
    const loaded = getStoredMedia();
    setMedia(loaded);
    setSequels(getStoredSequels(loaded));
    setTrashCount(0);
  }, []);

  const value = useMemo<LibraryContextValue>(
    () => ({
      media,
      sequels,
      unownedSequels,
      trashCount,
      customLists,
      isLoaded,
      isCheckingSequels,
      isQuickGamingSyncing,
      toasts,
      addToast,
      dismissToast,
      refreshFromStorage,
      addMedia,
      saveEdit,
      deleteMedia,
      unlinkGamePlatform,
      quickIncrement,
      quickDecrement,
      updateStatus,
      toggleOwned,
      toggleLiveService,
      toggleGameStory,
      toggleGame100,
      toggleGameAchievements,
      setRating,
      saveNotes,
      bulkUpdateStatus,
      bulkSetOwned,
      bulkAssignList,
      bulkDeleteMedia,
      createCustomList,
      deleteCustomList,
      toggleItemCustomList,
      acceptSequelItem,
      dismissSequelItem,
      dismissAllSequelItems,
      checkSequels,
      quickGamingSync,
      applySync,
      resetLibrary,
      handleItemRestored,
      handleSequelRestored,
      handleAllRestored,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      media,
      sequels,
      unownedSequels,
      trashCount,
      customLists,
      isLoaded,
      isCheckingSequels,
      isQuickGamingSyncing,
      addToast,
      dismissToast,
      refreshFromStorage,
      addMedia,
      saveEdit,
      deleteMedia,
      unlinkGamePlatform,
      quickIncrement,
      quickDecrement,
      updateStatus,
      toggleOwned,
      toggleLiveService,
      toggleGameStory,
      toggleGame100,
      toggleGameAchievements,
      setRating,
      saveNotes,
      bulkUpdateStatus,
      bulkSetOwned,
      bulkAssignList,
      bulkDeleteMedia,
      createCustomList,
      deleteCustomList,
      toggleItemCustomList,
      acceptSequelItem,
      dismissSequelItem,
      dismissAllSequelItems,
      checkSequels,
      quickGamingSync,
      applySync,
      resetLibrary,
      handleItemRestored,
      handleSequelRestored,
      handleAllRestored,
    ]
  );

  return (
    <LibraryContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} onPause={pauseToast} onResume={resumeToast} />
    </LibraryContext.Provider>
  );
};

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) {
    throw new Error('useLibrary must be used within a LibraryProvider');
  }
  return ctx;
}
