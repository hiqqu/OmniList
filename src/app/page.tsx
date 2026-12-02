'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { MobileNav } from '@/components/MobileNav';
import { StatsBar } from '@/components/StatsBar';
import { LibraryToolbar } from '@/components/LibraryToolbar';
import { MediaCard } from '@/components/MediaCard';
import { MediaListView } from '@/components/MediaListView';
import { SequelRadarView } from '@/components/SequelRadarView';
import { AddMediaDialog } from '@/components/AddMediaDialog';
import { EditMediaModal } from '@/components/EditMediaModal';
import { SyncModal } from '@/components/SyncModal';
import { TrashModal } from '@/components/TrashModal';
import { CommandPalette } from '@/components/CommandPalette';
import { LegalFooter } from '@/components/LegalFooter';

const STORAGE_VIEW_MODE_KEY = 'omnilist_view_mode_v1';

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
    addMedia,
    saveEdit,
    deleteMedia,
    quickIncrement,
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

  // Navigation & View Mode
  const [currentView, setCurrentView] = useState<'dashboard' | 'sequel_radar'>('dashboard');
  const [selectedType, setSelectedType] = useState<MediaType | 'all'>('all');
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

  // Persist ViewMode preference
  useEffect(() => {
    const savedMode = localStorage.getItem(STORAGE_VIEW_MODE_KEY);
    if (savedMode === 'grid' || savedMode === 'list') {
      setViewMode(savedMode);
    }
  }, []);

  const handleViewModeChange = useCallback((mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem(STORAGE_VIEW_MODE_KEY, mode);
  }, []);

  // Global Ctrl+K / Cmd+K Command Palette Shortcut
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  // Switch category safely (resets game-only filters/sorts when leaving games)
  const handleSelectType = useCallback((type: MediaType | 'all') => {
    setSelectedType(type);
    setSelectedIds(new Set());
    if (type !== 'game') {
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
    setFilters(DEFAULT_FILTERS);
    setSearchQuery('');
    setGroupBy('none');
  }, []);

  const isFilterActive = useMemo(
    () => isAnyFilterActive(selectedType, filters, groupBy) || searchQuery.trim().length > 0,
    [selectedType, filters, groupBy, searchQuery]
  );

  // Derived collections & facets
  const filteredAndSortedMedia = useMemo(
    () =>
      filterAndSortMedia(media, {
        selectedType,
        searchQuery,
        sortBy,
        sortDirection,
        filters,
      }),
    [media, selectedType, searchQuery, sortBy, sortDirection, filters]
  );

  const groupedSections = useMemo(
    () => groupMediaItems(filteredAndSortedMedia, groupBy),
    [filteredAndSortedMedia, groupBy]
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
    setSelectedIds(new Set());
    setSelectionMode(false);
  };

  const handleBulkOwned = (owned: boolean) => {
    bulkSetOwned(Array.from(selectedIds), owned);
    setSelectedIds(new Set());
    setSelectionMode(false);
  };

  const handleBulkList = (listName: string) => {
    bulkAssignList(Array.from(selectedIds), listName);
    setSelectedIds(new Set());
    setSelectionMode(false);
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    if (window.confirm(`${selectedIds.size} ausgewählte Einträge wirklich in den Papierkorb verschieben?`)) {
      bulkDeleteMedia(Array.from(selectedIds));
      setSelectedIds(new Set());
      setSelectionMode(false);
    }
  };

  const handleResetLibraryConfirm = () => {
    if (window.confirm('Möchtest du die gesamte lokale Sammlung wirklich zurücksetzen?')) {
      resetLibrary();
    }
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
      {/* Persistent Desktop Sidebar + Mobile Drawer */}
      <Sidebar
        currentView={currentView}
        onSelectView={setCurrentView}
        selectedType={selectedType}
        onSelectType={handleSelectType}
        activeStatuses={filters.statuses as MediaStatus[]}
        onSelectStatus={handleToggleSidebarStatus}
        onlyOwned={(filters.ownership || []).includes('owned')}
        onToggleOnlyOwned={handleToggleOnlyOwned}
        customLists={customLists}
        activeCustomLists={filters.customLists || []}
        onToggleCustomList={handleToggleCustomListFilter}
        onCreateCustomList={createCustomList}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        sequelCount={unownedSequels.length}
        totalMediaCount={media.length}
        trashCount={trashCount}
        onOpenTrashModal={() => setIsTrashModalOpen(true)}
        isCheckingSequels={isCheckingSequels}
        onCheckSequels={checkSequels}
        onResetLibrary={handleResetLibraryConfirm}
        onOpenSyncModal={() => {
          setSyncInitialTab(undefined);
          setIsSyncModalOpen(true);
        }}
        onQuickGamingSync={handleQuickGamingSyncTrigger}
        isQuickSyncing={isQuickGamingSyncing}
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
          onSortChange={setSortBy}
          onDirectionToggle={() => setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))}
          onGroupChange={setGroupBy}
          filters={filters}
          onFilterChange={setFilters}
          onResetFilters={handleResetAllFilters}
          availableTags={availableTags}
          availableCustomLists={customLists}
          activeType={selectedType}
          viewMode={viewMode}
          onViewModeChange={handleViewModeChange}
          selectionMode={selectionMode}
          onToggleSelectionMode={() => {
            setSelectionMode((prev) => !prev);
            setSelectedIds(new Set());
          }}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenAddModal={() => {
            setAddModalInitialQuery(undefined);
            setIsAddModalOpen(true);
          }}
          onOpenAddModalWithQuery={(q) => {
            setAddModalInitialQuery(q);
            setIsAddModalOpen(true);
          }}
          onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
          totalFilteredCount={filteredAndSortedMedia.length}
        />

        <main className="flex-1 p-3 sm:p-4 md:p-6 lg:p-8 max-w-[1920px] w-full mx-auto pb-24 lg:pb-10">
          {currentView === 'dashboard' ? (
            <>
              <StatsBar
                media={media}
                sequels={unownedSequels}
                selectedType={selectedType}
                activeStatuses={filters.statuses as MediaStatus[]}
                onSelectStatus={handleToggleSidebarStatus}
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

              {filteredAndSortedMedia.length === 0 ? (
                <div className="py-16 px-4 text-center rounded-3xl bg-surface border border-border space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-background border border-border flex items-center justify-center mx-auto text-text-muted">
                    <Search className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-display text-xl font-extrabold uppercase tracking-tight text-text-primary">Keine passenden Einträge gefunden</h3>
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
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surfaceHover hover:bg-border text-text-primary text-xs font-bold border border-border"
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
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold"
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
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Medium hinzufügen</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-8">
                  {groupedSections.map((group) => (
                    <section key={group.key} className="space-y-3">
                      {group.label && (
                        <div className="flex items-center gap-2 pb-2 border-b border-border">
                          <Layers className="w-4 h-4 text-text-primary" />
                          <h3 className="font-display text-lg font-extrabold uppercase tracking-tight text-text-primary">{group.label}</h3>
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-surface border border-border text-text-primary font-bold tabular-nums">
                            {group.items.length}
                          </span>
                        </div>
                      )}

                      {viewMode === 'list' ? (
                        <MediaListView
                          items={group.items}
                          onQuickIncrement={(id) => quickIncrement(id)}
                          onUpdateStatus={(id, st) => updateStatus(id, st)}
                          onSetRating={(id, r) => setRating(id, r)}
                          onEdit={setEditingItem}
                          onDelete={(id) => deleteMedia(id)}
                          selectionMode={selectionMode}
                          selectedIds={selectedIds}
                          onToggleSelect={handleToggleSelectId}
                        />
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4 md:gap-5">
                          {group.items.map((item) => (
                            <MediaCard
                              key={item.id}
                              item={item}
                              onQuickIncrement={(id) => quickIncrement(id)}
                              onUpdateStatus={(id, st) => updateStatus(id, st)}
                              onSetRating={(id, r) => setRating(id, r)}
                              onToggleOwned={(id) => toggleOwned(id)}
                              onToggleLiveService={(id) => toggleLiveService(id)}
                              onToggleGameStory={(id) => toggleGameStory(id)}
                              onToggleGame100={(id) => toggleGame100(id)}
                              onToggleGameAchievements={(id) => toggleGameAchievements(id)}
                              onEdit={setEditingItem}
                              onDelete={(id) => deleteMedia(id)}
                              selectionMode={selectionMode}
                              isSelected={selectedIds.has(item.id)}
                              onToggleSelect={handleToggleSelectId}
                            />
                          ))}
                        </div>
                      )}
                    </section>
                  ))}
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
        isFilterActive={isFilterActive}
      />

      {/* Modals & Palettes */}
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
      />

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

      <EditMediaModal
        item={editingItem}
        isOpen={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        onSave={saveEdit}
        onDelete={(id) => deleteMedia(id)}
        availableCustomLists={customLists}
        onCreateCustomList={createCustomList}
      />

      <SyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        media={media}
        sequels={sequels}
        onApplySync={applySync}
        addToast={addToast}
        initialTab={syncInitialTab}
      />

      <TrashModal
        isOpen={isTrashModalOpen}
        onClose={() => setIsTrashModalOpen(false)}
        onItemRestored={() => handleItemRestored()}
        onSequelRestored={() => handleSequelRestored()}
        onAllRestored={() => handleAllRestored()}
        addToast={(type, title, desc) =>
          addToast(type === 'warning' ? 'info' : type, title, desc)
        }
      />
    </div>
  );
}
