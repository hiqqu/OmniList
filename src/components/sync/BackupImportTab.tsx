'use client';

import React, { useState, useRef } from 'react';
import { Download, Upload, FileSpreadsheet, GitMerge, Replace } from 'lucide-react';
import { MediaItem, SequelNotification } from '@/types/media';
import { cn } from '@/lib/utils';
import { addDismissedSequelKey } from '@/lib/sequels';
import {
  mergeMediaLibraries,
  getStoredCustomLists,
  saveStoredCustomLists,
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
        steam: { steamInput: (localStorage.getItem(STORAGE_STEAM_INPUT_KEY) || '').trim() },
        psn: { npsso: (localStorage.getItem(STORAGE_PSN_NPSSO_KEY) || '').trim() },
        gog: {
          username: (localStorage.getItem(STORAGE_GOG_USER_KEY) || '').trim(),
          token: (localStorage.getItem(STORAGE_GOG_TOKEN_KEY) || '').trim(),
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
    URL.revokeObjectURL(url);

    addToast('success', 'Backup exportiert', `${media.length} Medien als JSON gespeichert`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = parseImportFile(text, file.name, importFormat);

        if (parsed.dismissedSequels) {
          addDismissedSequelKey(parsed.dismissedSequels);
        }

        if (parsed.integrations?.steam?.steamInput) {
          localStorage.setItem(STORAGE_STEAM_INPUT_KEY, parsed.integrations.steam.steamInput);
        }
        if (parsed.integrations?.psn?.npsso) {
          localStorage.setItem(STORAGE_PSN_NPSSO_KEY, parsed.integrations.psn.npsso);
        }
        if (parsed.integrations?.gog?.username) {
          localStorage.setItem(STORAGE_GOG_USER_KEY, parsed.integrations.gog.username);
        }
        if (parsed.integrations?.gog?.token) {
          localStorage.setItem(STORAGE_GOG_TOKEN_KEY, parsed.integrations.gog.token);
        }

        let finalMedia = parsed.items;
        let summaryText = `${parsed.items.length} Medien (${parsed.detectedFormat}) importiert.`;

        if (importMode === 'merge') {
          const mergeRes = mergeMediaLibraries(media, parsed.items);
          finalMedia = mergeRes.merged;
          summaryText = `${parsed.detectedFormat}: ${mergeRes.added} neue Einträge hinzugefügt, ${mergeRes.updated} abgeglichen.`;
        } else {
          summaryText = `${parsed.detectedFormat}: Sammlung mit ${parsed.items.length} Einträgen wiederhergestellt.`;
        }

        // Preserve custom lists from items if any
        const customListsFromItems = Array.from(
          new Set([
            ...getStoredCustomLists(),
            ...finalMedia.flatMap((m) => m.customLists || []),
          ])
        );
        saveStoredCustomLists(customListsFromItems);

        const nextSequels = parsed.sequels || sequels;
        onApplySync(finalMedia, nextSequels);
        setFeedback({ type: 'success', message: summaryText });
        addToast('success', 'Import erfolgreich', summaryText);
      } catch (err: any) {
        setFeedback({
          type: 'error',
          message: err?.message || 'Fehler beim Einlesen der Datei.',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {/* Export Section */}
      <div className="p-4 rounded-2xl bg-background border border-border space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-text-primary">Lokales JSON-Backup</h4>
            <p className="text-[11px] text-text-muted leading-relaxed">
              Sichere deine komplette Sammlung ({media.length} Einträge) inklusive Bewertungen, Notizen und Listen.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadFile}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-all active:scale-95 shrink-0"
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
      </div>

      {/* Universal Importer Section */}
      <div className="p-4 rounded-2xl bg-background border border-border space-y-3">
        <div className="space-y-1">
          <h4 className="text-xs font-bold text-text-primary flex items-center gap-1.5">
            <FileSpreadsheet className="w-3.5 h-3.5 text-sky-400" />
            <span>Sammlung oder Exporte importieren</span>
          </h4>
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
              className="w-full bg-surface border border-border rounded-xl px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-sky-500"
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
                onClick={() => setImportMode('merge')}
                className={cn(
                  'flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-semibold transition-colors',
                  importMode === 'merge' ? 'bg-sky-500/20 text-sky-300' : 'text-text-muted hover:text-text-primary'
                )}
              >
                <GitMerge className="w-3 h-3" />
                Abgleichen
              </button>
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={cn(
                  'flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-semibold transition-colors',
                  importMode === 'replace' ? 'bg-amber-500/20 text-amber-300' : 'text-text-muted hover:text-text-primary'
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
          className="w-full flex flex-col items-center justify-center p-4 rounded-2xl bg-surface hover:bg-surfaceHover text-text-primary hover:text-text-primary font-bold text-xs border border-dashed border-border hover:border-sky-400/60 transition-all active:scale-[0.99] gap-1.5 text-center"
        >
          <Upload className="w-5 h-5 text-sky-400" />
          <span>JSON- oder CSV-Datei zum Importieren auswählen</span>
          <span className="text-[10px] font-normal text-text-muted">
            {importMode === 'merge'
              ? 'Bestehende Notizen & Bewertungen bleiben geschützt'
              : 'Überschreibt die aktuelle Sammlung mit der Datei'}
          </span>
        </button>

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
