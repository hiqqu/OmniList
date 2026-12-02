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
} from '@/lib/storage';
import {
  encryptSyncPayload,
  decryptSyncPayload,
  isEncryptedEnvelope,
} from '@/lib/crypto-sync';
import {
  STORAGE_STEAM_INPUT_KEY,
  STORAGE_PSN_NPSSO_KEY,
  STORAGE_GOG_USER_KEY,
  STORAGE_GOG_TOKEN_KEY,
} from '@/lib/gaming-sync';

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
  const [includeGamingTokens, setIncludeGamingTokens] = useState(false);
  const [pullMode, setPullMode] = useState<'merge' | 'replace'>('merge');
  const [isCopied, setIsCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const savedCode =
      localStorage.getItem(STORAGE_SYNC_CODE_KEY) ||
      localStorage.getItem(LEGACY_STORAGE_SYNC_CODE_KEY);
    if (savedCode) {
      setSyncCode(savedCode);
    } else {
      const generated = createStrongSyncCode();
      setSyncCode(generated);
      localStorage.setItem(STORAGE_SYNC_CODE_KEY, generated);
    }
  }, []);

  const generateRandomCode = () => {
    const code = createStrongSyncCode();
    setSyncCode(code);
    localStorage.setItem(STORAGE_SYNC_CODE_KEY, code);
  };

  const handleCopyCode = () => {
    if (!syncCode) return;
    navigator.clipboard.writeText(syncCode);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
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
      localStorage.setItem(STORAGE_SYNC_CODE_KEY, cleanCode);

      const rawPayload: Record<string, any> = {
        media,
        sequels,
        customLists: getStoredCustomLists(),
        dismissedSequels: getDismissedSequelKeys(),
      };

      if (includeGamingTokens) {
        rawPayload.integrations = {
          steam: { steamInput: (localStorage.getItem(STORAGE_STEAM_INPUT_KEY) || '').trim() },
          psn: { npsso: (localStorage.getItem(STORAGE_PSN_NPSSO_KEY) || '').trim() },
          gog: {
            username: (localStorage.getItem(STORAGE_GOG_USER_KEY) || '').trim(),
            token: (localStorage.getItem(STORAGE_GOG_TOKEN_KEY) || '').trim(),
          },
        };
      }

      const trimmedPass = passphrase.trim();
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
      setFeedback({ type: 'error', message: 'Netzwerk- oder Verschlüsselungsfehler beim Hochladen.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePullFromCloud = async () => {
    const cleanCode = syncCode.trim().toUpperCase();
    if (!cleanCode || cleanCode.length < 4) {
      setFeedback({ type: 'error', message: 'Bitte gib einen mindestens 4-stelligen Sync-Code ein.' });
      return;
    }

    setIsLoading(true);
    setFeedback(null);

    try {
      localStorage.setItem(STORAGE_SYNC_CODE_KEY, cleanCode);
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'pull', code: cleanCode }),
      });

      const data = await res.json();
      if (!res.ok || !data.success || !data.data) {
        setFeedback({
          type: 'error',
          message: data.error || 'Kein Backup unter diesem Code gefunden.',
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
            message: err?.message || 'Entschlüsselung fehlgeschlagen. Passwort prüfen.',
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

      // Gaming Integrations optional übernehmen
      const pulledIntegrations = payloadData?.integrations;
      if (pulledIntegrations?.steam?.steamInput) {
        localStorage.setItem(STORAGE_STEAM_INPUT_KEY, pulledIntegrations.steam.steamInput);
      }
      if (pulledIntegrations?.psn?.npsso) {
        localStorage.setItem(STORAGE_PSN_NPSSO_KEY, pulledIntegrations.psn.npsso);
      }
      if (pulledIntegrations?.gog?.username) {
        localStorage.setItem(STORAGE_GOG_USER_KEY, pulledIntegrations.gog.username);
      }
      if (pulledIntegrations?.gog?.token) {
        localStorage.setItem(STORAGE_GOG_TOKEN_KEY, pulledIntegrations.gog.token);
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
        message: `Synchronisation abgeschlossen (${pullMode === 'merge' ? 'Smart Merge' : 'Ersetzt'}): ${mergeSummary}.`,
      });
      addToast(
        'success',
        data.mode === 'cloud' ? 'Aus Cloud geladen' : 'Vom Server geladen',
        mergeSummary
      );
    } catch {
      setFeedback({ type: 'error', message: 'Netzwerkfehler beim Abrufen der Daten.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-background border border-border space-y-3">
        <div className="flex items-center justify-between">
          <label htmlFor="omni-sync-code" className="text-xs font-bold text-text-primary flex items-center gap-1.5">
            <Key className="w-3.5 h-3.5 text-emerald-400" />
            <span>Dein persönlicher Sync-Code</span>
          </label>
          <button
            type="button"
            onClick={generateRandomCode}
            className="text-[11px] font-medium text-emerald-400 hover:text-emerald-300 underline"
          >
            Neu generieren
          </button>
        </div>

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
            className="flex-1 bg-surface border border-border focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold tracking-wider text-emerald-300 focus:outline-none uppercase"
          />
          <button
            type="button"
            onClick={handleCopyCode}
            className="p-2.5 rounded-xl bg-surfaceHover hover:bg-border text-text-primary hover:text-text-primary border border-border transition-colors shrink-0"
            title="Code kopieren"
            aria-label="Sync-Code kopieren"
          >
            {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>

        {/* Optional E2E Encryption Passphrase */}
        <div className="pt-2 border-t border-border space-y-1.5">
          <label htmlFor="omni-sync-passphrase" className="text-[11px] font-semibold text-text-primary flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-sky-400" />
            <span>Optionales Sync-Passwort (Ende-zu-Ende-Verschlüsselung)</span>
          </label>
          <input
            id="omni-sync-passphrase"
            type="password"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            placeholder="Leer lassen für unverschlüsselten Sync oder Passwort setzen..."
            className="w-full bg-surface border border-border focus:border-sky-500 rounded-xl px-3.5 py-2 text-xs text-text-primary focus:outline-none"
          />
          {passphrase.trim() && (
            <p className="text-[10px] text-sky-300 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 shrink-0" />
              Daten werden lokal mit AES-256-GCM verschlüsselt, bevor sie gesendet werden.
            </p>
          )}
        </div>

        {/* Privacy option: Gaming Tokens */}
        <div className="pt-2 border-t border-border space-y-1.5">
          <label className="flex items-start gap-2 text-xs text-text-primary cursor-pointer">
            <input
              type="checkbox"
              checked={includeGamingTokens}
              onChange={(e) => setIncludeGamingTokens(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-border bg-background text-emerald-500 accent-emerald-500 cursor-pointer"
            />
            <span>
              <span className="font-medium block">Gaming-Zugangsdaten (Steam/PSN/GOG) mit in Cloud speichern</span>
              <span className="text-[10px] text-text-muted block">
                Standardmäßig deaktiviert. Empfehlung: Nur mit Sync-Passwort aktivieren.
              </span>
            </span>
          </label>
          {includeGamingTokens && !passphrase.trim() && (
            <div className="flex items-center gap-1.5 text-[10px] text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg px-2.5 py-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Ohne Passwort werden PSN/GOG-Tokens unverschlüsselt unter deinem Sync-Code abgelegt.</span>
            </div>
          )}
        </div>
      </div>

      {/* Pull Mode Selector */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-background border border-border text-xs">
        <span className="text-[11px] font-semibold text-text-muted">Beim Laden (Pull):</span>
        <div className="flex items-center gap-1 bg-surface p-1 rounded-lg border border-border">
          <button
            type="button"
            onClick={() => setPullMode('merge')}
            className={cn(
              'inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors',
              pullMode === 'merge' ? 'bg-emerald-500/20 text-emerald-300' : 'text-text-muted hover:text-text-primary'
            )}
          >
            <GitMerge className="w-3 h-3" />
            Zusammenführen
          </button>
          <button
            type="button"
            onClick={() => setPullMode('replace')}
            className={cn(
              'inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors',
              pullMode === 'replace' ? 'bg-amber-500/20 text-amber-300' : 'text-text-muted hover:text-text-primary'
            )}
          >
            <Replace className="w-3 h-3" />
            Ersetzen
          </button>
        </div>
      </div>

      {/* Cloud Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handlePushToCloud}
          disabled={isLoading}
          className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-900/20 transition-all active:scale-95 disabled:opacity-50 gap-1.5 text-center"
        >
          <Upload className="w-4 h-4" />
          <span>In Cloud sichern (Push)</span>
          <span className="text-[10px] font-normal text-emerald-100/80">
            {passphrase.trim() ? 'Verschlüsselt hochladen' : 'Sammlung speichern'}
          </span>
        </button>

        <button
          type="button"
          onClick={handlePullFromCloud}
          disabled={isLoading}
          className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-surface hover:bg-surfaceHover text-text-primary hover:text-text-primary font-bold text-xs border border-border transition-all active:scale-95 disabled:opacity-50 gap-1.5 text-center"
        >
          <Download className="w-4 h-4 text-emerald-400" />
          <span>Aus Cloud laden (Pull)</span>
          <span className="text-[10px] font-normal text-text-muted">
            {pullMode === 'merge' ? 'Mit lokaler Liste abgleichen' : 'Lokale Liste überschreiben'}
          </span>
        </button>
      </div>
    </div>
  );
};
