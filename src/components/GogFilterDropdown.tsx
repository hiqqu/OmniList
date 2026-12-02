'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  SlidersHorizontal,
  ChevronRight,
  Check,
  RotateCcw,
} from 'lucide-react';
import { GalaxyFilterState, MediaType } from '@/types/media';
import { cn } from '@/lib/utils';

interface GogFilterDropdownProps {
  filters: GalaxyFilterState;
  onFilterChange: (filters: GalaxyFilterState) => void;
  onResetFilters: () => void;
  availableTags?: string[];
  availableCustomLists?: string[];
  activeType?: MediaType | 'all';
  className?: string;
}

export type FilterCategory =
  | 'activity'
  | 'platform'
  | 'consoles'
  | 'rating'
  | 'tags'
  | 'customLists'
  | 'status'
  | 'ownership'
  | 'eras'
  | 'formats'
  | 'bookFormats'
  | 'pageLengths'
  | 'types';

const ACTIVITY_OPTIONS = [
  { id: 'recent_activity', label: 'Zuletzt gespielt' },
  { id: 'has_playtime', label: 'Gespielt' },
  { id: 'unplayed', label: 'Noch unberührt' },
];

const PLATFORM_OPTIONS = [
  { id: 'steam', label: 'Steam' },
  { id: 'psn', label: 'PlayStation' },
  { id: 'gog', label: 'GOG.com' },
  { id: 'other', label: 'Andere Plattformen' },
];

const CONSOLE_OPTIONS = [
  { id: 'PS5', label: 'PS5' },
  { id: 'PS4', label: 'PS4' },
  { id: 'PS3', label: 'PS3' },
  { id: 'PC', label: 'PC' },
  { id: 'other', label: 'Andere Systeme' },
];

const RATING_OPTIONS = [
  { id: '90', label: '90+ Punkte' },
  { id: '80', label: '80+ Punkte' },
  { id: '70', label: '70+ Punkte' },
  { id: 'stars5', label: '5 Sterne' },
  { id: 'stars4', label: '4+ Sterne' },
  { id: 'stars3', label: '3+ Sterne' },
];

const OWNERSHIP_OPTIONS = [
  { id: 'owned', label: 'Im Besitz' },
  { id: 'wishlist', label: 'Wunschliste' },
];

const ERA_OPTIONS = [
  { id: '2020s', label: '2020er' },
  { id: '2010s', label: '2010er' },
  { id: '2000s', label: '2000er' },
  { id: '1990s', label: '90er' },
  { id: 'classic', label: 'Klassiker' },
];

const FORMAT_OPTIONS_SHOW = [
  { id: 'miniseries', label: 'Miniserie' },
  { id: 'compact', label: '2 - 4 Staffeln' },
  { id: 'longrunning', label: '5+ Staffeln' },
];

const FORMAT_OPTIONS_ANIME = [
  { id: 'anime_tv', label: 'TV-Serie' },
  { id: 'anime_movie', label: 'Film' },
  { id: 'anime_ova', label: 'OVA / Special' },
];

const BOOK_FORMAT_OPTIONS = [
  { id: 'physical', label: 'Physisch' },
  { id: 'ebook', label: 'E-Book' },
  { id: 'audiobook', label: 'Hörbuch' },
];

const PAGE_LENGTH_OPTIONS = [
  { id: 'short', label: '< 200 Seiten' },
  { id: 'medium', label: '200 - 500 Seiten' },
  { id: 'long', label: '> 500 Seiten' },
];

const TYPE_OPTIONS = [
  { id: 'game', label: 'Videospiele' },
  { id: 'movie', label: 'Filme' },
  { id: 'show', label: 'Serien' },
  { id: 'anime', label: 'Anime' },
  { id: 'book', label: 'Bücher' },
];

export const GogFilterDropdown: React.FC<GogFilterDropdownProps> = ({
  filters,
  onFilterChange,
  onResetFilters,
  availableTags = [],
  availableCustomLists = [],
  activeType = 'all',
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const getStatusOptions = () => {
    switch (activeType) {
      case 'game':
        return [
          { id: 'live_service', label: 'Live-Service / Endlos' },
          { id: 'in_progress', label: 'Gerade dabei' },
          { id: 'completed', label: 'Beendet' },
          { id: 'planned', label: 'Geplant' },
          { id: 'paused', label: 'Pausiert' },
          { id: 'dropped', label: 'Abgebrochen' },
          { id: 'not_interested', label: 'Kein Interesse' },
        ];
      case 'movie':
        return [
          { id: 'completed', label: 'Gesehen' },
          { id: 'in_progress', label: 'Am Schauen' },
          { id: 'planned', label: 'Watchlist' },
          { id: 'paused', label: 'Pausiert' },
          { id: 'dropped', label: 'Abgebrochen' },
          { id: 'not_interested', label: 'Kein Interesse' },
        ];
      case 'show':
        return [
          { id: 'in_progress', label: 'Aktuell am Schauen' },
          { id: 'planned', label: 'Watchlist' },
          { id: 'completed', label: 'Komplett geschaut' },
          { id: 'paused', label: 'Pausiert' },
          { id: 'dropped', label: 'Abgebrochen' },
          { id: 'not_interested', label: 'Kein Interesse' },
        ];
      case 'anime':
        return [
          { id: 'in_progress', label: 'Am Schauen' },
          { id: 'planned', label: 'Geplant' },
          { id: 'completed', label: 'Abgeschlossen' },
          { id: 'paused', label: 'Pausiert' },
          { id: 'dropped', label: 'Abgebrochen' },
          { id: 'not_interested', label: 'Kein Interesse' },
        ];
      case 'book':
        return [
          { id: 'in_progress', label: 'Lese ich aktuell' },
          { id: 'planned', label: 'Leseliste' },
          { id: 'completed', label: 'Gelesen' },
          { id: 'paused', label: 'Pausiert' },
          { id: 'dropped', label: 'Abgebrochen' },
          { id: 'not_interested', label: 'Kein Interesse' },
        ];
      case 'all':
      default:
        return [
          { id: 'in_progress', label: 'Gerade dabei' },
          { id: 'completed', label: 'Beendet' },
          { id: 'planned', label: 'Geplant' },
          { id: 'paused', label: 'Pausiert' },
          { id: 'dropped', label: 'Abgebrochen' },
          { id: 'not_interested', label: 'Kein Interesse' },
          { id: 'live_service', label: 'Live-Service' },
        ];
    }
  };

  const getCategories = (): { id: FilterCategory; label: string; count: number }[] => {
    const customListsCat: { id: FilterCategory; label: string; count: number }[] =
      availableCustomLists.length > 0 || (filters.customLists?.length || 0) > 0
        ? [{ id: 'customLists', label: 'Eigene Listen', count: (filters.customLists || []).length }]
        : [];

    switch (activeType) {
      case 'game':
        return [
          { id: 'activity', label: 'Spielzeit & Aktivität', count: (filters.activity || []).length },
          { id: 'platform', label: 'Plattformen', count: filters.platforms.length },
          { id: 'consoles', label: 'Konsolen & Systeme', count: filters.consoles.length },
          { id: 'status', label: 'Status', count: filters.statuses.length },
          { id: 'rating', label: 'Bewertung & Metacritic', count: filters.ratings.length },
          { id: 'tags', label: 'Genres & Tags', count: filters.tags.length },
          ...customListsCat,
          { id: 'ownership', label: 'Besitz', count: (filters.ownership || []).length },
        ];
      case 'movie':
        return [
          { id: 'tags', label: 'Genres', count: filters.tags.length },
          { id: 'eras', label: 'Erscheinungsjahrzehnt', count: (filters.eras || []).length },
          { id: 'rating', label: 'Bewertung & Metascore', count: filters.ratings.length },
          { id: 'status', label: 'Status', count: filters.statuses.length },
          ...customListsCat,
          { id: 'ownership', label: 'Besitz & Verfügbarkeit', count: (filters.ownership || []).length },
        ];
      case 'show':
        return [
          { id: 'formats', label: 'Staffel-Umfang', count: (filters.formats || []).length },
          { id: 'tags', label: 'Genres', count: filters.tags.length },
          { id: 'eras', label: 'Erscheinungsjahrzehnt', count: (filters.eras || []).length },
          { id: 'rating', label: 'Bewertung', count: filters.ratings.length },
          { id: 'status', label: 'Status', count: filters.statuses.length },
          ...customListsCat,
          { id: 'ownership', label: 'Besitz', count: (filters.ownership || []).length },
        ];
      case 'anime':
        return [
          { id: 'formats', label: 'Format', count: (filters.formats || []).length },
          { id: 'tags', label: 'Genres & Themen', count: filters.tags.length },
          { id: 'eras', label: 'Erscheinungsjahrzehnt', count: (filters.eras || []).length },
          { id: 'rating', label: 'Bewertung', count: filters.ratings.length },
          { id: 'status', label: 'Status', count: filters.statuses.length },
          ...customListsCat,
          { id: 'ownership', label: 'Besitz', count: (filters.ownership || []).length },
        ];
      case 'book':
        return [
          { id: 'bookFormats', label: 'Format & Ausgabe', count: (filters.bookFormats || []).length },
          { id: 'pageLengths', label: 'Seitenumfang', count: (filters.pageLengths || []).length },
          { id: 'tags', label: 'Genres & Themen', count: filters.tags.length },
          { id: 'rating', label: 'Bewertung', count: filters.ratings.length },
          { id: 'status', label: 'Status', count: filters.statuses.length },
          ...customListsCat,
          { id: 'ownership', label: 'Besitz', count: (filters.ownership || []).length },
        ];
      case 'all':
      default:
        return [
          { id: 'types', label: 'Medientyp', count: (filters.types || []).length },
          { id: 'status', label: 'Status', count: filters.statuses.length },
          { id: 'rating', label: 'Bewertung', count: filters.ratings.length },
          { id: 'ownership', label: 'Besitz', count: (filters.ownership || []).length },
          ...customListsCat,
          { id: 'tags', label: 'Genres & Tags', count: filters.tags.length },
        ];
    }
  };

  const categories = getCategories();
  const [activeCategory, setActiveCategory] = useState<FilterCategory>(categories[0].id);

  useEffect(() => {
    if (!categories.some((c) => c.id === activeCategory)) {
      setActiveCategory(categories[0].id);
    }
  }, [activeType, categories, activeCategory]);

  const toggleItem = (category: FilterCategory, id: string) => {
    const nextFilters: GalaxyFilterState = {
      ...filters,
      platforms: [...filters.platforms],
      consoles: [...filters.consoles],
      activity: [...(filters.activity || [])],
      ratings: [...filters.ratings],
      tags: [...filters.tags],
      customLists: [...(filters.customLists || [])],
      statuses: [...filters.statuses],
      ownership: [...(filters.ownership || [])],
      eras: [...(filters.eras || [])],
      formats: [...(filters.formats || [])],
      bookFormats: [...(filters.bookFormats || [])],
      pageLengths: [...(filters.pageLengths || [])],
      types: [...(filters.types || [])],
    };

    const toggleInArray = (arr: string[]) => {
      const set = new Set(arr);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      return Array.from(set);
    };

    if (category === 'activity') nextFilters.activity = toggleInArray(nextFilters.activity || []);
    else if (category === 'platform') nextFilters.platforms = toggleInArray(nextFilters.platforms);
    else if (category === 'consoles') nextFilters.consoles = toggleInArray(nextFilters.consoles);
    else if (category === 'rating') nextFilters.ratings = toggleInArray(nextFilters.ratings);
    else if (category === 'tags') nextFilters.tags = toggleInArray(nextFilters.tags);
    else if (category === 'customLists') nextFilters.customLists = toggleInArray(nextFilters.customLists || []);
    else if (category === 'status') nextFilters.statuses = toggleInArray(nextFilters.statuses);
    else if (category === 'ownership') nextFilters.ownership = toggleInArray(nextFilters.ownership || []);
    else if (category === 'eras') nextFilters.eras = toggleInArray(nextFilters.eras || []);
    else if (category === 'formats') nextFilters.formats = toggleInArray(nextFilters.formats || []);
    else if (category === 'bookFormats') nextFilters.bookFormats = toggleInArray(nextFilters.bookFormats || []);
    else if (category === 'pageLengths') nextFilters.pageLengths = toggleInArray(nextFilters.pageLengths || []);
    else if (category === 'types') nextFilters.types = toggleInArray(nextFilters.types || []);

    onFilterChange(nextFilters);
  };

  const totalActiveFilters = categories.reduce((sum, cat) => sum + cat.count, 0);

  const renderCheckbox = (
    category: FilterCategory,
    id: string,
    label: string,
    isChecked: boolean,
    checkedColor: string
  ) => (
    <button
      key={id}
      type="button"
      role="checkbox"
      aria-checked={isChecked}
      onClick={() => toggleItem(category, id)}
      className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-surfaceHover cursor-pointer text-xs text-text-primary transition-colors select-none text-left"
    >
      <span
        className={cn(
          'w-4 h-4 rounded border flex items-center justify-center transition-all shrink-0',
          isChecked ? `${checkedColor} text-white` : 'bg-background border-border'
        )}
      >
        {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
      </span>
      <span className={cn('truncate', isChecked && 'text-white font-medium')}>{label}</span>
    </button>
  );

  const renderOptions = () => {
    switch (activeCategory) {
      case 'activity':
        return (
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5 mb-1">
              Spielzeit &amp; Aktivität ({filters.activity?.length || 0} gewählt)
            </div>
            {ACTIVITY_OPTIONS.map((opt) =>
              renderCheckbox(
                'activity',
                opt.id,
                opt.label,
                (filters.activity || []).includes(opt.id),
                'bg-amber-600 border-amber-500'
              )
            )}
          </div>
        );

      case 'platform':
        return (
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5 mb-1">
              Plattformen ({filters.platforms.length} gewählt)
            </div>
            {PLATFORM_OPTIONS.map((opt) =>
              renderCheckbox('platform', opt.id, opt.label, filters.platforms.includes(opt.id), 'bg-purple-600 border-purple-500')
            )}
          </div>
        );

      case 'consoles':
        return (
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5 mb-1">
              Konsolen &amp; Systeme
            </div>
            {CONSOLE_OPTIONS.map((opt) =>
              renderCheckbox('consoles', opt.id, opt.label, filters.consoles.includes(opt.id), 'bg-blue-600 border-blue-500')
            )}
          </div>
        );

      case 'rating':
        return (
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5 mb-1">
              Bewertung &amp; Kritiken
            </div>
            {RATING_OPTIONS.map((opt) =>
              renderCheckbox('rating', opt.id, opt.label, filters.ratings.includes(opt.id), 'bg-amber-600 border-amber-500')
            )}
          </div>
        );

      case 'status':
        return (
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5 mb-1">
              Status ({filters.statuses.length} gewählt)
            </div>
            {getStatusOptions().map((opt) =>
              renderCheckbox('status', opt.id, opt.label, filters.statuses.includes(opt.id), 'bg-emerald-600 border-emerald-500')
            )}
          </div>
        );

      case 'ownership':
        return (
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5 mb-1">
              Besitz &amp; Verfügbarkeit
            </div>
            {OWNERSHIP_OPTIONS.map((opt) =>
              renderCheckbox('ownership', opt.id, opt.label, (filters.ownership || []).includes(opt.id), 'bg-teal-600 border-teal-500')
            )}
          </div>
        );

      case 'eras':
        return (
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5 mb-1">
              Erscheinungsjahrzehnt
            </div>
            {ERA_OPTIONS.map((opt) =>
              renderCheckbox('eras', opt.id, opt.label, (filters.eras || []).includes(opt.id), 'bg-rose-600 border-rose-500')
            )}
          </div>
        );

      case 'formats': {
        const formatOptions = activeType === 'anime' ? FORMAT_OPTIONS_ANIME : FORMAT_OPTIONS_SHOW;
        return (
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5 mb-1">
              Format &amp; Umfang
            </div>
            {formatOptions.map((opt) =>
              renderCheckbox('formats', opt.id, opt.label, (filters.formats || []).includes(opt.id), 'bg-indigo-600 border-indigo-500')
            )}
          </div>
        );
      }

      case 'bookFormats':
        return (
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5 mb-1">
              Ausgabe &amp; Format
            </div>
            {BOOK_FORMAT_OPTIONS.map((opt) =>
              renderCheckbox('bookFormats', opt.id, opt.label, (filters.bookFormats || []).includes(opt.id), 'bg-orange-600 border-orange-500')
            )}
          </div>
        );

      case 'pageLengths':
        return (
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5 mb-1">
              Seitenumfang
            </div>
            {PAGE_LENGTH_OPTIONS.map((opt) =>
              renderCheckbox('pageLengths', opt.id, opt.label, (filters.pageLengths || []).includes(opt.id), 'bg-amber-600 border-amber-500')
            )}
          </div>
        );

      case 'types':
        return (
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5 mb-1">
              Medientypen
            </div>
            {TYPE_OPTIONS.map((opt) =>
              renderCheckbox('types', opt.id, opt.label, (filters.types || []).includes(opt.id), 'bg-purple-600 border-purple-500')
            )}
          </div>
        );

      case 'customLists':
        return (
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5 mb-1">
              Eigene Listen
            </div>
            {availableCustomLists.length === 0 ? (
              <div className="p-3 text-center text-xs text-text-muted">
                Noch keine eigenen Listen angelegt.
              </div>
            ) : (
              availableCustomLists.map((listName) =>
                renderCheckbox(
                  'customLists',
                  listName,
                  listName,
                  (filters.customLists || []).includes(listName),
                  'bg-sky-600 border-sky-500'
                )
              )
            )}
          </div>
        );

      case 'tags':
        return (
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5 mb-1">
              Genres &amp; Tags
            </div>
            {availableTags.length === 0 ? (
              <div className="p-3 text-center text-xs text-text-muted">
                Keine Genres für diese Kategorie hinterlegt.
              </div>
            ) : (
              availableTags
                .slice(0, 40)
                .map((tag) => renderCheckbox('tags', tag, tag, filters.tags.includes(tag), 'bg-indigo-600 border-indigo-500'))
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className={cn('relative inline-block text-left', className)} ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={cn(
          'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70',
          totalActiveFilters > 0
            ? 'bg-purple-600/20 hover:bg-purple-600/30 text-purple-200 border-purple-500/40 shadow-purple-950/20'
            : 'bg-surface hover:bg-surfaceHover text-text-primary hover:text-text-primary border-border'
        )}
        title="Kategorie-Filter öffnen"
      >
        <SlidersHorizontal className="w-3.5 h-3.5 text-text-muted shrink-0" />
        <span>Filter</span>
        {totalActiveFilters > 0 && (
          <span className="px-1.5 py-0.2 rounded-full bg-purple-500 text-white text-[10px] font-bold">
            {totalActiveFilters}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Filteroptionen"
          className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[7.5rem] sm:top-full sm:mt-1.5 z-50 flex flex-col bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden animate-fadeIn sm:w-[440px] max-w-[calc(100vw-1.5rem)]"
        >
          {/* Header */}
          <div className="px-4 py-2.5 border-b border-border flex items-center justify-between bg-background">
            <span className="text-xs font-bold text-text-primary tracking-wide uppercase">
              {activeType === 'game'
                ? 'Spiele-Filter'
                : activeType === 'movie'
                ? 'Film-Filter'
                : activeType === 'show'
                ? 'Serien-Filter'
                : activeType === 'anime'
                ? 'Anime-Filter'
                : activeType === 'book'
                ? 'Buch-Filter'
                : 'Sammlungs-Filter'}
            </span>
            {totalActiveFilters > 0 && (
              <button
                type="button"
                onClick={onResetFilters}
                className="text-[11px] text-purple-400 hover:text-purple-300 flex items-center gap-1 font-semibold transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Zurücksetzen ({totalActiveFilters})</span>
              </button>
            )}
          </div>

          {/* Responsive Two-Column Layout */}
          <div className="flex flex-col sm:flex-row sm:divide-x divide-y sm:divide-y-0 divide-[#2B303C]/70 min-h-[240px] max-h-[70vh] sm:max-h-[380px]">
            {/* Categories */}
            <div className="w-full sm:w-[175px] py-1.5 bg-background shrink-0 overflow-x-auto sm:overflow-y-auto flex sm:flex-col gap-1 sm:gap-0 px-1.5 sm:px-0 scrollbar-none">
              {categories.map((cat) => {
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onMouseEnter={() => setActiveCategory(cat.id)}
                    onFocus={() => setActiveCategory(cat.id)}
                    onClick={() => setActiveCategory(cat.id)}
                    className={cn(
                      'flex items-center justify-between px-3 sm:px-3.5 py-2 text-xs cursor-pointer transition-colors rounded-lg sm:rounded-none whitespace-nowrap text-left shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400/70',
                      isActive
                        ? 'bg-primary text-primary-foreground font-semibold'
                        : 'text-text-primary hover:bg-surfaceHover hover:text-text-primary'
                    )}
                  >
                    <span className="truncate">{cat.label}</span>
                    <div className="flex items-center gap-1 ml-1.5">
                      {cat.count > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[10px] font-bold font-mono tabular-nums">
                          {cat.count}
                        </span>
                      )}
                      <ChevronRight className="w-3 h-3 text-text-muted hidden sm:block" />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Checkboxes */}
            <div className="flex-1 p-2.5 overflow-y-auto scrollbar-thin bg-surface">
              {renderOptions()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
