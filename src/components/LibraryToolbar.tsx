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
            <div className="w-8 h-8 rounded-xl bg-zinc-800/80 border border-zinc-700/60 flex items-center justify-center">
              {selectedType === 'all' && <Library className="w-4 h-4 text-zinc-300" />}
              {selectedType === 'movie' && <Film className="w-4 h-4 text-rose-400" />}
              {selectedType === 'show' && <Tv className="w-4 h-4 text-amber-400" />}
              {selectedType === 'anime' && <Sparkles className="w-4 h-4 text-sky-400" />}
              {selectedType === 'book' && <BookOpen className="w-4 h-4 text-orange-400" />}
              {selectedType === 'game' && <Gamepad2 className="w-4 h-4 text-purple-400" />}
            </div>
            <h2 className="text-lg font-bold text-[#F1F3F7] tracking-tight">{typeLabel}</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-zinc-800 text-zinc-300 font-bold border border-zinc-700 tabular-nums">
              {filteredCount}
            </span>
          </div>

          {/* Mobile View & Selection Controls */}
          <div className="flex sm:hidden items-center gap-1.5">
            {onViewModeChange && (
              <div className="flex items-center bg-[#181B22] border border-[#282D37] rounded-full p-0.5">
                <button
                  type="button"
                  onClick={() => onViewModeChange('grid')}
                  aria-label="Kachelansicht"
                  aria-pressed={viewMode === 'grid'}
                  className={cn(
                    'p-1.5 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70',
                    viewMode === 'grid' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200'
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
                    'p-1.5 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70',
                    viewMode === 'list' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200'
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
                  'p-2 rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70',
                  selectionMode
                    ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                    : 'bg-[#181B22] text-zinc-400 hover:text-white border-[#282D37]'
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
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border border-purple-500/40 transition-colors"
            >
              <Gamepad2 className="w-3.5 h-3.5 text-purple-400" />
              <span>Plattform: {p === 'steam' ? 'Steam' : p === 'psn' ? 'PlayStation' : p === 'gog' ? 'GOG.com' : 'Andere'}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}

          {filters.consoles.map((c) => (
            <button
              key={`con:${c}`}
              type="button"
              onClick={() => removeFromArray('consoles', c)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/20 hover:bg-blue-500/30 text-blue-200 border border-blue-500/40 transition-colors"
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
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition-colors"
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
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 transition-colors"
            >
              <PackageCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>{ow === 'owned' ? 'Im Besitz' : 'Wunschliste'}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}

          {(filters.customLists || []).map((listName) => (
            <button
              key={`list:${listName}`}
              type="button"
              onClick={() => removeFromArray('customLists', listName)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 transition-colors"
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
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 border border-indigo-500/40 transition-colors"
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
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 transition-colors"
            >
              <span>Wertung: {r}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}

          {groupBy !== 'none' && (
            <button
              type="button"
              onClick={() => onGroupChange('none')}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border border-purple-500/40 transition-colors"
            >
              <Layers className="w-3.5 h-3.5 text-purple-400" />
              <span>Gruppiert: {groupLabel}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {isFilterActive && (
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white border border-zinc-700 transition-colors"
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
            { id: 'all' as const, label: 'Alle Plattformen', count: platformCounts.all, activeStyle: 'bg-zinc-800 border-zinc-500 text-white' },
            { id: 'steam' as const, label: 'Steam', count: platformCounts.steam, activeStyle: 'bg-sky-500/20 border-sky-500/50 text-sky-200' },
            { id: 'psn' as const, label: 'PlayStation', count: platformCounts.psn, activeStyle: 'bg-blue-500/20 border-blue-500/50 text-blue-200' },
            { id: 'gog' as const, label: 'GOG Galaxy', count: platformCounts.gog, activeStyle: 'bg-purple-500/20 border-purple-500/50 text-purple-200' },
            { id: 'other' as const, label: 'Andere', count: platformCounts.other, activeStyle: 'bg-zinc-700/40 border-zinc-500 text-zinc-200' },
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
                    : 'bg-[#181B22] border-[#282D37] text-zinc-400 hover:text-zinc-200 hover:border-zinc-600'
                )}
              >
                <span>{tab.label}</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/30 tabular-nums">{tab.count}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Bulk Selection Action Bar */}
      {selectionMode && (
        <div className="p-3 rounded-2xl bg-[#181B22] border border-sky-500/40 shadow-xl flex flex-wrap items-center justify-between gap-2.5 animate-fadeIn">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300">
              <CheckSquare className="w-4 h-4" />
              <span className="tabular-nums">{selectedIds.size} gewählt</span>
            </span>
            <button
              type="button"
              onClick={onSelectAllVisible}
              disabled={visibleIds.length === 0}
              className="px-2.5 py-1 rounded-lg bg-[#0F1117] hover:bg-zinc-800 border border-[#282D37] text-[11px] font-semibold text-zinc-300"
            >
              Alle {visibleIds.length} wählen
            </button>
            {selectedIds.size > 0 && (
              <button
                type="button"
                onClick={onClearSelection}
                className="px-2.5 py-1 rounded-lg bg-[#0F1117] hover:bg-zinc-800 border border-[#282D37] text-[11px] font-semibold text-zinc-400"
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
                  className="bg-[#0F1117] border border-[#282D37] rounded-lg px-2.5 py-1 text-xs text-zinc-200 focus:outline-none"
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
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold"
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
                      className="bg-[#0F1117] border border-[#282D37] rounded-lg px-2.5 py-1 text-xs text-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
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
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Löschen</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onExitSelectionMode}
              className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold"
            >
              Fertig
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
