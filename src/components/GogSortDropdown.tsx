'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowUpDown,
  ChevronRight,
  Check,
  ArrowUp,
  ArrowDown,
  Layers,
} from 'lucide-react';
import { GalaxySortKey, GalaxyGroupKey, MediaType } from '@/types/media';
import { cn } from '@/lib/utils';
import { useFocusTrap } from '@/lib/use-focus-trap';

interface GogSortDropdownProps {
  sortBy: GalaxySortKey;
  sortDirection: 'asc' | 'desc';
  groupBy: GalaxyGroupKey;
  onSortChange: (sort: GalaxySortKey) => void;
  onDirectionToggle: () => void;
  onGroupChange: (group: GalaxyGroupKey) => void;
  activeType?: MediaType | 'all';
  className?: string;
}

const ALL_SORT_OPTIONS: { id: GalaxySortKey; label: string; gamesOnly?: boolean }[] = [
  { id: 'last_played', label: 'Zuletzt gespielt', gamesOnly: true },
  { id: 'game_time', label: 'Spielzeit gesamt', gamesOnly: true },
  { id: 'date_added', label: 'Hinzugefügt am' },
  { id: 'achievements', label: 'Erfolge %', gamesOnly: true },
  { id: 'critics_rating', label: 'Metacritic-Score' },
  { id: 'rating', label: 'Eigene Bewertung' },
  { id: 'title', label: 'Titel' },
  { id: 'release_date', label: 'Erscheinungsdatum' },
  { id: 'genre', label: 'Genre' },
  { id: 'platform', label: 'Plattform', gamesOnly: true },
  { id: 'tags', label: 'Tags' },
];

const ALL_GROUP_OPTIONS: { id: GalaxyGroupKey; label: string; gamesOnly?: boolean }[] = [
  { id: 'none', label: 'Nicht gruppieren' },
  { id: 'platform', label: 'Plattform', gamesOnly: true },
  { id: 'status', label: 'Status' },
  { id: 'genre', label: 'Genre' },
  { id: 'release_year', label: 'Erscheinungsjahr' },
];

export const GogSortDropdown: React.FC<GogSortDropdownProps> = ({
  sortBy,
  sortDirection,
  groupBy,
  onSortChange,
  onDirectionToggle,
  onGroupChange,
  activeType = 'all',
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeSubmenu, setActiveSubmenu] = useState<'sort' | 'group'>('sort');
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuTrapRef = useFocusTrap<HTMLDivElement>(isOpen, { trapTab: false });

  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setIsOpen(false);
        requestAnimationFrame(() => triggerRef.current?.focus());
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const items = Array.from(
          menuTrapRef.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"], [role="menuitem"]') || []
        );
        if (items.length === 0) return;
        e.preventDefault();
        const idx = items.indexOf(document.activeElement as HTMLElement);
        const nextIdx =
          e.key === 'ArrowDown'
            ? idx < 0
              ? 0
              : (idx + 1) % items.length
            : idx <= 0
            ? items.length - 1
            : idx - 1;
        items[nextIdx]?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, menuTrapRef]);

  const isGameActive = activeType === 'game';
  const sortOptions = isGameActive
    ? ALL_SORT_OPTIONS
    : ALL_SORT_OPTIONS.filter((s) => !s.gamesOnly);
  const groupOptions = isGameActive
    ? ALL_GROUP_OPTIONS
    : ALL_GROUP_OPTIONS.filter((g) => !g.gamesOnly);

  const currentSortLabel = sortOptions.find((s) => s.id === sortBy)?.label || 'Titel';
  const currentGroupLabel = groupOptions.find((g) => g.id === groupBy)?.label || 'Nicht gruppieren';

  return (
    <div className={cn('relative inline-block text-left', className)} ref={containerRef}>
      {/* Trigger Button */}
      <div className="flex items-center bg-surface border border-border hover:border-primary rounded-full text-xs text-text-primary transition-all shadow-sm">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => {
            setIsOpen((prev) => !prev);
            setActiveSubmenu('sort');
          }}
          aria-expanded={isOpen}
          aria-haspopup="menu"
          className="flex items-center gap-1.5 px-3 min-h-[38px] sm:min-h-0 py-1.5 hover:text-text-primary transition-colors"
          title="Sortier- und Gruppierungsmenü öffnen"
        >
          <ArrowUpDown className="w-3.5 h-3.5 text-text-muted shrink-0" />
          <span className="text-text-muted hidden sm:inline">Sortierung:</span>
          <span className="font-semibold text-text-primary truncate max-w-[110px] sm:max-w-none">{currentSortLabel}</span>
          {groupBy !== 'none' && (
            <span className="hidden lg:inline text-[10px] px-1.5 py-0.5 rounded-full bg-accent/30 text-text-primary border border-primary/30">
              {currentGroupLabel}
            </span>
          )}
        </button>

        <div className="w-[1px] h-4 bg-border" />

        <button
          type="button"
          onClick={onDirectionToggle}
          className="px-2.5 min-h-[38px] sm:min-h-0 py-1.5 hover:text-text-primary text-text-muted transition-colors"
          title={sortDirection === 'asc' ? 'Aufsteigend' : 'Absteigend'}
          aria-label={`Sortierrichtung: ${sortDirection === 'asc' ? 'Aufsteigend' : 'Absteigend'}`}
        >
          {sortDirection === 'asc' ? (
            <ArrowUp className="w-3.5 h-3.5 text-text-primary" />
          ) : (
            <ArrowDown className="w-3.5 h-3.5 text-text-primary" />
          )}
        </button>
      </div>

      {/* Responsive Popover */}
      {isOpen && (
        <div
          ref={menuTrapRef}
          role="menu"
          className="absolute right-0 top-full mt-1.5 z-50 flex flex-col-reverse sm:flex-row sm:items-start gap-1.5 w-[calc(100vw-1.5rem)] max-w-[300px] sm:w-auto sm:max-w-none animate-fadeIn"
        >
          {/* Submenu pane */}
          {activeSubmenu === 'sort' && (
            <div className="w-full sm:w-56 bg-surface border border-border rounded-xl shadow-2xl py-1.5 overflow-hidden animate-fadeIn">
              <div className="px-3 py-1 text-[10px] font-bold text-text-muted uppercase tracking-wider border-b border-border/60 mb-1">
                <span>Sortieren nach</span>
              </div>
              <div className="max-h-[320px] overflow-y-auto">
                {sortOptions.map((opt) => {
                  const isSelected = sortBy === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isSelected}
                      onClick={() => {
                        onSortChange(opt.id);
                        setIsOpen(false);
                        requestAnimationFrame(() => triggerRef.current?.focus());
                      }}
                      className={cn(
                        'w-full flex items-center justify-between px-3.5 py-1.5 text-xs text-left transition-colors',
                        isSelected
                          ? 'bg-primary text-primary-foreground font-semibold'
                          : 'text-text-primary hover:bg-surfaceHover hover:text-text-primary'
                      )}
                    >
                      <span>{opt.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-primary-foreground shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeSubmenu === 'group' && (
            <div className="w-full sm:w-52 bg-surface border border-border rounded-xl shadow-2xl py-1.5 overflow-hidden animate-fadeIn">
              <div className="px-3 py-1 text-[10px] font-bold text-text-muted uppercase tracking-wider border-b border-border/60 mb-1 flex items-center gap-1.5">
                <Layers className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                <span>Gruppieren nach</span>
              </div>
              <div className="space-y-0.5">
                {groupOptions.map((opt) => {
                  const isSelected = groupBy === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isSelected}
                      onClick={() => {
                        onGroupChange(opt.id);
                        setIsOpen(false);
                        requestAnimationFrame(() => triggerRef.current?.focus());
                      }}
                      className={cn(
                        'w-full flex items-center justify-between px-3.5 py-1.5 text-xs text-left transition-colors',
                        isSelected
                          ? 'bg-primary text-primary-foreground font-semibold'
                          : 'text-text-primary hover:bg-surfaceHover hover:text-text-primary'
                      )}
                    >
                      <span>{opt.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-primary-foreground shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Main Switcher Card */}
          <div className="w-full sm:w-64 bg-surface border border-border rounded-xl shadow-2xl py-2 space-y-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => setActiveSubmenu('sort')}
              className={cn(
                'w-full flex items-center justify-between px-3 py-1.5 text-xs transition-colors group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40',
                activeSubmenu === 'sort' ? 'bg-primary text-primary-foreground' : 'text-text-primary hover:bg-surfaceHover hover:text-text-primary'
              )}
            >
              <span className="font-medium shrink-0">Sortieren</span>
              <div className="flex items-center gap-1.5 min-w-0 ml-2">
                <span className="px-1.5 py-0.5 rounded bg-background text-[11px] text-text-primary border border-border truncate">
                  {currentSortLabel}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-text-muted group-hover:text-text-primary hidden sm:block shrink-0" />
              </div>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => setActiveSubmenu('group')}
              className={cn(
                'w-full flex items-center justify-between px-3 py-1.5 text-xs transition-colors group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40',
                activeSubmenu === 'group' ? 'bg-primary text-primary-foreground' : 'text-text-primary hover:bg-surfaceHover hover:text-text-primary'
              )}
            >
              <span className="font-medium shrink-0">Gruppieren</span>
              <div className="flex items-center gap-1.5 min-w-0 ml-2">
                <span className="px-1.5 py-0.5 rounded bg-background text-[11px] text-text-primary border border-border truncate">
                  {currentGroupLabel}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-text-muted group-hover:text-text-primary hidden sm:block shrink-0" />
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
