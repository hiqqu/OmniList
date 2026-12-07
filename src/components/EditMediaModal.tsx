'use client';

import React, { useState, useEffect, useRef } from 'react';
import { X, Star, Trash2, Save, PackageCheck, BookOpen, Sparkles, Loader2, Image as ImageIcon, Gamepad2, Building2, Layers, ChevronDown, ChevronUp, Infinity, Film, Calendar, ListChecks, Plus, RotateCcw } from 'lucide-react';
import { MediaItem, MediaStatus, ProgressUnit } from '@/types/media';
import { getMediaTypeBadge, cn } from '@/lib/utils';
import { useFocusTrap } from '@/lib/use-focus-trap';
import { formatIsbn } from '@/lib/api-adapters/googlebooks';
import { BookEditionItem } from '@/app/api/book-editions/route';
import { createBookSvgCover, getMediaCoverFallback } from '@/lib/book-cover';
import { isLiveServiceGame } from '@/lib/live-service';

interface EditMediaModalProps {
  item: MediaItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (id: string, updates: Partial<MediaItem>) => void;
  onDelete: (id: string) => void;
  availableCustomLists?: string[];
  onCreateCustomList?: (name: string) => void;
}

type EditModalTab = 'progress' | 'metadata' | 'notes';

export const EditMediaModal: React.FC<EditMediaModalProps> = ({
  item,
  isOpen,
  onClose,
  onSave,
  onDelete,
  availableCustomLists = [],
  onCreateCustomList,
}) => {
  const [title, setTitle] = useState('');
  const [creator, setCreator] = useState('');
  const [status, setStatus] = useState<MediaStatus>('in_progress');
  const [isOwned, setIsOwned] = useState<boolean>(false);
  const [rating, setRating] = useState<number | ''>('');
  const [metacritic, setMetacritic] = useState<number | ''>('');
  const [currentProgress, setCurrentProgress] = useState<number>(0);
  const [totalProgress, setTotalProgress] = useState<number>(0);
  const [unit, setUnit] = useState<ProgressUnit>('episodes');
  const [currentSeason, setCurrentSeason] = useState<number | ''>(1);
  const [totalSeasons, setTotalSeasons] = useState<number | ''>(1);
  const [summary, setSummary] = useState('');
  const [notes, setNotes] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [publisher, setPublisher] = useState('');
  const [isbnInput, setIsbnInput] = useState('');
  const [isFetchingIsbn, setIsFetchingIsbn] = useState(false);
  const [isbnFeedback, setIsbnFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pendingIsbnTitle, setPendingIsbnTitle] = useState<string | null>(null);

  // Book Edition Picker State
  const [activeTab, setActiveTab] = useState<EditModalTab>('progress');
  const [isEditionPickerOpen, setIsEditionPickerOpen] = useState(false);
  const [editionsList, setEditionsList] = useState<BookEditionItem[]>([]);
  const [hiddenEditionIds, setHiddenEditionIds] = useState<Set<string>>(new Set());
  const [isLoadingEditions, setIsLoadingEditions] = useState(false);
  const [editionsError, setEditionsError] = useState<string | null>(null);
  const [editionPickerFilter, setEditionPickerFilter] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);
  const editionAbortRef = useRef<AbortController | null>(null);
  const isbnAbortRef = useRef<AbortController | null>(null);
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen && Boolean(item));

  // Dedicated Game Tracker State
  const [gameStoryCompleted, setGameStoryCompleted] = useState<boolean>(false);
  const [gameCompletionist100, setGameCompletionist100] = useState<boolean>(false);
  const [gameAllAchievementsCompleted, setGameAllAchievementsCompleted] = useState<boolean>(false);
  const [gameIsLiveService, setGameIsLiveService] = useState<boolean>(false);
  const [customLists, setCustomLists] = useState<string[]>([]);
  const [newListName, setNewListName] = useState('');
  const [startedAt, setStartedAt] = useState('');
  const [finishedAt, setFinishedAt] = useState('');
  const [rewatchCount, setRewatchCount] = useState<number | ''>('');
  const [format, setFormat] = useState('');
  const isGame = item?.type === 'game';

  useEffect(() => {
    if (item) {
      setTitle(item.title);
      setCreator(item.creator || '');
      setStatus(item.status);
      setIsOwned(Boolean(item.isOwned || item.status === 'owned'));
      setRating(typeof item.rating === 'number' ? item.rating : '');
      setMetacritic(typeof item.metacritic === 'number' ? item.metacritic : '');
      setCurrentProgress(item.progress.current);
      setTotalProgress(item.progress.total || 0);
      setUnit(item.progress.unit);
      setCurrentSeason(typeof item.progress.currentSeason === 'number' ? item.progress.currentSeason : 1);
      setTotalSeasons(typeof item.progress.totalSeasons === 'number' ? item.progress.totalSeasons : (item.type === 'show' ? 1 : ''));
      setSummary(item.summary || '');
      setNotes(item.notes || '');
      setCoverUrl(item.coverUrl || '');
      setCustomLists(item.customLists || []);
      setStartedAt(item.startedAt ? item.startedAt.slice(0, 10) : '');
      setFinishedAt(item.finishedAt ? item.finishedAt.slice(0, 10) : '');
      setRewatchCount(typeof item.rewatchCount === 'number' ? item.rewatchCount : '');
      setFormat(item.format || '');
      setNewListName('');
      setPublisher(
        item.publisher ||
        (item.type === 'book' && item.collection_name
          ? item.collection_name.replace(/\s*Ausgabe$/i, '').trim()
          : '') ||
        ''
      );
      setIsbnFeedback(null);
      setPendingIsbnTitle(null);
      setActiveTab('progress');
      setIsEditionPickerOpen(false);
      setEditionsList([]);
      setEditionsError(null);
      setEditionPickerFilter('');
      setConfirmDiscard(false);
      setTitleError(null);

      if (item.type === 'game') {
        setGameStoryCompleted(Boolean(item.gameTracker?.storyCompleted));
        setGameCompletionist100(Boolean(item.gameTracker?.completionist100));
        setGameAllAchievementsCompleted(Boolean(
          item.gameTracker?.allAchievementsCompleted ||
          (item.gameTracker?.achievements &&
            item.gameTracker.achievements.total > 0 &&
            item.gameTracker.achievements.current >= item.gameTracker.achievements.total)
        ));
        setGameIsLiveService(isLiveServiceGame(item));
      }

      if (item.type === 'book') {
        const existingIsbn = item.isbn || (item.external_id?.startsWith('isbn:')
          ? item.external_id.replace('isbn:', '')
          : '');
        setIsbnInput(existingIsbn ? formatIsbn(existingIsbn) : '');
      } else {
        setIsbnInput('');
      }
    }
  }, [item]);

  const initialPublisher = item
    ? item.publisher ||
      (item.type === 'book' && item.collection_name
        ? item.collection_name.replace(/\s*Ausgabe$/i, '').trim()
        : '') ||
      ''
    : '';
  const initialIsbn =
    item && item.type === 'book'
      ? (() => {
          const existingIsbn =
            item.isbn ||
            (item.external_id?.startsWith('isbn:') ? item.external_id.replace('isbn:', '') : '');
          return existingIsbn ? formatIsbn(existingIsbn) : '';
        })()
      : '';
  const initialCurrentSeason =
    item && typeof item.progress.currentSeason === 'number' ? item.progress.currentSeason : 1;
  const initialTotalSeasons = item
    ? typeof item.progress.totalSeasons === 'number'
      ? item.progress.totalSeasons
      : item.type === 'show'
      ? 1
      : ''
    : '';
  const initialAchievementsDone = Boolean(
    item?.gameTracker?.allAchievementsCompleted ||
      (item?.gameTracker?.achievements &&
        item.gameTracker.achievements.total > 0 &&
        item.gameTracker.achievements.current >= item.gameTracker.achievements.total)
  );

  const isDirty = Boolean(
    item &&
      (title !== item.title ||
        creator !== (item.creator || '') ||
        publisher !== initialPublisher ||
        isbnInput !== initialIsbn ||
        status !== item.status ||
        isOwned !== Boolean(item.isOwned || item.status === 'owned') ||
        rating !== (typeof item.rating === 'number' ? item.rating : '') ||
        metacritic !== (typeof item.metacritic === 'number' ? item.metacritic : '') ||
        currentProgress !== item.progress.current ||
        totalProgress !== (item.progress.total || 0) ||
        unit !== item.progress.unit ||
        currentSeason !== initialCurrentSeason ||
        totalSeasons !== initialTotalSeasons ||
        summary !== (item.summary || '') ||
        notes !== (item.notes || '') ||
        coverUrl !== (item.coverUrl || '') ||
        format !== (item.format || '') ||
        rewatchCount !== (typeof item.rewatchCount === 'number' ? item.rewatchCount : '') ||
        startedAt !== (item.startedAt ? item.startedAt.slice(0, 10) : '') ||
        finishedAt !== (item.finishedAt ? item.finishedAt.slice(0, 10) : '') ||
        JSON.stringify(customLists) !== JSON.stringify(item.customLists || []) ||
        (item.type === 'game' &&
          (gameStoryCompleted !== Boolean(item.gameTracker?.storyCompleted) ||
            gameCompletionist100 !== Boolean(item.gameTracker?.completionist100) ||
            gameAllAchievementsCompleted !== initialAchievementsDone ||
            gameIsLiveService !== isLiveServiceGame(item))))
  );

  const attemptClose = () => {
    if (isDirty && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    setConfirmDiscard(false);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) {
      editionAbortRef.current?.abort();
      isbnAbortRef.current?.abort();
      setConfirmDiscard(false);
      return;
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (isDirty && !confirmDiscard) {
          setConfirmDiscard(true);
        } else {
          setConfirmDiscard(false);
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
      editionAbortRef.current?.abort();
      isbnAbortRef.current?.abort();
    };
  }, [isOpen, onClose, isDirty, confirmDiscard]);

  if (!isOpen || !item) return null;

  const typeBadge = getMediaTypeBadge(item.type);

  const fetchBookEditions = async () => {
    editionAbortRef.current?.abort();
    const controller = new AbortController();
    editionAbortRef.current = controller;

    setIsLoadingEditions(true);
    setEditionsError(null);
    setHiddenEditionIds(new Set());
    try {
      const queryParams = new URLSearchParams({
        title: title || item.title,
        author: item.creator || '',
      });
      const res = await fetch(`/api/book-editions?${queryParams.toString()}`, {
        signal: controller.signal,
      });
      if (!controller.signal.aborted) {
        if (res.ok) {
          const data = await res.json();
          setEditionsList(data.editions || []);
        } else {
          setEditionsError('Verlagsausgaben konnten nicht geladen werden.');
        }
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        console.error('Failed to load editions in EditMediaModal:', err);
        setEditionsError('Verbindungsfehler beim Laden der Ausgaben.');
      }
    } finally {
      if (editionAbortRef.current === controller) {
        setIsLoadingEditions(false);
      }
    }
  };

  const handleOpenEditionPicker = async () => {
    const nextState = !isEditionPickerOpen;
    setIsEditionPickerOpen(nextState);
    setEditionPickerFilter('');

    if (nextState && editionsList.length === 0) {
      await fetchBookEditions();
    }
  };

  const handleApplyEdition = (edition: BookEditionItem) => {
    if (edition.coverUrl) setCoverUrl(edition.coverUrl);
    if (edition.pages) {
      setTotalProgress(edition.pages);
      setUnit('pages');
    }
    if (edition.publisher) setPublisher(edition.publisher);
    if (edition.isbn) setIsbnInput(edition.formattedIsbn || edition.isbn);
    setIsEditionPickerOpen(false);
    setIsbnFeedback({
      type: 'success',
      text: `Ausgabe übernommen: ${edition.publisher} (${edition.pages} Seiten, ISBN: ${edition.formattedIsbn || edition.isbn || '—'}).`,
    });
  };

  const handleFetchIsbn = async () => {
    const raw = isbnInput.trim();
    if (!raw) return;

    isbnAbortRef.current?.abort();
    const controller = new AbortController();
    isbnAbortRef.current = controller;

    setIsFetchingIsbn(true);
    setIsbnFeedback(null);

    try {
      const res = await fetch(`/api/isbn?isbn=${encodeURIComponent(raw)}`, { signal: controller.signal });
      const data = await res.json();
      if (controller.signal.aborted) return;

      if (res.ok && data.found) {
        if (data.coverUrl) {
          setCoverUrl(data.coverUrl);
        }
        if (data.pages) {
          setTotalProgress(data.pages);
          setUnit('pages');
        }
        if (data.publisher) {
          setPublisher(data.publisher);
        }
        if (data.title && data.title !== title) {
          setPendingIsbnTitle(data.title);
        } else {
          setPendingIsbnTitle(null);
        }
        setIsbnInput(data.formattedIsbn || raw);
        setIsbnFeedback({
          type: 'success',
          text: `Exakte Ausgabe gefunden! ${data.publisher ? `Verlag: ${data.publisher}.` : ''} Cover und Seitenzahl (${data.pages || '—'}) wurden übernommen.`,
        });
      } else {
        setIsbnFeedback({
          type: 'error',
          text: data.error || 'Keine Buch-Edition mit dieser ISBN bei Open Library gefunden.',
        });
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      console.error('ISBN lookup error:', e);
      setIsbnFeedback({
        type: 'error',
        text: 'Netzwerkfehler beim Abrufen der ISBN-Daten.',
      });
    } finally {
      if (isbnAbortRef.current === controller) {
        setIsFetchingIsbn(false);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setTitleError('Bitte gib einen Titel ein.');
      setActiveTab('progress');
      requestAnimationFrame(() => document.getElementById('edit-title')?.focus());
      return;
    }
    setTitleError(null);

    const isGame = item?.type === 'game';
    const isMovie = item.type === 'movie';
    const cleanIsbn = isbnInput.replace(/[-\s]/g, '').trim().toUpperCase();
    const updatedExternalId = item.type === 'book' && cleanIsbn ? `isbn:${cleanIsbn}` : item.external_id;

    const totalNum = isGame ? undefined : (Number(totalProgress) || undefined);
    let currentNum = totalNum && totalNum > 0 ? Math.min(Number(currentProgress), totalNum) : Number(currentProgress);
    let resolvedStatus =
      totalNum && currentNum >= totalNum && (status === 'in_progress' || status === 'planned')
        ? 'completed'
        : status;

    if (isGame && gameIsLiveService) {
      // Live-Service replaces completed/in_progress/dropped/paused. Planned and not_interested may coexist.
      resolvedStatus = status === 'planned' ? 'planned' : status === 'not_interested' ? 'not_interested' : 'in_progress';
    } else if (resolvedStatus === 'completed' && totalNum && totalNum > 0) {
      currentNum = totalNum;
    }

    onSave(item.id, {
      title: trimmedTitle,
      creator: creator.trim() || undefined,
      status: resolvedStatus,
      isOwned,
      isLiveService: isGame ? gameIsLiveService : undefined,
      rating: typeof rating === 'number' ? rating : undefined,
      metacritic: typeof metacritic === 'number' ? metacritic : undefined,
      summary: summary.trim() || undefined,
      notes: notes.trim() || undefined,
      publisher: publisher.trim() || undefined,
      collection_name: item.type === 'book'
        ? (publisher.trim() ? publisher.trim() : item.collection_name)
        : item.collection_name,
      isbn: cleanIsbn || undefined,
      coverUrl: coverUrl || item.coverUrl,
      external_id: updatedExternalId,
      format: format.trim() || undefined,
      customLists: customLists.length > 0 ? customLists : undefined,
      startedAt: startedAt || undefined,
      finishedAt: finishedAt || undefined,
      rewatchCount: typeof rewatchCount === 'number' && rewatchCount > 0 ? rewatchCount : undefined,
      progress: {
        ...item.progress,
        current: currentNum,
        total: totalNum,
        unit: isMovie ? 'minutes' : unit,
        currentSeason: item.type === 'show' ? (typeof currentSeason === 'number' ? currentSeason : 1) : item.progress.currentSeason,
        totalSeasons: item.type === 'show' ? (typeof totalSeasons === 'number' ? totalSeasons : 1) : item.progress.totalSeasons,
      },
      gameTracker: isGame
        ? {
            playtimeHours: currentNum,
            storyCompleted: gameIsLiveService ? false : gameStoryCompleted,
            completionist100: gameCompletionist100,
            allAchievementsCompleted: gameAllAchievementsCompleted,
            isLiveService: gameIsLiveService,
            achievements: item.gameTracker?.achievements,
          }
        : item.gameTracker,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) attemptClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-media-modal-title"
        className="dialog-morph-surface relative w-full max-w-lg bg-surface border border-border rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] focus:outline-none"
      >
        {/* Header */}
        <div className="p-3.5 sm:p-4 border-b border-border flex items-center justify-between bg-background/70 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${typeBadge.bgClass} ${typeBadge.colorClass}`}
            >
              {typeBadge.label}
            </span>
            <h2 id="edit-media-modal-title" className="font-display font-extrabold uppercase tracking-tight text-text-primary text-base sm:text-lg truncate">
              Eintrag anpassen
            </h2>
          </div>
          <button
            type="button"
            onClick={attemptClose}
            aria-label="Dialog schließen"
            className="w-9 h-9 rounded-full bg-surfaceHover hover:bg-border text-text-muted hover:text-text-primary flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Section Tabs */}
        <div
          role="tablist"
          aria-label="Bereiche zum Bearbeiten"
          onKeyDown={(e) => {
            const tabIds: EditModalTab[] = ['progress', 'metadata', 'notes'];
            const idx = tabIds.indexOf(activeTab);
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
            e.preventDefault();
            const nextTab =
              e.key === 'Home'
                ? tabIds[0]
                : e.key === 'End'
                ? tabIds[tabIds.length - 1]
                : tabIds[(idx + (e.key === 'ArrowRight' ? 1 : tabIds.length - 1)) % tabIds.length];
            setActiveTab(nextTab);
            requestAnimationFrame(() => document.getElementById(`edit-tab-${nextTab}`)?.focus());
          }}
          className="flex border-b border-border bg-background/50 px-3 sm:px-4 py-2 gap-1.5 overflow-x-auto scrollbar-none shrink-0"
        >
          {(
            [
              { id: 'progress', label: 'Fortschritt & Status', shortLabel: 'Fortschritt' },
              { id: 'metadata', label: 'Metadaten & Ausgabe', shortLabel: 'Metadaten' },
              { id: 'notes', label: 'Notizen & Listen', shortLabel: 'Notizen' },
            ] as const
          ).map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`edit-tab-${tab.id}`}
                type="button"
                role="tab"
                tabIndex={selected ? 0 : -1}
                aria-selected={selected}
                aria-controls="edit-modal-tabpanel"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'min-h-[44px] sm:min-h-0 px-3.5 py-1.5 text-xs font-bold rounded-full border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                  selected
                    ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                    : 'bg-surface border-border text-text-muted hover:text-text-primary'
                )}
              >
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div
            id="edit-modal-tabpanel"
            role="tabpanel"
            aria-labelledby={`edit-tab-${activeTab}`}
            className="p-3.5 sm:p-5 space-y-4 overflow-y-auto flex-1"
          >
            {activeTab === 'progress' && (
              <>
                {/* Title */}
                <div>
                  <label htmlFor="edit-title" className="block text-xs font-bold text-text-muted mb-1">
                    Titel
                  </label>
                  <input
                    id="edit-title"
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (titleError && e.target.value.trim()) setTitleError(null);
                    }}
                    aria-invalid={Boolean(titleError)}
                    className="w-full bg-background border border-border focus:border-primary rounded-xl px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    required
                  />
                  {titleError && (
                    <p role="alert" className="text-[11px] font-medium text-rose-700 dark:text-rose-400 mt-1">
                      {titleError}
                    </p>
                  )}
                </div>

                {/* Status, Rating & Metacritic */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="edit-status" className="block text-xs font-bold text-text-muted mb-1">
                      Status
                    </label>
                    <select
                      id="edit-status"
                      value={isGame && gameIsLiveService ? (status === 'planned' ? 'planned' : status === 'not_interested' ? 'not_interested' : 'in_progress') : status}
                      onChange={(e) => {
                        const newStatus = e.target.value as MediaStatus;
                        setStatus(newStatus);
                        if (newStatus === 'completed' && totalProgress) {
                          setCurrentProgress(totalProgress);
                        }
                      }}
                      className="w-full bg-background border border-border focus:border-primary rounded-xl px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer"
                    >
                      {isGame && gameIsLiveService ? (
                        <>
                          <option value="in_progress">Live-Service (Aktiv)</option>
                          <option value="planned">Geplant</option>
                          <option value="not_interested">Kein Interesse</option>
                        </>
                      ) : (
                        <>
                          <option value="in_progress">Gerade dabei</option>
                          <option value="planned">Geplant</option>
                          <option value="completed">Beendet</option>
                          <option value="paused">Pausiert</option>
                          <option value="dropped">Abgebrochen</option>
                          <option value="not_interested">Kein Interesse</option>
                        </>
                      )}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="edit-rating" className="block text-xs font-bold text-text-muted">
                        Eigene Bewertung (0–5)
                      </label>
                      {rating !== '' && (
                        <button
                          type="button"
                          onClick={() => setRating('')}
                          className="text-[11px] text-text-muted hover:text-rose-700 dark:hover:text-rose-400 transition-colors"
                        >
                          Entfernen
                        </button>
                      )}
                    </div>
                    <div role="radiogroup" aria-label="Bewertung in Sternen" className="flex items-center gap-0.5 mb-1.5">
                      {[1, 2, 3, 4, 5].map((n) => {
                        const active = rating !== '' && Number(rating) >= n - 0.25;
                        return (
                          <button
                            key={n}
                            type="button"
                            role="radio"
                            aria-checked={rating !== '' && Math.round(Number(rating)) === n}
                            aria-label={`${n} ${n === 1 ? 'Stern' : 'Sterne'}`}
                            onClick={() => setRating(rating !== '' && Math.round(Number(rating)) === n ? '' : n)}
                            className="p-1.5 -m-0.5 rounded-md hover:bg-surfaceHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                          >
                            <Star className={cn('w-5 h-5 transition-colors', active ? 'text-amber-600 fill-amber-500 dark:text-amber-400 dark:fill-amber-400' : 'text-text-muted')} />
                          </button>
                        );
                      })}
                    </div>
                    <div className="relative">
                      <input
                        id="edit-rating"
                        type="number"
                        step="0.1"
                        min="0"
                        max="5"
                        placeholder="Keine Wertung vergeben"
                        value={rating}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '') {
                            setRating('');
                          } else {
                            const num = parseFloat(val);
                            setRating(isNaN(num) ? '' : Math.min(5, Math.max(0, num)));
                          }
                        }}
                        className="w-full bg-background border border-border focus:border-primary rounded-xl pl-8 pr-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                      />
                      <Star
                        className={cn(
                          'w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none',
                          rating !== '' ? 'text-amber-600 fill-amber-500 dark:text-amber-400 dark:fill-amber-400' : 'text-text-muted'
                        )}
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="edit-metacritic" className="block text-xs font-bold text-text-muted">
                        Metacritic Score (0 – 100)
                      </label>
                      {metacritic !== '' && (
                        <button
                          type="button"
                          onClick={() => setMetacritic('')}
                          className="text-[11px] text-text-muted hover:text-rose-700 dark:hover:text-rose-400 transition-colors"
                        >
                          Entfernen
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="edit-metacritic"
                        type="number"
                        min="0"
                        max="100"
                        placeholder="Automatisch oder z. B. 86"
                        value={metacritic}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '') {
                            setMetacritic('');
                          } else {
                            const num = parseInt(val, 10);
                            setMetacritic(isNaN(num) ? '' : Math.min(100, Math.max(0, num)));
                          }
                        }}
                        className="w-full bg-background border border-border focus:border-primary rounded-xl pl-8 pr-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                      />
                      <span className="w-4 h-4 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-mono text-[9px] font-black absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center">
                        M
                      </span>
                    </div>
                  </div>
                </div>

                {/* Im Besitz Toggle */}
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-background border border-border hover:border-primary/40 transition-colors">
                  <label htmlFor="isOwned" className="text-xs font-bold text-text-primary cursor-pointer flex items-center gap-2.5 select-none flex-1">
                    <PackageCheck className={cn('w-4 h-4', isOwned ? 'text-emerald-700 dark:text-emerald-400' : 'text-text-muted')} />
                    <div>
                      <span>Bereits gekauft / Im Besitz</span>
                      <span className="block text-[11px] font-normal text-text-muted mt-0.5">
                        Kombinierbar mit jedem Status (z. B. Geplant + Im Besitz)
                      </span>
                    </div>
                  </label>
                  <input
                    type="checkbox"
                    id="isOwned"
                    checked={isOwned}
                    onChange={(e) => setIsOwned(e.target.checked)}
                    className="w-4 h-4 rounded border-border bg-background text-emerald-600 focus:ring-emerald-600 cursor-pointer accent-emerald-600 ml-3"
                  />
                </div>

                {/* Progress / Game Tracker / Movie Runtime */}
                {item.type === 'game' ? (
                  <div className="p-4 rounded-2xl bg-background border border-purple-500/25 space-y-4">
                    <div className="text-xs font-bold text-purple-700 dark:text-purple-400 flex items-center gap-1.5">
                      <Gamepad2 className="w-3.5 h-3.5" />
                      <span>Videospiel Tracker (Offene Spielzeit &amp; Erfolge)</span>
                    </div>

                    <div>
                      <label htmlFor="edit-game-hours" className="text-[11px] font-medium text-text-muted block mb-1">
                        Geloggte Spielzeit (in Stunden)
                      </label>
                      <input
                        id="edit-game-hours"
                        type="number"
                        min="0"
                        value={currentProgress}
                        onChange={(e) => setCurrentProgress(Math.max(0, parseInt(e.target.value, 10) || 0))}
                        placeholder="z. B. 45"
                        className="w-full bg-surface border border-border focus:border-purple-600 rounded-xl px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                      />
                    </div>

                    <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface border border-border cursor-pointer hover:border-cyan-600/40 transition-colors">
                      <input
                        type="checkbox"
                        checked={gameIsLiveService}
                        onChange={(e) => setGameIsLiveService(e.target.checked)}
                        className="w-4 h-4 rounded border-border bg-background text-cyan-600 focus:ring-cyan-600 cursor-pointer accent-cyan-600"
                      />
                      <div className="flex items-center gap-1.5 text-xs font-bold text-text-primary">
                        <Infinity className="w-3.5 h-3.5 text-cyan-700 dark:text-cyan-400 shrink-0" />
                        <span>Live-Service / Endlos-Spiel (Multiplayer / keine Kampagne)</span>
                      </div>
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {!gameIsLiveService && (
                        <label className="flex items-center gap-2 p-2.5 rounded-xl bg-surface border border-border cursor-pointer hover:border-purple-600/40 transition-colors">
                          <input
                            type="checkbox"
                            checked={gameStoryCompleted}
                            onChange={(e) => setGameStoryCompleted(e.target.checked)}
                            className="w-4 h-4 rounded border-border bg-background text-purple-600 focus:ring-purple-600 cursor-pointer accent-purple-600"
                          />
                          <span className="text-xs font-bold text-text-primary">Story beendet</span>
                        </label>
                      )}

                      <label className="flex items-center gap-2 p-2.5 rounded-xl bg-surface border border-border cursor-pointer hover:border-amber-600/40 transition-colors">
                        <input
                          type="checkbox"
                          checked={gameCompletionist100}
                          onChange={(e) => setGameCompletionist100(e.target.checked)}
                          className="w-4 h-4 rounded border-border bg-background text-amber-600 focus:ring-amber-600 cursor-pointer accent-amber-600"
                        />
                        <span className="text-xs font-bold text-text-primary">100% Meister</span>
                      </label>

                      <label className="flex items-center gap-2 p-2.5 rounded-xl bg-surface border border-border cursor-pointer hover:border-amber-600/40 transition-colors">
                        <input
                          type="checkbox"
                          checked={gameAllAchievementsCompleted}
                          onChange={(e) => setGameAllAchievementsCompleted(e.target.checked)}
                          className="w-4 h-4 rounded border-border bg-background text-amber-600 focus:ring-amber-600 cursor-pointer accent-amber-600"
                        />
                        <span className="text-xs font-bold text-text-primary">Alle Erfolge</span>
                      </label>
                    </div>
                  </div>
                ) : item.type === 'movie' ? (
                  <div className="p-4 rounded-2xl bg-background border border-rose-500/25 space-y-3">
                    <div className="text-xs font-bold text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                      <Film className="w-3.5 h-3.5" />
                      <span>Spielfilm Laufzeit (in Minuten)</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="edit-movie-total" className="text-[11px] font-medium text-text-muted block mb-1">
                          Laufzeit gesamt (Minuten)
                        </label>
                        <input
                          id="edit-movie-total"
                          type="number"
                          min="1"
                          value={totalProgress || ''}
                          onChange={(e) => setTotalProgress(parseInt(e.target.value, 10) || 0)}
                          placeholder="z. B. 155"
                          className="w-full bg-surface border border-border focus:border-rose-600 rounded-xl px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                        />
                      </div>
                      <div>
                        <label htmlFor="edit-movie-current" className="text-[11px] font-medium text-text-muted block mb-1">
                          Gesehen (Minuten)
                        </label>
                        <input
                          id="edit-movie-current"
                          type="number"
                          min="0"
                          max={totalProgress > 0 ? totalProgress : undefined}
                          value={currentProgress}
                          onChange={(e) => setCurrentProgress(Math.max(0, parseInt(e.target.value, 10) || 0))}
                          placeholder="z. B. 155"
                          className="w-full bg-surface border border-border focus:border-rose-600 rounded-xl px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                        />
                      </div>
                    </div>
                  </div>
                ) : item.type === 'show' ? (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-2xl bg-background border border-amber-500/25 space-y-2">
                      <div className="text-xs font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                        <Film className="w-3.5 h-3.5" />
                        <span>Serien-Staffeln</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="edit-season-current" className="text-[11px] font-medium text-text-muted block mb-1">
                            Aktuelle Staffel
                          </label>
                          <input
                            id="edit-season-current"
                            type="number"
                            min="1"
                            max={typeof totalSeasons === 'number' && totalSeasons > 0 ? totalSeasons : undefined}
                            value={currentSeason}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10) || 1;
                              setCurrentSeason(Math.max(1, val));
                            }}
                            placeholder="z. B. 1"
                            className="w-full bg-surface border border-border focus:border-amber-600 rounded-xl px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                          />
                        </div>
                        <div>
                          <label htmlFor="edit-season-total" className="text-[11px] font-medium text-text-muted block mb-1">
                            Staffeln gesamt
                          </label>
                          <input
                            id="edit-season-total"
                            type="number"
                            min="1"
                            value={totalSeasons}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10) || 1;
                              setTotalSeasons(Math.max(1, val));
                            }}
                            placeholder="z. B. 5"
                            className="w-full bg-surface border border-border focus:border-amber-600 rounded-xl px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-bold text-text-muted mb-1">Episoden-Fortschritt</div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label htmlFor="edit-ep-current" className="text-[11px] text-text-muted block mb-0.5">
                            Gesehene Episoden
                          </label>
                          <input
                            id="edit-ep-current"
                            type="number"
                            min="0"
                            max={totalProgress > 0 ? totalProgress : undefined}
                            value={currentProgress}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10) || 0;
                              if (totalProgress > 0 && val > totalProgress) {
                                setCurrentProgress(totalProgress);
                              } else {
                                setCurrentProgress(Math.max(0, val));
                              }
                            }}
                            className="w-full bg-background border border-border focus:border-primary rounded-xl px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                          />
                        </div>

                        <div>
                          <label htmlFor="edit-ep-total" className="text-[11px] text-text-muted block mb-0.5">
                            Episoden gesamt
                          </label>
                          <input
                            id="edit-ep-total"
                            type="number"
                            min="0"
                            value={totalProgress}
                            onChange={(e) => setTotalProgress(parseInt(e.target.value, 10) || 0)}
                            className="w-full bg-background border border-border focus:border-primary rounded-xl px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                          />
                        </div>

                        <div>
                          <label htmlFor="edit-ep-unit" className="text-[11px] text-text-muted block mb-0.5">
                            Einheit
                          </label>
                          <select
                            id="edit-ep-unit"
                            value={unit}
                            onChange={(e) => setUnit(e.target.value as ProgressUnit)}
                            className="w-full bg-background border border-border focus:border-primary rounded-xl px-2 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer"
                          >
                            <option value="episodes">Episoden</option>
                            <option value="seasons">Staffeln</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="text-xs font-bold text-text-muted mb-1">Fortschritt</div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label htmlFor="edit-progress-current" className="text-[11px] text-text-muted block mb-0.5">
                          Aktuell
                        </label>
                        <input
                          id="edit-progress-current"
                          type="number"
                          min="0"
                          max={totalProgress > 0 ? totalProgress : undefined}
                          value={currentProgress}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10) || 0;
                            if (totalProgress > 0 && val > totalProgress) {
                              setCurrentProgress(totalProgress);
                            } else {
                              setCurrentProgress(Math.max(0, val));
                            }
                          }}
                          className="w-full bg-background border border-border focus:border-primary rounded-xl px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                        />
                      </div>

                      <div>
                        <label htmlFor="edit-progress-total" className="text-[11px] text-text-muted block mb-0.5">
                          Gesamt
                        </label>
                        <input
                          id="edit-progress-total"
                          type="number"
                          min="0"
                          value={totalProgress}
                          onChange={(e) => setTotalProgress(parseInt(e.target.value, 10) || 0)}
                          className="w-full bg-background border border-border focus:border-primary rounded-xl px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                        />
                      </div>

                      <div>
                        <label htmlFor="edit-progress-unit" className="text-[11px] text-text-muted block mb-0.5">
                          Einheit
                        </label>
                        <select
                          id="edit-progress-unit"
                          value={unit}
                          onChange={(e) => setUnit(e.target.value as ProgressUnit)}
                          className="w-full bg-background border border-border focus:border-primary rounded-xl px-2 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer"
                        >
                          <option value="episodes">Episoden</option>
                          <option value="pages">Seiten</option>
                          <option value="minutes">Minuten</option>
                          <option value="hours">Stunden</option>
                          <option value="chapters">Kapitel</option>
                          <option value="seasons">Staffeln</option>
                        </select>
                      </div>
                    </div>
                    {totalProgress > 0 && currentProgress >= totalProgress && (status === 'in_progress' || status === 'planned') && (
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                        Hinweis: Da der Fortschritt 100 % erreicht hat, wird der Status beim Speichern automatisch auf „Beendet“ gesetzt.
                      </p>
                    )}
                  </div>
                )}
              </>
            )}

            {activeTab === 'metadata' && (
              <>
                <div>
                  <label htmlFor="edit-creator" className="block text-xs font-bold text-text-muted mb-1">
                    {item.type === 'book'
                      ? 'Autor / Schriftsteller'
                      : item.type === 'movie' || item.type === 'show'
                      ? 'Regie / Schöpfer'
                      : item.type === 'game'
                      ? 'Entwicklerstudio'
                      : 'Studio / Schöpfer'}
                  </label>
                  <input
                    id="edit-creator"
                    type="text"
                    value={creator}
                    onChange={(e) => setCreator(e.target.value)}
                    placeholder={item.type === 'book' ? 'z. B. Albert Camus' : 'z. B. Regisseur oder Studio'}
                    className="w-full bg-background border border-border focus:border-primary rounded-xl px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                  />
                </div>

                {item.type === 'game' && (
                  <div>
                    <label htmlFor="edit-publisher" className="text-xs font-bold text-text-muted mb-1 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-orange-700 dark:text-orange-400" />
                      <span>Publisher</span>
                    </label>
                    <input
                      id="edit-publisher"
                      type="text"
                      value={publisher}
                      onChange={(e) => setPublisher(e.target.value)}
                      placeholder="Publisher angeben..."
                      className="w-full bg-background border border-border focus:border-primary rounded-xl px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 transition-colors"
                    />
                  </div>
                )}

                {item.type === 'anime' && (
                  <div>
                    <label htmlFor="edit-anime-format" className="block text-xs font-bold text-text-muted mb-1">
                      Anime-Format
                    </label>
                    <select
                      id="edit-anime-format"
                      value={format}
                      onChange={(e) => setFormat(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary rounded-xl px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                    >
                      <option value="">Nicht festgelegt</option>
                      <option value="TV">TV-Serie</option>
                      <option value="MOVIE">Film</option>
                      <option value="OVA">OVA</option>
                      <option value="ONA">ONA</option>
                      <option value="SPECIAL">Special</option>
                    </select>
                  </div>
                )}

                {item.type === 'book' ? (
                  <div className="p-3.5 rounded-2xl bg-background border border-orange-500/25 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-orange-700 dark:text-orange-400 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Buch-Ausgabe, Verlag &amp; Cover abgleichen</span>
                      </span>
                      <span className="text-[10px] text-text-muted font-medium">DNB / Open Library</span>
                    </div>

                    <div>
                      <label htmlFor="edit-book-publisher" className="text-[11px] text-text-muted mb-1 font-semibold flex items-center gap-1">
                        <Building2 className="w-3 h-3 text-orange-700 dark:text-orange-400" />
                        <span>Verlag / Herausgeber</span>
                      </label>
                      <input
                        id="edit-book-publisher"
                        type="text"
                        value={publisher}
                        onChange={(e) => setPublisher(e.target.value)}
                        placeholder="z. B. Carlsen Verlag, Heyne, dtv, Klett-Cotta..."
                        className="w-full bg-surface border border-border focus:border-orange-600 rounded-xl px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                      />
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={handleOpenEditionPicker}
                        className="w-full py-2 px-3 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 text-orange-800 dark:text-orange-400 border border-orange-500/30 text-xs font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Ausgaben nach Verlag durchsuchen (DNB / Open Library)</span>
                        {isEditionPickerOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    {isEditionPickerOpen && (
                      <div className="space-y-2.5 p-3 rounded-xl bg-surface border border-border">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-text-primary">Gefundene Ausgaben</span>
                          <input
                            type="text"
                            aria-label="Verlag filtern"
                            placeholder="Verlag filtern (z. B. Carlsen)..."
                            value={editionPickerFilter}
                            onChange={(e) => setEditionPickerFilter(e.target.value)}
                            className="bg-background border border-border focus:border-orange-600 rounded-lg px-2 py-1 text-xs text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 w-44"
                          />
                        </div>

                        {isLoadingEditions ? (
                          <div role="status" aria-label="Ausgaben werden geladen" className="py-6 flex flex-col items-center justify-center gap-2 text-text-muted">
                            <Loader2 className="w-4 h-4 animate-spin text-orange-700 dark:text-orange-400" />
                            <span className="text-xs">Ausgaben werden geladen...</span>
                          </div>
                        ) : editionsError ? (
                          <div className="py-4 text-center space-y-2">
                            <p className="text-xs font-medium text-rose-700 dark:text-rose-400">{editionsError}</p>
                            <button
                              type="button"
                              onClick={fetchBookEditions}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surfaceHover hover:bg-border text-text-primary text-xs font-semibold border border-border transition-colors"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Erneut laden</span>
                            </button>
                          </div>
                        ) : (
                          (() => {
                            const realCoverEditions = editionsList.filter(
                              (ed) =>
                                ed.coverUrl &&
                                !ed.coverUrl.startsWith('data:image/svg+xml') &&
                                !hiddenEditionIds.has(ed.id)
                            );
                            const filtered = realCoverEditions.filter((ed) => {
                              if (!editionPickerFilter.trim()) return true;
                              const q = editionPickerFilter.toLowerCase();
                              return (
                                ed.publisher.toLowerCase().includes(q) ||
                                ed.title.toLowerCase().includes(q) ||
                                (ed.subtitle && ed.subtitle.toLowerCase().includes(q)) ||
                                (ed.isbn && ed.isbn.includes(q))
                              );
                            });

                            if (filtered.length === 0) {
                              return (
                                <div className="py-3 text-center text-xs text-text-muted">
                                  {realCoverEditions.length === 0
                                    ? 'Keine Ausgaben mit echtem Cover gefunden.'
                                    : `Keine Ausgabe für "${editionPickerFilter}" gefunden.`}
                                </div>
                              );
                            }

                            return (
                              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                                {filtered.map((ed) => (
                                  <div
                                    key={ed.id}
                                    className="flex items-center justify-between gap-2 p-2 rounded-lg bg-background border border-border transition-all text-xs"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                      <div className="w-8 h-11 rounded overflow-hidden bg-background border border-border flex-shrink-0">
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
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span className="font-bold text-orange-800 dark:text-orange-300">{ed.publisher}</span>
                                          {ed.isGerman && (
                                            <span className="px-1 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-800 dark:text-emerald-400 border border-emerald-500/30">
                                              DE
                                            </span>
                                          )}
                                          <span className="text-[10px] text-text-muted">{ed.pages} S.</span>
                                          {ed.year && <span className="text-[10px] text-text-muted">{ed.year}</span>}
                                        </div>
                                        <p className="text-text-primary truncate text-[11px]">{ed.title}</p>
                                        {ed.formattedIsbn && (
                                          <p className="text-[10px] font-mono text-text-muted">ISBN: {ed.formattedIsbn}</p>
                                        )}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleApplyEdition(ed)}
                                      className="px-2.5 py-1 rounded bg-orange-700 hover:bg-orange-600 text-white text-[11px] font-bold flex-shrink-0 active:scale-95 transition-all"
                                    >
                                      Übernehmen
                                    </button>
                                  </div>
                                ))}
                              </div>
                            );
                          })()
                        )}
                      </div>
                    )}

                    <label htmlFor="edit-isbn" className="text-[11px] text-text-muted block leading-relaxed">
                      Oder gib die ISBN deines physischen Buches direkt ein (Barcode auf der Rückseite):
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="edit-isbn"
                        type="text"
                        value={isbnInput}
                        onChange={(e) => setIsbnInput(e.target.value)}
                        placeholder="z. B. 978-3-442-17858-2"
                        className="flex-1 bg-surface border border-border focus:border-orange-600 rounded-xl px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleFetchIsbn}
                        disabled={isFetchingIsbn || !isbnInput.trim()}
                        className="px-3 py-2 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 text-orange-800 dark:text-orange-300 border border-orange-500/40 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-40"
                      >
                        {isFetchingIsbn ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-orange-700 dark:text-orange-400" />}
                        <span>Abrufen</span>
                      </button>
                    </div>

                    {isbnFeedback && (
                      <div
                        role={isbnFeedback.type === 'error' ? 'alert' : 'status'}
                        className={`text-[11px] p-2 rounded-lg font-medium leading-relaxed ${
                          isbnFeedback.type === 'success'
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20'
                        }`}
                      >
                        {isbnFeedback.text}
                      </div>
                    )}

                    {pendingIsbnTitle && (
                      <div className="p-2.5 rounded-xl bg-surface border border-border flex items-center justify-between gap-2 text-xs">
                        <span className="text-text-primary truncate">
                          Titel auf <strong>&ldquo;{pendingIsbnTitle}&rdquo;</strong> aktualisieren?
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setTitle(pendingIsbnTitle);
                              setPendingIsbnTitle(null);
                            }}
                            className="px-2.5 py-1 rounded-full bg-primary text-primary-foreground font-bold text-[11px]"
                          >
                            Übernehmen
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingIsbnTitle(null)}
                            className="px-2.5 py-1 rounded-full bg-surfaceHover text-text-muted font-semibold text-[11px]"
                          >
                            Behalten
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-3 pt-1">
                      <div className="w-10 h-14 rounded bg-surface border border-border overflow-hidden flex-shrink-0">
                        <img
                          src={(coverUrl || item.coverUrl) && !(coverUrl || item.coverUrl).includes('images.unsplash.com') ? (coverUrl || item.coverUrl) : getMediaCoverFallback({ title, creator, publisher, type: item.type })}
                          alt={title}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = getMediaCoverFallback({ title, creator, publisher, type: item.type });
                          }}
                          onLoad={(e) => {
                            const img = e.currentTarget;
                            if (img.naturalWidth <= 1 || img.naturalHeight <= 1) {
                              img.src = getMediaCoverFallback({ title, creator, publisher, type: item.type });
                            }
                          }}
                        />
                      </div>
                      <div className="flex-1">
                        <label htmlFor="edit-book-cover-url" className="text-[11px] font-medium text-text-muted block mb-0.5">
                          Cover-Bild URL:
                        </label>
                        <input
                          id="edit-book-cover-url"
                          type="text"
                          value={coverUrl && !coverUrl.includes('images.unsplash.com') ? coverUrl : ''}
                          onChange={(e) => setCoverUrl(e.target.value)}
                          placeholder="https://..."
                          className="w-full bg-surface border border-border focus:border-primary rounded-lg px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-background border border-border flex items-center gap-3">
                    <div className="w-10 h-14 rounded bg-surface border border-border overflow-hidden flex-shrink-0">
                      <img
                        src={(coverUrl || item.coverUrl) && !(coverUrl || item.coverUrl).includes('images.unsplash.com') ? (coverUrl || item.coverUrl) : getMediaCoverFallback({ title, creator, publisher, type: item?.type })}
                        alt={title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = getMediaCoverFallback({ title, creator, publisher, type: item?.type });
                        }}
                        onLoad={(e) => {
                          const img = e.currentTarget;
                          if (img.naturalWidth <= 1 || img.naturalHeight <= 1) {
                            img.src = getMediaCoverFallback({ title, creator, publisher, type: item?.type });
                          }
                        }}
                      />
                    </div>
                    <div className="flex-1">
                      <label htmlFor="edit-cover-url" className="text-[11px] font-bold text-text-muted mb-0.5 flex items-center gap-1">
                        <ImageIcon className="w-3 h-3 text-text-muted" />
                        <span>Cover-Bild URL</span>
                      </label>
                      <input
                        id="edit-cover-url"
                        type="text"
                        value={coverUrl}
                        onChange={(e) => setCoverUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full bg-surface border border-border focus:border-primary rounded-lg px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="edit-summary" className="block text-xs font-bold text-text-muted mb-1">
                    Handlung / Zusammenfassung
                  </label>
                  <textarea
                    id="edit-summary"
                    rows={4}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Offizielle Inhaltsangabe..."
                    className="w-full bg-background border border-border focus:border-primary rounded-xl p-3 text-xs text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 resize-none"
                  />
                </div>
              </>
            )}

            {activeTab === 'notes' && (
              <>
                <div>
                  <label htmlFor="edit-notes" className="block text-xs font-bold text-text-muted mb-1">
                    Persönliche Notizen
                  </label>
                  <textarea
                    id="edit-notes"
                    rows={4}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Eigene Gedanken, Zitate oder Notizen..."
                    className="w-full bg-background border border-border focus:border-primary rounded-xl p-3 text-xs text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 resize-none"
                  />
                </div>

                <div className="p-3.5 rounded-2xl bg-background border border-border space-y-3">
                  <div className="text-xs font-bold text-text-primary flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
                    <span>Tagebuch &amp; Verlauf</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label htmlFor="edit-started-at" className="text-[11px] text-text-muted block mb-0.5">
                        Gestartet am
                      </label>
                      <input
                        id="edit-started-at"
                        type="date"
                        value={startedAt}
                        onChange={(e) => setStartedAt(e.target.value)}
                        className="w-full bg-surface border border-border focus:border-primary rounded-xl px-2.5 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-finished-at" className="text-[11px] text-text-muted block mb-0.5">
                        Beendet am
                      </label>
                      <input
                        id="edit-finished-at"
                        type="date"
                        min={startedAt || undefined}
                        value={finishedAt}
                        onChange={(e) => setFinishedAt(e.target.value)}
                        className="w-full bg-surface border border-border focus:border-primary rounded-xl px-2.5 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-rewatch-count" className="text-[11px] text-text-muted block mb-0.5">
                        Wiederholungen
                      </label>
                      <input
                        id="edit-rewatch-count"
                        type="number"
                        min="0"
                        value={rewatchCount}
                        onChange={(e) => setRewatchCount(e.target.value ? Math.max(0, parseInt(e.target.value, 10)) : '')}
                        placeholder="0"
                        className="w-full bg-surface border border-border focus:border-primary rounded-xl px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                      />
                    </div>
                  </div>
                  {startedAt && finishedAt && finishedAt < startedAt && (
                    <p role="alert" className="text-[11px] font-medium text-rose-700 dark:text-rose-400">
                      Das Abschlussdatum liegt vor dem Startdatum. Bitte korrigiere das Datum.
                    </p>
                  )}

                  <div className="pt-2 border-t border-border/60 space-y-2">
                    <span className="text-[11px] font-bold text-text-primary flex items-center gap-1.5">
                      <ListChecks className="w-3.5 h-3.5 text-text-primary" />
                      <span>Eigene Listen / Sammlungen</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.from(new Set([...availableCustomLists, ...customLists])).map((listName) => {
                        const active = customLists.includes(listName);
                        return (
                          <button
                            key={listName}
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                              setCustomLists((prev) =>
                                prev.includes(listName) ? prev.filter((l) => l !== listName) : [...prev, listName]
                              )
                            }
                            className={cn(
                              'px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors',
                              active
                                ? 'bg-accent/40 text-text-primary border-primary'
                                : 'bg-surface text-text-muted border-border hover:text-text-primary'
                            )}
                          >
                            {active ? '✓ ' : '+ '}
                            {listName}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="edit-new-list-name"
                        type="text"
                        aria-label="Neue Liste anlegen"
                        value={newListName}
                        onChange={(e) => setNewListName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && newListName.trim()) {
                            e.preventDefault();
                            const trimmed = newListName.trim();
                            onCreateCustomList?.(trimmed);
                            setCustomLists((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
                            setNewListName('');
                          }
                        }}
                        placeholder="Neue Liste anlegen (z. B. 2026 Favoriten)..."
                        className="flex-1 bg-surface border border-border focus:border-primary rounded-xl px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const trimmed = newListName.trim();
                          if (!trimmed) return;
                          onCreateCustomList?.(trimmed);
                          setCustomLists((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
                          setNewListName('');
                        }}
                        aria-label="Liste hinzufügen"
                        className="p-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground"
                        title="Liste hinzufügen"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {confirmDiscard && (
            <div
              role="alert"
              className="mx-3.5 sm:mx-5 mb-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3 text-xs animate-fadeIn shrink-0"
            >
              <span className="font-semibold text-amber-900 dark:text-amber-200">
                Ungespeicherte Änderungen verwerfen?
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmDiscard(false)}
                  className="px-2.5 py-1 rounded-full bg-surface hover:bg-surfaceHover border border-border text-[11px] font-semibold text-text-primary"
                >
                  Weiter bearbeiten
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDiscard(false);
                    onClose();
                  }}
                  className="px-2.5 py-1 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold"
                >
                  Verwerfen
                </button>
              </div>
            </div>
          )}

          {/* Persistent Footer Actions */}
          <div className="px-3.5 sm:px-5 py-3 border-t border-border bg-background/70 flex items-center justify-between gap-2 flex-wrap shrink-0">
            {confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onDelete(item.id);
                    setConfirmDelete(false);
                    onClose();
                  }}
                  className="px-3 py-2 rounded-full text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white transition-colors"
                >
                  Wirklich in Papierkorb?
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2.5 py-2 rounded-full text-xs font-semibold text-text-muted hover:text-text-primary hover:bg-surfaceHover transition-colors"
                >
                  Abbrechen
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold text-rose-700 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>In den Papierkorb</span>
              </button>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={attemptClose}
                className="px-4 py-2 rounded-full text-xs font-semibold text-text-muted hover:bg-surfaceHover hover:text-text-primary transition-colors"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-bold bg-primary hover:bg-primary-hover text-primary-foreground shadow-sm active:scale-95 transition-all"
              >
                <Save className="w-4 h-4" />
                <span>Speichern</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
