'use client';

import React, { useState, useEffect } from 'react';
import {
  RefreshCw,
  Gamepad2,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { MediaItem, SequelNotification } from '@/types/media';
import { cn } from '@/lib/utils';
import { getDeletedGameKeys, clearDeletedGameKeys } from '@/lib/storage';
import { isAutoSyncEnabled, setAutoSyncEnabled } from '@/lib/auto-sync';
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

  // Steam
  const [steamInput, setSteamInput] = useState('');
  const [steamProfile, setSteamProfile] = useState<{ personaname: string; avatar?: string } | null>(null);
  const [steamOnlyPlayed, setSteamOnlyPlayed] = useState(true);
  const [isSteamLoading, setIsSteamLoading] = useState(false);

  // PSN
  const [psnNpsso, setPsnNpsso] = useState('');
  const [isPsnExpired, setIsPsnExpired] = useState(false);
  const [isPsnLoading, setIsPsnLoading] = useState(false);

  // GOG
  const [gogUsername, setGogUsername] = useState('');
  const [gogCode, setGogCode] = useState('');
  const [isGogExpired, setIsGogExpired] = useState(false);
  const [isGogLoading, setIsGogLoading] = useState(false);

  useEffect(() => {
    if (initialSubTab) setGamingSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    setDeletedGamesCount(getDeletedGameKeys().length);
    setAutoSyncEnabledState(isAutoSyncEnabled());
    setSteamInput(localStorage.getItem(STORAGE_STEAM_INPUT_KEY) || '');

    const storedOnlyPlayed = localStorage.getItem(STORAGE_STEAM_ONLY_PLAYED_KEY);
    if (storedOnlyPlayed !== null) {
      setSteamOnlyPlayed(storedOnlyPlayed === 'true');
    }

    const savedPsn = localStorage.getItem(STORAGE_PSN_NPSSO_KEY) || '';
    setPsnNpsso(savedPsn);
    const savedPsnTime = localStorage.getItem('omnilist_psn_saved_at_v1');
    if (savedPsn && savedPsnTime) {
      const daysOld = Math.floor((Date.now() - parseInt(savedPsnTime, 10)) / (1000 * 60 * 60 * 24));
      if (daysOld >= 55) setIsPsnExpired(true);
    }

    setGogUsername(localStorage.getItem(STORAGE_GOG_USER_KEY) || '');
    setGogCode(localStorage.getItem(STORAGE_GOG_TOKEN_KEY) || '');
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
    localStorage.setItem(STORAGE_STEAM_INPUT_KEY, input);
    localStorage.setItem(STORAGE_STEAM_ONLY_PLAYED_KEY, steamOnlyPlayed ? 'true' : 'false');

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
      const msg = formatSyncResultMsg('Steam', syncRes.updatedCount, syncRes.newItems.length, syncRes.skippedDeletedCount);
      setFeedback({ type: 'success', message: msg });
      addToast('success', 'Steam synchronisiert', msg);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Verbindung zu Steam fehlgeschlagen.' });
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
    localStorage.setItem(STORAGE_PSN_NPSSO_KEY, npsso);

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
      localStorage.setItem('omnilist_psn_saved_at_v1', Date.now().toString());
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
      const msg = formatSyncResultMsg(
        'PlayStation',
        psnSyncRes.updatedCount,
        psnSyncRes.newItems.length,
        psnSyncRes.skippedDeletedCount
      );
      setFeedback({ type: 'success', message: msg });
      addToast('success', 'PSN synchronisiert', msg);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Verbindung zu PlayStation Network fehlgeschlagen.' });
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
    if (username) localStorage.setItem(STORAGE_GOG_USER_KEY, username);
    if (code) localStorage.setItem(STORAGE_GOG_TOKEN_KEY, code);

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
        throw new Error(data.error || 'Fehler beim Abrufen der GOG-Spiele');
      }

      setIsGogExpired(false);
      const effectiveUsername = data.username || username || 'GOG';
      if (data.username) {
        setGogUsername(data.username);
        localStorage.setItem(STORAGE_GOG_USER_KEY, data.username);
      }
      if (data.token) {
        setGogCode(data.token);
        localStorage.setItem(STORAGE_GOG_TOKEN_KEY, data.token);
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
      const msg = formatSyncResultMsg('GOG', mergeRes.updatedCount, mergeRes.newItems.length, mergeRes.skippedDeletedCount);
      setFeedback({ type: 'success', message: msg });
      addToast('success', 'GOG synchronisiert', msg);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Verbindung zu GOG fehlgeschlagen.' });
    } finally {
      setIsGogLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Gaming Sub-Navigation */}
      <div className="flex rounded-xl bg-background p-1 border border-border">
        <button
          type="button"
          onClick={() => { setGamingSubTab('steam'); setFeedback(null); }}
          className={cn(
            'flex-1 py-1.5 text-xs font-bold rounded-lg transition-all text-center',
            gamingSubTab === 'steam' ? 'bg-blue-600 text-white shadow' : 'text-text-muted hover:text-text-primary'
          )}
        >
          Steam
        </button>
        <button
          type="button"
          onClick={() => { setGamingSubTab('psn'); setFeedback(null); }}
          className={cn(
            'flex-1 py-1.5 text-xs font-bold rounded-lg transition-all text-center flex items-center justify-center gap-1.5',
            gamingSubTab === 'psn' ? 'bg-blue-700 text-white shadow' : 'text-text-muted hover:text-text-primary'
          )}
        >
          <span>PlayStation (PSN)</span>
          {isPsnExpired && (
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" title="Token erneuern erforderlich" />
          )}
        </button>
        <button
          type="button"
          onClick={() => { setGamingSubTab('gog'); setFeedback(null); }}
          className={cn(
            'flex-1 py-1.5 text-xs font-bold rounded-lg transition-all text-center',
            gamingSubTab === 'gog' ? 'bg-purple-600 text-white shadow' : 'text-text-muted hover:text-text-primary'
          )}
        >
          GOG Galaxy
        </button>
      </div>

      {/* Steam Subtab */}
      {gamingSubTab === 'steam' && (
        <div className="p-4 rounded-2xl bg-background border border-border space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-text-primary flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-blue-400" />
              <span>Steam-Konto anbinden</span>
            </h4>
            {steamProfile && (
              <div className="flex items-center gap-1.5 text-[11px] text-blue-300 font-medium">
                {steamProfile.avatar && (
                  <img src={steamProfile.avatar} alt={steamProfile.personaname} className="w-4 h-4 rounded-full" />
                )}
                <span>{steamProfile.personaname}</span>
              </div>
            )}
          </div>

          <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px] text-text-primary space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-blue-300">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span>Intelligente Synchronisation</span>
            </div>
            <p className="text-text-muted leading-relaxed">
              Bestehende Spiele werden an Ort und Stelle aktualisiert (Spielzeit &amp; Achievements). Bereits aus OmniList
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
              className="w-full bg-surface border border-border focus:border-blue-500 rounded-xl px-3.5 py-2 text-xs text-text-primary focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-text-primary cursor-pointer pt-0.5">
            <input
              type="checkbox"
              checked={steamOnlyPlayed}
              onChange={(e) => {
                setSteamOnlyPlayed(e.target.checked);
                localStorage.setItem(STORAGE_STEAM_ONLY_PLAYED_KEY, e.target.checked ? 'true' : 'false');
              }}
              className="w-4 h-4 rounded border-border bg-background text-blue-500 focus:ring-blue-500 cursor-pointer accent-blue-500"
            />
            <span>Nur gespielte Titel importieren (Spielzeit &gt; 0 Std.)</span>
          </label>

          <button
            type="button"
            onClick={handleSyncSteam}
            disabled={isSteamLoading}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-all active:scale-95 disabled:opacity-50 shadow-md"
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
            <h4 className="text-xs font-bold text-text-primary flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-blue-400" />
              <span>PlayStation Network (PSN)</span>
            </h4>
            <a
              href="https://ca.account.sony.com/api/v1/ssocookie"
              target="_blank"
              rel="noreferrer"
              className="text-[10px] text-blue-400 hover:underline flex items-center gap-1"
            >
              <span>NPSSO Token holen</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px] text-text-primary space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-blue-300">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span>Intelligente Synchronisation</span>
            </div>
            <p className="text-text-muted leading-relaxed">
              Liest PS5- &amp; PS4-Spiele, Spielzeiten und Trophäen aus. Bestehende Titel werden aktualisiert, gelöschte
              Spiele bleiben gelöscht.
            </p>
          </div>

          {isPsnExpired && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-2 animate-fadeIn">
              <div className="flex items-center gap-1.5 font-bold text-amber-300">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>PlayStation NPSSO-Token erneuern</span>
              </div>
              <p className="text-[11px] text-text-primary leading-relaxed">
                Dein PlayStation-Token ist abgelaufen oder ungültig. Deine bisherigen Spiele bleiben gespeichert.
              </p>
              <a
                href="https://ca.account.sony.com/api/v1/ssocookie"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-xs font-semibold border border-amber-500/40 transition-colors"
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
            <input
              id="psn-npsso-input"
              type="password"
              value={psnNpsso}
              onChange={(e) => setPsnNpsso(e.target.value)}
              placeholder="Melde dich auf store.playstation.com an &amp; kopiere ssocookie"
              className="w-full bg-surface border border-border focus:border-blue-500 rounded-xl px-3.5 py-2 text-xs text-text-primary font-mono focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleSyncPsn}
            disabled={isPsnLoading}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs transition-all active:scale-95 disabled:opacity-50 shadow-md"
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
            <h4 className="text-xs font-bold text-text-primary flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-purple-400" />
              <span>GOG Galaxy anbinden</span>
            </h4>
            <a
              href="https://auth.gog.com/auth?client_id=46899977096215655&redirect_uri=https://embed.gog.com/on_login_success?origin=client&response_type=code&layout=client2"
              target="_blank"
              rel="noreferrer"
              className="text-[10px] text-purple-400 hover:underline flex items-center gap-1 font-semibold"
            >
              <span>Login-Code holen</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-[11px] text-text-primary space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-purple-300">
              <ShieldCheck className="w-3.5 h-3.5 text-purple-400 shrink-0" />
              <span>Offizieller GOG-Abgleich (Spiele, Spielzeiten &amp; Erfolge)</span>
            </div>
            <ol className="list-decimal list-inside text-text-primary text-[11px] space-y-0.5">
              <li>Klicke oben rechts auf <strong>&ldquo;Login-Code holen&rdquo;</strong>.</li>
              <li>Kopiere die URL aus der Browser-Adresszeile (oder den Teil <code>code=...</code>).</li>
              <li>Füge die URL oder den Code unten ein und klicke auf Synchronisieren.</li>
            </ol>
          </div>

          {isGogExpired && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-2 animate-fadeIn">
              <div className="flex items-center gap-1.5 font-bold text-amber-300">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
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
            <input
              id="gog-code-input"
              type="password"
              value={gogCode}
              onChange={(e) => setGogCode(e.target.value)}
              placeholder="Kopiere die URL oder den Code hier hinein..."
              className="w-full bg-surface border border-border focus:border-purple-500 rounded-xl px-3.5 py-2 text-xs text-text-primary font-mono focus:outline-none"
            />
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
              className="w-full bg-surface border border-border focus:border-purple-500 rounded-xl px-3.5 py-2 text-xs text-text-primary focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleSyncGog}
            disabled={isGogLoading}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-all active:scale-95 disabled:opacity-50 shadow-md"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isGogLoading && 'animate-spin')} />
            <span>{isGogLoading ? 'Synchronisiere mit GOG...' : 'GOG-Spiele synchronisieren'}</span>
          </button>
        </div>
      )}

      {/* Auto-Sync & Ignore List */}
      <div className="p-3.5 rounded-2xl bg-background border border-border space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-xs font-bold text-text-primary block">Automatischer Sync beim App-Start</span>
            <span className="text-[11px] text-text-muted block">
              Prüft beim Öffnen von OmniList im Hintergrund, ob neue Spielzeiten oder Spiele auf Steam dazugekommen sind.
            </span>
          </div>
          <input
            type="checkbox"
            checked={autoSyncEnabledState}
            onChange={(e) => {
              setAutoSyncEnabledState(e.target.checked);
              setAutoSyncEnabled(e.target.checked);
            }}
            className="w-4 h-4 rounded border-border bg-background text-emerald-500 focus:ring-emerald-500 cursor-pointer accent-emerald-500 ml-3 shrink-0"
          />
        </div>

        {deletedGamesCount > 0 && (
          <div className="flex items-center justify-between pt-2.5 border-t border-border text-xs">
            <span className="text-text-muted text-[11px]">
              {deletedGamesCount} gelöschte Spiele werden beim Synchronisieren übersprungen.
            </span>
            <button
              type="button"
              onClick={() => {
                clearDeletedGameKeys();
                setDeletedGamesCount(0);
                addToast('info', 'Ignorierliste geleert', 'Gelöschte Spiele können jetzt wieder synchronisiert werden.');
              }}
              className="text-purple-400 hover:text-purple-300 font-semibold underline text-[11px] shrink-0"
            >
              Ignorierliste zurücksetzen
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
