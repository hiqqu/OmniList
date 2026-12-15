'use client';

import React, { useState, useEffect } from 'react';
import {
  RefreshCw,
  Gamepad2,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  Eye,
  EyeOff,
  CheckCircle2,
  Edit2,
  Unlink,
} from 'lucide-react';
import { MediaItem, SequelNotification } from '@/types/media';
import { cn } from '@/lib/utils';
import { getDeletedGameKeys, clearDeletedGameKeys, safeGetItem, safeSetItem } from '@/lib/storage';
import {
  isAutoSyncEnabled,
  setAutoSyncEnabled,
  getLastGamingSyncMap,
  recordGamingSyncTimestamps,
} from '@/lib/auto-sync';
import { isSequelInLibrary, isSequelDismissed } from '@/lib/sequels';
import {
  STORAGE_STEAM_INPUT_KEY,
  STORAGE_STEAM_ONLY_PLAYED_KEY,
  STORAGE_PSN_NPSSO_KEY,
  STORAGE_GOG_USER_KEY,
  STORAGE_GOG_TOKEN_KEY,
  syncSteamAccount,
  syncPsnAccount,
  mergeGogGamesIntoMedia,
  runQuickGamingSync,
} from '@/lib/gaming-sync';

interface GamingSyncTabProps {
  media: MediaItem[];
  sequels: SequelNotification[];
  initialSubTab?: 'steam' | 'psn' | 'gog';
  onApplySync: (media: MediaItem[], sequels?: SequelNotification[]) => void;
  setFeedback: (fb: { type: 'success' | 'error' | 'info'; message: string } | null) => void;
  addToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

export const GamingSyncTab: React.FC<GamingSyncTabProps> = ({
  media,
  sequels,
  initialSubTab,
  onApplySync,
  setFeedback,
  addToast,
}) => {
  const [gamingSubTab, setGamingSubTab] = useState<'steam' | 'psn' | 'gog'>(initialSubTab || 'steam');
  const [deletedGamesCount, setDeletedGamesCount] = useState(0);
  const [autoSyncEnabledState, setAutoSyncEnabledState] = useState(true);
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [syncTimestamps, setSyncTimestamps] = useState<Record<string, number>>({});
  const [editingPlatform, setEditingPlatform] = useState<'steam' | 'psn' | 'gog' | null>(null);
  const [confirmUnlinkPlatform, setConfirmUnlinkPlatform] = useState<'steam' | 'psn' | 'gog' | null>(null);
  const [confirmClearIgnore, setConfirmClearIgnore] = useState(false);
  const [savedState, setSavedState] = useState<{ steam: boolean; psn: boolean; gog: boolean }>({
    steam: false,
    psn: false,
    gog: false,
  });

  // Steam
  const [steamInput, setSteamInput] = useState('');
  const [steamProfile, setSteamProfile] = useState<{ personaname: string; avatar?: string } | null>(null);
  const [steamOnlyPlayed, setSteamOnlyPlayed] = useState(true);
  const [isSteamLoading, setIsSteamLoading] = useState(false);

  // PSN
  const [psnNpsso, setPsnNpsso] = useState('');
  const [showPsnNpsso, setShowPsnNpsso] = useState(false);
  const [isPsnExpired, setIsPsnExpired] = useState(false);
  const [isPsnLoading, setIsPsnLoading] = useState(false);

  // GOG
  const [gogUsername, setGogUsername] = useState('');
  const [gogCode, setGogCode] = useState('');
  const [showGogCode, setShowGogCode] = useState(false);
  const [isGogExpired, setIsGogExpired] = useState(false);
  const [isGogLoading, setIsGogLoading] = useState(false);

  useEffect(() => {
    if (initialSubTab) setGamingSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    setDeletedGamesCount(getDeletedGameKeys().length);
    setAutoSyncEnabledState(isAutoSyncEnabled());
    setSyncTimestamps(getLastGamingSyncMap());
    const savedSteam = safeGetItem(STORAGE_STEAM_INPUT_KEY) || '';
    setSteamInput(savedSteam);

    const storedOnlyPlayed = safeGetItem(STORAGE_STEAM_ONLY_PLAYED_KEY);
    if (storedOnlyPlayed !== null) {
      setSteamOnlyPlayed(storedOnlyPlayed === 'true');
    }

    const savedPsn = safeGetItem(STORAGE_PSN_NPSSO_KEY) || '';
    setPsnNpsso(savedPsn);
    const savedPsnTime = safeGetItem('omnilist_psn_saved_at_v1');
    if (savedPsn && savedPsnTime) {
      const daysOld = Math.floor((Date.now() - parseInt(savedPsnTime, 10)) / (1000 * 60 * 60 * 24));
      if (daysOld >= 55) setIsPsnExpired(true);
    }

    const savedGogUser = safeGetItem(STORAGE_GOG_USER_KEY) || '';
    const savedGogToken = safeGetItem(STORAGE_GOG_TOKEN_KEY) || '';
    setGogUsername(savedGogUser);
    setGogCode(savedGogToken);

    setSavedState({
      steam: Boolean(savedSteam.trim()),
      psn: Boolean(savedPsn.trim()),
      gog: Boolean(savedGogToken.trim()),
    });
  }, []);

  const pruneSequelsForMedia = (nextMedia: MediaItem[]) =>
    sequels.filter((s) => !isSequelInLibrary(s, nextMedia) && !isSequelDismissed(s));

  const formatSyncResultMsg = (platform: string, updatedCount: number, newCount: number, skippedCount: number) => {
    const parts: string[] = [];
    if (updatedCount > 0) parts.push(`${updatedCount} aktualisiert`);
    if (newCount > 0) parts.push(`${newCount} neu importiert`);
    if (skippedCount > 0) parts.push(`${skippedCount} gelöschte ignoriert`);
    return parts.length > 0
      ? `${platform} synchronisiert: ${parts.join(', ')}.`
      : `${platform} ist bereits komplett auf dem neuesten Stand.`;
  };

  const handleSyncSteam = async () => {
    const input = steamInput.trim();
    if (!input) {
      setFeedback({ type: 'error', message: 'Bitte gib deinen Steam-Profil-Link oder deine Steam-ID ein.' });
      return;
    }

    setIsSteamLoading(true);
    setFeedback(null);
    safeSetItem(STORAGE_STEAM_INPUT_KEY, input);
    safeSetItem(STORAGE_STEAM_ONLY_PLAYED_KEY, steamOnlyPlayed ? 'true' : 'false');
    setSavedState((prev) => ({ ...prev, steam: true }));

    try {
      const [profRes, syncRes] = await Promise.all([
        fetch('/api/sync/steam', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'get-profile', steamInput: input }),
        }).catch(() => null),
        syncSteamAccount(media, input, { onlyPlayed: steamOnlyPlayed, skipDeleted: true }),
      ]);

      if (profRes && profRes.ok) {
        const profData = await profRes.json().catch(() => null);
        if (profData?.personaname) setSteamProfile(profData);
      }

      if (syncRes.totalFetched === 0) {
        setFeedback({
          type: 'info',
          message:
            'Keine Spiele im Steam-Profil gefunden. Bitte prüfe die Privatsphäre-Einstellungen auf Steam (Spieldetails öffentlich).',
        });
        return;
      }

      onApplySync(syncRes.updatedMedia, pruneSequelsForMedia(syncRes.updatedMedia));
      setEditingPlatform(null);
      const msg = formatSyncResultMsg('Steam', syncRes.updatedCount, syncRes.newItems.length, syncRes.skippedDeletedCount);
      setFeedback({ type: 'success', message: msg });
      addToast('success', 'Steam synchronisiert', msg);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message:
          err?.message ||
          'Verbindung zu Steam fehlgeschlagen. Prüfe Steam-ID/Profil-Link, Internetverbindung und ob die Spieldetails auf Steam öffentlich sind.',
      });
    } finally {
      setIsSteamLoading(false);
    }
  };

  const handleSyncPsn = async () => {
    const npsso = psnNpsso.trim();
    if (!npsso) {
      setFeedback({ type: 'error', message: 'Bitte gib deinen PlayStation NPSSO-Token ein.' });
      return;
    }

    setIsPsnLoading(true);
    setFeedback(null);
    safeSetItem(STORAGE_PSN_NPSSO_KEY, npsso);
    setSavedState((prev) => ({ ...prev, psn: true }));

    try {
      const res = await fetch('/api/sync/psn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'get-games', npsso }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.expired || res.status === 401) {
          setIsPsnExpired(true);
          addToast('error', 'PSN-Token abgelaufen', 'Bitte erneuere deinen PlayStation NPSSO-Token');
        }
        throw new Error(data.error || 'Fehler beim Abrufen der PlayStation-Daten');
      }

      setIsPsnExpired(false);
      safeSetItem('omnilist_psn_saved_at_v1', Date.now().toString());
      const fetchedGames = data.games || [];
      if (fetchedGames.length === 0) {
        setFeedback({ type: 'info', message: 'Keine PlayStation-Spiele auf diesem Account gefunden.' });
        return;
      }

      // Reuse shared merge helper
      const psnSyncRes = await (async () => {
        const { mergePsnGamesIntoMedia } = await import('@/lib/gaming-sync');
        return mergePsnGamesIntoMedia(media, fetchedGames, { skipDeleted: true });
      })();

      onApplySync(psnSyncRes.updatedMedia, pruneSequelsForMedia(psnSyncRes.updatedMedia));
      setEditingPlatform(null);
      const msg = formatSyncResultMsg(
        'PlayStation',
        psnSyncRes.updatedCount,
        psnSyncRes.newItems.length,
        psnSyncRes.skippedDeletedCount
      );
      setFeedback({ type: 'success', message: msg });
      addToast('success', 'PSN synchronisiert', msg);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message:
          err?.message ||
          'Verbindung zu PlayStation Network fehlgeschlagen. Prüfe deine Internetverbindung oder hole oben über „NPSSO Token holen“ einen frischen 64-stelligen Token.',
      });
    } finally {
      setIsPsnLoading(false);
    }
  };

  const handleSyncGog = async () => {
    const code = gogCode.trim();
    const username = gogUsername.trim();
    if (!code && !username) {
      setFeedback({ type: 'error', message: 'Bitte gib deinen GOG Login-Code oder deinen GOG-Benutzernamen ein.' });
      return;
    }

    setIsGogLoading(true);
    setFeedback(null);
    if (username) safeSetItem(STORAGE_GOG_USER_KEY, username);
    if (code) {
      safeSetItem(STORAGE_GOG_TOKEN_KEY, code);
      setSavedState((prev) => ({ ...prev, gog: true }));
    }

    try {
      const res = await fetch('/api/sync/gog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, token: code, username }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.expired || res.status === 401) {
          setIsGogExpired(true);
        }
        throw new Error(
          data.error ||
            'Fehler beim Abrufen der GOG-Spiele. Prüfe deinen GOG-Code bzw. Benutzernamen oder hole dir über „Login-Code holen“ einen neuen Code.'
        );
      }

      setIsGogExpired(false);
      const effectiveUsername = data.username || username || 'GOG';
      if (data.username) {
        setGogUsername(data.username);
        safeSetItem(STORAGE_GOG_USER_KEY, data.username);
      }
      if (data.token) {
        setGogCode(data.token);
        safeSetItem(STORAGE_GOG_TOKEN_KEY, data.token);
        setSavedState((prev) => ({ ...prev, gog: true }));
      }

      const fetchedGames = data.games || [];
      if (fetchedGames.length === 0) {
        setFeedback({ type: 'info', message: 'Keine Spiele für dieses GOG-Konto gefunden.' });
        return;
      }

      const mergeRes = mergeGogGamesIntoMedia(media, fetchedGames, {
        username: effectiveUsername,
        skipDeleted: true,
      });

      onApplySync(mergeRes.updatedMedia, pruneSequelsForMedia(mergeRes.updatedMedia));
      setEditingPlatform(null);
      const msg = formatSyncResultMsg('GOG', mergeRes.updatedCount, mergeRes.newItems.length, mergeRes.skippedDeletedCount);
      setFeedback({ type: 'success', message: msg });
      addToast('success', 'GOG synchronisiert', msg);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Verbindung zu GOG fehlgeschlagen.' });
    } finally {
      setIsGogLoading(false);
    }
  };

  const formatRelativeSync = (ts?: number) => {
    if (!ts) return 'Bereit';
    const mins = Math.max(0, Math.floor((Date.now() - ts) / 60000));
    if (mins < 1) return 'Gerade eben';
    if (mins < 60) return `Vor ${mins} Min.`;
    const hrs = Math.floor(mins / 60);
    return `Vor ${hrs} Std.`;
  };

  const handleSyncAll = async () => {
    setIsSyncingAll(true);
    setFeedback(null);
    try {
      const res = await runQuickGamingSync(media, sequels);
      if (res.syncedServices.length > 0) {
        recordGamingSyncTimestamps(res.syncedServices);
        setSyncTimestamps(getLastGamingSyncMap());
        onApplySync(res.updatedMedia, res.validSequels);
      }
      if (res.errors && res.errors.length > 0 && res.syncedServices.length === 0) {
        setFeedback({ type: 'error', message: res.errors.join(' · ') });
      } else {
        setFeedback({ type: res.success ? 'success' : 'info', message: res.message });
        if (res.success) {
          addToast('success', 'Alle Plattformen synchronisiert', res.message);
        }
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Gesamt-Sync fehlgeschlagen.' });
    } finally {
      setIsSyncingAll(false);
    }
  };

  const handleDisconnectPlatform = (platform: 'steam' | 'psn' | 'gog') => {
    if (platform === 'steam') {
      safeSetItem(STORAGE_STEAM_INPUT_KEY, '');
      setSteamInput('');
      setSteamProfile(null);
      setSavedState((prev) => ({ ...prev, steam: false }));
    } else if (platform === 'psn') {
      safeSetItem(STORAGE_PSN_NPSSO_KEY, '');
      setPsnNpsso('');
      setIsPsnExpired(false);
      setSavedState((prev) => ({ ...prev, psn: false }));
    } else {
      safeSetItem(STORAGE_GOG_USER_KEY, '');
      safeSetItem(STORAGE_GOG_TOKEN_KEY, '');
      setGogUsername('');
      setGogCode('');
      setIsGogExpired(false);
      setSavedState((prev) => ({ ...prev, gog: false }));
    }
    setEditingPlatform(platform);
    setGamingSubTab(platform);
    addToast('info', 'Konto getrennt', `Zugangsdaten für ${platform.toUpperCase()} wurden lokal entfernt.`);
  };

  const connectedPlatforms = [
    { id: 'steam' as const, label: 'Steam', connected: savedState.steam, expired: false, ts: syncTimestamps.steam },
    { id: 'psn' as const, label: 'PlayStation (PSN)', connected: savedState.psn, expired: isPsnExpired, ts: syncTimestamps.psn },
    { id: 'gog' as const, label: 'GOG.com', connected: savedState.gog, expired: isGogExpired, ts: syncTimestamps.gog },
  ];
  const hasAnyConnected = connectedPlatforms.some((p) => p.connected);
  const unconnectedPlatforms = connectedPlatforms.filter((p) => !p.connected);
  const activePlatformConnected = connectedPlatforms.find((p) => p.id === gamingSubTab)?.connected ?? false;
  const showActiveForm = editingPlatform === gamingSubTab || (!editingPlatform && !activePlatformConnected);

  useEffect(() => {
    if (editingPlatform === null && unconnectedPlatforms.length > 0 && activePlatformConnected) {
      setGamingSubTab(unconnectedPlatforms[0].id);
    }
  }, [editingPlatform, activePlatformConnected, unconnectedPlatforms]);

  return (
    <div className="space-y-4">
      {/* Kompakte Übersicht verbundener Plattformen + 1 gemeinsamer Sync-Button */}
      <div className="p-4 rounded-2xl bg-background border border-border space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h3 className="text-xs font-bold text-text-primary">Verbundene Gaming-Accounts</h3>
            <p className="text-[11px] text-text-muted">
              Doppelte Spiele werden automatisch zusammengeführt; Tools (z. B. 3DMark) werden ignoriert.
            </p>
          </div>
          {hasAnyConnected && (
            <button
              type="button"
              onClick={handleSyncAll}
              disabled={isSyncingAll}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition-all active:scale-95 disabled:opacity-50 shrink-0"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', isSyncingAll && 'animate-spin')} />
              <span>{isSyncingAll ? 'Synchronisiere…' : 'Alle Plattformen jetzt synchronisieren'}</span>
            </button>
          )}
        </div>

        {hasAnyConnected && (
          <div className="space-y-1.5">
            {connectedPlatforms
              .filter((p) => p.connected)
              .map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface border border-border text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {p.expired ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                    <span className="font-bold text-text-primary">{p.label}</span>
                    <span className="text-[11px] text-text-muted truncate">
                      {p.expired ? 'Token abgelaufen' : `Verbunden · ${formatRelativeSync(p.ts)}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setGamingSubTab(p.id);
                        setEditingPlatform((prev) => (prev === p.id ? null : p.id));
                      }}
                      className="px-2.5 py-1 rounded-lg bg-surfaceHover hover:bg-border text-[11px] font-semibold text-text-primary inline-flex items-center gap-1 transition-colors"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>{editingPlatform === p.id ? 'Einklappen' : 'Bearbeiten'}</span>
                    </button>
                    {confirmUnlinkPlatform === p.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            handleDisconnectPlatform(p.id);
                            setConfirmUnlinkPlatform(null);
                          }}
                          className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold transition-colors"
                        >
                          Trennen?
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmUnlinkPlatform(null)}
                          className="px-2 py-1 rounded-lg text-[11px] text-text-muted hover:text-text-primary hover:bg-surfaceHover transition-colors"
                        >
                          Abbrechen
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmUnlinkPlatform(p.id)}
                        aria-label={`${p.label} trennen`}
                        title={`${p.label} trennen`}
                        className="p-1.5 rounded-lg text-text-muted hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        )}

        <label className="flex items-center gap-2.5 text-xs text-text-primary cursor-pointer pt-1 border-t border-border">
          <input
            type="checkbox"
            checked={autoSyncEnabledState}
            onChange={(e) => {
              const next = e.target.checked;
              setAutoSyncEnabledState(next);
              setAutoSyncEnabled(next);
            }}
            className="w-4 h-4 rounded border-border bg-surface text-primary accent-primary cursor-pointer"
          />
          <span>
            <span className="font-semibold">Automatischer Hintergrund-Sync</span>
            <span className="text-[11px] text-text-muted ml-1">(beim App-Start &amp; alle 15 Min. für alle verbundenen Plattformen)</span>
          </span>
        </label>
      </div>

      {/* Gaming Sub-Navigation: only show unconnected platforms (or edit header when editing a connected one) */}
      {editingPlatform !== null ? (
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-xs font-bold text-text-primary">
            {connectedPlatforms.find((p) => p.id === editingPlatform)?.label} bearbeiten
          </span>
          <button
            type="button"
            onClick={() => setEditingPlatform(null)}
            className="text-xs font-semibold text-text-muted hover:text-text-primary px-2.5 py-1 rounded-lg bg-surface hover:bg-surfaceHover border border-border transition-colors"
          >
            Fertig / Schließen
          </button>
        </div>
      ) : unconnectedPlatforms.length === 1 ? (
        <div className="px-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
            Weitere Plattform verbinden: {unconnectedPlatforms[0].label}
          </span>
        </div>
      ) : unconnectedPlatforms.length > 1 ? (
        <div className="space-y-2">
          <div className="px-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              Weitere Plattform verbinden
            </span>
          </div>
          <div
            role="tablist"
            aria-label="Nicht verbundene Spiele-Plattformen"
            onKeyDown={(e) => {
              const platforms = unconnectedPlatforms.map((p) => p.id);
              const idx = platforms.indexOf(gamingSubTab);
              if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
              e.preventDefault();
              const next =
                e.key === 'Home'
                  ? platforms[0]
                  : e.key === 'End'
                  ? platforms[platforms.length - 1]
                  : platforms[(idx + (e.key === 'ArrowRight' ? 1 : platforms.length - 1)) % platforms.length];
              setGamingSubTab(next);
              setFeedback(null);
              requestAnimationFrame(() => document.getElementById(`gaming-tab-${next}`)?.focus());
            }}
            className="flex rounded-xl bg-background p-1 border border-border"
          >
            {unconnectedPlatforms.map((p) => (
              <button
                key={p.id}
                id={`gaming-tab-${p.id}`}
                type="button"
                role="tab"
                tabIndex={gamingSubTab === p.id ? 0 : -1}
                aria-selected={gamingSubTab === p.id}
                aria-controls="gaming-sync-tabpanel"
                onClick={() => {
                  setGamingSubTab(p.id);
                  setFeedback(null);
                }}
                className={cn(
                  'flex-1 py-1.5 text-xs font-bold rounded-lg transition-all text-center',
                  gamingSubTab === p.id
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-text-muted hover:text-text-primary'
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {showActiveForm && (
      <div
        id="gaming-sync-tabpanel"
        role="tabpanel"
        aria-labelledby={
          editingPlatform === null && unconnectedPlatforms.length > 1
            ? `gaming-tab-${gamingSubTab}`
            : undefined
        }
        aria-label={
          editingPlatform === null && unconnectedPlatforms.length > 1
            ? undefined
            : `${connectedPlatforms.find((p) => p.id === gamingSubTab)?.label || 'Plattform'} verbinden`
        }
      >
      {/* Steam Subtab */}
      {gamingSubTab === 'steam' && (
        <div className="p-4 rounded-2xl bg-background border border-border space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-text-primary flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>Steam-Konto anbinden</span>
            </h3>
            {steamProfile && (
              <div className="flex items-center gap-1.5 text-[11px] text-blue-800 dark:text-blue-300 font-medium">
                {steamProfile.avatar && (
                  <img src={steamProfile.avatar} alt={steamProfile.personaname} className="w-4 h-4 rounded-full" />
                )}
                <span>{steamProfile.personaname}</span>
              </div>
            )}
          </div>

          <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px] text-text-primary space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-blue-800 dark:text-blue-300">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
              <span>Intelligente Synchronisation</span>
            </div>
            <p className="text-text-muted leading-relaxed">
              Bestehende Spiele werden an Ort und Stelle aktualisiert (Spielzeit &amp; Erfolge). Bereits aus OmniList
              gelöschte Spiele werden nicht erneut importiert.
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="steam-id-input" className="text-[11px] font-semibold text-text-primary">
              Steam-ID oder Profil-Link
            </label>
            <input
              id="steam-id-input"
              type="text"
              value={steamInput}
              onChange={(e) => setSteamInput(e.target.value)}
              placeholder="z. B. 76561198... oder https://steamcommunity.com/id/name"
              className="w-full bg-surface border border-border focus:border-blue-600 rounded-xl px-3.5 py-2 text-xs text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-text-primary cursor-pointer pt-0.5">
            <input
              type="checkbox"
              checked={steamOnlyPlayed}
              onChange={(e) => {
                setSteamOnlyPlayed(e.target.checked);
                safeSetItem(STORAGE_STEAM_ONLY_PLAYED_KEY, e.target.checked ? 'true' : 'false');
              }}
              className="w-4 h-4 rounded border-border bg-background text-blue-600 focus:ring-blue-600 cursor-pointer accent-blue-600"
            />
            <span>Nur gespielte Titel importieren (Spielzeit &gt; 0 Std.)</span>
          </label>

          <button
            type="button"
            onClick={handleSyncSteam}
            disabled={isSteamLoading || !steamInput.trim()}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isSteamLoading && 'animate-spin')} />
            <span>{isSteamLoading ? 'Synchronisiere mit Steam...' : 'Steam-Spiele synchronisieren'}</span>
          </button>
        </div>
      )}

      {/* PSN Subtab */}
      {gamingSubTab === 'psn' && (
        <div className="p-4 rounded-2xl bg-background border border-border space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-text-primary flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>PlayStation Network (PSN)</span>
            </h3>
            <a
              href="https://ca.account.sony.com/api/v1/ssocookie"
              target="_blank"
              rel="noreferrer"
              className="text-[10px] text-blue-700 dark:text-blue-400 hover:underline flex items-center gap-1 font-semibold"
            >
              <span>NPSSO Token holen</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px] text-text-primary space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-blue-800 dark:text-blue-300">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
              <span>So verbindest du dein PlayStation-Konto (PS5 &amp; PS4)</span>
            </div>
            <ol className="list-decimal list-inside text-text-primary text-[11px] space-y-0.5">
              <li>Bei <strong>playstation.com</strong> im Browser anmelden.</li>
              <li>Oben rechts auf <strong>&ldquo;NPSSO Token holen&rdquo;</strong> klicken.</li>
              <li>Den angezeigten 64-stelligen Code (oder das JSON) kopieren und unten einfügen.</li>
            </ol>
          </div>

          {isPsnExpired && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-900 dark:text-amber-200 space-y-2 animate-fadeIn">
              <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                <span>PlayStation NPSSO-Token erneuern</span>
              </div>
              <p className="text-[11px] text-text-primary leading-relaxed">
                Dein PlayStation-Token ist abgelaufen oder ungültig. Deine bisherigen Spiele bleiben gespeichert.
              </p>
              <a
                href="https://ca.account.sony.com/api/v1/ssocookie"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-900 dark:text-amber-200 text-xs font-semibold border border-amber-500/40 transition-colors"
              >
                <span>Neuen Token bei Sony generieren</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="psn-npsso-input" className="text-[11px] font-semibold text-text-primary">
              PlayStation NPSSO-Token (64 Zeichen)
            </label>
            <div className="relative">
              <input
                id="psn-npsso-input"
                type={showPsnNpsso ? 'text' : 'password'}
                value={psnNpsso}
                onChange={(e) => setPsnNpsso(e.target.value)}
                placeholder="64-stelligen NPSSO-Wert oder JSON einfügen…"
                className="w-full bg-surface border border-border focus:border-blue-600 rounded-xl pl-3.5 pr-10 py-2 text-xs text-text-primary placeholder:text-text-muted font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              />
              <button
                type="button"
                onClick={() => setShowPsnNpsso((prev) => !prev)}
                aria-label={showPsnNpsso ? 'NPSSO-Token verbergen' : 'NPSSO-Token anzeigen'}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-text-muted hover:text-text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                {showPsnNpsso ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
            <p className="text-[11px] text-text-muted leading-relaxed">
              Tipp: Nach Anmeldung bei playstation.com liefert der Link oben ein JSON{' '}
              <code className="font-mono text-text-primary">{'{"npsso":"..."}'}</code> – kopiere den 64-stelligen Wert (oder das ganze JSON).
            </p>
          </div>

          <button
            type="button"
            onClick={handleSyncPsn}
            disabled={isPsnLoading || !psnNpsso.trim()}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isPsnLoading && 'animate-spin')} />
            <span>{isPsnLoading ? 'Synchronisiere mit PlayStation...' : 'PlayStation-Spiele synchronisieren'}</span>
          </button>
        </div>
      )}

      {/* GOG Subtab */}
      {gamingSubTab === 'gog' && (
        <div className="p-4 rounded-2xl bg-background border border-border space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-text-primary flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-purple-700 dark:text-purple-400" />
              <span>GOG Galaxy anbinden</span>
            </h3>
            <a
              href="https://auth.gog.com/auth?client_id=46899977096215655&redirect_uri=https://embed.gog.com/on_login_success?origin=client&response_type=code&layout=client2"
              target="_blank"
              rel="noreferrer"
              className="text-[10px] text-purple-700 dark:text-purple-400 hover:underline flex items-center gap-1 font-semibold"
            >
              <span>Login-Code holen</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-[11px] text-text-primary space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-purple-800 dark:text-purple-300">
              <ShieldCheck className="w-3.5 h-3.5 text-purple-700 dark:text-purple-400 shrink-0" />
              <span>Offizieller GOG-Abgleich (Spiele, Spielzeiten &amp; Erfolge)</span>
            </div>
            <ol className="list-decimal list-inside text-text-primary text-[11px] space-y-0.5">
              <li>Klicke oben rechts auf <strong>&ldquo;Login-Code holen&rdquo;</strong>.</li>
              <li>Kopiere die URL aus der Browser-Adresszeile (oder den Teil <code>code=...</code>).</li>
              <li>Füge die URL oder den Code unten ein und klicke auf Synchronisieren.</li>
            </ol>
          </div>

          {isGogExpired && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-900 dark:text-amber-200 space-y-2 animate-fadeIn">
              <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                <span>GOG-Sitzung erneuern</span>
              </div>
              <p className="text-[11px] text-text-primary leading-relaxed">
                Dein GOG-Code oder Token ist abgelaufen. Bitte hole dir über den Link oben einen frischen Code.
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="gog-code-input" className="text-[11px] font-semibold text-text-primary">
              GOG Login-Code oder Rückruf-URL
            </label>
            <div className="relative">
              <input
                id="gog-code-input"
                type={showGogCode ? 'text' : 'password'}
                value={gogCode}
                onChange={(e) => setGogCode(e.target.value)}
                placeholder="Kopiere die URL oder den Code hier hinein..."
                className="w-full bg-surface border border-border focus:border-purple-600 rounded-xl pl-3.5 pr-10 py-2 text-xs text-text-primary placeholder:text-text-muted font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              />
              <button
                type="button"
                onClick={() => setShowGogCode((prev) => !prev)}
                aria-label={showGogCode ? 'GOG-Code verbergen' : 'GOG-Code anzeigen'}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-text-muted hover:text-text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                {showGogCode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="gog-username-input" className="text-[11px] font-semibold text-text-muted flex items-center justify-between">
              <span>GOG-Benutzername</span>
              <span className="text-[10px] text-text-muted">Wird beim Sync automatisch ermittelt</span>
            </label>
            <input
              id="gog-username-input"
              type="text"
              value={gogUsername}
              onChange={(e) => setGogUsername(e.target.value)}
              placeholder="z. B. dein GOG-Profilname"
              className="w-full bg-surface border border-border focus:border-purple-600 rounded-xl px-3.5 py-2 text-xs text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            />
          </div>

          <button
            type="button"
            onClick={handleSyncGog}
            disabled={isGogLoading || (!gogCode.trim() && !gogUsername.trim())}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isGogLoading && 'animate-spin')} />
            <span>{isGogLoading ? 'Synchronisiere mit GOG...' : 'GOG-Spiele synchronisieren'}</span>
          </button>
        </div>
      )}
      </div>
      )}

      {/* Ignore List */}
      {deletedGamesCount > 0 && (
        <div className="p-3.5 rounded-2xl bg-background border border-border flex items-center justify-between gap-2 flex-wrap text-xs">
          <span className="text-text-muted text-[11px]">
            {deletedGamesCount} gelöschte Spiele werden beim Synchronisieren übersprungen.
          </span>
          {confirmClearIgnore ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  clearDeletedGameKeys();
                  setDeletedGamesCount(0);
                  setConfirmClearIgnore(false);
                  addToast('info', 'Ignorierliste geleert', 'Gelöschte Spiele können jetzt wieder synchronisiert werden.');
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px]"
              >
                Alle {deletedGamesCount} zurücksetzen?
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearIgnore(false)}
                className="px-2 py-1 rounded-lg text-[11px] text-text-muted hover:text-text-primary"
              >
                Abbrechen
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClearIgnore(true)}
              className="text-primary hover:underline font-semibold text-[11px] shrink-0"
            >
              Ignorierliste zurücksetzen
            </button>
          )}
        </div>
      )}
    </div>
  );
};
