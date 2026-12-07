'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Edit2,
  Info,
  Users,
  BookOpen,
  Award,
  MessageSquare,
  RotateCcw,
  Sun,
  Moon,
  Trash2,
  HelpCircle,
  Loader2,
  Check,
  X,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { MediaItem, MediaStatus } from '@/types/media';
import { useLibrary } from '@/context/LibraryContext';
import { useTheme } from '@/context/ThemeContext';
import { getEnrichedMediaDetails } from '@/lib/media-details';
import { getMediaMetacriticScore } from '@/lib/metacritic';
import { getSeasonStartEpisode, cn } from '@/lib/utils';
import { getItemGameConnections } from '@/lib/gaming-sync';
import { MultiPlatformDeleteModal } from '@/components/MultiPlatformDeleteModal';
import { navigateWithViewTransition } from '@/lib/view-transitions';
import { EditMediaModal } from '@/components/EditMediaModal';
import { MediaDetailHero } from '@/components/media-detail/MediaDetailHero';
import { MediaOverviewTab } from '@/components/media-detail/MediaOverviewTab';
import { MediaCastTab } from '@/components/media-detail/MediaCastTab';
import { MediaReviewsTab } from '@/components/media-detail/MediaReviewsTab';
import { MediaNotesTab } from '@/components/media-detail/MediaNotesTab';

const HelpModal = dynamic(
  () => import('@/components/HelpModal').then((m) => m.HelpModal),
  { ssr: false }
);

export default function MediaDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { resolvedTheme, toggleTheme } = useTheme();
  const {
    media,
    isLoaded,
    customLists,
    createCustomList,
    toggleItemCustomList,
    quickIncrement,
    quickDecrement,
    updateStatus,
    toggleOwned,
    toggleLiveService,
    toggleGameStory,
    toggleGame100,
    toggleGameAchievements,
    setRating,
    saveEdit,
    saveNotes,
    deleteMedia,
    unlinkGamePlatform,
  } = useLibrary();

  const rawId = typeof params.id === 'string' ? params.id : '';
  let decodedId = rawId;
  try {
    decodedId = decodeURIComponent(rawId);
  } catch {
    decodedId = rawId;
  }

  const item = useMemo(
    () => media.find((m) => m.id === decodedId || m.id === rawId) || null,
    [media, decodedId, rawId]
  );

  const details = useMemo(() => (item ? getEnrichedMediaDetails(item) : null), [item]);

  const [activeTab, setActiveTab] = useState<'overview' | 'cast' | 'reviews' | 'notes'>('overview');
  const [personalNotes, setPersonalNotes] = useState('');
  const [isNotesDirty, setIsNotesDirty] = useState(false);
  const [notesSavedFeedback, setNotesSavedFeedback] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [enrichError, setEnrichError] = useState(false);
  const [isEnriching, setIsEnriching] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isMultiDeleteOpen, setIsMultiDeleteOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  const enrichedCheckedRef = useRef<Set<string>>(new Set());
  const enrichAbortRef = useRef<AbortController | null>(null);
  const notesTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Noch nicht gespeicherter Notizen-Wert (für Flush beim Unmount)
  const pendingNotesRef = useRef<{ id: string; notes: string } | null>(null);
  const saveNotesRef = useRef(saveNotes);

  useEffect(() => {
    saveNotesRef.current = saveNotes;
  }, [saveNotes]);

  // Beim Verlassen der Seite ausstehende Notizen sofort speichern statt sie zu verwerfen
  useEffect(() => {
    return () => {
      if (notesTimerRef.current) clearTimeout(notesTimerRef.current);
      const pending = pendingNotesRef.current;
      if (pending) {
        pendingNotesRef.current = null;
        saveNotesRef.current(pending.id, pending.notes);
      }
    };
  }, []);

  // Lösch-Bestätigung zurücksetzen, wenn ein anderes Medium angezeigt wird
  useEffect(() => {
    setIsConfirmingDelete(false);
  }, [item?.id]);

  useEffect(() => {
    if (item && !isNotesDirty) {
      setPersonalNotes(item.notes || '');
    }
  }, [item?.id, item?.notes, isNotesDirty]);

  useEffect(() => {
    if (!item || !isNotesDirty) return;
    if (notesTimerRef.current) clearTimeout(notesTimerRef.current);
    notesTimerRef.current = setTimeout(() => {
      notesTimerRef.current = null;
      pendingNotesRef.current = null;
      saveNotes(item.id, personalNotes);
      setIsNotesDirty(false);
      setNotesSavedFeedback(true);
      setTimeout(() => setNotesSavedFeedback(false), 1800);
    }, 1200);
    return () => {
      if (notesTimerRef.current) clearTimeout(notesTimerRef.current);
    };
  }, [personalNotes, isNotesDirty, item, saveNotes]);

  const runEnrichment = useCallback(
    (targetItem: MediaItem, force = false) => {
      enrichAbortRef.current?.abort();
      const controller = new AbortController();
      enrichAbortRef.current = controller;

      const isPlaceholderSummary = (s?: string) =>
        !s ||
        s === 'Keine Beschreibung.' ||
        s === 'Keine Zusammenfassung hinterlegt.' ||
        s.startsWith('Plattformen:') ||
        s.startsWith('Videospiel auf Steam') ||
        s.startsWith('Videospiel in der offenen Spieledatenbank') ||
        s.startsWith('Exakte Buch-Ausgabe');

      const isCutOffAnimeSummary =
        targetItem.type === 'anime' &&
        Boolean(
          targetItem.summary &&
            targetItem.summary.length <= 310 &&
            (targetItem.summary.endsWith('...') ||
              targetItem.summary.endsWith('…') ||
              targetItem.summary.length === 300)
        );

      const queryParams = new URLSearchParams({
        type: targetItem.type,
        title: targetItem.title,
        ...(targetItem.external_id ? { externalId: targetItem.external_id } : {}),
        ...(targetItem.gameConnection?.serviceId ? { appId: targetItem.gameConnection.serviceId } : {}),
        ...(targetItem.isbn ? { isbn: targetItem.isbn } : {}),
      });

      if (force) setEnrichError(false);
      setIsEnriching(true);

      fetch(`/api/enrich?${queryParams.toString()}`, { signal: controller.signal })
        .then((res) => {
          if (!res.ok) throw new Error('enrich failed');
          return res.json();
        })
        .then((data) => {
          if (controller.signal.aborted || !data || !data.success) return;
          setEnrichError(false);
          const updates: Partial<MediaItem> = {};
          const summaryVal = data.summary || data.description;

          if (
            summaryVal &&
            (isPlaceholderSummary(targetItem.summary) ||
              (targetItem.type === 'anime' &&
                isCutOffAnimeSummary &&
                summaryVal.length > (targetItem.summary?.length || 0)))
          ) {
            updates.summary = summaryVal;
          }
          if (data.communityRating && (!targetItem.communityRating || targetItem.communityRating <= 0)) {
            updates.communityRating = data.communityRating;
            if (data.communityRatingsCount) updates.communityRatingsCount = data.communityRatingsCount;
          }
          if (data.metacritic && (!targetItem.metacritic || targetItem.metacritic <= 0)) {
            updates.metacritic = data.metacritic;
          }
          if (data.bannerUrl && !targetItem.bannerUrl) {
            updates.bannerUrl = data.bannerUrl;
          }
          if (
            data.coverUrl &&
            (!targetItem.coverUrl ||
              targetItem.coverUrl.startsWith('data:image/svg+xml') ||
              targetItem.coverUrl.includes('covers.openlibrary.org/b/isbn/'))
          ) {
            updates.coverUrl = data.coverUrl;
          }
          if (
            data.genres &&
            data.genres.length > 0 &&
            (!targetItem.genres ||
              targetItem.genres.length === 0 ||
              (targetItem.genres.length === 1 &&
                (targetItem.genres[0] === 'Videospiel' || targetItem.genres[0] === 'PC / Konsole')))
          ) {
            updates.genres = data.genres;
          }
          if (
            data.creator &&
            (!targetItem.creator ||
              targetItem.creator === 'Steam Store' ||
              targetItem.creator === 'Videospiel' ||
              targetItem.creator === 'Multiplattform')
          ) {
            updates.creator = data.creator;
          }
          if (data.publisher && !targetItem.publisher) {
            updates.publisher = data.publisher;
          }
          if (data.totalUnits && (!targetItem.progress.total || targetItem.progress.total === 120)) {
            updates.progress = {
              ...targetItem.progress,
              total: data.totalUnits,
              ...(data.totalSeasons ? { totalSeasons: data.totalSeasons } : {}),
            };
          }

          if (Object.keys(updates).length > 0) {
            saveEdit(targetItem.id, updates, { silent: true });
          }
        })
        .catch((err) => {
          if (err?.name === 'AbortError') return;
          setEnrichError(true);
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setIsEnriching(false);
          }
        });
    },
    [saveEdit]
  );

  // One-time Metacritic backfill + dynamic API enrichment per item ID
  useEffect(() => {
    if (!isLoaded || !item) return;
    if (enrichedCheckedRef.current.has(item.id)) return;
    enrichedCheckedRef.current.add(item.id);

    if (!item.metacritic) {
      const localScore = getMediaMetacriticScore(item);
      if (localScore !== null) {
        saveEdit(item.id, { metacritic: localScore }, { silent: true });
      }
    }

    const isPlaceholderSummary = (s?: string) =>
      !s ||
      s === 'Keine Beschreibung.' ||
      s === 'Keine Zusammenfassung hinterlegt.' ||
      s.startsWith('Plattformen:') ||
      s.startsWith('Videospiel auf Steam') ||
      s.startsWith('Videospiel in der offenen Spieledatenbank') ||
      s.startsWith('Exakte Buch-Ausgabe');

    const isCutOffAnimeSummary =
      item.type === 'anime' &&
      Boolean(
        item.summary &&
          item.summary.length <= 310 &&
          (item.summary.endsWith('...') || item.summary.endsWith('…') || item.summary.length === 300)
      );

    const needsGameEnrichment =
      item.type === 'game' &&
      (isPlaceholderSummary(item.summary) ||
        !item.metacritic ||
        item.metacritic <= 0 ||
        !item.communityRating ||
        item.communityRating <= 0);

    const needsAnimeEnrichment =
      item.type === 'anime' &&
      (!item.communityRating ||
        item.communityRating <= 0 ||
        isPlaceholderSummary(item.summary) ||
        isCutOffAnimeSummary);

    const needsBookEnrichment =
      item.type === 'book' &&
      (!item.communityRating ||
        item.communityRating <= 0 ||
        !item.coverUrl ||
        item.coverUrl.startsWith('data:image/svg+xml') ||
        item.coverUrl.includes('covers.openlibrary.org/b/isbn/'));

    const needsVideoEnrichment =
      (item.type === 'movie' || item.type === 'show') &&
      (isPlaceholderSummary(item.summary) || !item.communityRating || !item.progress.total);

    if (needsGameEnrichment || needsAnimeEnrichment || needsBookEnrichment || needsVideoEnrichment) {
      runEnrichment(item);
    }

    return () => {
      enrichAbortRef.current?.abort();
    };
  }, [isLoaded, item, saveEdit, runEnrichment]);

  if (!isLoaded) {
    return (
      <div
        role="status"
        aria-label="Medium wird geladen"
        className="min-h-screen bg-background flex items-center justify-center"
      >
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!item || !details) {
    return (
      <div className="min-h-screen bg-background text-text-primary flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-xl font-bold mb-2">Medium nicht gefunden</h1>
        <p className="text-sm text-text-muted mb-6">
          Dieser Eintrag wurde möglicherweise gelöscht oder existiert nicht.
        </p>
        <Link
          href="/sammlung"
          className="px-5 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-sm shadow transition-all"
        >
          Zurück zur Sammlung
        </Link>
      </div>
    );
  }

  const handleSaveNotesClick = () => {
    if (notesTimerRef.current) clearTimeout(notesTimerRef.current);
    pendingNotesRef.current = null;
    saveNotes(item.id, personalNotes);
    setIsNotesDirty(false);
    setNotesSavedFeedback(true);
    setTimeout(() => setNotesSavedFeedback(false), 2000);
  };

  const handleJumpToSeason = (seasonNumber: number) => {
    const startEp = getSeasonStartEpisode(seasonNumber, item.progress.seasons);
    const nextEp = startEp + 1;
    const totalEp = item.progress.total || nextEp;
    saveEdit(item.id, {
      status: item.status === 'planned' ? 'in_progress' : item.status,
      progress: {
        ...item.progress,
        current: Math.min(nextEp, totalEp),
        currentSeason: seasonNumber,
      },
    });
  };

  return (
    <div className="min-h-screen bg-background text-text-primary">
      {/* Top Sticky Bar */}
      <header className="sticky top-0 z-30 bg-background/90 backdrop-blur-md border-b border-border px-3.5 sm:px-6 h-12 sm:h-14 flex items-center">
        <div className="max-w-6xl mx-auto w-full flex items-center justify-between gap-2">
          <Link
            href="/sammlung"
            onClick={(e) => navigateWithViewTransition(router, '/sammlung', e)}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 rounded-full bg-surface hover:bg-surfaceHover border border-border text-xs font-bold text-text-primary hover:text-text-primary transition-all shadow-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Zurück</span>
            <span className="hidden sm:inline">zur Sammlung</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsHelpOpen(true)}
              aria-label="Hilfe und Überblick öffnen"
              title="Hilfe & Überblick"
              className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 rounded-full bg-surface hover:bg-surfaceHover text-text-muted hover:text-text-primary border border-border transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={resolvedTheme === 'dark' ? 'Zum hellen Design wechseln' : 'Zum dunklen Design wechseln'}
              className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 rounded-full bg-surface hover:bg-surfaceHover text-text-muted hover:text-text-primary border border-border transition-colors"
            >
              {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {isConfirmingDelete ? (
              <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-rose-500/10 border border-rose-500/30">
                <button
                  type="button"
                  onClick={() => {
                    deleteMedia(item.id);
                    router.push('/sammlung');
                  }}
                  className="px-2.5 py-1 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors"
                >
                  Wirklich löschen?
                </button>
                <button
                  type="button"
                  onClick={() => setIsConfirmingDelete(false)}
                  className="px-2.5 py-1 rounded-full bg-surface hover:bg-surfaceHover text-text-primary text-xs font-semibold border border-border transition-colors"
                >
                  Abbrechen
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (item.type === 'game' && getItemGameConnections(item).length >= 2) {
                    setIsMultiDeleteOpen(true);
                  } else {
                    setIsConfirmingDelete(true);
                  }
                }}
                aria-label={`${item.title} in den Papierkorb verschieben`}
                title="In den Papierkorb verschieben"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface hover:bg-rose-500/10 border border-border text-xs font-bold text-rose-700 dark:text-rose-400 transition-all shadow-sm"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">In den Papierkorb</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full bg-surface hover:bg-surfaceHover border border-border text-xs font-bold text-text-primary hover:text-text-primary transition-all shadow-sm"
            >
              <Edit2 className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
              <span>Bearbeiten</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Header */}
      <MediaDetailHero
        item={item}
        details={details}
        hoverRating={hoverRating}
        onHoverRating={setHoverRating}
        onSetRating={(val) => setRating(item.id, val)}
        onIncrement={(amount) => quickIncrement(item.id, amount)}
        onDecrement={(amount) => quickDecrement(item.id, amount)}
        onStatusChange={(newStatus: MediaStatus) => updateStatus(item.id, newStatus)}
        onToggleOwned={() => toggleOwned(item.id)}
        onToggleLiveService={() => toggleLiveService(item.id)}
        onToggleGameStory={() => toggleGameStory(item.id)}
        onToggleGame100={() => toggleGame100(item.id)}
        onToggleGameAchievements={() => toggleGameAchievements(item.id)}
      />

      {/* Sticky Sub-Navigation Tabs */}
      <div className="bg-surface/95 backdrop-blur border-b border-border sticky top-12 sm:top-14 z-20">
        <div
          role="tablist"
          aria-label="Detail-Bereiche"
          onKeyDown={(e) => {
            const tabOrder: ('overview' | 'cast' | 'reviews' | 'notes')[] = ['overview', 'cast', 'reviews', 'notes'];
            const idx = tabOrder.indexOf(activeTab);
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
            e.preventDefault();
            const next =
              e.key === 'Home'
                ? tabOrder[0]
                : e.key === 'End'
                ? tabOrder[tabOrder.length - 1]
                : tabOrder[(idx + (e.key === 'ArrowRight' ? 1 : tabOrder.length - 1)) % tabOrder.length];
            setActiveTab(next);
            requestAnimationFrame(() => document.getElementById(`media-tab-${next}`)?.focus());
          }}
          className="max-w-6xl mx-auto px-3.5 sm:px-6 flex items-center gap-2 overflow-x-auto py-2 scrollbar-none"
        >
          <button
            id="media-tab-overview"
            type="button"
            role="tab"
            tabIndex={activeTab === 'overview' ? 0 : -1}
            aria-selected={activeTab === 'overview'}
            aria-controls="media-detail-tabpanel"
            onClick={() => setActiveTab('overview')}
            className={cn(
              'min-h-[44px] sm:min-h-0 px-3.5 sm:px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0',
              activeTab === 'overview'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-text-muted hover:text-text-primary hover:bg-surfaceHover'
            )}
          >
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Übersicht</span>
            <span className="hidden sm:inline">Übersicht &amp; Fakten</span>
          </button>

          <button
            id="media-tab-cast"
            type="button"
            role="tab"
            tabIndex={activeTab === 'cast' ? 0 : -1}
            aria-selected={activeTab === 'cast'}
            aria-controls="media-detail-tabpanel"
            onClick={() => setActiveTab('cast')}
            className={cn(
              'min-h-[44px] sm:min-h-0 px-3.5 sm:px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0',
              activeTab === 'cast'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-text-muted hover:text-text-primary hover:bg-surfaceHover'
            )}
          >
            {item.type === 'book' ? <BookOpen className="w-3.5 h-3.5 shrink-0" /> : <Users className="w-3.5 h-3.5 shrink-0" />}
            <span className="sm:hidden">
              {item.type === 'book' ? 'Autor' : item.type === 'anime' ? 'Cast' : 'Team'}
              {details.cast.length > 0 ? ` (${details.cast.length})` : ''}
            </span>
            <span className="hidden sm:inline">
              {item.type === 'book'
                ? `Autor & Mitwirkende${details.cast.length > 0 ? ` (${details.cast.length})` : ''}`
                : item.type === 'anime'
                ? `Charaktere & Sprecher${details.cast.length > 0 ? ` (${details.cast.length})` : ''}`
                : item.type === 'game'
                ? `Besetzung & Team${details.cast.length > 0 ? ` (${details.cast.length})` : ''}`
                : `Besetzung & Stab${details.cast.length > 0 ? ` (${details.cast.length})` : ''}`}
            </span>
          </button>

          <button
            id="media-tab-reviews"
            type="button"
            role="tab"
            tabIndex={activeTab === 'reviews' ? 0 : -1}
            aria-selected={activeTab === 'reviews'}
            aria-controls="media-detail-tabpanel"
            onClick={() => setActiveTab('reviews')}
            className={cn(
              'min-h-[44px] sm:min-h-0 px-3.5 sm:px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0',
              activeTab === 'reviews'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-text-muted hover:text-text-primary hover:bg-surfaceHover'
            )}
          >
            <Award className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Kritiken{details.reviews.length > 0 ? ` (${details.reviews.length})` : ''}</span>
            <span className="hidden sm:inline">Kritiken &amp; Wertungen{details.reviews.length > 0 ? ` (${details.reviews.length})` : ''}</span>
          </button>

          <button
            id="media-tab-notes"
            type="button"
            role="tab"
            tabIndex={activeTab === 'notes' ? 0 : -1}
            aria-selected={activeTab === 'notes'}
            aria-controls="media-detail-tabpanel"
            onClick={() => setActiveTab('notes')}
            className={cn(
              'min-h-[44px] sm:min-h-0 px-3.5 sm:px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0',
              activeTab === 'notes'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-text-muted hover:text-text-primary hover:bg-surfaceHover'
            )}
          >
            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Notizen</span>
            <span className="hidden sm:inline">Notizen &amp; Fortschritt</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-3.5 sm:px-6 py-6 sm:py-10 pb-20">
        <div
          id="media-detail-tabpanel"
          role="tabpanel"
          aria-labelledby={`media-tab-${activeTab}`}
        >
        {isEnriching && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 px-3.5 py-2 rounded-xl bg-surface border border-border flex items-center gap-2 text-xs text-text-muted"
          >
            <span className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin shrink-0" />
            <span>Metadaten werden aktualisiert…</span>
          </div>
        )}
        {enrichError && (
          <div className="mb-5 p-3 rounded-2xl bg-surface border border-border flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-text-muted">
              Zusätzliche Katalog-Metadaten konnten nicht geladen werden.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface hover:bg-surfaceHover text-text-primary font-semibold border border-border transition-colors shrink-0"
              >
                <Edit2 className="w-3 h-3" />
                <span>Manuell bearbeiten</span>
              </button>
              <button
                type="button"
                onClick={() => runEnrichment(item, true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surfaceHover hover:bg-border text-text-primary font-semibold border border-border transition-colors shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Metadaten aktualisieren</span>
              </button>
            </div>
          </div>
        )}
        {activeTab === 'overview' && (
          <MediaOverviewTab
            item={item}
            details={details}
            onOpenEditModal={() => setIsEditModalOpen(true)}
            onJumpToSeason={handleJumpToSeason}
          />
        )}

        {activeTab === 'cast' && <MediaCastTab item={item} details={details} />}

        {activeTab === 'reviews' && (
          <MediaReviewsTab
            item={item}
            details={details}
            onGoToNotes={() => setActiveTab('notes')}
          />
        )}

        {activeTab === 'notes' && (
          <MediaNotesTab
            item={item}
            personalNotes={personalNotes}
            onNotesChange={(val) => {
              pendingNotesRef.current = { id: item.id, notes: val };
              setPersonalNotes(val);
              setIsNotesDirty(true);
            }}
            onSaveNotes={handleSaveNotesClick}
            notesSavedFeedback={notesSavedFeedback}
            isNotesDirty={isNotesDirty}
            onUpdateDiary={(updates) => saveEdit(item.id, updates)}
            availableCustomLists={customLists}
            onToggleCustomList={(listName) => toggleItemCustomList(item.id, listName)}
            onCreateCustomList={(listName) => createCustomList(listName)}
          />
        )}
        </div>
      </main>

      <EditMediaModal
        item={item}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSave={(id, updates) => saveEdit(id, updates)}
        onDelete={(id) => {
          deleteMedia(id);
          router.push('/sammlung');
        }}
        availableCustomLists={customLists}
        onCreateCustomList={createCustomList}
      />

      <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />

      <MultiPlatformDeleteModal
        item={isMultiDeleteOpen ? item : null}
        onClose={() => setIsMultiDeleteOpen(false)}
        onDeleteAll={(id) => {
          deleteMedia(id);
          router.push('/sammlung');
        }}
        onUnlinkPlatform={unlinkGamePlatform}
      />
    </div>
  );
}
