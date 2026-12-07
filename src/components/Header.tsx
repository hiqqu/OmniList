'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Plus,
  X,
  Radar,
  Sun,
  Moon,
  Command,
} from 'lucide-react';
import { GalaxySortKey, GalaxyGroupKey, GalaxyFilterState, MediaType } from '@/types/media';
import { cn } from '@/lib/utils';
import { GogSortDropdown } from './GogSortDropdown';
import { GogFilterDropdown } from './GogFilterDropdown';
import { useTheme } from '@/context/ThemeContext';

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
  onResetDropdownFilters?: () => void;
  availableTags?: string[];
  availableCustomLists?: string[];
  activeType?: MediaType | 'all';
  onOpenCommandPalette?: () => void;
  onOpenAddModal: () => void;
  isEmptyLibrary?: boolean;
  isRadarView?: boolean;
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
  onResetDropdownFilters,
  availableTags = [],
  availableCustomLists = [],
  activeType = 'all',
  onOpenCommandPalette,
  onOpenAddModal,
  isEmptyLibrary = false,
  isRadarView = false,
}) => {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [shortcutLabel, setShortcutLabel] = useState('Strg+K');

  useEffect(() => {
    if (typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)) {
      setShortcutLabel('⌘K');
    }
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-background border-b border-border px-3 sm:px-6 py-2.5 sm:py-3.5 transition-colors">
      <div className={cn(
        'flex justify-between gap-2 sm:gap-3 max-w-[1920px] mx-auto w-full',
        !isEmptyLibrary && !isRadarView ? 'flex-col sm:flex-row sm:items-center' : 'flex-row items-center'
      )}>
        {/* Top row: Brand (mobile) + Search */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
          <Link
            href="/"
            title="Zur Startseite"
            className="flex items-center gap-1.5 font-display font-extrabold text-base uppercase tracking-tight text-text-primary lg:hidden shrink-0 hover:opacity-85 transition-opacity"
          >
            <div className="w-7 h-7 rounded-lg bg-[#0a0a0a] text-[#c8e636] border border-border flex items-center justify-center">
              <Radar className="w-3.5 h-3.5" />
            </div>
            <span className="inline lg:hidden">OmniList</span>
          </Link>

          {isRadarView && (
            <span className="font-display font-extrabold text-sm uppercase tracking-tight text-text-primary truncate">
              Sequel Radar
            </span>
          )}

          {/* Search Bar (hidden when library is empty or in Sequel Radar view) */}
          {!isEmptyLibrary && !isRadarView && (
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="omnilist-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Titel suchen… (/)"
                aria-label="Sammlung durchsuchen"
                className="w-full bg-surface border border-border focus:border-primary rounded-full pl-10 pr-11 sm:pr-20 py-2 text-xs sm:text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 transition-all"
              />

              <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    className="text-text-muted hover:text-text-primary p-2 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    title="Suche leeren"
                    aria-label="Suche leeren"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 justify-between sm:justify-end shrink-0 flex-wrap">
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label={`Schnellbefehle & Navigation (${shortcutLabel})`}
              title={`Schnellbefehle & Navigation (${shortcutLabel})`}
              className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 sm:py-1.5 rounded-full bg-surface hover:bg-surfaceHover border border-border hover:border-primary text-[11px] font-mono text-text-muted hover:text-text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            >
              <Command className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{shortcutLabel}</span>
            </button>
          )}
          {!isEmptyLibrary && !isRadarView && (
            <>
              <GogFilterDropdown
                filters={filters}
                onFilterChange={onFilterChange}
                onResetFilters={onResetFilters}
                onClearDropdownFilters={onResetDropdownFilters}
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
            </>
          )}

          {/* Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={resolvedTheme === 'dark' ? 'Zum hellen Design wechseln' : 'Zum dunklen Design wechseln'}
            title={resolvedTheme === 'dark' ? 'Helles Design aktivieren' : 'Dunkles Design aktivieren'}
            className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 rounded-full bg-surface hover:bg-surfaceHover text-text-muted hover:text-text-primary border border-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Add Media Button (hidden on mobile where MobileNav provides primary FAB) */}
          <button
            type="button"
            onClick={onOpenAddModal}
            className="hidden lg:flex items-center gap-2 px-4 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs shadow-sm active:scale-95 transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Medium hinzufügen</span>
          </button>
        </div>
      </div>
    </header>
  );
};
