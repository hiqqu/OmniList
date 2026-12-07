'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Library,
  Film,
  Tv,
  Sparkles,
  BookOpen,
  Gamepad2,
  X,
  Layers,
  PackageCheck,
  ListChecks,
  CheckSquare,
  Trash2,
  LayoutGrid,
  List,
  BarChart3,
} from 'lucide-react';
import {
  GalaxyFilterState,
  GalaxyGroupKey,
  MediaStatus,
  MediaType,
} from '@/types/media';
import { cn, getMediaStatusBadge } from '@/lib/utils';

interface PlatformCounts {
  all: number;
  steam: number;
  psn: number;
  gog: number;
  other: number;
}

interface LibraryToolbarProps {
  selectedType: MediaType | 'all';
  filteredCount: number;
  filters: GalaxyFilterState;
  onFilterChange: React.Dispatch<React.SetStateAction<GalaxyFilterState>>;
  groupBy: GalaxyGroupKey;
  onGroupChange: (g: GalaxyGroupKey) => void;
  onResetAll: () => void;
  isFilterActive: boolean;
  platformCounts: PlatformCounts;
  viewMode?: 'grid' | 'list';
  onViewModeChange?: (mode: 'grid' | 'list') => void;
  // Bulk selection controls
  selectionMode: boolean;
  onToggleSelectionMode?: () => void;
  selectedIds: Set<string>;
  visibleIds: string[];
  customLists: string[];
  onSelectAllVisible: () => void;
  onClearSelection: () => void;
  onExitSelectionMode: () => void;
  onBulkStatus: (status: MediaStatus) => void;
  onBulkOwned: (owned: boolean) => void;
  onBulkAssignList: (listName: string) => void;
  onBulkDelete: () => void;
}

export const LibraryToolbar: React.FC<LibraryToolbarProps> = ({
  selectedType,
  filteredCount,
  filters,
  onFilterChange,
  groupBy,
  onGroupChange,
  onResetAll,
  isFilterActive,
  platformCounts,
  viewMode = 'grid',
  onViewModeChange,
  selectionMode,
  onToggleSelectionMode,
  selectedIds,
  visibleIds,
  customLists,
  onSelectAllVisible,
  onClearSelection,
  onExitSelectionMode,
  onBulkStatus,
  onBulkOwned,
  onBulkAssignList,
  onBulkDelete,
}) => {
  const [bulkListTarget, setBulkListTarget] = useState('');

  const typeLabel =
    selectedType === 'all'
      ? 'Alle Medien'
      : selectedType === 'movie'
      ? 'Filme'
      : selectedType === 'show'
      ? 'Serien'
      : selectedType === 'anime'
      ? 'Anime'
      : selectedType === 'book'
      ? 'Bücher'
      : 'Videospiele';

  const groupLabel =
    groupBy === 'platform'
      ? 'Plattform'
      : groupBy === 'status'
      ? 'Status'
      : groupBy === 'genre'
      ? 'Genre'
      : 'Jahr';

  const removeFromArray = (key: keyof GalaxyFilterState, val: string) => {
    onFilterChange((prev) => ({
      ...prev,
      [key]: ((prev[key] as string[] | undefined) || []).filter((x) => x !== val),
    }));
  };

  return (
    <div className="space-y-3 mb-4">
      {/* Category Title + Active Filter Chips */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-surface border border-border flex items-center justify-center shrink-0">
              {selectedType === 'all' && <Library className="w-4 h-4 text-text-primary" />}
              {selectedType === 'movie' && <Film className="w-4 h-4 text-rose-600 dark:text-rose-400" />}
              {selectedType === 'show' && <Tv className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
              {selectedType === 'anime' && <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400" />}
              {selectedType === 'book' && <BookOpen className="w-4 h-4 text-orange-600 dark:text-orange-400" />}
              {selectedType === 'game' && <Gamepad2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />}
            </div>
            <h1 className="font-display text-2xl font-extrabold uppercase text-text-primary tracking-tight leading-none">{typeLabel}</h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-surface text-text-primary font-bold border border-border tabular-nums">
              {filteredCount}
            </span>
          </div>

          {/* Canonical View & Selection Controls across all breakpoints */}
          <div className="flex items-center gap-1.5">
            <Link
              href="/stats"
              title="Ausführliche Statistiken öffnen"
              className="inline-flex lg:hidden items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-full bg-surface hover:bg-surfaceHover border border-border text-xs font-semibold text-text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            >
              <BarChart3 className="w-3.5 h-3.5 text-text-primary" />
              <span>Statistik</span>
            </Link>
            {onViewModeChange && (
              <div className="flex items-center bg-surface border border-border rounded-full p-0.5">
                <button
                  type="button"
                  onClick={() => onViewModeChange('grid')}
                  aria-label="Kachelansicht"
                  aria-pressed={viewMode === 'grid'}
                  title="Kachelansicht"
                  className={cn(
                    'min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 sm:p-1.5 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
                    viewMode === 'grid' ? 'bg-primary text-primary-foreground' : 'text-text-muted hover:text-text-primary'
                  )}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onViewModeChange('list')}
                  aria-label="Listenansicht"
                  aria-pressed={viewMode === 'list'}
                  title="Kompakte Listenansicht"
                  className={cn(
                    'min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 sm:p-1.5 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
                    viewMode === 'list' ? 'bg-primary text-primary-foreground' : 'text-text-muted hover:text-text-primary'
                  )}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {onToggleSelectionMode && (
              <button
                type="button"
                onClick={onToggleSelectionMode}
                aria-label="Mehrfachauswahl umschalten"
                aria-pressed={selectionMode}
                title="Mehrfachauswahl / Stapelbearbeitung"
                className={cn(
                  'inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2 sm:px-3 sm:py-1.5 rounded-full text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
                  selectionMode
                    ? 'bg-accent text-accent-foreground border-primary'
                    : 'bg-surface text-text-muted hover:text-text-primary border-border'
                )}
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Auswahl</span>
              </button>
            )}
          </div>
        </div>

        {/* Unified Active Filter Chips */}
        <div className="flex items-center gap-2 flex-wrap">
          {(filters.types || []).map((t) => (
            <button
              key={`type:${t}`}
              type="button"
              onClick={() => removeFromArray('types', t)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-surface hover:bg-surfaceHover text-text-primary border border-border transition-colors"
            >
              <span>Typ: {t === 'movie' ? 'Filme' : t === 'show' ? 'Serien' : t === 'anime' ? 'Anime' : t === 'book' ? 'Bücher' : 'Videospiele'}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}

          {(filters.activity || []).map((act) => (
            <button
              key={`act:${act}`}
              type="button"
              onClick={() => removeFromArray('activity', act)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-200 border border-amber-500/30 transition-colors"
            >
              <span>{act === 'has_playtime' ? 'Mit Spielzeit' : act === 'recent_activity' ? 'Kürzlich gespielt' : 'Unbespielt (0 Std.)'}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}

          {(filters.eras || []).map((era) => {
            const eraLabel: Record<string, string> = {
              '2020s': '2020er',
              '2010s': '2010er',
              '2000s': '2000er',
              '1990s': '90er',
              classic: 'Klassiker',
            };
            return (
              <button
                key={`era:${era}`}
                type="button"
                onClick={() => removeFromArray('eras', era)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-surface hover:bg-surfaceHover text-text-primary border border-border transition-colors"
              >
                <span>Zeitraum: {eraLabel[era] || era}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            );
          })}

          {(filters.formats || []).map((fmt) => {
            const fmtLabel: Record<string, string> = {
              miniseries: 'Miniserie',
              compact: '2 - 4 Staffeln',
              longrunning: '5+ Staffeln',
              anime_tv: 'TV-Serie',
              anime_movie: 'Film',
              anime_ova: 'OVA / Special',
            };
            return (
              <button
                key={`fmt:${fmt}`}
                type="button"
                onClick={() => removeFromArray('formats', fmt)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/15 hover:bg-sky-500/25 text-sky-800 dark:text-sky-200 border border-sky-500/30 transition-colors"
              >
                <span>Format: {fmtLabel[fmt] || fmt}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            );
          })}

          {(filters.bookFormats || []).map((bf) => {
            const bfLabel: Record<string, string> = {
              physical: 'Physisch',
              ebook: 'E-Book',
              audiobook: 'Hörbuch',
            };
            return (
              <button
                key={`bf:${bf}`}
                type="button"
                onClick={() => removeFromArray('bookFormats', bf)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-orange-500/15 hover:bg-orange-500/25 text-orange-800 dark:text-orange-200 border border-orange-500/30 transition-colors"
              >
                <span>Buchformat: {bfLabel[bf] || bf}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            );
          })}

          {(filters.pageLengths || []).map((pl) => (
            <button
              key={`pl:${pl}`}
              type="button"
              onClick={() => removeFromArray('pageLengths', pl)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-orange-500/15 hover:bg-orange-500/25 text-orange-800 dark:text-orange-200 border border-orange-500/30 transition-colors"
            >
              <span>Umfang: {pl === 'short' ? 'Kurz (<200 S.)' : pl === 'medium' ? 'Mittel (200–500 S.)' : 'Umfangreich (>500 S.)'}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}

          {filters.platforms.map((p) => (
            <button
              key={`plat:${p}`}
              type="button"
              onClick={() => removeFromArray('platforms', p)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/15 hover:bg-purple-500/25 text-purple-800 dark:text-purple-200 border border-purple-500/30 transition-colors"
            >
              <Gamepad2 className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>Plattform: {p === 'steam' ? 'Steam' : p === 'psn' ? 'PlayStation' : p === 'gog' ? 'GOG.com' : 'Andere'}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}

          {filters.consoles.map((c) => (
            <button
              key={`con:${c}`}
              type="button"
              onClick={() => removeFromArray('consoles', c)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/15 hover:bg-blue-500/25 text-blue-800 dark:text-blue-200 border border-blue-500/30 transition-colors"
            >
              <span>System: {c}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}

          {filters.statuses.map((st) => (
            <button
              key={`st:${st}`}
              type="button"
              onClick={() => removeFromArray('statuses', st)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-surface hover:bg-surfaceHover text-text-primary border border-border transition-colors"
            >
              <span>Status: {getMediaStatusBadge(st as MediaStatus).label}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}

          {(filters.ownership || []).map((ow) => (
            <button
              key={`ow:${ow}`}
              type="button"
              onClick={() => removeFromArray('ownership', ow)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-200 border border-emerald-500/30 transition-colors"
            >
              <PackageCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{ow === 'owned' ? 'Im Besitz' : 'Wunschliste'}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}

          {(filters.customLists || []).map((listName) => (
            <button
              key={`list:${listName}`}
              type="button"
              onClick={() => removeFromArray('customLists', listName)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/15 hover:bg-sky-500/25 text-sky-800 dark:text-sky-200 border border-sky-500/30 transition-colors"
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>Liste: {listName}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}

          {filters.tags.map((tag) => (
            <button
              key={`tag:${tag}`}
              type="button"
              onClick={() => removeFromArray('tags', tag)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-800 dark:text-indigo-200 border border-indigo-500/30 transition-colors"
            >
              <span>Tag: {tag}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}

          {filters.ratings.map((r) => {
            const ratingLabel: Record<string, string> = {
              '90': '90+ Punkte',
              '80': '80+ Punkte',
              '70': '70+ Punkte',
              stars5: '5 Sterne',
              stars4: '4+ Sterne',
              stars3: '3+ Sterne',
            };
            return (
              <button
                key={`rat:${r}`}
                type="button"
                onClick={() => removeFromArray('ratings', r)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-200 border border-amber-500/30 transition-colors"
              >
                <span>Bewertung: {ratingLabel[r] || r}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            );
          })}

          {groupBy !== 'none' && (
            <button
              type="button"
              onClick={() => onGroupChange('none')}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/15 hover:bg-purple-500/25 text-purple-800 dark:text-purple-200 border border-purple-500/30 transition-colors"
            >
              <Layers className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>Gruppiert: {groupLabel}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {isFilterActive && filteredCount > 0 && (
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-surface hover:bg-surfaceHover text-text-muted hover:text-text-primary border border-border transition-colors"
            >
              <span>Alle Filter zurücksetzen</span>
            </button>
          )}
        </div>
      </div>

      {/* Game Platform Quick Filter Pills */}
      {selectedType === 'game' && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'all' as const, label: 'Alle Plattformen', count: platformCounts.all, activeStyle: 'bg-primary border-primary text-primary-foreground' },
            { id: 'steam' as const, label: 'Steam', count: platformCounts.steam, activeStyle: 'bg-sky-500/15 border-sky-500/40 text-sky-800 dark:text-sky-200' },
            { id: 'psn' as const, label: 'PlayStation', count: platformCounts.psn, activeStyle: 'bg-blue-500/15 border-blue-500/40 text-blue-800 dark:text-blue-200' },
            { id: 'gog' as const, label: 'GOG.com', count: platformCounts.gog, activeStyle: 'bg-purple-500/15 border-purple-500/40 text-purple-800 dark:text-purple-200' },
            { id: 'other' as const, label: 'Andere', count: platformCounts.other, activeStyle: 'bg-surfaceHover border-primary text-text-primary' },
          ].map((tab) => {
            const isAll = tab.id === 'all';
            const isActive = isAll ? filters.platforms.length === 0 : filters.platforms.includes(tab.id);
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isActive}
                onClick={() =>
                  onFilterChange((prev) => {
                    if (isAll) return { ...prev, platforms: [] };
                    const has = prev.platforms.includes(tab.id);
                    return {
                      ...prev,
                      platforms: has ? prev.platforms.filter((p) => p !== tab.id) : [...prev.platforms, tab.id],
                    };
                  })
                }
                className={cn(
                  'inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all whitespace-nowrap shrink-0',
                  isActive
                    ? tab.activeStyle
                    : 'bg-surface border-border text-text-muted hover:text-text-primary hover:border-primary'
                )}
              >
                <span>{tab.label}</span>
                <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full tabular-nums', isActive && tab.id === 'all' ? 'bg-primary-foreground/15 text-primary-foreground' : 'bg-background text-text-primary')}>{tab.count}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Bulk Selection Action Bar */}
      {selectionMode && (
        <div className="sticky top-[68px] z-20 p-3 rounded-2xl bg-surface border border-primary shadow-sm flex flex-wrap items-center justify-between gap-2.5 animate-fadeIn">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-text-primary">
              <CheckSquare className="w-4 h-4" />
              <span className="tabular-nums">{selectedIds.size} gewählt</span>
            </span>
            <button
              type="button"
              onClick={onSelectAllVisible}
              disabled={visibleIds.length === 0}
              className="px-2.5 py-1 rounded-lg bg-background hover:bg-surfaceHover border border-border text-[11px] font-semibold text-text-primary"
            >
              Alle {visibleIds.length} wählen
            </button>
            {selectedIds.size > 0 && (
              <button
                type="button"
                onClick={onClearSelection}
                className="px-2.5 py-1 rounded-lg bg-background hover:bg-surfaceHover border border-border text-[11px] font-semibold text-text-muted"
              >
                Auswahl leeren
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {selectedIds.size > 0 && (
              <>
                <select
                  aria-label="Stapel-Status setzen"
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) {
                      onBulkStatus(e.target.value as MediaStatus);
                      e.target.value = '';
                    }
                  }}
                  className="bg-background border border-border rounded-lg px-2.5 py-1 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus:border-primary"
                >
                  <option value="" disabled>
                    Status setzen...
                  </option>
                  <option value="in_progress">Gerade dabei</option>
                  <option value="planned">Geplant</option>
                  <option value="completed">Beendet</option>
                  <option value="paused">Pausiert</option>
                  <option value="dropped">Abgebrochen</option>
                  <option value="not_interested">Kein Interesse</option>
                  <option value="live_service">Live-Service</option>
                </select>

                <button
                  type="button"
                  onClick={() => onBulkOwned(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs font-semibold transition-colors"
                >
                  <PackageCheck className="w-3.5 h-3.5" />
                  <span>Im Besitz</span>
                </button>

                <button
                  type="button"
                  onClick={() => onBulkOwned(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surfaceHover hover:bg-border border border-border text-text-primary text-xs font-semibold transition-colors"
                >
                  <span>Nicht im Besitz</span>
                </button>

                {customLists.length > 0 && (
                  <div className="inline-flex items-center gap-1">
                    <select
                      aria-label="Zu Liste hinzufügen"
                      value={bulkListTarget}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBulkListTarget('');
                        if (val) onBulkAssignList(val);
                      }}
                      className="bg-background border border-border rounded-lg px-2.5 py-1 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    >
                      <option value="">Zu Liste...</option>
                      {customLists.map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <button
                  type="button"
                  onClick={onBulkDelete}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-800 dark:text-rose-200 text-xs font-semibold transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>In den Papierkorb</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onExitSelectionMode}
              className="px-3 py-1 rounded-lg bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold"
            >
              Fertig
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
