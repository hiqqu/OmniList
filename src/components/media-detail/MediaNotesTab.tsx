'use client';

import React, { useState } from 'react';
import {
  Clock,
  Check,
  Trophy,
  Star,
  Calendar,
  ListChecks,
  Plus,
  Save,
} from 'lucide-react';
import { MediaItem, MediaType } from '@/types/media';
import { getProgressUnitLabel, cn } from '@/lib/utils';
import { isLiveServiceGame } from '@/lib/live-service';

interface MediaNotesTabProps {
  item: MediaItem;
  personalNotes: string;
  onNotesChange: (notes: string) => void;
  onSaveNotes: () => void;
  notesSavedFeedback: boolean;
  hoverRating: number | null;
  onHoverRating: (val: number | null) => void;
  onSetRating: (val: number) => void;
  onIncrement: (amount: number) => void;
  onDecrement: (amount: number) => void;
  onToggleGameStory: () => void;
  onToggleGame100: () => void;
  onToggleGameAchievements: () => void;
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
  hoverRating,
  onHoverRating,
  onSetRating,
  onIncrement,
  onDecrement,
  onToggleGameStory,
  onToggleGame100,
  onToggleGameAchievements,
  onUpdateDiary,
  availableCustomLists,
  onToggleCustomList,
  onCreateCustomList,
}) => {
  const [newListName, setNewListName] = useState('');

  const isGame = item.type === 'game';
  const isMovie = item.type === 'movie';
  const isLiveService = isGame && isLiveServiceGame(item);
  const isPsn = item.connectedService === 'psn' || item.external_id?.startsWith('psn:');
  const gamePlaytime = item.gameTracker?.playtimeHours ?? item.progress.current;
  const isGameStoryDone = Boolean(item.gameTracker?.storyCompleted);
  const isGame100Done = Boolean(item.gameTracker?.completionist100);
  const achievements = item.gameTracker?.achievements;
  const isGameAchievementsDone = Boolean(
    item.gameTracker?.allAchievementsCompleted ||
      (achievements && achievements.total > 0 && achievements.current >= achievements.total)
  );

  const currentProgress = item.progress.current;
  const totalProgress = item.progress.total || 0;
  const percentage = totalProgress > 0 ? Math.min(100, Math.round((currentProgress / totalProgress) * 100)) : 0;
  const isCompleted =
    !isLiveService &&
    (item.status === 'completed' ||
      (isGame ? isGame100Done || isGameStoryDone : totalProgress > 0 && currentProgress >= totalProgress));

  const typeAccentBg: Record<MediaType, string> = {
    movie: 'bg-rose-500 hover:bg-rose-400 text-white',
    show: 'bg-amber-500 hover:bg-amber-400 text-zinc-950',
    anime: 'bg-sky-500 hover:bg-sky-400 text-zinc-950',
    book: 'bg-orange-500 hover:bg-orange-400 text-white',
    game: 'bg-purple-500 hover:bg-purple-400 text-white',
  };

  const typeProgressBar: Record<MediaType, string> = {
    movie: 'bg-rose-500',
    show: 'bg-amber-500',
    anime: 'bg-sky-500',
    book: 'bg-orange-500',
    game: 'bg-purple-500',
  };

  const allLists = Array.from(new Set([...availableCustomLists, ...(item.customLists || [])]));

  return (
    <div className="max-w-2xl space-y-6">
      {isGame ? (
        <div className="space-y-4">
          <div className="p-6 rounded-2xl bg-[#181B22] border border-[#282D37] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#F1F3F7] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-purple-400" />
                  <span>Offene Spielzeit</span>
                </h3>
                <p className="text-xs text-zinc-400">Erfasse deine tatsächliche Spielzeit flexibel.</p>
              </div>
              <div className="text-right tabular-nums">
                <span className="text-2xl font-black text-purple-400">{gamePlaytime}</span>
                <span className="text-xs font-bold text-zinc-400 ml-1">Std.</span>
              </div>
            </div>

            <div className="inline-flex items-center bg-[#0F1117] border border-[#282D37] rounded-full p-1 shadow-md">
              <button
                type="button"
                onClick={() => onDecrement(10)}
                disabled={gamePlaytime <= 0}
                className="px-3 py-1.5 rounded-full text-xs font-bold text-zinc-400 hover:text-white hover:bg-zinc-800 disabled:opacity-30"
              >
                -10 Std.
              </button>
              <button
                type="button"
                onClick={() => onDecrement(1)}
                disabled={gamePlaytime <= 0}
                className="px-3 py-1.5 rounded-full text-xs font-bold text-zinc-400 hover:text-white hover:bg-zinc-800 disabled:opacity-30"
              >
                -1 Std.
              </button>
              <div className="w-px h-4 bg-[#282D37] mx-1" />
              <button
                type="button"
                onClick={() => onIncrement(1)}
                className="px-3 py-1.5 rounded-full text-xs font-bold text-zinc-200 hover:text-white hover:bg-zinc-800"
              >
                +1 Std.
              </button>
              <button
                type="button"
                onClick={() => onIncrement(10)}
                className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-purple-500 hover:bg-purple-400 text-white"
              >
                +10 Std.
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div
              className={cn(
                'p-5 rounded-2xl border transition-all space-y-3',
                isGameStoryDone ? 'bg-purple-950/20 border-purple-500/40' : 'bg-[#181B22] border-[#282D37]'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Hauptstory</span>
                <span className="text-xs font-bold text-purple-300">{isGameStoryDone ? 'Beendet ✓' : 'Offen'}</span>
              </div>
              <button
                type="button"
                onClick={onToggleGameStory}
                className={cn(
                  'w-full py-2.5 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2',
                  isGameStoryDone
                    ? 'bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40'
                    : 'bg-purple-600 hover:bg-purple-500 text-white'
                )}
              >
                <Check className="w-4 h-4" />
                <span>{isGameStoryDone ? 'Als offen markieren' : 'Story als beendet markieren'}</span>
              </button>
            </div>

            <div
              className={cn(
                'p-5 rounded-2xl border transition-all space-y-3',
                isGame100Done ? 'bg-amber-950/20 border-amber-500/40' : 'bg-[#181B22] border-[#282D37]'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">100% Meisterung</span>
                <span className="text-xs font-bold text-amber-300">{isGame100Done ? 'Meister ✓' : 'Offen'}</span>
              </div>
              <button
                type="button"
                onClick={onToggleGame100}
                className={cn(
                  'w-full py-2.5 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2',
                  isGame100Done
                    ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40'
                    : 'bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold'
                )}
              >
                <Trophy className="w-4 h-4" />
                <span>{isGame100Done ? '100% aufheben' : 'Als 100% markieren'}</span>
              </button>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#181B22] border border-[#282D37] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-bold text-[#F1F3F7] flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>{isPsn ? 'PlayStation Trophäen' : 'Erfolge & Trophäen'}</span>
              </h4>
              {achievements && achievements.total > 0 && (
                <p className="text-xs text-zinc-400 mt-1 tabular-nums">
                  {achievements.current} von {achievements.total} ({Math.round((achievements.current / achievements.total) * 100)}%)
                </p>
              )}
            </div>
            <label className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#0F1117] border border-[#282D37] cursor-pointer text-xs font-bold text-zinc-200">
              <input
                type="checkbox"
                checked={isGameAchievementsDone}
                onChange={onToggleGameAchievements}
                className="w-4 h-4 rounded accent-amber-500 cursor-pointer"
              />
              <span>{isPsn ? 'Alle Trophäen (Platin)' : 'Alle Erfolge abgeschlossen'}</span>
            </label>
          </div>
        </div>
      ) : isMovie ? (
        <div className="p-6 rounded-2xl bg-[#181B22] border border-[#282D37] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#F1F3F7]">Laufzeit &amp; Filmfortschritt</h3>
              <p className="text-xs text-zinc-400">{isCompleted ? 'Vollständig gesehen' : 'Fortschritt in Minuten'}</p>
            </div>
            <span className="text-sm font-bold text-[#F1F3F7] tabular-nums">
              {isCompleted ? `${totalProgress || currentProgress} Min.` : `${currentProgress} / ${totalProgress || currentProgress} Min.`}
            </span>
          </div>
          <div className="w-full h-2.5 bg-[#0F1117] rounded-full overflow-hidden">
            <div
              className={cn('h-full rounded-full transition-all', isCompleted ? 'bg-emerald-400' : 'bg-rose-500')}
              style={{ width: `${isCompleted ? 100 : percentage}%` }}
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onIncrement(15)}
              disabled={isCompleted}
              className={cn(
                'flex items-center gap-1.5 px-4 py-2 rounded-full font-bold text-xs transition-all',
                isCompleted ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500 hover:bg-rose-400 text-white'
              )}
            >
              {isCompleted ? 'Film vollständig gesehen' : '+15 Minuten weiterschauen'}
            </button>
            {currentProgress > 0 && !isCompleted && (
              <button
                type="button"
                onClick={() => onDecrement(15)}
                className="px-4 py-2 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold border border-zinc-700"
              >
                -15 Min.
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-[#181B22] border border-[#282D37] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#F1F3F7]">Persönlicher Fortschritt</h3>
              <p className="text-xs text-zinc-400">Passe deinen aktuellen Stand an</p>
            </div>
            <span className="text-sm font-bold text-[#F1F3F7] tabular-nums">
              {currentProgress} {totalProgress > 0 ? `/ ${totalProgress}` : ''}{' '}
              {getProgressUnitLabel(item.type, item.progress.unit)}
            </span>
          </div>
          <div className="w-full h-2.5 bg-[#0F1117] rounded-full overflow-hidden">
            <div
              className={cn('h-full rounded-full transition-all', isCompleted ? 'bg-emerald-400' : typeProgressBar[item.type])}
              style={{ width: `${totalProgress > 0 ? percentage : Math.min(100, currentProgress * 5)}%` }}
            />
          </div>
          <div className="inline-flex items-center bg-[#0F1117] border border-[#282D37] rounded-full p-1 shadow-md">
            <button
              type="button"
              onClick={() => onDecrement(10)}
              disabled={currentProgress <= 0}
              className="px-3 py-1.5 rounded-full text-xs font-bold text-zinc-400 hover:text-white hover:bg-zinc-800 disabled:opacity-30"
            >
              -10
            </button>
            <button
              type="button"
              onClick={() => onDecrement(1)}
              disabled={currentProgress <= 0}
              className="px-3 py-1.5 rounded-full text-xs font-bold text-zinc-400 hover:text-white hover:bg-zinc-800 disabled:opacity-30"
            >
              -1
            </button>
            <div className="w-px h-4 bg-[#282D37] mx-1" />
            <button
              type="button"
              onClick={() => onIncrement(1)}
              disabled={isCompleted}
              className="px-3 py-1.5 rounded-full text-xs font-bold text-zinc-200 hover:text-white hover:bg-zinc-800 disabled:opacity-30"
            >
              +1
            </button>
            <button
              type="button"
              onClick={() => onIncrement(10)}
              disabled={isCompleted}
              className={cn(
                'px-4 py-1.5 rounded-full text-xs font-bold transition-all',
                isCompleted ? 'opacity-30 bg-zinc-800 text-zinc-500' : typeAccentBg[item.type]
              )}
            >
              +10
            </button>
          </div>
        </div>
      )}

      {/* Personal Rating */}
      <div className="p-6 rounded-2xl bg-[#181B22] border border-[#282D37] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-[#F1F3F7] flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
            <span>Deine persönliche Wertung</span>
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">Vergib 1 bis 5 Sterne.</p>
        </div>
        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4, 5].map((starVal) => {
            const filled = hoverRating !== null ? hoverRating >= starVal : (item.rating || 0) >= starVal;
            return (
              <button
                key={starVal}
                type="button"
                onClick={() => onSetRating(item.rating === starVal ? 0 : starVal)}
                onMouseEnter={() => onHoverRating(starVal)}
                onMouseLeave={() => onHoverRating(null)}
                className="p-1 rounded-lg hover:bg-zinc-800 transition-all"
                title={`${starVal} Sterne`}
              >
                <Star
                  className={cn(
                    'w-6 h-6 transition-colors',
                    filled ? 'fill-amber-400 text-amber-400' : 'text-zinc-600 hover:text-zinc-400'
                  )}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Diary Dates & Custom Lists */}
      <div className="p-6 rounded-2xl bg-[#181B22] border border-[#282D37] space-y-4">
        <h3 className="text-base font-bold text-[#F1F3F7] flex items-center gap-2">
          <Calendar className="w-4 h-4 text-sky-400" />
          <span>Tagebuch &amp; Listen</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Gestartet am</label>
            <input
              type="date"
              value={item.startedAt ? item.startedAt.slice(0, 10) : ''}
              onChange={(e) => onUpdateDiary({ startedAt: e.target.value || undefined })}
              className="w-full bg-[#0F1117] border border-[#282D37] focus:border-sky-500 rounded-xl px-3 py-2 text-xs text-[#F1F3F7] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Beendet am</label>
            <input
              type="date"
              value={item.finishedAt ? item.finishedAt.slice(0, 10) : ''}
              onChange={(e) => onUpdateDiary({ finishedAt: e.target.value || undefined })}
              className="w-full bg-[#0F1117] border border-[#282D37] focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-[#F1F3F7] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Wiederholungen</label>
            <input
              type="number"
              min="0"
              value={item.rewatchCount || 0}
              onChange={(e) =>
                onUpdateDiary({ rewatchCount: Math.max(0, parseInt(e.target.value, 10) || 0) || undefined })
              }
              className="w-full bg-[#0F1117] border border-[#282D37] focus:border-zinc-500 rounded-xl px-3 py-2 text-xs text-[#F1F3F7] focus:outline-none"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-[#282D37] space-y-2">
          <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
            <ListChecks className="w-3.5 h-3.5 text-sky-400" />
            <span>Eigene Listen</span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            {allLists.map((listName) => {
              const active = Boolean(item.customLists?.includes(listName));
              return (
                <button
                  key={listName}
                  type="button"
                  onClick={() => onToggleCustomList(listName)}
                  className={cn(
                    'px-3 py-1 rounded-full text-xs font-semibold border transition-colors',
                    active
                      ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                      : 'bg-[#0F1117] text-zinc-400 border-[#282D37] hover:text-zinc-200'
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
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="Neue Liste anlegen..."
              className="flex-1 bg-[#0F1117] border border-[#282D37] focus:border-sky-500 rounded-xl px-3 py-1.5 text-xs text-[#F1F3F7] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Hinzufügen</span>
            </button>
          </form>
        </div>
      </div>

      {/* Personal Notes */}
      <div className="p-6 rounded-2xl bg-[#181B22] border border-[#282D37] space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#F1F3F7]">Persönliche Notizen &amp; Review</h3>
          {notesSavedFeedback && (
            <span className="text-xs font-semibold text-emerald-400 animate-fadeIn">Gespeichert ✓</span>
          )}
        </div>
        <textarea
          rows={5}
          value={personalNotes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="Eigene Gedanken, Zitate, Tipps oder Fazit..."
          className="w-full bg-[#0F1117] border border-[#282D37] focus:border-zinc-500 rounded-xl p-3.5 text-sm text-[#F1F3F7] focus:outline-none resize-y"
        />
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onSaveNotes}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-zinc-100 hover:bg-white text-zinc-950 font-bold text-xs shadow transition-all active:scale-95"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Notizen speichern</span>
          </button>
        </div>
      </div>
    </div>
  );
};
