'use client';

import React, { useState } from 'react';
import {
  Calendar,
  ListChecks,
  Plus,
  Save,
} from 'lucide-react';
import { MediaItem } from '@/types/media';
import { cn } from '@/lib/utils';

interface MediaNotesTabProps {
  item: MediaItem;
  personalNotes: string;
  onNotesChange: (notes: string) => void;
  onSaveNotes: () => void;
  notesSavedFeedback: boolean;
  isNotesDirty?: boolean;
  onUpdateDiary: (updates: Partial<MediaItem>) => void;
  availableCustomLists: string[];
  onToggleCustomList: (listName: string) => void;
  onCreateCustomList: (listName: string) => void;
}

export const MediaNotesTab: React.FC<MediaNotesTabProps> = ({
  item,
  personalNotes,
  onNotesChange,
  onSaveNotes,
  notesSavedFeedback,
  isNotesDirty = false,
  onUpdateDiary,
  availableCustomLists,
  onToggleCustomList,
  onCreateCustomList,
}) => {
  const [newListName, setNewListName] = useState('');
  const allLists = Array.from(new Set([...availableCustomLists, ...(item.customLists || [])]));

  return (
    <div className="max-w-2xl space-y-6">
      {/* Diary Dates & Custom Lists */}
      <div className="p-6 rounded-2xl bg-surface border border-border space-y-4">
        <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
          <Calendar className="w-4 h-4 text-sky-700 dark:text-sky-400" />
          <span>Tagebuch &amp; Listen</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="notes-started-at" className="text-xs text-text-muted block mb-1">Gestartet am</label>
            <input
              id="notes-started-at"
              type="date"
              value={item.startedAt ? item.startedAt.slice(0, 10) : ''}
              onChange={(e) => onUpdateDiary({ startedAt: e.target.value || undefined })}
              className="w-full bg-background border border-border focus:border-primary rounded-xl px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            />
          </div>
          <div>
            <label htmlFor="notes-finished-at" className="text-xs text-text-muted block mb-1">Beendet am</label>
            <input
              id="notes-finished-at"
              type="date"
              min={item.startedAt ? item.startedAt.slice(0, 10) : undefined}
              value={item.finishedAt ? item.finishedAt.slice(0, 10) : ''}
              onChange={(e) => onUpdateDiary({ finishedAt: e.target.value || undefined })}
              className="w-full bg-background border border-border focus:border-primary rounded-xl px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            />
          </div>
          <div>
            <label htmlFor="notes-rewatch-count" className="text-xs text-text-muted block mb-1">Wiederholungen</label>
            <input
              id="notes-rewatch-count"
              type="number"
              min="0"
              value={item.rewatchCount || 0}
              onChange={(e) =>
                onUpdateDiary({ rewatchCount: Math.max(0, parseInt(e.target.value, 10) || 0) || undefined })
              }
              className="w-full bg-background border border-border focus:border-primary rounded-xl px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            />
          </div>
        </div>
        {item.startedAt && item.finishedAt && item.finishedAt.slice(0, 10) < item.startedAt.slice(0, 10) && (
          <p role="alert" className="text-[11px] font-medium text-rose-700 dark:text-rose-400">
            Das Abschlussdatum liegt vor dem Startdatum.
          </p>
        )}

        <div className="pt-3 border-t border-border space-y-2">
          <span className="text-xs font-bold text-text-primary flex items-center gap-1.5">
            <ListChecks className="w-3.5 h-3.5 text-text-primary" />
            <span>Eigene Listen</span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            {allLists.map((listName) => {
              const active = Boolean(item.customLists?.includes(listName));
              return (
                <button
                  key={listName}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleCustomList(listName)}
                  className={cn(
                    'px-3 py-1 rounded-full text-xs font-semibold border transition-colors',
                    active
                      ? 'bg-accent/40 text-text-primary border-primary'
                      : 'bg-background text-text-muted border-border hover:text-text-primary'
                  )}
                >
                  {active ? '✓ ' : '+ '}
                  {listName}
                </button>
              );
            })}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = newListName.trim();
              if (!trimmed) return;
              onCreateCustomList(trimmed);
              if (!item.customLists?.includes(trimmed)) onToggleCustomList(trimmed);
              setNewListName('');
            }}
            className="flex items-center gap-2 pt-1"
          >
            <input
              type="text"
              aria-label="Neue Liste anlegen"
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="Neue Liste anlegen..."
              className="flex-1 bg-background border border-border focus:border-primary rounded-xl px-3 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Hinzufügen</span>
            </button>
          </form>
        </div>
      </div>

      {/* Personal Notes */}
      <div className="p-6 rounded-2xl bg-surface border border-border space-y-3">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="notes-textarea" className="text-base font-bold text-text-primary">
            Persönliche Notizen &amp; Fazit
          </label>
          {notesSavedFeedback ? (
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 animate-fadeIn">Gespeichert ✓</span>
          ) : isNotesDirty ? (
            <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">Ungespeichert…</span>
          ) : null}
        </div>
        <textarea
          id="notes-textarea"
          rows={5}
          value={personalNotes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="Eigene Gedanken, Zitate, Tipps oder Fazit..."
          className="w-full bg-background border border-border focus:border-primary rounded-xl p-3.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 resize-y"
        />
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onSaveNotes}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs shadow-sm transition-all active:scale-95"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Notizen speichern</span>
          </button>
        </div>
      </div>
    </div>
  );
};
