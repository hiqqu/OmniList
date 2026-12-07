'use client';

import React, { useState, useEffect, useMemo, useCallback, useDeferredValue, useRef } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  Plus,
  Search,
  Layers,
  RotateCcw,
} from 'lucide-react';
import {
  MediaItem,
  MediaStatus,
  MediaType,
  GalaxySortKey,
  GalaxyGroupKey,
  GalaxyFilterState,
  ViewMode,
} from '@/types/media';
import { useLibrary } from '@/context/LibraryContext';
import {
  DEFAULT_FILTERS,
  filterAndSortMedia,
  groupMediaItems,
  isAnyFilterActive,
} from '@/lib/library-filters';
import { resolveGamePlatform } from '@/lib/game-import';
import { getItemGameConnections } from '@/lib/gaming-sync';
import { MultiPlatformDeleteModal } from '@/components/MultiPlatformDeleteModal';
import { runViewTransition } from '@/lib/view-transitions';
import { useFocusTrap } from '@/lib/use-focus-trap';
import { safeGetItem, safeSetItem } from '@/lib/storage';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { MobileNav } from '@/components/MobileNav';
import { StatsBar } from '@/components/StatsBar';
import { LibraryToolbar } from '@/components/LibraryToolbar';
import { MediaCard } from '@/components/MediaCard';
import { MediaListView } from '@/components/MediaListView';
import { LegalFooter } from '@/components/LegalFooter';

const SequelRadarView = dynamic(
  () => import('@/components/SequelRadarView').then((m) => m.SequelRadarView),
  { ssr: false }
);
const AddMediaDialog = dynamic(
  () => import('@/components/AddMediaDialog').then((m) => m.AddMediaDialog),
  { ssr: false }
);
const EditMediaModal = dynamic(
  () => import('@/components/EditMediaModal').then((m) => m.EditMediaModal),
  { ssr: false }
);
const SyncModal = dynamic(
  () => import('@/components/SyncModal').then((m) => m.SyncModal),
  { ssr: false }
);
const TrashModal = dynamic(
  () => import('@/components/TrashModal').then((m) => m.TrashModal),
  { ssr: false }
);
const CommandPalette = dynamic(
  () => import('@/components/CommandPalette').then((m) => m.CommandPalette),
  { ssr: false }
);
const HelpModal = dynamic(
  () => import('@/components/HelpModal').then((m) => m.HelpModal),
  { ssr: false }
);

const STORAGE_VIEW_MODE_KEY = 'omnilist_view_mode_v1';
const DASHBOARD_SESSION_STATE_KEY = 'omnilist_dashboard_state_v1';

interface DashboardSessionState {
  currentView: 'dashboard' | 'sequel_radar';
  selectedType: MediaType | 'all';
  searchQuery: string;
  sortBy: GalaxySortKey;
  sortDirection: 'asc' | 'desc';
  groupBy: GalaxyGroupKey;
  filters: GalaxyFilterState;
}

export default function HomePage() {
  const {
    media,
    sequels,
    unownedSequels,
    trashCount,
    customLists,
    isLoaded,
    isCheckingSequels,
    isQuickGamingSyncing,
    addToast,
    refreshFromStorage,
    addMedia,
    saveEdit,
    deleteMedia,
    unlinkGamePlatform,
    quickIncrement,
    quickDecrement,
    updateStatus,
    toggleOwned,
    toggleLiveService,
    toggleGameStory,
    toggleGame100,
    toggleGameAchievements,
    setRating,
    bulkUpdateStatus,
    bulkSetOwned,
    bulkAssignList,
    bulkDeleteMedia,
    createCustomList,
    deleteCustomList,
    acceptSequelItem,
    dismissSequelItem,
    dismissAllSequelItems,
    checkSequels,
    quickGamingSync,
    applySync,
    resetLibrary,
    handleItemRestored,
    handleSequelRestored,
    handleAllRestored,
  } = useLibrary();

  const handleSortChange = useCallback((nextSort: GalaxySortKey) => {
    setSortBy(nextSort);
    const naturallyAscending = ['title', 'genre', 'platform', 'tags'].includes(nextSort);
    setSortDirection(naturallyAscending ? 'asc' : 'desc');
  }, []);

  // Navigation & View Mode
  const [currentView, setCurrentView] = useState<'dashboard' | 'sequel_radar'>('dashboard');
  const [selectedType, setSelectedType] = useState<MediaType | 'all'>('all');

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('type');
    if (t && ['movie', 'show', 'anime', 'book', 'game'].includes(t)) {
      setSelectedType(t as MediaType);
    }
  }, []);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Unified Filter & Sort State
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<GalaxySortKey>('date_added');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [groupBy, setGroupBy] = useState<GalaxyGroupKey>('none');
  const [filters, setFilters] = useState<GalaxyFilterState>(DEFAULT_FILTERS);

  // Bulk Selection State
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Modals & Palettes
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalInitialQuery, setAddModalInitialQuery] = useState<string | undefined>(undefined);
  const [editingItem, setEditingItem] = useState<MediaItem | null>(null);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [syncInitialTab, setSyncInitialTab] = useState<'cloud' | 'gaming' | 'file' | undefined>(undefined);
  const [isTrashModalOpen, setIsTrashModalOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [multiDeleteItem, setMultiDeleteItem] = useState<MediaItem | null>(null);
  const resetModalTrapRef = useFocusTrap<HTMLDivElement>(isResetModalOpen);
  const bulkDeleteModalTrapRef = useFocusTrap<HTMLDivElement>(isBulkDeleteModalOpen);

  const handleRequestDelete = useCallback(
    (id: string) => {
      const target = media.find((m) => m.id === id);
      if (target && target.type === 'game' && getItemGameConnections(target).length >= 2) {
        setMultiDeleteItem(target);
        return;
      }
      deleteMedia(id);
    },
    [media, deleteMedia]
  );

  // Persist ViewMode & Dashboard Filter State across navigation
  const [hasRestoredSession, setHasRestoredSession] = useState(false);

  useEffect(() => {
    const savedMode = safeGetItem(STORAGE_VIEW_MODE_KEY);
    if (savedMode === 'grid' || savedMode === 'list') {
      setViewMode(savedMode);
    }
    try {
      const rawSession = sessionStorage.getItem(DASHBOARD_SESSION_STATE_KEY);
      if (rawSession) {
        const parsed = JSON.parse(rawSession) as Partial<DashboardSessionState>;
        if (parsed.currentView === 'dashboard' || parsed.currentView === 'sequel_radar') {
          setCurrentView(parsed.currentView);
        }
        if (parsed.selectedType) setSelectedType(parsed.selectedType);
        if (typeof parsed.searchQuery === 'string') setSearchQuery(parsed.searchQuery);
        if (parsed.sortBy) setSortBy(parsed.sortBy);
        if (parsed.sortDirection === 'asc' || parsed.sortDirection === 'desc') {
          setSortDirection(parsed.sortDirection);
        }
        if (parsed.groupBy) setGroupBy(parsed.groupBy);
        if (parsed.filters) setFilters({ ...DEFAULT_FILTERS, ...parsed.filters });
      }
    } catch {
      // ignore sessionStorage errors
    } finally {
      setHasRestoredSession(true);
    }

    try {
      const pendingRaw = sessionStorage.getItem('omnilist_pending_dashboard_action_v1');
      if (pendingRaw) {
        sessionStorage.removeItem('omnilist_pending_dashboard_action_v1');
        const pending = JSON.parse(pendingRaw) as { type?: string; query?: string };
        if (pending.type === 'add') {
          setAddModalInitialQuery(pending.query);
          setIsAddModalOpen(true);
        } else if (pending.type === 'sync') {
          setSyncInitialTab(undefined);
          setIsSyncModalOpen(true);
        } else if (pending.type === 'trash') {
          setIsTrashModalOpen(true);
        }
      }
    } catch {
      // ignore pending action error
    }
  }, []);

  useEffect(() => {
    if (!hasRestoredSession) return;
    try {
      const payload: DashboardSessionState = {
        currentView,
        selectedType,
        searchQuery,
        sortBy,
        sortDirection,
        groupBy,
        filters,
      };
      sessionStorage.setItem(DASHBOARD_SESSION_STATE_KEY, JSON.stringify(payload));
    } catch {
      // ignore sessionStorage errors
    }
  }, [hasRestoredSession, currentView, selectedType, searchQuery, sortBy, sortDirection, groupBy, filters]);

  const handleViewModeChange = useCallback((mode: ViewMode) => {
    setViewMode(mode);
    safeSetItem(STORAGE_VIEW_MODE_KEY, mode);
  }, []);

  // Global Ctrl+K / Cmd+K Command Palette & / Search Focus Shortcuts
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        if (
          isCommandPaletteOpen ||
          isAddModalOpen ||
          Boolean(editingItem) ||
          Boolean(multiDeleteItem) ||
          isSyncModalOpen ||
          isTrashModalOpen ||
          isHelpModalOpen ||
          isMobileSidebarOpen
        ) {
          return;
        }
        if (isResetModalOpen) {
          setIsResetModalOpen(false);
          return;
        }
        if (isBulkDeleteModalOpen) {
          setIsBulkDeleteModalOpen(false);
          return;
        }
        if (selectionMode) {
          setSelectionMode(false);
          setSelectedIds(new Set());
          return;
        }
      }
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isEditable) {
        e.preventDefault();
        document.getElementById('omnilist-search-input')?.focus();
        return;
      }
      if (
        e.key.toLowerCase() === 'n' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !isEditable &&
        !isCommandPaletteOpen &&
        !isAddModalOpen &&
        !editingItem &&
        !isSyncModalOpen &&
        !isTrashModalOpen &&
        !isHelpModalOpen &&
        !isResetModalOpen &&
        !isBulkDeleteModalOpen
      ) {
        e.preventDefault();
        setAddModalInitialQuery(undefined);
        setIsAddModalOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [
    isResetModalOpen,
    isBulkDeleteModalOpen,
    isCommandPaletteOpen,
    isAddModalOpen,
    editingItem,
    isSyncModalOpen,
    isTrashModalOpen,
    isHelpModalOpen,
    isMobileSidebarOpen,
    selectionMode,
  ]);

  // Switch category safely (resets game-only filters/sorts when leaving games)
  const handleSelectType = useCallback((type: MediaType | 'all') => {
    setSelectedType(type);
    setSelectedIds(new Set());
    if (type !== 'game') {
      const hadGameFilters =
        filters.platforms.length > 0 ||
        filters.consoles.length > 0 ||
        (filters.activity?.length || 0) > 0 ||
        ['last_played', 'game_time', 'achievements', 'platform'].includes(sortBy) ||
        groupBy === 'platform';

      if (hadGameFilters) {
        addToast('info', 'Filter angepasst', 'Spiel-spezifische Filter wurden beim Kategoriewechsel zurückgesetzt.');
      }

      setSortBy((prev) =>
        ['last_played', 'game_time', 'achievements', 'platform'].includes(prev) ? 'date_added' : prev
      );
      setGroupBy((prev) => (prev === 'platform' ? 'none' : prev));
    }
    setFilters((prev) => ({
      ...prev,
      platforms: type === 'game' ? prev.platforms : [],
      consoles: type === 'game' ? prev.consoles : [],
      activity: type === 'game' ? prev.activity : [],
      formats: [],
      bookFormats: [],
      pageLengths: [],
      eras: [],
      types: [],
    }));
  }, [filters.platforms.length, filters.consoles.length, filters.activity, sortBy, groupBy, addToast]);

  const handleSelectStatsBarStatus = useCallback((status: MediaStatus | 'all') => {
    setFilters((prev) => {
      if (status === 'all') {
        return { ...prev, statuses: [] };
      }
      const isAlreadyOnlyThis = prev.statuses.length === 1 && prev.statuses[0] === status;
      return {
        ...prev,
        statuses: isAlreadyOnlyThis ? [] : [status],
      };
    });
  }, []);

  // Toggle status inside unified filters.statuses
  const handleToggleSidebarStatus = useCallback((status: MediaStatus | 'all') => {
    setFilters((prev) => {
      if (status === 'all') {
        return { ...prev, statuses: [] };
      }
      const exists = prev.statuses.includes(status);
      return {
        ...prev,
        statuses: exists ? prev.statuses.filter((s) => s !== status) : [...prev.statuses, status],
      };
    });
  }, []);

  // Toggle ownership inside unified filters.ownership
  const handleToggleOnlyOwned = useCallback(() => {
    setFilters((prev) => {
      const current = prev.ownership || [];
      const hasOwned = current.includes('owned');
      return {
        ...prev,
        ownership: hasOwned ? current.filter((o) => o !== 'owned') : [...current, 'owned'],
      };
    });
  }, []);

  // Toggle Custom List filter
  const handleToggleCustomListFilter = useCallback((listName: string) => {
    setFilters((prev) => {
      const current = prev.customLists || [];
      const has = current.includes(listName);
      return {
        ...prev,
        customLists: has ? current.filter((l) => l !== listName) : [...current, listName],
      };
    });
  }, []);

  const handleResetAllFilters = useCallback(() => {
    setSelectedType('all');
    setFilters(DEFAULT_FILTERS);
    setSearchQuery('');
    setGroupBy('none');
  }, []);

  const isFilterActive = useMemo(
    () => isAnyFilterActive(selectedType, filters, groupBy) || searchQuery.trim().length > 0,
    [selectedType, filters, groupBy, searchQuery]
  );

  const isDrawerFilterActive = useMemo(
    () => selectedType !== 'all' || (filters.customLists || []).length > 0 || (filters.ownership || []).includes('owned'),
    [selectedType, filters.customLists, filters.ownership]
  );

  // Derived collections & facets
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const filteredAndSortedMedia = useMemo(
    () =>
      filterAndSortMedia(media, {
        selectedType,
        searchQuery: deferredSearchQuery,
        sortBy,
        sortDirection,
        filters,
      }),
    [media, selectedType, deferredSearchQuery, sortBy, sortDirection, filters]
  );

  const groupedSections = useMemo(
    () => groupMediaItems(filteredAndSortedMedia, groupBy),
    [filteredAndSortedMedia, groupBy]
  );

  // Progressive lazy loading for large libraries
  const PAGE_SIZE = 48;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedType, deferredSearchQuery, sortBy, sortDirection, filters, groupBy, viewMode]);

  const totalFilteredCount = filteredAndSortedMedia.length;
  const hasMoreItems = visibleCount < totalFilteredCount;

  const visibleGroupedSections = useMemo(() => {
    if (visibleCount >= totalFilteredCount) return groupedSections;
    let remaining = visibleCount;
    const sliced: typeof groupedSections = [];
    for (const group of groupedSections) {
      if (remaining <= 0) break;
      if (group.items.length <= remaining) {
        sliced.push(group);
        remaining -= group.items.length;
      } else {
        sliced.push({ ...group, items: group.items.slice(0, remaining) });
        remaining = 0;
      }
    }
    return sliced;
  }, [groupedSections, visibleCount, totalFilteredCount]);

  useEffect(() => {
    const sentinel = loadMoreSentinelRef.current;
    if (!sentinel || !hasMoreItems) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((prev) => Math.min(totalFilteredCount, prev + PAGE_SIZE));
        }
      },
      { rootMargin: '400px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMoreItems, totalFilteredCount]);

  const handleHeaderSort = useCallback(
    (key: GalaxySortKey) => {
      if (sortBy === key) {
        setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortBy(key);
        const defaultAsc = ['title', 'type', 'status'].includes(key);
        setSortDirection(defaultAsc ? 'asc' : 'desc');
      }
    },
    [sortBy]
  );

  const availableTags = useMemo(() => {
    const tagSet = new Set<string>();
    const relevant = selectedType === 'all' ? media : media.filter((m) => m.type === selectedType);
    for (const item of relevant) {
      item.genres?.forEach((g) => tagSet.add(g));
    }
    return Array.from(tagSet).sort((a, b) => a.localeCompare(b, 'de'));
  }, [media, selectedType]);

  const platformCounts = useMemo(() => {
    const games = media.filter((m) => m.type === 'game');
    const counts = { all: games.length, steam: 0, psn: 0, gog: 0, other: 0 };
    for (const g of games) {
      const plat = resolveGamePlatform(g);
      counts[plat]++;
    }
    return counts;
  }, [media]);

  const existingExternalIds = useMemo(() => {
    const set = new Set<string>();
    for (const m of media) {
      if (m.external_id) set.add(m.external_id);
      if (m.isbn) set.add(`isbn:${m.isbn}`);
    }
    return set;
  }, [media]);

  const existingTitleKeys = useMemo(() => {
    const set = new Set<string>();
    for (const m of media) {
      const norm = m.title.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (norm) set.add(`${m.type}:${norm}`);
    }
    return set;
  }, [media]);

  // Bulk helpers
  const visibleIds = useMemo(() => filteredAndSortedMedia.map((m) => m.id), [filteredAndSortedMedia]);

  const handleToggleSelectId = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleBulkStatus = (status: MediaStatus) => {
    bulkUpdateStatus(Array.from(selectedIds), status);
  };

  const handleBulkOwned = (owned: boolean) => {
    bulkSetOwned(Array.from(selectedIds), owned);
  };

  const handleBulkList = (listName: string) => {
    bulkAssignList(Array.from(selectedIds), listName);
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    setIsBulkDeleteModalOpen(true);
  };

  const confirmBulkDelete = () => {
    bulkDeleteMedia(Array.from(selectedIds));
    setSelectedIds(new Set());
    setSelectionMode(false);
    setIsBulkDeleteModalOpen(false);
  };

  const handleResetLibraryConfirm = () => {
    setIsResetModalOpen(true);
  };

  const handleDownloadBackupJson = () => {
    const blob = new Blob([JSON.stringify({ media, sequels, customLists }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `omnilist-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    addToast('success', 'JSON-Backup heruntergeladen', `${media.length} Einträge lokal gesichert.`);
  };

  const handleQuickGamingSyncTrigger = () => {
    quickGamingSync(() => {
      setSyncInitialTab('gaming');
      setIsSyncModalOpen(true);
    });
  };

  if (!isLoaded) {
    return (
      <div
        role="status"
        aria-label="Sammlung wird geladen"
        className="min-h-screen bg-background flex items-center justify-center"
      >
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-text-primary flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-full focus:bg-primary focus:text-primary-foreground focus:text-xs focus:font-bold focus:shadow-xl"
      >
        Zum Hauptinhalt springen
      </a>
      {/* Persistent Desktop Sidebar + Mobile Drawer */}
      <Sidebar
        currentView={currentView}
        onSelectView={setCurrentView}
        selectedType={selectedType}
        onSelectType={handleSelectType}
        activeStatuses={filters.statuses as MediaStatus[]}
        onlyOwned={(filters.ownership || []).includes('owned')}
        onToggleOnlyOwned={handleToggleOnlyOwned}
        customLists={customLists}
        activeCustomLists={filters.customLists || []}
        onToggleCustomList={handleToggleCustomListFilter}
        onCreateCustomList={createCustomList}
        onDeleteCustomList={deleteCustomList}
        sequelCount={unownedSequels.length}
        totalMediaCount={media.length}
        trashCount={trashCount}
        onOpenTrashModal={() => setIsTrashModalOpen(true)}
        onOpenHelpModal={() => setIsHelpModalOpen(true)}
        onOpenSyncModal={() => {
          setSyncInitialTab(undefined);
          setIsSyncModalOpen(true);
        }}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortBy={sortBy}
          sortDirection={sortDirection}
          groupBy={groupBy}
          onSortChange={handleSortChange}
          onDirectionToggle={() => setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))}
          onGroupChange={setGroupBy}
          filters={filters}
          onFilterChange={setFilters}
          onResetFilters={handleResetAllFilters}
          onResetDropdownFilters={() => setFilters(DEFAULT_FILTERS)}
          availableTags={availableTags}
          availableCustomLists={customLists}
          activeType={selectedType}
          isEmptyLibrary={media.length === 0}
          isRadarView={currentView === 'sequel_radar'}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenAddModal={() => {
            setAddModalInitialQuery(undefined);
            setIsAddModalOpen(true);
          }}
        />

        <main id="main-content" className="flex-1 p-3 sm:p-4 md:p-6 lg:p-8 max-w-[1920px] w-full mx-auto pb-24 lg:pb-10">
          {currentView === 'dashboard' ? (
            <>
              {media.length > 0 && (
                <>
                  <StatsBar
                    media={media}
                    sequels={unownedSequels}
                    selectedType={selectedType}
                    activeStatuses={filters.statuses as MediaStatus[]}
                    onSelectStatus={handleSelectStatsBarStatus}
                    onOpenSequelRadar={() => setCurrentView('sequel_radar')}
                  />

                  <LibraryToolbar
                    selectedType={selectedType}
                    filteredCount={filteredAndSortedMedia.length}
                    filters={filters}
                    onFilterChange={setFilters}
                    groupBy={groupBy}
                    onGroupChange={setGroupBy}
                    onResetAll={handleResetAllFilters}
                    isFilterActive={isFilterActive}
                    platformCounts={platformCounts}
                    viewMode={viewMode}
                    onViewModeChange={handleViewModeChange}
                    selectionMode={selectionMode}
                    onToggleSelectionMode={() => {
                      setSelectionMode((prev) => !prev);
                      setSelectedIds(new Set());
                    }}
                    selectedIds={selectedIds}
                    visibleIds={visibleIds}
                    customLists={customLists}
                    onSelectAllVisible={() => setSelectedIds(new Set(visibleIds))}
                    onClearSelection={() => setSelectedIds(new Set())}
                    onExitSelectionMode={() => {
                      setSelectionMode(false);
                      setSelectedIds(new Set());
                    }}
                    onBulkStatus={handleBulkStatus}
                    onBulkOwned={handleBulkOwned}
                    onBulkAssignList={handleBulkList}
                    onBulkDelete={handleBulkDelete}
                  />
                  <div className="sr-only" aria-live="polite">
                    {filteredAndSortedMedia.length} {filteredAndSortedMedia.length === 1 ? 'Eintrag' : 'Einträge'} angezeigt
                  </div>
                </>
              )}

              {media.length === 0 ? (
                <div className="py-16 px-4 text-center rounded-3xl bg-surface border border-border space-y-5">
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h1 className="font-display text-3xl font-extrabold uppercase tracking-tight text-text-primary">
                      Starte deine Sammlung
                    </h1>
                    <p className="text-xs text-text-muted leading-relaxed">
                      Verwalte Filme, Serien, Anime, Bücher und Spiele lokal im Browser oder importiere deine Listen direkt aus Letterboxd, AniList, Goodreads sowie Steam,{' '}
                      <span className="whitespace-nowrap">PlayStation &amp; GOG.</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAddModalInitialQuery(undefined);
                        setIsAddModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-5 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Erstes Medium suchen</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSyncInitialTab('file');
                        setIsSyncModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-5 py-2.5 rounded-full bg-surfaceHover hover:bg-border text-text-primary text-xs font-bold border border-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    >
                      <span>Listen importieren (CSV/JSON)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSyncInitialTab('gaming');
                        setIsSyncModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-5 py-2.5 rounded-full bg-surfaceHover hover:bg-border text-text-primary text-xs font-bold border border-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    >
                      <span>Gaming-Accounts verbinden</span>
                    </button>
                  </div>
                  <div>
                    <Link
                      href="/"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-text-muted hover:text-text-primary transition-colors"
                    >
                      <span>Kurze Einführung &amp; Überblick</span>
                      <span aria-hidden="true">&rarr;</span>
                    </Link>
                  </div>
                </div>
              ) : filteredAndSortedMedia.length === 0 ? (
                <div className="py-16 px-4 text-center rounded-3xl bg-surface border border-border space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-background border border-border flex items-center justify-center mx-auto text-text-muted">
                    <Search className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h2 className="font-display text-xl font-extrabold uppercase tracking-tight text-text-primary">Keine passenden Einträge gefunden</h2>
                    <p className="text-xs text-text-muted">
                      {searchQuery.trim()
                        ? `Für "${searchQuery}" gibt es in deiner Sammlung aktuell keine Treffer.`
                        : 'Passe deine aktiven Filter an oder füge ein neues Medium hinzu.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    {isFilterActive && (
                      <button
                        type="button"
                        onClick={handleResetAllFilters}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surfaceHover hover:bg-border text-text-primary text-xs font-bold border border-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Filter zurücksetzen</span>
                      </button>
                    )}
                    {searchQuery.trim() ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAddModalInitialQuery(searchQuery);
                          setIsAddModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Im Online-Katalog suchen</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setAddModalInitialQuery(undefined);
                          setIsAddModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Medium hinzufügen</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-8">
                  {visibleGroupedSections.map((group) => (
                    <section key={group.key} className="space-y-3">
                      {group.label && (
                        <div className="flex items-center gap-2 pb-2 border-b border-border">
                          <Layers className="w-4 h-4 text-text-primary" />
                          <h2 className="font-display text-lg font-extrabold uppercase tracking-tight text-text-primary">{group.label}</h2>
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-surface border border-border text-text-primary font-bold tabular-nums">
                            {group.items.length}
                          </span>
                        </div>
                      )}

                      {viewMode === 'list' ? (
                        <MediaListView
                          items={group.items}
                          onQuickIncrement={quickIncrement}
                          onUpdateStatus={updateStatus}
                          onSetRating={setRating}
                          onEdit={setEditingItem}
                          onDelete={handleRequestDelete}
                          selectionMode={selectionMode}
                          selectedIds={selectedIds}
                          onToggleSelect={handleToggleSelectId}
                          sortBy={sortBy}
                          sortDirection={sortDirection}
                          onHeaderSort={handleHeaderSort}
                        />
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4 md:gap-5">
                          {group.items.map((item) => (
                            <MediaCard
                              key={item.id}
                              item={item}
                              onQuickIncrement={quickIncrement}
                              onQuickDecrement={quickDecrement}
                              onUpdateStatus={updateStatus}
                              onSetRating={setRating}
                              onToggleOwned={toggleOwned}
                              onEdit={setEditingItem}
                              onDelete={handleRequestDelete}
                              selectionMode={selectionMode}
                              isSelected={selectedIds.has(item.id)}
                              onToggleSelect={handleToggleSelectId}
                            />
                          ))}
                        </div>
                      )}
                    </section>
                  ))}

                  {hasMoreItems && (
                    <div ref={loadMoreSentinelRef} className="pt-2 pb-4 flex flex-col items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setVisibleCount((prev) => Math.min(totalFilteredCount, prev + PAGE_SIZE))}
                        className="px-5 py-2 rounded-full bg-surface hover:bg-surfaceHover border border-border text-xs font-semibold text-text-primary transition-colors"
                      >
                        Mehr laden ({visibleCount} von {totalFilteredCount})
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <SequelRadarView
              sequels={unownedSequels}
              isCheckingSequels={isCheckingSequels}
              onCheckSequels={checkSequels}
              onAcceptSequel={(seq, st) => acceptSequelItem(seq, st)}
              onDismissSequel={(seq) => dismissSequelItem(seq)}
              onDismissAll={() => dismissAllSequelItems(unownedSequels)}
              onBackToDashboard={() => setCurrentView('dashboard')}
            />
          )}

          <LegalFooter compact />
        </main>
      </div>

      {/* Mobile Sticky Bottom Navigation */}
      <MobileNav
        currentView={currentView}
        onSelectView={setCurrentView}
        onOpenMobileDrawer={() => setIsMobileSidebarOpen(true)}
        onOpenAddModal={() => {
          setAddModalInitialQuery(undefined);
          setIsAddModalOpen(true);
        }}
        onOpenSyncModal={() => {
          setSyncInitialTab(undefined);
          setIsSyncModalOpen(true);
        }}
        sequelCount={unownedSequels.length}
        isFilterActive={isDrawerFilterActive}
      />

      {/* Modals & Palettes (lazy-mounted on demand) */}
      {isCommandPaletteOpen && (
        <CommandPalette
          isOpen={isCommandPaletteOpen}
          onClose={() => setIsCommandPaletteOpen(false)}
          media={media}
          onSelectType={handleSelectType}
          onSelectView={setCurrentView}
          onOpenAddModal={(query) => {
            setAddModalInitialQuery(query);
            setIsAddModalOpen(true);
          }}
          onOpenSyncModal={() => {
            setSyncInitialTab(undefined);
            setIsSyncModalOpen(true);
          }}
          onOpenTrashModal={() => setIsTrashModalOpen(true)}
          onOpenHelpModal={() => setIsHelpModalOpen(true)}
        />
      )}

      {isAddModalOpen && (
        <AddMediaDialog
          isOpen={isAddModalOpen}
          onClose={() => {
            setIsAddModalOpen(false);
            setAddModalInitialQuery(undefined);
          }}
          onAddMedia={addMedia}
          existingExternalIds={existingExternalIds}
          existingTitleKeys={existingTitleKeys}
          initialTab={selectedType !== 'all' ? selectedType : undefined}
          initialQuery={addModalInitialQuery}
          onOpenGameImport={() => {
            setIsAddModalOpen(false);
            setSyncInitialTab('gaming');
            setIsSyncModalOpen(true);
          }}
        />
      )}

      {Boolean(editingItem) && (
        <EditMediaModal
          item={editingItem}
          isOpen={Boolean(editingItem)}
          onClose={() => setEditingItem(null)}
          onSave={saveEdit}
          onDelete={(id) => handleRequestDelete(id)}
          availableCustomLists={customLists}
          onCreateCustomList={createCustomList}
        />
      )}

      {isSyncModalOpen && (
        <SyncModal
          isOpen={isSyncModalOpen}
          onClose={() => setIsSyncModalOpen(false)}
          media={media}
          sequels={sequels}
          onApplySync={applySync}
          addToast={addToast}
          initialTab={syncInitialTab}
          onResetLibrary={handleResetLibraryConfirm}
        />
      )}

      {isTrashModalOpen && (
        <TrashModal
          isOpen={isTrashModalOpen}
          onClose={() => setIsTrashModalOpen(false)}
          onItemRestored={() => handleItemRestored()}
          onSequelRestored={() => handleSequelRestored()}
          onAllRestored={() => handleAllRestored()}
          onTrashChanged={refreshFromStorage}
          addToast={(type, title, desc) =>
            addToast(type === 'warning' ? 'info' : type, title, desc)
          }
        />
      )}

      {isHelpModalOpen && (
        <HelpModal
          isOpen={isHelpModalOpen}
          onClose={() => setIsHelpModalOpen(false)}
        />
      )}

      {multiDeleteItem && (
        <MultiPlatformDeleteModal
          item={multiDeleteItem}
          onClose={() => setMultiDeleteItem(null)}
          onDeleteAll={(id) => deleteMedia(id)}
          onUnlinkPlatform={unlinkGamePlatform}
        />
      )}

      {isResetModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsResetModalOpen(false);
          }}
        >
          <div
            ref={resetModalTrapRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-modal-title"
            className="dialog-morph-surface w-full max-w-md bg-surface border border-border rounded-2xl shadow-2xl p-5 space-y-4"
          >
            <div className="space-y-1">
              <h2 id="reset-modal-title" className="font-display text-xl font-extrabold uppercase tracking-tight text-text-primary">
                Sammlung zurücksetzen?
              </h2>
              <p className="text-xs text-text-muted leading-relaxed">
                Dadurch werden alle <strong className="text-text-primary tabular-nums">{media.length}</strong> lokal gespeicherten Einträge, Bewertungen und Listen unwiderruflich entfernt.
              </p>
            </div>

            <button
              type="button"
              onClick={handleDownloadBackupJson}
              className="w-full px-4 py-2 rounded-full bg-background hover:bg-surfaceHover border border-border text-xs font-bold text-text-primary transition-colors"
            >
              Vorher JSON-Backup herunterladen
            </button>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setIsResetModalOpen(false)}
                className="px-4 py-2 rounded-full bg-surfaceHover hover:bg-border text-xs font-bold text-text-primary transition-colors"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={() => {
                  resetLibrary();
                  setIsResetModalOpen(false);
                }}
                className="px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors"
              >
                Endgültig zurücksetzen
              </button>
            </div>
          </div>
        </div>
      )}

      {isBulkDeleteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsBulkDeleteModalOpen(false);
          }}
        >
          <div
            ref={bulkDeleteModalTrapRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="bulk-delete-modal-title"
            className="dialog-morph-surface w-full max-w-sm bg-surface border border-border rounded-2xl shadow-2xl p-5 space-y-4"
          >
            <div className="space-y-1">
              <h2 id="bulk-delete-modal-title" className="font-display text-xl font-extrabold uppercase tracking-tight text-text-primary">
                In den Papierkorb verschieben?
              </h2>
              <p className="text-xs text-text-muted leading-relaxed">
                <strong className="text-text-primary tabular-nums">{selectedIds.size}</strong> ausgewählte Einträge werden in den Papierkorb verschoben und können dort wiederhergestellt werden.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setIsBulkDeleteModalOpen(false)}
                className="px-4 py-2 rounded-full bg-surfaceHover hover:bg-border text-xs font-bold text-text-primary transition-colors"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={confirmBulkDelete}
                className="px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors"
              >
                Verschieben ({selectedIds.size})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
