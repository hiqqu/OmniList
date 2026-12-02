'use client';

import React, { useState } from 'react';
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
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-surface border border-border flex items-center justify-center">
              {selectedType === 'all' && <Library className="w-4 h-4 text-text-primary" />}
              {selectedType === 'movie' && <Film className="w-4 h-4 text-rose-600" />}
              {selectedType === 'show' && <Tv className="w-4 h-4 text-amber-600" />}
              {selectedType === 'anime' && <Sparkles className="w-4 h-4 text-sky-600" />}
              {selectedType === 'book' && <BookOpen className="w-4 h-4 text-orange-600" />}
              {selectedType === 'game' && <Gamepad2 className="w-4 h-4 text-purple-600" />}
            </div>
            <h2 className="font-display text-2xl font-extrabold uppercase text-text-primary tracking-tight leading-none">{typeLabel}</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-surface text-text-primary font-bold border border-border tabular-nums">
              {filteredCount}
            </span>
          </div>

          {/* Mobile View & Selection Controls */}
          <div className="flex sm:hidden items-center gap-1.5">
            {onViewModeChange && (
              <div className="flex items-center bg-surface border border-border rounded-full p-0.5">
                <button
                  type="button"
                  onClick={() => onViewModeChange('grid')}
                  aria-label="Kachelansicht"
                  aria-pressed={viewMode === 'grid'}
                  className={cn(
                    'p-1.5 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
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
                  className={cn(
                    'p-1.5 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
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
                className={cn(
                  'p-2 rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
                  selectionMode
                    ? 'bg-accent text-accent-foreground border-primary'
                    : 'bg-surface text-text-muted hover:text-text-primary border-border'
                )}
              >
                <CheckSquare className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Unified Active Filter Chips */}
        <div className="flex items-center gap-2 flex-wrap">
          {filters.platforms.map((p) => (
            <button
              key={`plat:${p}`}
              type="button"
              onClick={() => removeFromArray('platforms', p)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 hover:bg-purple-200 text-purple-900 border border-purple-300 transition-colors"
            >
              <Gamepad2 className="w-3.5 h-3.5 text-purple-700" />
              <span>Plattform: {p === 'steam' ? 'Steam' : p === 'psn' ? 'PlayStation' : p === 'gog' ? 'GOG.com' : 'Andere'}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}

          {filters.consoles.map((c) => (
            <button
              key={`con:${c}`}
              type="button"
              onClick={() => removeFromArray('consoles', c)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 hover:bg-blue-200 text-blue-900 border border-blue-300 transition-colors"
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
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border border-emerald-300 transition-colors"
            >
              <PackageCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span>{ow === 'owned' ? 'Im Besitz' : 'Wunschliste'}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}

          {(filters.customLists || []).map((listName) => (
            <button
              key={`list:${listName}`}
              type="button"
              onClick={() => removeFromArray('customLists', listName)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-100 hover:bg-sky-200 text-sky-900 border border-sky-300 transition-colors"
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
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-100 hover:bg-indigo-200 text-indigo-900 border border-indigo-300 transition-colors"
            >
              <span>Tag: {tag}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}

          {filters.ratings.map((r) => (
            <button
              key={`rat:${r}`}
              type="button"
              onClick={() => removeFromArray('ratings', r)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 transition-colors"
            >
              <span>Wertung: {r}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}

          {groupBy !== 'none' && (
            <button
              type="button"
              onClick={() => onGroupChange('none')}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 hover:bg-purple-200 text-purple-900 border border-purple-300 transition-colors"
            >
              <Layers className="w-3.5 h-3.5 text-purple-700" />
              <span>Gruppiert: {groupLabel}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {isFilterActive && (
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
            { id: 'steam' as const, label: 'Steam', count: platformCounts.steam, activeStyle: 'bg-sky-100 border-sky-400 text-sky-900' },
            { id: 'psn' as const, label: 'PlayStation', count: platformCounts.psn, activeStyle: 'bg-blue-100 border-blue-400 text-blue-900' },
            { id: 'gog' as const, label: 'GOG Galaxy', count: platformCounts.gog, activeStyle: 'bg-purple-100 border-purple-400 text-purple-900' },
            { id: 'other' as const, label: 'Andere', count: platformCounts.other, activeStyle: 'bg-surfaceHover border-primary text-text-primary' },
          ].map((tab) => {
            const isAll = tab.id === 'all';
            const isActive = isAll ? filters.platforms.length === 0 : filters.platforms.includes(tab.id);
            return (
              <button
                key={tab.id}
                type="button"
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
                <span className={cn('text-[10px] px-1.5 py-0.2 rounded-full tabular-nums', isActive && tab.id === 'all' ? 'bg-white/20 text-white' : 'bg-background text-text-primary')}>{tab.count}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Bulk Selection Action Bar */}
      {selectionMode && (
        <div className="p-3 rounded-2xl bg-surface border border-primary shadow-sm flex flex-wrap items-center justify-between gap-2.5 animate-fadeIn">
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
                  className="bg-background border border-border rounded-lg px-2.5 py-1 text-xs text-text-primary focus:outline-none focus:border-primary"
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
                </select>

                <button
                  type="button"
                  onClick={() => onBulkOwned(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 text-emerald-900 text-xs font-semibold"
                >
                  <PackageCheck className="w-3.5 h-3.5" />
                  <span>Im Besitz</span>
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
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 border border-rose-300 text-rose-900 text-xs font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Löschen</span>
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
