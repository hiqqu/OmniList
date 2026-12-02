'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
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
} from 'lucide-react';
import { MediaItem, MediaStatus } from '@/types/media';
import { useLibrary } from '@/context/LibraryContext';
import { getEnrichedMediaDetails } from '@/lib/media-details';
import { getMediaMetacriticScore } from '@/lib/metacritic';
import { getSeasonStartEpisode, cn } from '@/lib/utils';
import { EditMediaModal } from '@/components/EditMediaModal';
import { MediaDetailHero } from '@/components/media-detail/MediaDetailHero';
import { MediaOverviewTab } from '@/components/media-detail/MediaOverviewTab';
import { MediaCastTab } from '@/components/media-detail/MediaCastTab';
import { MediaReviewsTab } from '@/components/media-detail/MediaReviewsTab';
import { MediaNotesTab } from '@/components/media-detail/MediaNotesTab';

export default function MediaDetailPage() {
  const params = useParams();
  const router = useRouter();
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
  } = useLibrary();

  const rawId = typeof params.id === 'string' ? params.id : '';
  const decodedId = decodeURIComponent(rawId);

  const item = useMemo(
    () => media.find((m) => m.id === decodedId || m.id === rawId) || null,
    [media, decodedId, rawId]
  );

  const details = useMemo(() => (item ? getEnrichedMediaDetails(item) : null), [item]);

  const [activeTab, setActiveTab] = useState<'overview' | 'cast' | 'reviews' | 'notes'>('overview');
  const [personalNotes, setPersonalNotes] = useState('');
  const [notesSavedFeedback, setNotesSavedFeedback] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  const enrichedCheckedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (item) {
      setPersonalNotes(item.notes || '');
    }
  }, [item?.id]);

  // One-time Metacritic backfill + dynamic API enrichment per item ID
  useEffect(() => {
    if (!isLoaded || !item) return;
    if (enrichedCheckedRef.current.has(item.id)) return;
    enrichedCheckedRef.current.add(item.id);

    if (!item.metacritic) {
      const localScore = getMediaMetacriticScore(item);
      if (localScore !== null) {
        saveEdit(item.id, { metacritic: localScore });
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
      item.type === 'book' && (!item.communityRating || item.communityRating <= 0);

    const needsVideoEnrichment =
      (item.type === 'movie' || item.type === 'show') &&
      (isPlaceholderSummary(item.summary) || !item.communityRating || !item.progress.total);

    if (needsGameEnrichment || needsAnimeEnrichment || needsBookEnrichment || needsVideoEnrichment) {
      const queryParams = new URLSearchParams({
        type: item.type,
        title: item.title,
        ...(item.external_id ? { externalId: item.external_id } : {}),
        ...(item.gameConnection?.serviceId ? { appId: item.gameConnection.serviceId } : {}),
        ...(item.isbn ? { isbn: item.isbn } : {}),
      });

      fetch(`/api/enrich?${queryParams.toString()}`)
        .then((res) => res.json())
        .then((data) => {
          if (!data || !data.success) return;
          const updates: Partial<MediaItem> = {};
          const summaryVal = data.summary || data.description;

          if (
            summaryVal &&
            (isPlaceholderSummary(item.summary) ||
              (item.type === 'anime' && isCutOffAnimeSummary && summaryVal.length > (item.summary?.length || 0)))
          ) {
            updates.summary = summaryVal;
          }
          if (data.communityRating && (!item.communityRating || item.communityRating <= 0)) {
            updates.communityRating = data.communityRating;
            if (data.communityRatingsCount) updates.communityRatingsCount = data.communityRatingsCount;
          }
          if (data.metacritic && (!item.metacritic || item.metacritic <= 0)) {
            updates.metacritic = data.metacritic;
          }
          if (data.bannerUrl && !item.bannerUrl) {
            updates.bannerUrl = data.bannerUrl;
          }
          if (
            data.genres &&
            data.genres.length > 0 &&
            (!item.genres ||
              item.genres.length === 0 ||
              (item.genres.length === 1 &&
                (item.genres[0] === 'Videospiel' || item.genres[0] === 'PC / Konsole')))
          ) {
            updates.genres = data.genres;
          }
          if (
            data.creator &&
            (!item.creator ||
              item.creator === 'Steam Store' ||
              item.creator === 'Videospiel' ||
              item.creator === 'Multiplattform')
          ) {
            updates.creator = data.creator;
          }
          if (data.publisher && !item.publisher) {
            updates.publisher = data.publisher;
          }
          if (data.totalUnits && (!item.progress.total || item.progress.total === 120)) {
            updates.progress = {
              ...item.progress,
              total: data.totalUnits,
              ...(data.totalSeasons ? { totalSeasons: data.totalSeasons } : {}),
            };
          }

          if (Object.keys(updates).length > 0) {
            saveEdit(item.id, updates);
          }
        })
        .catch(() => {
          // Live enrichment optional
        });
    }
  }, [isLoaded, item, saveEdit]);

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-zinc-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!item || !details) {
    return (
      <div className="min-h-screen bg-background text-text-primary flex flex-col items-center justify-center p-6 text-center">
        <h2 className="text-xl font-bold mb-2">Medium nicht gefunden</h2>
        <p className="text-sm text-text-muted mb-6">
          Dieser Eintrag wurde möglicherweise gelöscht oder existiert nicht.
        </p>
        <Link
          href="/"
          className="px-5 py-2.5 rounded-full bg-zinc-100 hover:bg-white text-zinc-950 font-bold text-sm shadow transition-all"
        >
          Zurück zur Sammlung
        </Link>
      </div>
    );
  }

  const handleSaveNotesClick = () => {
    saveNotes(item.id, personalNotes);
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
            href="/"
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 rounded-full bg-surface hover:bg-surfaceHover border border-border text-xs font-bold text-text-primary hover:text-text-primary transition-all shadow-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden xs:inline">Zurück</span>
            <span className="hidden sm:inline">zur Sammlung</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsEditModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full bg-surface hover:bg-surfaceHover border border-border text-xs font-bold text-text-primary hover:text-text-primary transition-all shadow-sm"
          >
            <Edit2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Bearbeiten</span>
          </button>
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
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 flex items-center gap-2 overflow-x-auto py-2 scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={cn(
              'px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap',
              activeTab === 'overview'
                ? 'bg-zinc-100 text-zinc-950 shadow-md'
                : 'text-text-muted hover:text-text-primary hover:bg-surfaceHover'
            )}
          >
            <Info className="w-3.5 h-3.5" />
            <span>Übersicht &amp; Fakten</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('cast')}
            className={cn(
              'px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap',
              activeTab === 'cast'
                ? 'bg-zinc-100 text-zinc-950 shadow-md'
                : 'text-text-muted hover:text-text-primary hover:bg-surfaceHover'
            )}
          >
            {item.type === 'book' ? <BookOpen className="w-3.5 h-3.5" /> : <Users className="w-3.5 h-3.5" />}
            <span>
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
            type="button"
            onClick={() => setActiveTab('reviews')}
            className={cn(
              'px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap',
              activeTab === 'reviews'
                ? 'bg-zinc-100 text-zinc-950 shadow-md'
                : 'text-text-muted hover:text-text-primary hover:bg-surfaceHover'
            )}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Kritiken &amp; Wertungen{details.reviews.length > 0 ? ` (${details.reviews.length})` : ''}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('notes')}
            className={cn(
              'px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap',
              activeTab === 'notes'
                ? 'bg-zinc-100 text-zinc-950 shadow-md'
                : 'text-text-muted hover:text-text-primary hover:bg-surfaceHover'
            )}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Notizen &amp; Fortschritt</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-3.5 sm:px-6 py-6 sm:py-10 pb-20">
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
            hoverRating={hoverRating}
            onHoverRating={setHoverRating}
            onSetRating={(val) => setRating(item.id, val)}
            onGoToNotes={() => setActiveTab('notes')}
          />
        )}

        {activeTab === 'notes' && (
          <MediaNotesTab
            item={item}
            personalNotes={personalNotes}
            onNotesChange={setPersonalNotes}
            onSaveNotes={handleSaveNotesClick}
            notesSavedFeedback={notesSavedFeedback}
            hoverRating={hoverRating}
            onHoverRating={setHoverRating}
            onSetRating={(val) => setRating(item.id, val)}
            onIncrement={(amount) => quickIncrement(item.id, amount)}
            onDecrement={(amount) => quickDecrement(item.id, amount)}
            onToggleGameStory={() => toggleGameStory(item.id)}
            onToggleGame100={() => toggleGame100(item.id)}
            onToggleGameAchievements={() => toggleGameAchievements(item.id)}
            onUpdateDiary={(updates) => saveEdit(item.id, updates)}
            availableCustomLists={customLists}
            onToggleCustomList={(listName) => toggleItemCustomList(item.id, listName)}
            onCreateCustomList={(listName) => createCustomList(listName)}
          />
        )}
      </main>

      <EditMediaModal
        item={item}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSave={(id, updates) => saveEdit(id, updates)}
        onDelete={(id) => {
          deleteMedia(id);
          router.push('/');
        }}
        availableCustomLists={customLists}
        onCreateCustomList={createCustomList}
      />
    </div>
  );
}
