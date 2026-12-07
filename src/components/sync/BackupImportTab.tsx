'use client';

import React, { useState, useRef } from 'react';
import { Download, Upload, FileSpreadsheet, GitMerge, Replace, AlertTriangle } from 'lucide-react';
import { MediaItem, SequelNotification } from '@/types/media';
import { cn } from '@/lib/utils';
import { addDismissedSequelKey } from '@/lib/sequels';
import {
  mergeMediaLibraries,
  getStoredCustomLists,
  saveStoredCustomLists,
  safeGetItem,
  safeSetItem,
} from '@/lib/storage';
import {
  STORAGE_STEAM_INPUT_KEY,
  STORAGE_PSN_NPSSO_KEY,
  STORAGE_GOG_USER_KEY,
  STORAGE_GOG_TOKEN_KEY,
} from '@/lib/gaming-sync';
import { parseImportFile, ImportFormat } from '@/lib/importers';

interface BackupImportTabProps {
  media: MediaItem[];
  sequels: SequelNotification[];
  onApplySync: (media: MediaItem[], sequels?: SequelNotification[]) => void;
  setFeedback: (fb: { type: 'success' | 'error' | 'info'; message: string } | null) => void;
  addToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

export const BackupImportTab: React.FC<BackupImportTabProps> = ({
  media,
  sequels,
  onApplySync,
  setFeedback,
  addToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importFormat, setImportFormat] = useState<ImportFormat>('auto');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [includeTokensInExport, setIncludeTokensInExport] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [pendingReplaceImport, setPendingReplaceImport] = useState<{
    fileName: string;
    parsed: ReturnType<typeof parseImportFile>;
  } | null>(null);

  const handleDownloadFile = () => {
    const exportData: Record<string, any> = {
      version: 'omnilist_v2',
      exportedAt: new Date().toISOString(),
      itemCount: media.length,
      media,
      sequels,
      customLists: getStoredCustomLists(),
    };

    if (includeTokensInExport) {
      exportData.integrations = {
        steam: { steamInput: (safeGetItem(STORAGE_STEAM_INPUT_KEY) || '').trim() },
        psn: { npsso: (safeGetItem(STORAGE_PSN_NPSSO_KEY) || '').trim() },
        gog: {
          username: (safeGetItem(STORAGE_GOG_USER_KEY) || '').trim(),
          token: (safeGetItem(STORAGE_GOG_TOKEN_KEY) || '').trim(),
        },
      };
    }

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `omnilist-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    addToast('success', 'Backup exportiert', `${media.length} Medien als JSON gespeichert`);
  };

  const commitParsedImport = (parsed: ReturnType<typeof parseImportFile>, mode: 'merge' | 'replace') => {
    if (parsed.dismissedSequels) {
      addDismissedSequelKey(parsed.dismissedSequels);
    }

    if (parsed.integrations?.steam?.steamInput) {
      safeSetItem(STORAGE_STEAM_INPUT_KEY, parsed.integrations.steam.steamInput);
    }
    if (parsed.integrations?.psn?.npsso) {
      safeSetItem(STORAGE_PSN_NPSSO_KEY, parsed.integrations.psn.npsso);
    }
    if (parsed.integrations?.gog?.username) {
      safeSetItem(STORAGE_GOG_USER_KEY, parsed.integrations.gog.username);
    }
    if (parsed.integrations?.gog?.token) {
      safeSetItem(STORAGE_GOG_TOKEN_KEY, parsed.integrations.gog.token);
    }

    let finalMedia = parsed.items;
    let summaryText = `${parsed.items.length} Medien (${parsed.detectedFormat}) importiert.`;

    if (mode === 'merge') {
      const mergeRes = mergeMediaLibraries(media, parsed.items);
      finalMedia = mergeRes.merged;
      summaryText = `${parsed.detectedFormat}: ${mergeRes.added} neue Einträge hinzugefügt, ${mergeRes.updated} abgeglichen.`;
    } else {
      summaryText = `${parsed.detectedFormat}: Sammlung mit ${parsed.items.length} Einträgen wiederhergestellt.`;
    }

    const customListsFromItems = Array.from(
      new Set([
        ...getStoredCustomLists(),
        ...finalMedia.flatMap((m) => m.customLists || []),
      ])
    );
    saveStoredCustomLists(customListsFromItems);

    const nextSequels = parsed.sequels || sequels;
    onApplySync(finalMedia, nextSequels);
    setPendingReplaceImport(null);
    setFeedback({ type: 'success', message: summaryText });
    addToast('success', 'Import erfolgreich', summaryText);
  };

  const processImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onerror = () => {
      setFeedback({
        type: 'error',
        message: 'Datei konnte nicht gelesen werden. Bitte prüfe die Berechtigung oder Dateigröße.',
      });
    };
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = parseImportFile(text, file.name, importFormat);

        if (importMode === 'replace' && media.length > 0) {
          setPendingReplaceImport({ fileName: file.name, parsed });
          setFeedback(null);
          return;
        }

        commitParsedImport(parsed, importMode);
      } catch (err: any) {
        setFeedback({
          type: 'error',
          message: err?.message || 'Fehler beim Einlesen der Datei.',
        });
      }
    };
    reader.readAsText(file);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processImportFile(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {/* Export Section */}
      <div className="p-4 rounded-2xl bg-background border border-border space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-xs font-bold text-text-primary">Lokales JSON-Backup</h3>
            <p className="text-[11px] text-text-muted leading-relaxed">
              Sichere deine komplette Sammlung ({media.length} Einträge) inklusive Bewertungen, Notizen und Listen.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadFile}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs transition-all active:scale-95 shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportieren (.json)</span>
          </button>
        </div>

        <label className="flex items-center gap-2 text-[11px] text-text-muted cursor-pointer pt-1 border-t border-border">
          <input
            type="checkbox"
            checked={includeTokensInExport}
            onChange={(e) => setIncludeTokensInExport(e.target.checked)}
            className="w-3.5 h-3.5 rounded border-border bg-background accent-emerald-500 cursor-pointer"
          />
          <span>Steam/PSN/GOG-Zugangsdaten ebenfalls in JSON einschließen</span>
        </label>
        {includeTokensInExport && (
          <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>Achtung: Zugangsdaten und Tokens werden in dieser JSON-Datei unverschlüsselt im Klartext gespeichert. Datei privat aufbewahren.</span>
          </div>
        )}
      </div>

      {/* Universal Importer Section */}
      <div className="p-4 rounded-2xl bg-background border border-border space-y-3">
        <div className="space-y-1">
          <h3 className="text-xs font-bold text-text-primary flex items-center gap-1.5">
            <FileSpreadsheet className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
            <span>Sammlung oder Exporte importieren</span>
          </h3>
          <p className="text-[11px] text-text-muted leading-relaxed">
            Unterstützt OmniList JSON sowie Exporte von <strong>Letterboxd</strong> (.csv), <strong>IMDb</strong> (.csv),{' '}
            <strong>Goodreads</strong> (.csv), <strong>AniList</strong> (.json) und <strong>MyAnimeList</strong> (.json).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="import-format-select" className="text-[10px] font-semibold text-text-muted block mb-1">
              Dateiformat
            </label>
            <select
              id="import-format-select"
              value={importFormat}
              onChange={(e) => setImportFormat(e.target.value as ImportFormat)}
              className="w-full bg-surface border border-border rounded-xl px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus:border-sky-500"
            >
              <option value="auto">Automatisch erkennen</option>
              <option value="omnilist-json">OmniList JSON Backup</option>
              <option value="letterboxd-csv">Letterboxd CSV</option>
              <option value="imdb-csv">IMDb CSV</option>
              <option value="goodreads-csv">Goodreads CSV</option>
              <option value="anilist-json">AniList JSON</option>
              <option value="mal-json">MyAnimeList JSON</option>
            </select>
          </div>

          <div>
            <span className="text-[10px] font-semibold text-text-muted block mb-1">Import-Modus</span>
            <div className="flex items-center gap-1 bg-surface p-1 rounded-xl border border-border">
              <button
                type="button"
                aria-pressed={importMode === 'merge'}
                onClick={() => {
                  setImportMode('merge');
                  setPendingReplaceImport(null);
                }}
                className={cn(
                  'flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-semibold transition-colors',
                  importMode === 'merge' ? 'bg-sky-500/20 text-sky-800 dark:text-sky-300' : 'text-text-muted hover:text-text-primary'
                )}
              >
                <GitMerge className="w-3 h-3" />
                Zusammenführen
              </button>
              <button
                type="button"
                aria-pressed={importMode === 'replace'}
                onClick={() => setImportMode('replace')}
                className={cn(
                  'flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-semibold transition-colors',
                  importMode === 'replace' ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300' : 'text-text-muted hover:text-text-primary'
                )}
              >
                <Replace className="w-3 h-3" />
                Ersetzen
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!isDraggingFile) setIsDraggingFile(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDraggingFile(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDraggingFile(false);
            const dropped = e.dataTransfer?.files?.[0];
            if (dropped) processImportFile(dropped);
          }}
          className={cn(
            'w-full flex flex-col items-center justify-center p-4 rounded-2xl text-text-primary font-bold text-xs border border-dashed transition-all active:scale-[0.99] gap-1.5 text-center',
            isDraggingFile
              ? 'bg-sky-500/10 border-sky-500'
              : 'bg-surface hover:bg-surfaceHover border-border hover:border-primary/60'
          )}
        >
          <Upload className="w-5 h-5 text-sky-700 dark:text-sky-400" />
          <span>{isDraggingFile ? 'Datei jetzt zum Importieren loslassen' : 'JSON- oder CSV-Datei auswählen oder hierher ziehen'}</span>
          <span className="text-[10px] font-normal text-text-muted">
            {importMode === 'merge'
              ? 'Bestehende Notizen & Bewertungen bleiben geschützt'
              : 'Überschreibt nach Bestätigung die aktuelle Sammlung mit der Datei'}
          </span>
        </button>

        {pendingReplaceImport && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/40 space-y-2.5 animate-fadeIn"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className="text-xs text-text-primary leading-relaxed">
                Lokale Sammlung (<strong>{media.length}</strong> Einträge) wirklich durch{' '}
                <strong>&ldquo;{pendingReplaceImport.fileName}&rdquo;</strong> ({pendingReplaceImport.parsed.items.length}{' '}
                Einträge) ersetzen? Ungesicherte Einträge gehen verloren.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingReplaceImport(null)}
                className="px-3 py-1.5 rounded-full bg-surface border border-border text-xs font-semibold text-text-muted hover:text-text-primary"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={() => commitParsedImport(pendingReplaceImport.parsed, 'merge')}
                className="px-3 py-1.5 rounded-full bg-surface hover:bg-surfaceHover border border-border text-xs font-semibold text-text-primary"
              >
                Stattdessen abgleichen
              </button>
              <button
                type="button"
                onClick={() => commitParsedImport(pendingReplaceImport.parsed, 'replace')}
                className="px-3.5 py-1.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
              >
                Ja, ersetzen
              </button>
            </div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.csv,text/csv,application/json"
          onChange={handleFileUpload}
          className="hidden"
        />
      </div>
    </div>
  );
};
