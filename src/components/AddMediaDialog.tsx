'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  X,
  Search,
  Film,
  Sparkles,
  BookOpen,
  Gamepad2,
  Loader2,
  Plus,
  Check,
  Star,
  Calendar,
  Flame,
  PackageCheck,
  Building2,
  Layers,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  RotateCcw,
  EyeOff,
} from 'lucide-react';
import { MediaType, SearchResultItem, MediaStatus, MediaItem } from '@/types/media';
import { getMediaTypeBadge, cn } from '@/lib/utils';
import { useFocusTrap } from '@/lib/use-focus-trap';
import { BookEditionItem } from '@/app/api/book-editions/route';
import { getMediaCoverFallback, createBookSvgCover } from '@/lib/book-cover';
import { getMediaMetacriticScore } from '@/lib/metacritic';
import { isLiveServiceGame } from '@/lib/live-service';
import { safeGetItem, safeSetItem } from '@/lib/storage';

const DISMISSED_RECS_STORAGE_KEY = 'omnilist_dismissed_recommendations_v1';

function loadDismissedRecs(): Set<string> {
  try {
    const raw = safeGetItem(DISMISSED_RECS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function saveDismissedRecs(keys: Set<string>): void {
  try {
    safeSetItem(DISMISSED_RECS_STORAGE_KEY, JSON.stringify(Array.from(keys)));
  } catch {
    // ignore storage errors
  }
}

function getResultTitleKey(result: SearchResultItem): string {
  return `${result.type}:${result.title.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
}

interface AddMediaDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onAddMedia: (item: Omit<MediaItem, 'id' | 'createdAt' | 'updatedAt'>) => void;
  existingExternalIds: Set<string>;
  existingTitleKeys?: Set<string>;
  initialTab?: MediaType;
  initialQuery?: string;
  onOpenGameImport?: () => void;
}

export const AddMediaDialog: React.FC<AddMediaDialogProps> = ({
  isOpen,
  onClose,
  onAddMedia,
  existingExternalIds,
  existingTitleKeys,
  initialTab,
  initialQuery,
  onOpenGameImport,
}) => {
  const normalizeTab = (t?: MediaType): MediaType => (t === 'show' ? 'movie' : t || 'movie');

  const [activeTab, setActiveTab] = useState<MediaType>(normalizeTab(initialTab));
  const [searchQuery, setSearchQuery] = useState(initialQuery || '');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [recPage, setRecPage] = useState(1);
  const [hasMoreRecs, setHasMoreRecs] = useState(false);
  const [dismissedRecs, setDismissedRecs] = useState<Set<string>>(() => loadDismissedRecs());
  const [searchError, setSearchError] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [selectedStatus, setSelectedStatus] = useState<MediaStatus | '100_percent' | 'all_achievements'>('planned');
  const [isOwned, setIsOwned] = useState<boolean>(false);
  const [customMovieOrShow, setCustomMovieOrShow] = useState<'movie' | 'show'>(
    initialTab === 'show' ? 'show' : 'movie'
  );
  const [crossSuggestion, setCrossSuggestion] = useState<{
    type: MediaType;
    label: string;
    count: number;
    sampleTitle: string;
  } | null>(null);

  // Book edition switcher state
  const [expandedEditionItemId, setExpandedEditionItemId] = useState<string | null>(null);
  const [editionsMap, setEditionsMap] = useState<Record<string, BookEditionItem[]>>({});
  const [hiddenEditionIds, setHiddenEditionIds] = useState<Set<string>>(new Set());
  const [editionsErrorMap, setEditionsErrorMap] = useState<Record<string, string>>({});
  const [loadingEditionsId, setLoadingEditionsId] = useState<string | null>(null);
  const [editionFilter, setEditionFilter] = useState('');

  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const loadMoreAbortRef = useRef<AbortController | null>(null);
  const editionAbortRef = useRef<AbortController | null>(null);
  const autoFillCountRef = useRef(0);

  // Tab definitions with category-specific active colors
  const tabs: {
    id: MediaType;
    label: string;
    icon: React.ReactNode;
    color: string;
    activeClass: string;
  }[] = [
    {
      id: 'movie',
      label: 'Film & Serie',
      icon: <Film className="w-4 h-4" />,
      color: 'text-rose-700 dark:text-rose-400',
      activeClass: 'bg-rose-600 text-white shadow-sm',
    },
    {
      id: 'anime',
      label: 'Anime',
      icon: <Sparkles className="w-4 h-4" />,
      color: 'text-sky-700 dark:text-sky-400',
      activeClass: 'bg-sky-700 text-white shadow-sm',
    },
    {
      id: 'book',
      label: 'Buch',
      icon: <BookOpen className="w-4 h-4" />,
      color: 'text-orange-700 dark:text-orange-400',
      activeClass: 'bg-orange-700 text-white shadow-sm',
    },
    {
      id: 'game',
      label: 'Videospiel',
      icon: <Gamepad2 className="w-4 h-4" />,
      color: 'text-purple-700 dark:text-purple-400',
      activeClass: 'bg-purple-600 text-white shadow-sm',
    },
  ];

  // Fetch search or trending items (aborts stale in-flight requests)
  const executeSearch = useCallback(
    async (query: string, tab: MediaType) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (loadMoreAbortRef.current) {
        loadMoreAbortRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsLoading(true);
      setIsLoadingMore(false);
      setRecPage(1);
      setHasMoreRecs(false);
      autoFillCountRef.current = 0;
      setSearchError(null);
      setCrossSuggestion(null);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}&type=${tab}&page=1`, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          if (res.ok) {
            const data = await res.json();
            setResults(data.results || []);
            setHasMoreRecs(!query.trim() && Boolean(data.hasMore));
            if (data.crossCategorySuggestion) {
              setCrossSuggestion(data.crossCategorySuggestion);
            }
          } else {
            setResults([]);
            setSearchError('Suche konnte nicht abgeschlossen werden (Katalog nicht erreichbar).');
          }
        }
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          console.error('Search request error:', err);
          setResults([]);
          setSearchError('Verbindungsfehler bei der Katalog-Suche. Bitte erneut versuchen.');
        }
      } finally {
        if (abortControllerRef.current === controller) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  const loadMoreRecommendations = useCallback(
    async (isAutoFill = false) => {
      if (searchQuery.trim() || isLoading || isLoadingMore || !hasMoreRecs) return;
      if (isAutoFill && autoFillCountRef.current >= 3) return;
      if (isAutoFill) {
        autoFillCountRef.current += 1;
      } else {
        autoFillCountRef.current = 0;
      }

      const nextPage = recPage + 1;
      if (loadMoreAbortRef.current) {
        loadMoreAbortRef.current.abort();
      }
      const controller = new AbortController();
      loadMoreAbortRef.current = controller;

      setIsLoadingMore(true);
      try {
        const res = await fetch(`/api/search?q=&type=${activeTab}&page=${nextPage}`, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          if (res.ok) {
            const data = await res.json();
            const incoming: SearchResultItem[] = data.results || [];
            setRecPage(nextPage);
            setHasMoreRecs(Boolean(data.hasMore) && incoming.length > 0);
            if (incoming.length > 0) {
              setResults((prev) => {
                const seenIds = new Set(prev.map((r) => r.external_id));
                const seenTitles = new Set(prev.map((r) => getResultTitleKey(r)));
                const uniqueNew = incoming.filter((item) => {
                  const tKey = getResultTitleKey(item);
                  if (seenIds.has(item.external_id) || seenTitles.has(tKey)) return false;
                  seenIds.add(item.external_id);
                  seenTitles.add(tKey);
                  return true;
                });
                return uniqueNew.length > 0 ? [...prev, ...uniqueNew] : prev;
              });
            }
          } else {
            setHasMoreRecs(false);
          }
        }
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          console.warn('Load more recommendations failed:', err);
          setHasMoreRecs(false);
        }
      } finally {
        if (loadMoreAbortRef.current === controller) {
          setIsLoadingMore(false);
        }
      }
    },
    [searchQuery, isLoading, isLoadingMore, hasMoreRecs, recPage, activeTab]
  );

  const handleDismissRecommendation = useCallback((result: SearchResultItem) => {
    autoFillCountRef.current = 0;
    setDismissedRecs((prev) => {
      const next = new Set(prev);
      next.add(result.external_id);
      next.add(getResultTitleKey(result));
      saveDismissedRecs(next);
      return next;
    });
  }, []);

  const handleResetDismissedRecs = useCallback(() => {
    const empty = new Set<string>();
    saveDismissedRecs(empty);
    setDismissedRecs(empty);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      const startTab = normalizeTab(initialTab);
      const startQuery = initialQuery !== undefined ? initialQuery : '';
      setActiveTab(startTab);
      setCustomMovieOrShow(initialTab === 'show' ? 'show' : 'movie');
      setSearchQuery(startQuery);
      const focusTimer = setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      executeSearch(startQuery, startTab);
      return () => {
        clearTimeout(focusTimer);
      };
    }

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    if (abortControllerRef.current) abortControllerRef.current.abort();
    if (loadMoreAbortRef.current) loadMoreAbortRef.current.abort();
    if (editionAbortRef.current) editionAbortRef.current.abort();
    setSearchQuery('');
    setResults([]);
    setIsLoading(false);
    setIsLoadingMore(false);
    setRecPage(1);
    setHasMoreRecs(false);
    setSearchError(null);
    setCrossSuggestion(null);
    setExpandedEditionItemId(null);
    setEditionFilter('');
  }, [isOpen, initialTab, initialQuery, executeSearch]);

  const handleToggleEditions = async (result: SearchResultItem, forceRetry = false) => {
    if (!forceRetry && expandedEditionItemId === result.id) {
      setExpandedEditionItemId(null);
      return;
    }

    setExpandedEditionItemId(result.id);
    if (!forceRetry) setEditionFilter('');

    if (!editionsMap[result.id] || forceRetry) {
      editionAbortRef.current?.abort();
      const controller = new AbortController();
      editionAbortRef.current = controller;

      setLoadingEditionsId(result.id);
      setHiddenEditionIds(new Set());
      setEditionsErrorMap((prev) => {
        const next = { ...prev };
        delete next[result.id];
        return next;
      });
      try {
        const queryParams = new URLSearchParams({
          title: result.title,
          author: result.creator || '',
          workKey: result.editionKey || '',
        });
        const res = await fetch(`/api/book-editions?${queryParams.toString()}`, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          if (res.ok) {
            const data = await res.json();
            setEditionsMap((prev) => ({
              ...prev,
              [result.id]: data.editions || [],
            }));
          } else {
            setEditionsErrorMap((prev) => ({
              ...prev,
              [result.id]: 'Verlagsausgaben konnten nicht geladen werden.',
            }));
          }
        }
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          console.error('Failed to load book editions:', err);
          setEditionsErrorMap((prev) => ({
            ...prev,
            [result.id]: 'Verbindungsfehler beim Laden der Ausgaben.',
          }));
        }
      } finally {
        if (editionAbortRef.current === controller) {
          setLoadingEditionsId(null);
        }
      }
    }
  };

  const handleInputChange = (val: string) => {
    setSearchQuery(val);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      executeSearch(val, activeTab);
    }, 300);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      executeSearch(searchQuery, activeTab);
    }
  };

  const handleSelectTab = (tab: MediaType) => {
    setActiveTab(tab);
    executeSearch(searchQuery, tab);
    if (tab !== 'game' && (selectedStatus === '100_percent' || selectedStatus === 'all_achievements' || selectedStatus === 'live_service')) {
      setSelectedStatus('completed');
    }
  };

  const handleAddEdition = (result: SearchResultItem, edition: BookEditionItem) => {
    const effectiveStatus: MediaStatus =
      selectedStatus === '100_percent' || selectedStatus === 'all_achievements'
        ? 'completed'
        : (selectedStatus as MediaStatus);
    const isCompleted = effectiveStatus === 'completed';
    const totalUnits = edition.pages || result.totalUnits || 350;

    onAddMedia({
      title: edition.title || result.title,
      originalTitle: edition.subtitle || result.originalTitle,
      type: 'book',
      status: effectiveStatus,
      coverUrl: edition.coverUrl || result.coverUrl,
      bannerUrl: result.bannerUrl,
      rating: undefined,
      metacritic: result.metacritic || getMediaMetacriticScore({ title: result.title, originalTitle: result.originalTitle, type: result.type, external_id: result.external_id } as any) || undefined,
      communityRating: result.communityRating,
      communityRatingsCount: result.communityRatingsCount,
      releaseDate: edition.year ? `${edition.year}-01-01` : result.releaseDate,
      summary: result.summary,
      genres: result.genres,
      creator: result.creator,
      publisher: edition.publisher,
      isbn: edition.isbn,
      progress: {
        current: isCompleted ? totalUnits : effectiveStatus === 'in_progress' ? 1 : 0,
        total: totalUnits,
        unit: 'pages',
      },
      external_id: edition.isbn ? `isbn:${edition.isbn}` : result.external_id,
      franchise_id: result.franchise_id,
      collection_name: edition.publisher ? `${edition.publisher} Ausgabe` : result.collection_name,
      isOwned: isOwned || effectiveStatus === 'owned',
      last_sequel_check: new Date().toISOString(),
    });

    setAddedIds((prev) => {
      const next = new Set(prev);
      next.add(result.external_id);
      if (edition.isbn) next.add(`isbn:${edition.isbn}`);
      return next;
    });
  };

  const handleAdd = (result: SearchResultItem) => {
        const isGame = result.type === 'game';
    const isLive = isGame && (result.isLiveService || selectedStatus === 'live_service' || isLiveServiceGame(result as any));
    const is100Option = isGame && selectedStatus === '100_percent';
    const isAchievementsOption = isGame && selectedStatus === 'all_achievements';
    const effectiveStatus: MediaStatus =
      isLive
        ? (selectedStatus === 'planned' || selectedStatus === 'not_interested' ? selectedStatus : 'in_progress')
        : (is100Option || isAchievementsOption
          ? 'completed'
          : (selectedStatus as MediaStatus));
    const isCompleted = !isLive && (effectiveStatus === 'completed' || is100Option || isAchievementsOption);
    const isMovie = result.type === 'movie';
    const totalUnits = isGame ? undefined : (result.totalUnits || (isMovie ? 120 : 10));

    onAddMedia({
      title: result.title,
      originalTitle: result.originalTitle,
      type: result.type,
      format: result.format,
      status: effectiveStatus,
      coverUrl: result.coverUrl,
      bannerUrl: result.bannerUrl,
      rating: undefined,
      metacritic: result.metacritic || getMediaMetacriticScore({ title: result.title, originalTitle: result.originalTitle, type: result.type, external_id: result.external_id } as any) || undefined,
      communityRating: result.communityRating,
      communityRatingsCount: result.communityRatingsCount,
      releaseDate: result.releaseDate,
      summary: result.summary,
      genres: result.genres,
      creator: result.creator,
      publisher: result.publisher,
      isbn: result.isbn,
      progress: {
        current: isCompleted ? (totalUnits || 0) : effectiveStatus === 'in_progress' && !isGame ? 1 : 0,
        total: totalUnits,
        unit: isMovie ? 'minutes' : result.unit,
        currentSeason: result.totalSeasons ? 1 : undefined,
        totalSeasons: result.totalSeasons,
        seasons: result.seasons,
      },
      gameTracker: isGame
        ? {
            storyCompleted: isCompleted,
            completionist100: is100Option || isAchievementsOption,
            allAchievementsCompleted: isAchievementsOption,
            playtimeHours: 0,
            isLiveService: isLive ? true : undefined,
          }
        : undefined,
      external_id: result.external_id,
      franchise_id: result.franchise_id,
      collection_name: result.collection_name,
      isOwned: isOwned || effectiveStatus === 'owned',
      isLiveService: isLive ? true : undefined,
      last_sequel_check: new Date().toISOString(),
    });

    setAddedIds((prev) => new Set(prev).add(result.external_id));
  };

  const handleAddCustom = () => {
    if (!searchQuery.trim()) return;
    const title = searchQuery.trim();
    const customType: MediaType = activeTab === 'movie' ? customMovieOrShow : activeTab;
    const isGame = customType === 'game';
    const isLive = isGame && (selectedStatus === 'live_service' || isLiveServiceGame({ title, type: 'game' } as any));
    const isMovie = customType === 'movie';
    const is100Option = isGame && selectedStatus === '100_percent';
    const isAchievementsOption = isGame && selectedStatus === 'all_achievements';
    const effectiveStatus: MediaStatus =
      isLive
        ? (selectedStatus === 'planned' || selectedStatus === 'not_interested' ? selectedStatus : 'in_progress')
        : (is100Option || isAchievementsOption
          ? 'completed'
          : (selectedStatus as MediaStatus));
    const isCompleted = !isLive && (effectiveStatus === 'completed' || is100Option || isAchievementsOption);
    const unit = customType === 'book' ? 'pages' : isGame ? 'hours' : isMovie ? 'minutes' : 'episodes';
    const total = isGame ? undefined : (customType === 'book' ? 350 : isMovie ? 120 : 12);

    const customGenreLabel: Record<MediaType, string> = {
      movie: 'Film',
      show: 'Serie',
      anime: 'Anime',
      book: 'Buch',
      game: 'Videospiel',
    };

    onAddMedia({
      title,
      type: customType,
      status: effectiveStatus,
      coverUrl: '',
      rating: undefined,
      releaseDate: new Date().toISOString().split('T')[0],
      summary: undefined,
      genres: [customGenreLabel[customType]],
      progress: {
        current: isCompleted ? (total || 0) : effectiveStatus === 'in_progress' && !isGame ? 1 : 0,
        total,
        unit,
      },
      gameTracker: isGame
        ? {
            storyCompleted: isCompleted,
            completionist100: is100Option || isAchievementsOption,
            allAchievementsCompleted: isAchievementsOption,
            playtimeHours: 0,
            isLiveService: isLive ? true : undefined,
          }
        : undefined,
      isOwned: isOwned || effectiveStatus === 'owned',
      isLiveService: isLive ? true : undefined,
      external_id: `custom:${customType}:${Date.now()}`,
    });

    onClose();
  };

  if (!isOpen) return null;

  const isShowingRecommendations = !searchQuery.trim();

  const visibleResults = useMemo(() => {
    if (!isShowingRecommendations) return results;
    return results.filter((result) => {
      const titleKey = getResultTitleKey(result);
      const isAlreadyInLibrary =
        existingExternalIds.has(result.external_id) ||
        addedIds.has(result.external_id) ||
        Boolean(existingTitleKeys?.has(titleKey));
      if (isAlreadyInLibrary) return false;
      if (dismissedRecs.has(result.external_id) || dismissedRecs.has(titleKey)) return false;
      return true;
    });
  }, [isShowingRecommendations, results, existingExternalIds, addedIds, existingTitleKeys, dismissedRecs]);

  // Auto-refill recommendations if filtering leaves too few visible items
  useEffect(() => {
    if (
      isOpen &&
      isShowingRecommendations &&
      !isLoading &&
      !isLoadingMore &&
      hasMoreRecs &&
      visibleResults.length < 6 &&
      autoFillCountRef.current < 3
    ) {
      loadMoreRecommendations(true);
    }
  }, [isOpen, isShowingRecommendations, isLoading, isLoadingMore, hasMoreRecs, visibleResults.length, loadMoreRecommendations]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Dialog Window */}
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-media-dialog-title"
        className="dialog-morph-surface relative w-full max-w-3xl bg-surface border border-border rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[88vh] focus:outline-none"
      >
        {/* Header */}
        <div className="p-3.5 sm:p-5 border-b border-border flex items-center justify-between bg-background/70">
          <div>
            <h2 id="add-media-dialog-title" className="text-base sm:text-lg font-bold text-text-primary flex items-center gap-2">
              <Plus className="w-5 h-5 text-text-primary" />
              <span>Medium zur Sammlung hinzufügen</span>
            </h2>
            <p className="text-[11px] sm:text-xs text-text-muted mt-0.5">
              Live-Suche für Filme, Serien, Anime, Bücher &amp; Videospiele
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dialog schließen"
            className="w-9 h-9 sm:w-8 sm:h-8 rounded-full bg-surfaceHover hover:bg-border text-text-muted hover:text-text-primary flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Type Preselection Tabs */}
        <div className="px-3 sm:px-5 pt-3 sm:pt-4 pb-2 border-b border-border bg-surface">
          <div
            role="tablist"
            aria-label="Medientyp für Suche"
            className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto flex-nowrap scrollbar-none pb-1"
          >
            {tabs.map((tab, idx) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`add-media-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  tabIndex={isActive ? 0 : -1}
                  aria-selected={isActive}
                  aria-controls="add-media-tabpanel"
                  onClick={() => handleSelectTab(tab.id)}
                  onKeyDown={(e) => {
                    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
                    e.preventDefault();
                    const nextIdx =
                      e.key === 'Home'
                        ? 0
                        : e.key === 'End'
                        ? tabs.length - 1
                        : e.key === 'ArrowRight'
                        ? (idx + 1) % tabs.length
                        : (idx - 1 + tabs.length) % tabs.length;
                    const nextTab = tabs[nextIdx];
                    handleSelectTab(nextTab.id);
                    document.getElementById(`add-media-tab-${nextTab.id}`)?.focus();
                  }}
                  className={cn(
                    'flex items-center gap-1.5 sm:gap-2 min-h-[44px] sm:min-h-0 px-3 sm:px-4 py-2 rounded-full text-xs font-bold transition-all shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                    isActive
                      ? tab.activeClass
                      : 'bg-background text-text-muted hover:text-text-primary hover:bg-surfaceHover border border-border'
                  )}
                >
                  <span className={isActive ? 'text-inherit' : tab.color}>{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Search Input Bar */}
          <div className="relative mt-2.5 sm:mt-4 mb-2 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => handleInputChange(e.target.value)}
                onKeyDown={handleKeyDown}
                aria-label="Katalog durchsuchen"
                placeholder={`Suche nach ${
                  activeTab === 'movie'
                    ? 'Filmen oder Serien (z. B. Dune, Arcane, Breaking Bad)...'
                    : activeTab === 'anime'
                    ? 'Anime (z. B. Frieren, Solo Leveling, One Piece)...'
                    : activeTab === 'book'
                    ? 'Titel, Autor oder ISBN (z. B. 978-3-442-17858-2)...'
                    : 'Videospielen (z. B. Batman Arkham, Zelda, Elden Ring)...'
                }`}
                className="w-full bg-background border border-border focus:border-primary rounded-full pl-9 sm:pl-10 pr-10 sm:pr-12 py-2 sm:py-2.5 text-xs sm:text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    executeSearch('', activeTab);
                    inputRef.current?.focus();
                  }}
                  aria-label="Suchfeld leeren"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary p-1.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => executeSearch(searchQuery, activeTab)}
              disabled={isLoading}
              className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full bg-surfaceHover hover:bg-border text-text-primary font-bold text-xs border border-border transition-colors flex items-center gap-1.5 shrink-0"
            >
              {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin text-text-primary" /> : <Search className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">Suchen</span>
            </button>
          </div>

          {/* Quick Steam/PSN/GOG Library Import shortcut in Game Tab */}
          {activeTab === 'game' && onOpenGameImport && (
            <div className="mb-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGameImport();
                }}
                className="w-full py-2 px-3 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 text-purple-800 dark:text-purple-300 text-xs font-bold flex items-center justify-between transition-colors shadow-sm"
              >
                <div className="flex items-center gap-2">
                  <Gamepad2 className="w-4 h-4 text-purple-700 dark:text-purple-400 shrink-0" />
                  <span>Komplette Spiele-Bibliothek importieren (Steam, PSN, GOG)</span>
                </div>
                <span className="text-[11px] underline shrink-0 ml-2">Öffnen &rarr;</span>
              </button>
            </div>
          )}

          {/* Add-with-status selector (compact & scannable) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-text-muted py-1.5">
            <span className="flex items-center gap-1.5 min-w-0">
              {isShowingRecommendations ? (
                <>
                  <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span className="text-text-primary font-bold whitespace-nowrap">Beliebte Empfehlungen</span>
                  {dismissedRecs.size > 0 && (
                    <button
                      type="button"
                      onClick={handleResetDismissedRecs}
                      className="text-[11px] text-text-muted hover:text-primary underline underline-offset-2 whitespace-nowrap ml-1 transition-colors"
                      title="Ausgeblendete Empfehlungen wieder anzeigen"
                    >
                      Ausgeblendete zurücksetzen
                    </button>
                  )}
                </>
              ) : (
                <span className="truncate">Suchergebnisse für &quot;{searchQuery}&quot;</span>
              )}
            </span>

            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
              <label htmlFor="add-dialog-default-status" className="text-[11px] text-text-muted whitespace-nowrap">
                Start-Status:
              </label>
              <select
                id="add-dialog-default-status"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as MediaStatus | '100_percent' | 'all_achievements')}
                className="bg-background border border-border focus:border-primary rounded-full px-3 py-1.5 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              >
                <option value="planned">Geplant</option>
                <option value="in_progress">Gerade dabei</option>
                <option value="paused">Pausiert</option>
                <option value="completed">Beendet</option>
                {activeTab === 'game' && (
                  <>
                    <option value="100_percent">Beendet + 100% Meisterung</option>
                    <option value="all_achievements">Beendet + Alle Erfolge</option>
                    <option value="live_service">Live-Service (Endlosspiel)</option>
                  </>
                )}
                <option value="dropped">Abgebrochen</option>
                <option value="not_interested">Kein Interesse</option>
              </select>

              <button
                type="button"
                aria-pressed={isOwned}
                onClick={() => setIsOwned((prev) => !prev)}
                className={cn(
                  'px-3 py-1.5 rounded-full font-bold transition-all text-[11px] flex items-center gap-1.5 border whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
                  isOwned
                    ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/40 shadow-sm'
                    : 'bg-background text-text-muted hover:text-text-primary border-border'
                )}
                title="Direkt als im Besitz markieren"
              >
                <PackageCheck className={cn('w-3.5 h-3.5', isOwned ? 'text-emerald-700 dark:text-emerald-400' : 'text-text-muted')} />
                <span>Im Besitz</span>
                {isOwned && <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 stroke-[3]" />}
              </button>
            </div>
          </div>
        </div>

        {/* Results Body */}
        <div
          id="add-media-tabpanel"
          role="tabpanel"
          aria-labelledby={`add-media-tab-${activeTab}`}
          aria-live="polite"
          className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 min-h-[320px]"
        >
          {searchError && !isLoading ? (
            <div className="py-8 px-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-center space-y-3">
              <AlertCircle className="w-7 h-7 mx-auto text-rose-700 dark:text-rose-400" />
              <p className="text-xs font-semibold text-rose-800 dark:text-rose-200">{searchError}</p>
              <button
                type="button"
                onClick={() => executeSearch(searchQuery, activeTab)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Erneut versuchen</span>
              </button>
            </div>
          ) : (isLoading && results.length === 0) || (isShowingRecommendations && isLoadingMore && visibleResults.length === 0) ? (
            <div role="status" aria-label="Suche läuft..." className="space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="flex gap-4 p-3 rounded-2xl bg-background/60 border border-border animate-pulse"
                >
                  <div className="w-16 h-24 bg-surface rounded-lg flex-shrink-0" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-4 bg-surface rounded w-1/3" />
                    <div className="h-3 bg-surface rounded w-1/4" />
                    <div className="h-3 bg-surface rounded w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : visibleResults.length > 0 ? (
            <>
            {visibleResults.map((result) => {
              const titleKey = getResultTitleKey(result);
              const isAlreadyInLibrary =
                existingExternalIds.has(result.external_id) ||
                addedIds.has(result.external_id) ||
                Boolean(existingTitleKeys?.has(titleKey));
              const typeBadge = getMediaTypeBadge(result.type);

              return (
                <div
                  key={result.id}
                  className="flex flex-col items-stretch p-3.5 rounded-2xl bg-background/70 hover:bg-background border border-border hover:border-zinc-600 transition-all"
                >
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      {/* Cover Thumbnail */}
                      <div className="w-14 h-20 rounded-lg overflow-hidden bg-background flex-shrink-0 border border-border">
                        <img
                          src={result.coverUrl || getMediaCoverFallback(result)}
                          alt={result.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            const img = e.currentTarget;
                            const fallback = getMediaCoverFallback(result);
                            if (img.src !== fallback) {
                              img.src = fallback;
                            }
                          }}
                          onLoad={(e) => {
                            const img = e.currentTarget;
                            const fallback = getMediaCoverFallback(result);
                            if ((img.naturalWidth <= 1 || img.naturalHeight <= 1) && img.src !== fallback) {
                              img.src = fallback;
                            }
                          }}
                        />
                      </div>

                      {/* Metadata */}
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide',
                              typeBadge.bgClass,
                              typeBadge.colorClass
                            )}
                          >
                            {typeBadge.label}
                          </span>
                          {result.external_id.startsWith('isbn:') && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-orange-500/15 text-orange-800 dark:text-orange-300 border border-orange-500/30">
                              Exakte ISBN-Edition
                            </span>
                          )}
                          {result.publisher && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-orange-500/10 text-orange-800 dark:text-orange-300 border border-orange-500/25 flex items-center gap-1">
                              <Building2 className="w-2.5 h-2.5 text-orange-700 dark:text-orange-400" />
                              {result.publisher}
                            </span>
                          )}
                          {result.type === 'show' && (result.totalSeasons || result.totalUnits) && (
                            <span className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold flex items-center gap-1">
                              {result.totalSeasons ? `${result.totalSeasons} Staffel${result.totalSeasons > 1 ? 'n' : ''}` : ''}
                              {result.totalSeasons && result.totalUnits ? ' · ' : ''}
                              {result.totalUnits ? `${result.totalUnits} Episoden` : ''}
                            </span>
                          )}
                          {result.type === 'movie' && result.totalUnits && (
                            <span className="text-[11px] text-text-muted font-medium">
                              {result.totalUnits} Min.
                            </span>
                          )}
                          {result.type === 'book' && result.totalUnits && (
                            <span className="text-[11px] text-text-muted font-medium">
                              {result.totalUnits} Seiten
                            </span>
                          )}
                          {result.releaseDate && (
                            <span className="text-[11px] text-text-muted flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {result.releaseDate.split('-')[0]}
                            </span>
                          )}
                          {result.type === 'book' ? (
                            result.communityRating ? (
                              <span className="text-[11px] text-amber-700 dark:text-amber-400 font-bold flex items-center gap-0.5" title="Leser-Bewertung">
                                <Star className="w-3 h-3 fill-amber-500 text-amber-600 dark:fill-amber-400 dark:text-amber-400" />
                                {result.communityRating.toFixed(1)}
                              </span>
                            ) : null
                          ) : result.type === 'anime' ? (
                            (result.communityRating || result.rating) ? (
                              <span className="text-[11px] text-sky-700 dark:text-sky-400 font-bold flex items-center gap-1" title="AniList Community-Score">
                                <Star className="w-3 h-3 fill-sky-600 text-sky-600 dark:fill-sky-400 dark:text-sky-400" />
                                {result.communityRating
                                  ? result.communityRating > 10
                                    ? `${Math.round(result.communityRating)}%`
                                    : `${(result.communityRating * 10).toFixed(0)}%`
                                  : `${Math.round((result.rating || 0) * 20)}%`}
                              </span>
                            ) : null
                          ) : result.metacritic ? (
                            <span className="text-[11px] text-amber-700 dark:text-amber-400 font-bold flex items-center gap-0.5" title="Metacritic">
                              <Star className="w-3 h-3 fill-amber-500 text-amber-600 dark:fill-amber-400 dark:text-amber-400" />
                              Metacritic {result.metacritic}
                            </span>
                          ) : result.rating ? (
                            <span className="text-[11px] text-amber-700 dark:text-amber-400 font-bold flex items-center gap-0.5">
                              <Star className="w-3 h-3 fill-amber-500 text-amber-600 dark:fill-amber-400 dark:text-amber-400" />
                              {result.rating.toFixed(1)}
                            </span>
                          ) : null}
                        </div>

                        <h3 className="font-bold text-sm text-text-primary truncate">{result.title}</h3>

                        <p className="text-xs text-text-muted truncate">
                          {result.creator || result.originalTitle || '—'}
                        </p>

                        {result.genres && result.genres.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {result.genres.slice(0, 3).map((g) => (
                              <span key={g} className="text-[10px] px-2 py-0.5 rounded-full bg-surfaceHover text-text-primary border border-border">
                                {g}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Editions toggle button for books */}
                        {result.type === 'book' && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => handleToggleEditions(result)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-orange-700 dark:text-orange-400 hover:text-orange-800 dark:hover:text-orange-300 bg-orange-500/10 hover:bg-orange-500/15 border border-orange-500/30 transition-all"
                            >
                              <Layers className="w-3 h-3" />
                              <span>
                                {expandedEditionItemId === result.id
                                  ? 'Ausgaben-Auswahl schließen'
                                  : `Andere Ausgabe / Verlag wählen ${result.editionCount ? `(${result.editionCount}+)` : ''}`}
                              </span>
                              {expandedEditionItemId === result.id ? (
                                <ChevronUp className="w-3 h-3" />
                              ) : (
                                <ChevronDown className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Add / Dismiss Buttons */}
                    <div className="sm:self-center flex-shrink-0 w-full sm:w-auto flex items-center gap-2">
                      {isShowingRecommendations && !isAlreadyInLibrary && (
                        <button
                          type="button"
                          onClick={() => handleDismissRecommendation(result)}
                          aria-label={`${result.title} aus Empfehlungen ausblenden`}
                          title="Kein Interesse – aus Empfehlungen ausblenden"
                          className="inline-flex items-center justify-center min-h-[44px] sm:min-h-0 p-2 rounded-full text-text-muted hover:text-text-primary bg-surfaceHover/60 hover:bg-surfaceHover border border-border transition-colors shrink-0"
                        >
                          <EyeOff className="w-4 h-4" />
                        </button>
                      )}
                      {isAlreadyInLibrary ? (
                        <span className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-800 dark:text-emerald-400 border border-emerald-500/30 w-full sm:w-auto">
                          <Check className="w-4 h-4" />
                          <span>In Sammlung</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            autoFillCountRef.current = 0;
                            handleAdd(result);
                          }}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 px-4 py-2 rounded-full text-xs font-bold bg-primary hover:bg-primary-hover text-primary-foreground shadow-sm active:scale-95 transition-all flex-1 sm:flex-initial sm:w-auto"
                        >
                          <Plus className="w-4 h-4 stroke-[2.5]" />
                          <span>Hinzufügen</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Collapsible Edition Selector Drawer */}
                  {expandedEditionItemId === result.id && (
                    <div className="w-full mt-3 pt-3 border-t border-border space-y-3 bg-surface p-3.5 rounded-xl border border-orange-500/30">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-orange-700 dark:text-orange-400 flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>Verlagsausgaben für &quot;{result.title}&quot;</span>
                          </div>
                          <p className="text-[11px] text-text-muted mt-0.5">
                            Treffer der Deutschen Nationalbibliothek (DNB) &amp; Open Library
                          </p>
                        </div>
                        <input
                          type="text"
                          aria-label="Verlag oder ISBN filtern"
                          placeholder="Verlag filtern (z. B. Carlsen, Heyne, dtv)..."
                          value={editionFilter}
                          onChange={(e) => setEditionFilter(e.target.value)}
                          className="bg-background border border-border focus:border-orange-600 rounded-lg px-2.5 py-1 text-xs text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 w-full sm:w-60"
                        />
                      </div>

                      {loadingEditionsId === result.id ? (
                        <div role="status" aria-label="Ausgaben und Verlage werden geladen" className="py-6 flex flex-col items-center justify-center gap-2 text-text-muted">
                          <Loader2 className="w-5 h-5 animate-spin text-orange-700 dark:text-orange-400" />
                          <span className="text-xs">Ausgaben und Verlage werden geladen...</span>
                        </div>
                      ) : editionsErrorMap[result.id] ? (
                        <div className="py-4 text-center space-y-2">
                          <p className="text-xs font-medium text-rose-700 dark:text-rose-400">{editionsErrorMap[result.id]}</p>
                          <button
                            type="button"
                            onClick={() => handleToggleEditions(result, true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surfaceHover hover:bg-border text-text-primary text-xs font-semibold border border-border transition-colors"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Erneut laden</span>
                          </button>
                        </div>
                      ) : (
                        (() => {
                          const allEditions = (editionsMap[result.id] || []).filter(
                            (ed) =>
                              ed.coverUrl &&
                              !ed.coverUrl.startsWith('data:image/svg+xml') &&
                              !hiddenEditionIds.has(ed.id)
                          );
                          const filteredEditions = allEditions.filter((ed) => {
                            if (!editionFilter.trim()) return true;
                            const q = editionFilter.toLowerCase();
                            return (
                              ed.publisher.toLowerCase().includes(q) ||
                              ed.title.toLowerCase().includes(q) ||
                              (ed.subtitle && ed.subtitle.toLowerCase().includes(q)) ||
                              (ed.isbn && ed.isbn.includes(q))
                            );
                          });

                          if (filteredEditions.length === 0) {
                            return (
                              <div className="py-4 text-center text-xs text-text-muted">
                                {allEditions.length === 0
                                  ? 'Keine Ausgaben mit echtem Cover gefunden.'
                                  : `Keine Ausgabe für "${editionFilter}" gefunden.`}
                              </div>
                            );
                          }

                          return (
                            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                              {filteredEditions.map((ed) => {
                                const edIsAdded =
                                  (ed.isbn && existingExternalIds.has(`isbn:${ed.isbn}`)) ||
                                  (ed.isbn && addedIds.has(`isbn:${ed.isbn}`));

                                return (
                                  <div
                                    key={ed.id}
                                    className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-background hover:bg-surfaceHover border border-border transition-all"
                                  >
                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                      <div className="w-10 h-14 rounded overflow-hidden bg-background border border-border flex-shrink-0">
                                        <img
                                          src={ed.coverUrl}
                                          alt={ed.title}
                                          className="w-full h-full object-cover"
                                          onError={() => {
                                            setHiddenEditionIds((prev) => new Set(prev).add(ed.id));
                                          }}
                                          onLoad={(e) => {
                                            const img = e.currentTarget;
                                            if (img.naturalWidth <= 1 || img.naturalHeight <= 1) {
                                              setHiddenEditionIds((prev) => new Set(prev).add(ed.id));
                                            }
                                          }}
                                        />
                                      </div>
                                      <div className="min-w-0 flex-1 space-y-0.5">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span className="font-bold text-xs text-orange-800 dark:text-orange-300">
                                            {ed.publisher}
                                          </span>
                                          {ed.isGerman && (
                                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-800 dark:text-emerald-400 border border-emerald-500/30">
                                              DE
                                            </span>
                                          )}
                                          {ed.year && (
                                            <span className="text-[10px] text-text-muted">
                                              {ed.year}
                                            </span>
                                          )}
                                          <span className="text-[10px] text-text-muted">
                                            {ed.pages} Seiten
                                          </span>
                                        </div>
                                        <p className="text-xs text-text-primary truncate">
                                          {ed.title}
                                          {ed.subtitle ? ` – ${ed.subtitle}` : ''}
                                        </p>
                                        {ed.formattedIsbn && (
                                          <p className="text-[10px] font-mono text-text-muted">
                                            ISBN: {ed.formattedIsbn}
                                          </p>
                                        )}
                                      </div>
                                    </div>

                                    <div className="flex-shrink-0">
                                      {edIsAdded ? (
                                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-800 dark:text-emerald-400 border border-emerald-500/30">
                                          <Check className="w-3.5 h-3.5" />
                                          <span>In Sammlung</span>
                                        </span>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => handleAddEdition(result, ed)}
                                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-orange-700 hover:bg-orange-600 text-white active:scale-95 transition-all shadow-sm"
                                        >
                                          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                                          <span>Diese Ausgabe wählen</span>
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })()
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {isShowingRecommendations && hasMoreRecs && (
              <div className="pt-2 pb-1 flex justify-center">
                <button
                  type="button"
                  onClick={() => loadMoreRecommendations(false)}
                  disabled={isLoadingMore}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold bg-surfaceHover hover:bg-border text-text-primary border border-border transition-all active:scale-95 disabled:opacity-50 w-full sm:w-auto"
                >
                  {isLoadingMore ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Lade weitere Empfehlungen…</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      <span>Mehr Empfehlungen laden</span>
                    </>
                  )}
                </button>
              </div>
            )}
            </>
          ) : (
            <div className="py-8 text-center text-text-muted space-y-4">
              {crossSuggestion && (
                <div className="p-5 rounded-2xl bg-purple-500/10 dark:bg-purple-950/40 border border-purple-500/40 text-left space-y-3">
                  <div className="flex items-center gap-2 text-purple-800 dark:text-purple-300">
                    <Gamepad2 className="w-5 h-5 text-purple-700 dark:text-purple-400" />
                    <span className="font-bold text-sm text-text-primary">
                      Treffer in der Kategorie &quot;{crossSuggestion.label}&quot; gefunden!
                    </span>
                  </div>
                  <p className="text-xs text-text-primary leading-relaxed">
                    Unter &quot;{tabs.find((t) => t.id === activeTab)?.label}&quot; gibt es keine Ergebnisse für &quot;{searchQuery}&quot;. In der Kategorie &quot;{crossSuggestion.label}&quot; wurden jedoch <strong className="text-purple-800 dark:text-purple-300 font-semibold">{crossSuggestion.count} Treffer</strong> gefunden (u. a. &quot;{crossSuggestion.sampleTitle}&quot;).
                  </p>
                  <button
                    type="button"
                    onClick={() => handleSelectTab(crossSuggestion.type)}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-sm active:scale-95 transition-all"
                  >
                    <span>Jetzt zu &quot;{crossSuggestion.label}&quot; wechseln</span>
                  </button>
                </div>
              )}

              <Search className="w-8 h-8 mx-auto text-text-muted" />
              {searchQuery.trim().length > 0 ? (
                <>
                  <div>
                    <p className="text-sm font-bold text-text-primary">Keine externen Treffer für &quot;{searchQuery}&quot; unter {tabs.find((t) => t.id === activeTab)?.label}</p>
                    <p className="text-xs text-text-muted mt-1 max-w-sm mx-auto">
                      Du kannst diesen Titel trotzdem sofort als individuelles Medium mit Titel und Typ zu deiner Sammlung hinzufügen.
                    </p>
                  </div>
                  {activeTab === 'movie' && (
                    <div className="inline-flex items-center gap-1 p-1 rounded-full bg-background border border-border">
                      <button
                        type="button"
                        aria-pressed={customMovieOrShow === 'movie'}
                        onClick={() => setCustomMovieOrShow('movie')}
                        className={cn(
                          'px-3 py-1 rounded-full text-xs font-semibold transition-colors',
                          customMovieOrShow === 'movie' ? 'bg-primary text-primary-foreground' : 'text-text-muted hover:text-text-primary'
                        )}
                      >
                        Film
                      </button>
                      <button
                        type="button"
                        aria-pressed={customMovieOrShow === 'show'}
                        onClick={() => setCustomMovieOrShow('show')}
                        className={cn(
                          'px-3 py-1 rounded-full text-xs font-semibold transition-colors',
                          customMovieOrShow === 'show' ? 'bg-primary text-primary-foreground' : 'text-text-muted hover:text-text-primary'
                        )}
                      >
                        Serie
                      </button>
                    </div>
                  )}
                  <div>
                    <button
                      type="button"
                      onClick={handleAddCustom}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold shadow-sm active:scale-95 transition-all"
                    >
                      <Plus className="w-4 h-4 stroke-[2.5]" />
                      <span>
                        &quot;{searchQuery}&quot; als{' '}
                        {activeTab === 'movie'
                          ? customMovieOrShow === 'show'
                            ? 'Serie'
                            : 'Film'
                          : activeTab === 'anime'
                          ? 'Anime'
                          : activeTab === 'book'
                          ? 'Buch'
                          : 'Spiel'}{' '}
                        hinzufügen
                      </span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-text-muted max-w-sm mx-auto">
                    Alle bisher geladenen Empfehlungen sind bereits in deiner Sammlung oder ausgeblendet.
                  </p>
                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    {hasMoreRecs && (
                      <button
                        type="button"
                        onClick={() => loadMoreRecommendations(false)}
                        disabled={isLoadingMore}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-primary hover:bg-primary-hover text-primary-foreground transition-all active:scale-95 disabled:opacity-50"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                        <span>Mehr Empfehlungen laden</span>
                      </button>
                    )}
                    {dismissedRecs.size > 0 && (
                      <button
                        type="button"
                        onClick={handleResetDismissedRecs}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-surfaceHover hover:bg-border text-text-primary border border-border transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Ausgeblendete zurücksetzen</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
