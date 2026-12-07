'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Trash2,
  RotateCcw,
  Search,
  Film,
  Tv,
  Gamepad2,
  BookOpen,
  Sparkles,
  Clock,
  Inbox,
  Radar,
} from 'lucide-react';
import { MediaItem, MediaType, SequelNotification } from '@/types/media';
import {
  TrashItem,
  getStoredTrash,
  restoreTrashItem,
  restoreTrashSequel,
  permanentlyDeleteTrashItem,
  clearTrash,
  restoreAllTrash,
} from '@/lib/storage';
import { getMediaTypeBadge, getMediaStatusBadge, cn } from '@/lib/utils';
import { getMediaCoverFallback } from '@/lib/book-cover';
import { useFocusTrap } from '@/lib/use-focus-trap';

interface TrashModalProps {
  isOpen: boolean;
  onClose: () => void;
  onItemRestored: (restoredItem: MediaItem) => void;
  onSequelRestored?: (restoredSequel: SequelNotification) => void;
  onAllRestored?: (restoredMedia: MediaItem[], restoredSequels: SequelNotification[]) => void;
  onTrashChanged?: () => void;
  addToast?: (type: 'success' | 'info' | 'warning' | 'error', title: string, description?: string) => void;
}

export const TrashModal: React.FC<TrashModalProps> = ({
  isOpen,
  onClose,
  onItemRestored,
  onSequelRestored,
  onAllRestored,
  onTrashChanged,
  addToast,
}) => {
  const [trashList, setTrashList] = useState<TrashItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<MediaType | 'all' | 'media' | 'sequel'>('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen);

  useEffect(() => {
    if (isOpen) {
      setTrashList(getStoredTrash());
      setConfirmClear(false);
      setConfirmDeleteId(null);
      setSearchQuery('');
      setTypeFilter('all');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  const filteredTrash = useMemo(() => {
    return trashList.filter((entry) => {
      const isSequel = entry.itemType === 'sequel' || Boolean(entry.sequel);
      const mediaType: MediaType = isSequel ? (entry.sequel?.sequelType || 'game') : (entry.item?.type || 'game');
      const title = isSequel ? (entry.sequel?.sequelTitle || '') : (entry.item?.title || '');
      const parentTitle = isSequel ? (entry.sequel?.parentMediaTitle || '') : '';
      const genres = !isSequel ? entry.item?.genres : undefined;

      if (typeFilter === 'media' && isSequel) return false;
      if (typeFilter === 'sequel' && !isSequel) return false;
      if (
        typeFilter !== 'all' &&
        typeFilter !== 'media' &&
        typeFilter !== 'sequel' &&
        mediaType !== typeFilter
      ) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const titleMatch = title.toLowerCase().includes(q);
        const parentMatch = parentTitle.toLowerCase().includes(q);
        const genreMatch = genres?.some((g) => g.toLowerCase().includes(q));
        if (!titleMatch && !parentMatch && !genreMatch) return false;
      }

      return true;
    });
  }, [trashList, typeFilter, searchQuery]);

  if (!isOpen) return null;

  const handleRestoreSingle = (id: string) => {
    const restored = restoreTrashItem(id);
    if (restored) {
      setTrashList((prev) => prev.filter((t) => t.id !== id));
      onItemRestored(restored);
      if (addToast) {
        addToast('success', 'Wiederhergestellt', `"${restored.title}" wurde wieder zur Sammlung hinzugefügt.`);
      }
    }
  };

  const handleRestoreSequel = (id: string, sequel: SequelNotification) => {
    const restored = restoreTrashSequel(id);
    if (restored) {
      setTrashList((prev) => prev.filter((t) => t.id !== id));
      onSequelRestored?.(restored);
      if (addToast) {
        addToast(
          'success',
          'Fortsetzung wiederhergestellt',
          `"${restored.sequelTitle}" ist wieder im Sequel Radar verfügbar.`
        );
      }
    }
  };

  const handlePermanentDeleteSingle = (id: string, title: string) => {
    permanentlyDeleteTrashItem(id);
    setTrashList((prev) => prev.filter((t) => t.id !== id));
    onTrashChanged?.();
    if (addToast) {
      addToast('info', 'Endgültig gelöscht', `"${title}" wurde dauerhaft entfernt.`);
    }
  };

  const handleRestoreAllItems = () => {
    const { media, sequels } = restoreAllTrash();
    setTrashList([]);
    if (onAllRestored) {
      onAllRestored(media, sequels);
    } else {
      for (const item of media) onItemRestored(item);
      for (const s of sequels) onSequelRestored?.(s);
    }
    const totalCount = media.length + sequels.length;
    if (addToast) {
      addToast(
        'success',
        'Alle wiederhergestellt',
        `${totalCount} Einträge (${media.length} Medien, ${sequels.length} Fortsetzungen) wurden zurückgeholt.`
      );
    }
  };

  const handleEmptyTrash = () => {
    clearTrash();
    setTrashList([]);
    setConfirmClear(false);
    onTrashChanged?.();
    if (addToast) {
      addToast('info', 'Papierkorb geleert', 'Alle gelöschten Einträge wurden dauerhaft gelöscht.');
    }
  };

  const formatDeletionDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString('de-DE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return 'Kürzlich';
    }
  };

  const getTypeIcon = (type: MediaType) => {
    switch (type) {
      case 'movie':
        return <Film className="w-3.5 h-3.5" />;
      case 'show':
        return <Tv className="w-3.5 h-3.5" />;
      case 'anime':
        return <Sparkles className="w-3.5 h-3.5" />;
      case 'book':
        return <BookOpen className="w-3.5 h-3.5" />;
      case 'game':
        return <Gamepad2 className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="trash-modal-title"
        className="dialog-morph-surface relative w-full max-w-2xl max-h-[90vh] bg-surface border border-border rounded-3xl shadow-2xl flex flex-col overflow-hidden focus:outline-none"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0 bg-surface/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-surfaceHover border border-border flex items-center justify-center shadow-inner">
              <Trash2 className="w-5 h-5 text-text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="trash-modal-title" className="font-display text-lg font-extrabold uppercase tracking-tight text-text-primary">Papierkorb</h2>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-surfaceHover text-text-primary border border-border tabular-nums">
                  {trashList.length}
                </span>
              </div>
              <p className="text-xs text-text-muted">
                Gelöschte Medieneinträge und ignorierte Fortsetzungen wiederherstellen oder dauerhaft entfernen
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Papierkorb schließen"
            className="p-2 rounded-xl text-text-muted hover:text-text-primary hover:bg-surfaceHover transition-colors"
            title="Schließen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar: Search & Type Filter */}
        {trashList.length > 0 && (
          <div className="p-4 border-b border-border bg-background space-y-3 shrink-0">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                aria-label="Im Papierkorb suchen"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Im Papierkorb nach Titel, Genre oder Fortsetzung suchen..."
                className="w-full bg-surface border border-border focus:border-primary rounded-full pl-9 pr-9 py-2 text-xs text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 transition-all shadow-inner"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Suche leeren"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter Chips & Bulk Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div role="group" aria-label="Filter: Quelle und Medientyp" className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
                {(
                  [
                    { id: 'all', label: 'Alle' },
                    { id: 'media', label: 'Sammlung' },
                    { id: 'sequel', label: 'Fortsetzungen' },
                    { id: 'game', label: 'Spiele' },
                    { id: 'movie', label: 'Filme' },
                    { id: 'show', label: 'Serien' },
                    { id: 'anime', label: 'Anime' },
                    { id: 'book', label: 'Bücher' },
                  ] as const
                ).map((tf, idx) => (
                  <React.Fragment key={tf.id}>
                  {idx === 3 && <span aria-hidden="true" className="w-px h-4 bg-border shrink-0 mx-0.5" />}
                  <button
                    type="button"
                    aria-pressed={typeFilter === tf.id}
                    onClick={() => setTypeFilter(tf.id)}
                    className={cn(
                      'px-2.5 py-1.5 sm:py-1 min-h-[36px] sm:min-h-0 rounded-full text-[11px] font-semibold border transition-all shrink-0',
                      typeFilter === tf.id
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-surfaceHover text-text-muted border-border hover:text-text-primary hover:bg-border/60'
                    )}
                  >
                    {tf.label}
                  </button>
                  </React.Fragment>
                ))}
              </div>

              {/* Bulk Actions */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRestoreAllItems}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 transition-all active:scale-95"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Alle wiederherstellen</span>
                </button>

                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/25 transition-all"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Leeren</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 animate-fadeIn">
                    <button
                      type="button"
                      onClick={handleEmptyTrash}
                      className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white transition-all shadow-md"
                    >
                      Wirklich leeren
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-2 py-1 rounded-full text-xs text-text-muted hover:text-text-primary transition-colors"
                    >
                      Abbrechen
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[220px]">
          {trashList.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-text-muted space-y-3">
              <div className="w-14 h-14 rounded-full bg-surfaceHover border border-border/60 flex items-center justify-center text-text-muted">
                <Inbox className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-text-primary">Der Papierkorb ist leer</h3>
                <p className="text-xs text-text-muted max-w-sm">
                  Gelöschte Filme, Serien, Spiele, Anime, Bücher oder ignorierte Fortsetzungen werden hier aufbewahrt und können jederzeit wiederhergestellt werden.
                </p>
              </div>
            </div>
          ) : filteredTrash.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center text-text-muted space-y-2">
              <Search className="w-6 h-6 text-text-muted" />
              <p className="text-xs text-text-muted">Keine gelöschten Einträge für diese Filterung gefunden.</p>
            </div>
          ) : (
            filteredTrash.map((entry) => {
              const isSequel = entry.itemType === 'sequel' || Boolean(entry.sequel);
              const item = entry.item;
              const sequel = entry.sequel;

              const title = isSequel ? (sequel?.sequelTitle || 'Unbekannte Fortsetzung') : (item?.title || 'Unbekannt');
              const mediaType: MediaType = isSequel ? (sequel?.sequelType || 'game') : (item?.type || 'game');
              const typeBadge = getMediaTypeBadge(mediaType);
              const statusBadge = !isSequel && item ? getMediaStatusBadge(item.status) : null;
              const fallbackCover = getMediaCoverFallback(
                item || ({ title, type: mediaType } as MediaItem)
              );
              const coverUrl = (isSequel ? (sequel?.sequelCoverUrl || sequel?.parentCoverUrl) : item?.coverUrl) || fallbackCover;

              return (
                <div
                  key={entry.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl bg-background border border-border hover:border-primary/40 transition-all shadow-sm"
                >
                  {/* Left: Cover & Info */}
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    {/* Thumbnail */}
                    <div className="relative w-12 h-16 rounded-xl overflow-hidden bg-background border border-border/60 shrink-0">
                      <img
                        src={coverUrl}
                        alt={title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = fallbackCover;
                        }}
                      />
                    </div>

                    {/* Meta info */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1',
                            typeBadge.colorClass,
                            typeBadge.bgClass,
                            typeBadge.borderClass
                          )}
                        >
                          {getTypeIcon(mediaType)}
                          {typeBadge.label}
                        </span>

                        {isSequel ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-800 dark:text-rose-300 border border-rose-500/30 flex items-center gap-1 shadow-sm">
                            <Radar className="w-2.5 h-2.5 text-rose-700 dark:text-rose-400" />
                            <span>Sequel Radar</span>
                          </span>
                        ) : statusBadge ? (
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-full text-[10px] font-bold border border-border/60',
                              statusBadge.colorClass,
                              statusBadge.bgClass
                            )}
                          >
                            {statusBadge.label}
                          </span>
                        ) : null}

                        {!isSequel && item?.progress && typeof item.progress.total === 'number' && item.progress.total > 0 && (
                          <span className="text-[10px] text-text-muted flex items-center gap-1 font-mono">
                            <Clock className="w-3 h-3 text-text-muted" />
                            {item.progress.current} / {item.progress.total}{' '}
                            {item.progress.unit === 'episodes'
                              ? 'Ep.'
                              : item.progress.unit === 'hours'
                              ? 'Std.'
                              : item.progress.unit === 'pages'
                              ? 'Seiten'
                              : item.progress.unit === 'minutes'
                              ? 'Min.'
                              : item.progress.unit}
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-bold text-text-primary truncate" title={title}>
                        {title}
                      </h3>

                      <p className="text-[11px] text-text-muted flex items-center gap-1">
                        {isSequel && sequel?.parentMediaTitle && (
                          <span className="text-text-muted">
                            Fortsetzung zu: <strong className="text-text-primary">{sequel.parentMediaTitle}</strong> •
                          </span>
                        )}
                        <span>Gelöscht am {formatDeletionDate(entry.deletedAt)}</span>
                      </p>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center gap-2 justify-end shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border">
                    <button
                      type="button"
                      onClick={() => {
                        if (isSequel && sequel) {
                          handleRestoreSequel(entry.id, sequel);
                        } else {
                          handleRestoreSingle(entry.id);
                        }
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition-all active:scale-95 shadow-sm"
                      title={isSequel ? 'Wieder im Sequel Radar anzeigen' : 'Wieder zur Mediensammlung hinzufügen'}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Wiederherstellen</span>
                    </button>

                    {confirmDeleteId === entry.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            handlePermanentDeleteSingle(entry.id, title);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors"
                          aria-label={`${title} wirklich endgültig löschen`}
                        >
                          Löschen?
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 rounded-xl bg-surface hover:bg-surfaceHover text-text-muted hover:text-text-primary border border-border text-xs font-semibold transition-colors"
                        >
                          Abbrechen
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(entry.id)}
                        className="p-2 rounded-xl text-text-muted hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        title="Endgültig löschen"
                        aria-label={`${title} endgültig löschen`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info note */}
        <div className="px-5 py-3 border-t border-border bg-background flex items-center justify-between text-xs text-text-muted shrink-0">
          <span>Einträge bleiben im Papierkorb erhalten, bis du sie leerst oder endgültig löschst.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-full bg-surfaceHover hover:bg-border text-text-primary font-semibold text-xs transition-colors"
          >
            Fertig
          </button>
        </div>
      </div>
    </div>
  );
};
