'use client';

import React from 'react';
import {
  Search,
  Plus,
  X,
  Menu,
  Radar,
  LayoutGrid,
  List,
  CheckSquare,
  Command,
  Sun,
  Moon,
} from 'lucide-react';
import { GalaxySortKey, GalaxyGroupKey, GalaxyFilterState, MediaType, ViewMode } from '@/types/media';
import { GogSortDropdown } from './GogSortDropdown';
import { GogFilterDropdown } from './GogFilterDropdown';
import { useTheme } from '@/context/ThemeContext';
import { cn } from '@/lib/utils';

export type SortOption = GalaxySortKey;

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  sortBy: GalaxySortKey;
  sortDirection: 'asc' | 'desc';
  groupBy: GalaxyGroupKey;
  onSortChange: (sort: GalaxySortKey) => void;
  onDirectionToggle: () => void;
  onGroupChange: (group: GalaxyGroupKey) => void;
  filters: GalaxyFilterState;
  onFilterChange: (filters: GalaxyFilterState) => void;
  onResetFilters: () => void;
  availableTags?: string[];
  availableCustomLists?: string[];
  activeType?: MediaType | 'all';
  viewMode?: ViewMode;
  onViewModeChange?: (mode: ViewMode) => void;
  selectionMode?: boolean;
  onToggleSelectionMode?: () => void;
  onOpenCommandPalette?: () => void;
  onOpenAddModal: () => void;
  onOpenAddModalWithQuery?: (query: string) => void;
  onOpenMobileMenu?: () => void;
  totalFilteredCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  onSearchChange,
  sortBy,
  sortDirection,
  groupBy,
  onSortChange,
  onDirectionToggle,
  onGroupChange,
  filters,
  onFilterChange,
  onResetFilters,
  availableTags = [],
  availableCustomLists = [],
  activeType = 'all',
  viewMode = 'grid',
  onViewModeChange,
  selectionMode = false,
  onToggleSelectionMode,
  onOpenCommandPalette,
  onOpenAddModal,
  onOpenAddModalWithQuery,
  onOpenMobileMenu,
  totalFilteredCount,
}) => {
  const { resolvedTheme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-md border-b border-border px-3 sm:px-6 py-2.5 sm:py-3.5 transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 max-w-[1920px] mx-auto w-full">
        {/* Top row: Mobile Menu + Brand + Search */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
          <div className="flex items-center gap-2 lg:hidden shrink-0">
            {onOpenMobileMenu && (
              <button
                type="button"
                onClick={onOpenMobileMenu}
                className="p-2 rounded-xl bg-surface border border-border text-text-primary hover:bg-surfaceHover transition-colors"
                title="Filter & Menü öffnen"
                aria-label="Menü öffnen"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}

            <div className="flex items-center gap-1.5 font-display font-extrabold text-base uppercase tracking-tight text-text-primary sm:hidden">
              <div className="w-6 h-6 rounded-md bg-[#0a0a0a] text-[#c8e636] border border-border flex items-center justify-center">
                <Radar className="w-3.5 h-3.5" />
              </div>
              <span>OmniList</span>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Sammlung durchsuchen..."
              aria-label="Sammlung durchsuchen"
              className="w-full bg-surface border border-border focus:border-primary rounded-full pl-10 pr-20 py-2 text-xs sm:text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 transition-all"
            />

            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="text-text-muted hover:text-text-primary p-1"
                  title="Suche leeren"
                  aria-label="Suche leeren"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              {onOpenCommandPalette && !searchQuery && (
                <button
                  type="button"
                  onClick={onOpenCommandPalette}
                  className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-background border border-border hover:border-primary text-[10px] font-mono text-text-muted hover:text-text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                  title="Schnellbefehle & Navigation (Strg+K)"
                >
                  <span>Strg+K</span>
                </button>
              )}
            </div>

            {searchQuery.trim().length > 0 && totalFilteredCount === 0 && onOpenAddModalWithQuery && (
              <div className="absolute left-0 top-full mt-2 z-30 w-full bg-surface border border-primary rounded-2xl p-2.5 shadow-xl flex items-center justify-between gap-2">
                <span className="text-xs text-text-primary truncate pl-1 font-medium">
                  Nicht in Sammlung: &quot;{searchQuery}&quot;
                </span>
                <button
                  type="button"
                  onClick={() => onOpenAddModalWithQuery(searchQuery)}
                  className="flex-shrink-0 px-3 py-1 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-[11px] transition-all"
                >
                  Im Katalog suchen &rarr;
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 justify-between sm:justify-end shrink-0 flex-wrap">
          <GogFilterDropdown
            filters={filters}
            onFilterChange={onFilterChange}
            onResetFilters={onResetFilters}
            availableTags={availableTags}
            availableCustomLists={availableCustomLists}
            activeType={activeType}
          />

          <GogSortDropdown
            sortBy={sortBy}
            sortDirection={sortDirection}
            groupBy={groupBy}
            onSortChange={onSortChange}
            onDirectionToggle={onDirectionToggle}
            onGroupChange={onGroupChange}
            activeType={activeType}
          />

          {/* View Mode Switcher (Grid / List) */}
          {onViewModeChange && (
            <div className="hidden sm:flex items-center bg-surface border border-border rounded-full p-0.5">
              <button
                type="button"
                onClick={() => onViewModeChange('grid')}
                aria-label="Kachelansicht"
                aria-pressed={viewMode === 'grid'}
                title="Kachelansicht"
                className={cn(
                  'p-1.5 rounded-full transition-colors',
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
                  'p-1.5 rounded-full transition-colors',
                  viewMode === 'list' ? 'bg-primary text-primary-foreground' : 'text-text-muted hover:text-text-primary'
                )}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Bulk Selection Toggle */}
          {onToggleSelectionMode && (
            <button
              type="button"
              onClick={onToggleSelectionMode}
              aria-pressed={selectionMode}
              title="Mehrfachauswahl / Stapelbearbeitung"
              className={cn(
                'hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
                selectionMode
                  ? 'bg-accent text-accent-foreground border-primary'
                  : 'bg-surface hover:bg-surfaceHover text-text-muted hover:text-text-primary border-border'
              )}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span className="hidden 2xl:inline">Auswahl</span>
            </button>
          )}

          {/* Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={resolvedTheme === 'dark' ? 'Zum Light Mode wechseln' : 'Zum Dark Mode wechseln'}
            title={resolvedTheme === 'dark' ? 'Light Mode aktivieren' : 'Dark Mode aktivieren'}
            className="p-2 rounded-full bg-surface hover:bg-surfaceHover text-text-muted hover:text-text-primary border border-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Add Media Button */}
          <button
            type="button"
            onClick={onOpenAddModal}
            className="flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs shadow-sm active:scale-95 transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span className="hidden sm:inline">Medium hinzufügen</span>
            <span className="inline sm:hidden">Neu</span>
          </button>
        </div>
      </div>
    </header>
  );
};
