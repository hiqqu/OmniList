'use client';

import React, { useState, useEffect } from 'react';
import {
  Cloud,
  Download,
  Upload,
  Copy,
  Check,
  Key,
  Lock,
  ShieldCheck,
  AlertTriangle,
  GitMerge,
  Replace,
  Eye,
  EyeOff,
} from 'lucide-react';
import { MediaItem, SequelNotification } from '@/types/media';
import { cn } from '@/lib/utils';
import {
  getDismissedSequelKeys,
  addDismissedSequelKey,
  isSequelInLibrary,
  isSequelDismissed,
} from '@/lib/sequels';
import {
  migrateMediaItems,
  mergeMediaLibraries,
  getStoredCustomLists,
  saveStoredCustomLists,
  safeGetItem,
  safeSetItem,
} from '@/lib/storage';
import {
  encryptSyncPayload,
  decryptSyncPayload,
  isEncryptedEnvelope,
  encryptServiceCredentials,
  decryptServiceCredentials,
  CloudServiceIntegrations,
} from '@/lib/crypto-sync';
import {
  STORAGE_STEAM_INPUT_KEY,
  STORAGE_PSN_NPSSO_KEY,
  STORAGE_GOG_USER_KEY,
  STORAGE_GOG_TOKEN_KEY,
} from '@/lib/gaming-sync';
import {
  isCloudAutoSyncEnabled,
  setCloudAutoSyncEnabled,
  isCloudIncludeTokensEnabled,
  setCloudIncludeTokensEnabled,
  CLOUD_SYNC_HAS_PASSPHRASE_KEY,
} from '@/lib/auto-sync';

const STORAGE_SYNC_CODE_KEY = 'omnilist_last_sync_code_v1';
const LEGACY_STORAGE_SYNC_CODE_KEY = 'omnitrack_last_sync_code_v1';

interface CloudSyncTabProps {
  media: MediaItem[];
  sequels: SequelNotification[];
  onApplySync: (media: MediaItem[], sequels?: SequelNotification[]) => void;
  setFeedback: (fb: { type: 'success' | 'error' | 'info'; message: string } | null) => void;
  addToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

function createStrongSyncCode(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const genBlock = () => {
    let out = '';
    if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
      const arr = new Uint32Array(4);
      window.crypto.getRandomValues(arr);
      for (let i = 0; i < 4; i++) {
        out += chars.charAt(arr[i] % chars.length);
      }
      return out;
    }
    for (let i = 0; i < 4; i++) {
      out += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return out;
  };
  return `OMNI-${genBlock()}-${genBlock()}`;
}

export const CloudSyncTab: React.FC<CloudSyncTabProps> = ({
  media,
  sequels,
  onApplySync,
  setFeedback,
  addToast,
}) => {
  const [syncCode, setSyncCode] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [includeGamingTokens, setIncludeGamingTokens] = useState(false);
  const [cloudAutoSync, setCloudAutoSync] = useState(false);
  const [pullMode, setPullMode] = useState<'merge' | 'replace'>('merge');
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);
  const [confirmRegenerateOpen, setConfirmRegenerateOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setCloudAutoSync(isCloudAutoSyncEnabled());
    setIncludeGamingTokens(isCloudIncludeTokensEnabled());
    const savedCode =
      safeGetItem(STORAGE_SYNC_CODE_KEY) ||
      safeGetItem(LEGACY_STORAGE_SYNC_CODE_KEY);
    if (savedCode) {
      setSyncCode(savedCode);
    } else {
      const generated = createStrongSyncCode();
      setSyncCode(generated);
      safeSetItem(STORAGE_SYNC_CODE_KEY, generated);
    }
  }, []);

  const generateRandomCode = () => {
    const code = createStrongSyncCode();
    setSyncCode(code);
    safeSetItem(STORAGE_SYNC_CODE_KEY, code);
    setConfirmRegenerateOpen(false);
  };

  const handleCopyCode = async () => {
    if (!syncCode) return;
    try {
      await navigator.clipboard.writeText(syncCode);
      setIsCopied(true);
      addToast('success', 'Sync-Code kopiert', syncCode);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      addToast('error', 'Kopieren fehlgeschlagen', 'Bitte markiere und kopiere den Sync-Code manuell.');
    }
  };

  const handlePushToCloud = async () => {
    const cleanCode = syncCode.trim().toUpperCase();
    if (!cleanCode || cleanCode.length < 4) {
      setFeedback({ type: 'error', message: 'Bitte gib einen mindestens 4-stelligen Sync-Code ein.' });
      return;
    }

    setIsLoading(true);
    setFeedback(null);

    try {
      safeSetItem(STORAGE_SYNC_CODE_KEY, cleanCode);

      const rawPayload: Record<string, any> = {
        media,
        sequels,
        customLists: getStoredCustomLists(),
        dismissedSequels: getDismissedSequelKeys(),
      };

      const trimmedPass = passphrase.trim();
      safeSetItem(CLOUD_SYNC_HAS_PASSPHRASE_KEY, trimmedPass ? 'true' : 'false');

      if (includeGamingTokens) {
        const integrationsObj: CloudServiceIntegrations = {
          steam: { steamInput: (safeGetItem(STORAGE_STEAM_INPUT_KEY) || '').trim() },
          psn: { npsso: (safeGetItem(STORAGE_PSN_NPSSO_KEY) || '').trim() },
          gog: {
            username: (safeGetItem(STORAGE_GOG_USER_KEY) || '').trim(),
            token: (safeGetItem(STORAGE_GOG_TOKEN_KEY) || '').trim(),
          },
        };
        rawPayload.integrations = await encryptServiceCredentials(integrationsObj, cleanCode, trimmedPass);
      }

      const uploadPayload = trimmedPass ? await encryptSyncPayload(rawPayload, trimmedPass) : rawPayload;

      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'push',
          code: cleanCode,
          data: uploadPayload,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        const encLabel = trimmedPass ? ' (Ende-zu-Ende-verschlüsselt)' : '';
        setFeedback({
          type: 'success',
          message:
            data.message ||
            `Erfolgreich gesichert${encLabel}! Gib auf deinem Zweitgerät den Code "${cleanCode}" ein, um deine ${media.length} Medien abzurufen.`,
        });
        addToast(
          'success',
          data.mode === 'cloud' ? 'In Cloud gesichert' : 'Auf Server gesichert',
          `${media.length} Medien unter "${cleanCode}" gespeichert`
        );
      } else {
        setFeedback({
          type: 'error',
          message: data.error || data.hint || 'Sicherung fehlgeschlagen.',
        });
      }
    } catch {
      const offline = typeof navigator !== 'undefined' && !navigator.onLine;
      const noCrypto = typeof window !== 'undefined' && !window.crypto?.subtle;
      setFeedback({
        type: 'error',
        message: offline
          ? 'Keine Internetverbindung. Du kannst deine Sammlung jederzeit lokal unter „Backup & Import“ als JSON-Datei sichern.'
          : noCrypto
          ? 'Verschlüsselung steht nur über HTTPS oder localhost zur Verfügung. Nutze HTTPS oder exportiere lokal als JSON.'
          : 'Cloud-Sicherung fehlgeschlagen (Server nicht erreichbar). Tipp: Erstelle alternativ unter „Backup & Import“ ein lokales JSON-Backup.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const executePullFromCloud = async () => {
    const cleanCode = syncCode.trim().toUpperCase();
    if (!cleanCode || cleanCode.length < 4) {
      setFeedback({ type: 'error', message: 'Bitte gib einen mindestens 4-stelligen Sync-Code ein.' });
      return;
    }

    setConfirmReplaceOpen(false);
    setIsLoading(true);
    setFeedback(null);

    try {
      safeSetItem(STORAGE_SYNC_CODE_KEY, cleanCode);
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'pull', code: cleanCode }),
      });

      const data = await res.json();
      if (!res.ok || !data.success || !data.data) {
        setFeedback({
          type: 'error',
          message:
            data.error ||
            'Kein Backup unter diesem Sync-Code gefunden. Prüfe die Schreibweise oder sichere deine Sammlung zuerst über „In Cloud sichern“.',
        });
        return;
      }

      let payloadData = data.data;
      while (typeof payloadData === 'string') {
        try {
          payloadData = JSON.parse(payloadData);
        } catch {
          break;
        }
      }

      if (isEncryptedEnvelope(payloadData)) {
        const trimmedPass = passphrase.trim();
        if (!trimmedPass) {
          setFeedback({
            type: 'error',
            message: 'Dieses Cloud-Backup ist Ende-zu-Ende-verschlüsselt. Bitte gib zuerst dein Sync-Passwort ein.',
          });
          return;
        }
        try {
          payloadData = await decryptSyncPayload(payloadData, trimmedPass);
        } catch (err: any) {
          setFeedback({
            type: 'error',
            message:
              err?.message ||
              'Entschlüsselung fehlgeschlagen. Prüfe das Sync-Passwort oder lasse das Feld leer, falls das Backup unverschlüsselt gespeichert wurde.',
          });
          return;
        }
      }

      const rawPulledMedia = Array.isArray(payloadData?.media) ? payloadData.media : [];
      if (rawPulledMedia.length === 0 && !Array.isArray(payloadData?.media)) {
        setFeedback({
          type: 'error',
          message: 'Unter diesem Code konnten keine Medien gelesen werden. Deine lokale Sammlung bleibt unverändert.',
        });
        return;
      }

      const migratedPulled = migrateMediaItems(rawPulledMedia).items;
      const pulledSequels: SequelNotification[] = Array.isArray(payloadData?.sequels) ? payloadData.sequels : [];
      if (Array.isArray(payloadData?.dismissedSequels)) {
        addDismissedSequelKey(payloadData.dismissedSequels);
      }

      // Custom Lists abgleichen
      if (Array.isArray(payloadData?.customLists)) {
        const mergedLists =
          pullMode === 'merge'
            ? Array.from(new Set([...getStoredCustomLists(), ...payloadData.customLists]))
            : payloadData.customLists;
        saveStoredCustomLists(mergedLists);
      }

      // Gaming Integrations optional übernehmen (immer AES-GCM entschlüsseln)
      const pulledIntegrations = await decryptServiceCredentials(
        payloadData?.integrations,
        cleanCode,
        passphrase.trim()
      );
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

      let finalMedia = migratedPulled;
      let mergeSummary = `${migratedPulled.length} Medien geladen`;

      if (pullMode === 'merge') {
        const mergeRes = mergeMediaLibraries(media, migratedPulled);
        finalMedia = mergeRes.merged;
        mergeSummary = `${mergeRes.added} neu, ${mergeRes.updated} aktualisiert (${finalMedia.length} gesamt)`;
      }

      // Merge & prune sequels
      const sequelMap = new Map<string, SequelNotification>();
      for (const s of [...sequels, ...pulledSequels]) {
        const key = `${s.parentMediaId || ''}:${s.sequelTitle.toLowerCase()}`;
        if (!sequelMap.has(key)) sequelMap.set(key, s);
      }
      const finalSequels = Array.from(sequelMap.values()).filter(
        (s) => !isSequelInLibrary(s, finalMedia) && !isSequelDismissed(s)
      );

      onApplySync(finalMedia, finalSequels);
      setFeedback({
        type: 'success',
        message: `Synchronisation abgeschlossen (${pullMode === 'merge' ? 'Zusammenführen' : 'Ersetzt'}): ${mergeSummary}.`,
      });
      addToast(
        'success',
        data.mode === 'cloud' ? 'Aus Cloud abgerufen' : 'Vom Server abgerufen',
        mergeSummary
      );
    } catch {
      const offline = typeof navigator !== 'undefined' && !navigator.onLine;
      setFeedback({
        type: 'error',
        message: offline
          ? 'Keine Internetverbindung beim Abrufen der Cloud-Daten. Bitte prüfe dein Netzwerk und versuche es erneut.'
          : 'Verbindungsfehler beim Abrufen der Cloud-Daten. Prüfe deinen Sync-Code oder versuche es in wenigen Sekunden erneut.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePullFromCloud = () => {
    if (pullMode === 'replace' && media.length > 0) {
      setConfirmReplaceOpen(true);
      return;
    }
    void executePullFromCloud();
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-background border border-border space-y-3">
        <div className="flex items-center justify-between">
          <label htmlFor="omni-sync-code" className="text-xs font-bold text-text-primary flex items-center gap-1.5">
            <Key className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Dein persönlicher Sync-Code</span>
          </label>
          <button
            type="button"
            onClick={() => {
              if (syncCode.trim()) {
                setConfirmRegenerateOpen((prev) => !prev);
              } else {
                generateRandomCode();
              }
            }}
            className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 underline"
          >
            Neu generieren
          </button>
        </div>

        {confirmRegenerateOpen && (
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] space-y-2">
            <p className="text-text-primary">
              Bisherigen Code <code className="font-mono font-bold">{syncCode}</code> wirklich ersetzen? Auf Zweitgeräten muss dann der neue Code genutzt werden.
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleCopyCode}
                className="px-2.5 py-1 rounded-lg bg-surface hover:bg-surfaceHover border border-border font-semibold text-text-primary"
              >
                Alten Code erst kopieren
              </button>
              <button
                type="button"
                onClick={generateRandomCode}
                className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold"
              >
                Ja, neuen Code erzeugen
              </button>
              <button
                type="button"
                onClick={() => setConfirmRegenerateOpen(false)}
                className="px-2 py-1 text-text-muted hover:text-text-primary"
              >
                Abbrechen
              </button>
            </div>
          </div>
        )}

        <p className="text-xs text-text-muted leading-relaxed">
          Nutze diesen Code auf all deinen Geräten, um deine Mediensammlung abzugleichen. Tipp: Verwende lange Codes wie{' '}
          <code className="text-text-primary font-mono">OMNI-XXXX-XXXX</code> für bessere Sicherheit.
        </p>

        <div className="flex items-center gap-2">
          <input
            id="omni-sync-code"
            type="text"
            value={syncCode}
            onChange={(e) => setSyncCode(e.target.value.toUpperCase())}
            placeholder="OMNI-XXXX-XXXX"
            aria-invalid={syncCode.trim().length > 0 && syncCode.trim().length < 4}
            className={cn(
              'flex-1 bg-surface border rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold tracking-wider text-emerald-700 dark:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 uppercase',
              syncCode.trim().length > 0 && syncCode.trim().length < 4
                ? 'border-rose-500 focus:border-rose-600 focus-visible:ring-rose-500/30'
                : 'border-border focus:border-emerald-600 focus-visible:ring-emerald-500/30'
            )}
          />
          <button
            type="button"
            onClick={handleCopyCode}
            className="p-2.5 rounded-xl bg-surfaceHover hover:bg-border text-text-primary hover:text-text-primary border border-border transition-colors shrink-0"
            title="Code kopieren"
            aria-label="Sync-Code kopieren"
          >
            {isCopied ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>

        {syncCode.trim().length > 0 && syncCode.trim().length < 4 && (
          <p className="text-[11px] font-medium text-rose-700 dark:text-rose-400" role="alert">
            Der Sync-Code muss mindestens 4 Zeichen lang sein.
          </p>
        )}

        {/* Optional E2E Encryption Passphrase */}
        <div className="pt-2 border-t border-border space-y-1.5">
          <label htmlFor="omni-sync-passphrase" className="text-[11px] font-semibold text-text-primary flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>Optionales Sync-Passwort (Ende-zu-Ende-Verschlüsselung)</span>
          </label>
          <div className="relative">
            <input
              id="omni-sync-passphrase"
              type={showPassphrase ? 'text' : 'password'}
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Leer lassen für unverschlüsselten Sync oder Passwort setzen..."
              className="w-full bg-surface border border-border focus:border-sky-600 rounded-xl pl-3.5 pr-10 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/30"
            />
            <button
              type="button"
              onClick={() => setShowPassphrase((prev) => !prev)}
              aria-label={showPassphrase ? 'Sync-Passwort verbergen' : 'Sync-Passwort anzeigen'}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-text-muted hover:text-text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              {showPassphrase ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
          {passphrase.trim() && (
            <div className="space-y-1">
              <p className="text-[10px] text-sky-700 dark:text-sky-300 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 shrink-0" />
                Daten werden lokal auf deinem Gerät verschlüsselt (AES-256), bevor sie gesendet werden.
              </p>
              <p className="text-[10px] text-amber-800 dark:text-amber-300 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                Passwort sicher aufbewahren – ohne Passwort ist keine Wiederherstellung des verschlüsselten Backups möglich.
              </p>
            </div>
          )}
        </div>

        {/* Opt-in: Automatischer Cloud-Sync per Code */}
        <div className="pt-2 border-t border-border space-y-1.5">
          <label className="flex items-start gap-2 text-xs text-text-primary cursor-pointer">
            <input
              type="checkbox"
              checked={cloudAutoSync}
              onChange={(e) => {
                const next = e.target.checked;
                setCloudAutoSync(next);
                setCloudAutoSyncEnabled(next);
              }}
              className="mt-0.5 w-4 h-4 rounded border-border bg-background text-emerald-600 accent-emerald-600 cursor-pointer"
            />
            <span>
              <span className="font-medium block">Automatischer Cloud-Sync per Code</span>
              <span className="text-[10px] text-text-muted block">
                Gleicht deine Sammlung unter dem gespeicherten Sync-Code automatisch beim Start und nach Änderungen im Hintergrund ab.
              </span>
            </span>
          </label>
          {cloudAutoSync && passphrase.trim() && (
            <div className="flex items-center gap-1.5 text-[10px] text-sky-800 dark:text-sky-300 bg-sky-500/10 border border-sky-500/30 rounded-lg px-2.5 py-1.5">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Hinweis: Bei E2E-Verschlüsselung mit Passwort bleibt der Sync aus Sicherheitsgründen manuell.</span>
            </div>
          )}
        </div>

        {/* Privacy option: Gaming Tokens (always encrypted via AES-256-GCM) */}
        <div className="pt-2 border-t border-border space-y-1.5">
          <label className="flex items-start gap-2 text-xs text-text-primary cursor-pointer">
            <input
              type="checkbox"
              checked={includeGamingTokens}
              onChange={(e) => {
                const next = e.target.checked;
                setIncludeGamingTokens(next);
                setCloudIncludeTokensEnabled(next);
              }}
              className="mt-0.5 w-4 h-4 rounded border-border bg-background text-emerald-600 accent-emerald-600 cursor-pointer"
            />
            <span>
              <span className="font-medium block">Gaming-Zugangsdaten (Steam/PSN/GOG) verschlüsselt in Cloud speichern</span>
              <span className="text-[10px] text-text-muted block">
                Zugangsdaten und Tokens werden vor dem Hochladen immer lokal mit AES-256-GCM verschlüsselt (abgeleitet aus Sync-Code + optionalem Passwort) und beim Abrufen automatisch entschlüsselt.
              </span>
            </span>
          </label>
          {includeGamingTokens && (
            <div className="flex items-center gap-1.5 text-[10px] text-emerald-800 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-2.5 py-1.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Keine Klartext-Daten in der Cloud: Tokens werden lokal per AES-256-GCM verschlüsselt übertragen.</span>
            </div>
          )}
        </div>
      </div>

      {/* Pull Mode Selector */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-background border border-border text-xs">
        <span className="text-[11px] font-semibold text-text-muted">Beim Abrufen:</span>
        <div className="flex items-center gap-1 bg-surface p-1 rounded-lg border border-border">
          <button
            type="button"
            aria-pressed={pullMode === 'merge'}
            onClick={() => {
              setPullMode('merge');
              setConfirmReplaceOpen(false);
            }}
            className={cn(
              'inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors',
              pullMode === 'merge' ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300' : 'text-text-muted hover:text-text-primary'
            )}
          >
            <GitMerge className="w-3 h-3" />
            Zusammenführen
          </button>
          <button
            type="button"
            aria-pressed={pullMode === 'replace'}
            onClick={() => setPullMode('replace')}
            className={cn(
              'inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors',
              pullMode === 'replace' ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300' : 'text-text-muted hover:text-text-primary'
            )}
          >
            <Replace className="w-3 h-3" />
            Ersetzen
          </button>
        </div>
      </div>

      {confirmReplaceOpen && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-2.5 text-xs animate-fadeIn"
        >
          <p className="font-bold text-rose-800 dark:text-rose-200">
            Lokale Sammlung überschreiben?
          </p>
          <p className="text-[11px] text-text-muted leading-relaxed">
            Im Modus „Ersetzen“ werden deine aktuell <strong className="text-text-primary tabular-nums">{media.length}</strong> lokalen Einträge und eigene Listen durch den Cloud-Stand ersetzt.
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmReplaceOpen(false)}
              className="px-3 py-1.5 rounded-full bg-surfaceHover hover:bg-border text-[11px] font-bold text-text-primary"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={() => void executePullFromCloud()}
              className="px-3.5 py-1.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold"
            >
              Ja, lokal ersetzen
            </button>
          </div>
        </div>
      )}

      {/* Cloud Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handlePushToCloud}
          disabled={isLoading || syncCode.trim().length < 4}
          className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs shadow-sm transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed gap-1.5 text-center"
        >
          <Upload className="w-4 h-4" />
          <span>In Cloud sichern (Hochladen)</span>
          <span className="text-[10px] font-normal text-primary-foreground/80">
            {passphrase.trim() ? 'Verschlüsselt hochladen' : 'Sammlung speichern'}
          </span>
        </button>

        <button
          type="button"
          onClick={handlePullFromCloud}
          disabled={isLoading || syncCode.trim().length < 4}
          className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-surface hover:bg-surfaceHover text-text-primary hover:text-text-primary font-bold text-xs border border-border transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed gap-1.5 text-center"
        >
          <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Aus Cloud abrufen</span>
          <span className="text-[10px] font-normal text-text-muted">
            {pullMode === 'merge' ? 'Mit lokaler Liste abgleichen' : 'Lokale Liste überschreiben'}
          </span>
        </button>
      </div>
    </div>
  );
};
