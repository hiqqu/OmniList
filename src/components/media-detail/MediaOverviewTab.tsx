'use client';

import React, { useState } from 'react';
import { Film, ChevronDown, ChevronUp, Edit2, Plus } from 'lucide-react';
import { MediaItem } from '@/types/media';
import { EnrichedMediaDetails } from '@/lib/media-details';
import { cn } from '@/lib/utils';

interface MediaOverviewTabProps {
  item: MediaItem;
  details: EnrichedMediaDetails;
  onOpenEditModal: () => void;
  onJumpToSeason?: (seasonNumber: number) => void;
}

export const MediaOverviewTab: React.FC<MediaOverviewTabProps> = ({
  item,
  details,
  onOpenEditModal,
  onJumpToSeason,
}) => {
  const [isSummaryExpanded, setIsSummaryExpanded] = useState(false);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      {/* Left 2 Cols */}
      <div className="md:col-span-2 space-y-6">
        <div className="p-6 rounded-2xl bg-surface border border-border space-y-4">
          <h2 className="text-base font-bold text-text-primary">Handlung &amp; Zusammenfassung</h2>
          <div className="relative">
            <p
              className={cn(
                'text-sm text-text-primary leading-relaxed whitespace-pre-line transition-all duration-300',
                !isSummaryExpanded && item.summary && item.summary.length > 360 ? 'line-clamp-4' : ''
              )}
            >
              {item.summary || 'Keine Zusammenfassung hinterlegt.'}
            </p>
            {item.summary && item.summary.length > 360 && (
              <button
                type="button"
                onClick={() => setIsSummaryExpanded(!isSummaryExpanded)}
                className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-sky-800 dark:text-sky-400 hover:text-sky-900 dark:hover:text-sky-300 transition-colors py-1 px-2.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/15 border border-sky-500/25"
              >
                {isSummaryExpanded ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>Weniger anzeigen</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>Vollständige Beschreibung anzeigen</span>
                  </>
                )}
              </button>
            )}
          </div>

          {item.genres && item.genres.length > 0 && (
            <div className="pt-3 border-t border-border">
              <span className="text-xs font-bold text-text-muted uppercase tracking-wider block mb-2">
                Genres &amp; Themen
              </span>
              <div className="flex flex-wrap gap-2">
                {item.genres.map((g) => (
                  <span
                    key={g}
                    className="text-xs px-3 py-1 rounded-full bg-surfaceHover text-text-primary border border-border font-medium"
                  >
                    {g}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Series Seasons Overview with Interactive Click-to-Jump */}
        {item.type === 'show' && (item.progress.totalSeasons || item.progress.seasons) && (
          <div className="p-6 rounded-2xl bg-surface border border-border space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
                <Film className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                <span>Staffeln &amp; Episoden</span>
              </h2>
              <span className="text-xs text-amber-800 dark:text-amber-300 font-bold bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 rounded-full tabular-nums">
                {item.progress.totalSeasons || 1} Staffel{(item.progress.totalSeasons || 1) > 1 ? 'n' : ''} ·{' '}
                {item.progress.total || 0} Episoden
              </span>
            </div>

            {item.progress.seasons && item.progress.seasons.length > 0 ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5 pt-1">
                  {item.progress.seasons.map((s) => {
                    const isCurrent = item.progress.currentSeason === s.season;
                    return (
                      <button
                        key={s.season}
                        type="button"
                        onClick={() => onJumpToSeason?.(s.season)}
                        title={
                          onJumpToSeason
                            ? `Zu ${s.name || `Staffel ${s.season}`} springen`
                            : undefined
                        }
                        className={cn(
                          'p-3 rounded-xl border text-center transition-all',
                          onJumpToSeason && 'hover:border-amber-500/60 cursor-pointer active:scale-95',
                          isCurrent
                            ? 'bg-amber-500/15 border-amber-500/45 text-amber-900 dark:text-amber-200 shadow-sm'
                            : 'bg-background border-border text-text-primary'
                        )}
                      >
                        <span className="text-[10px] text-text-muted uppercase font-bold block mb-0.5 truncate">
                          {s.name || `Staffel ${s.season}`}
                        </span>
                        <span className="text-sm font-extrabold text-text-primary tabular-nums">
                          {s.episodes} <span className="text-xs font-normal text-text-muted">Folgen</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {onJumpToSeason && (
                  <p className="text-[11px] text-text-muted">
                    Tipp: Klicke auf eine Staffel, um deinen Episoden-Fortschritt direkt dorthin zu setzen.
                  </p>
                )}
              </>
            ) : (
              <p className="text-xs text-text-muted">
                Insgesamt {item.progress.totalSeasons || 1} Staffeln mit {item.progress.total || 0} Episoden.
              </p>
            )}
          </div>
        )}

        {/* Game Playtime Stats */}
        {item.type === 'game' && details.playtime && (
          <div className="p-6 rounded-2xl bg-surface border border-border space-y-3">
            <h2 className="text-base font-bold text-text-primary">Durchschnittliche Spielzeit (HowLongToBeat)</h2>
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-background border border-border text-center">
                <span className="text-[10px] text-text-muted uppercase font-bold block">Hauptstory</span>
                <span className="text-sm font-bold text-text-primary">{details.playtime.mainStory}</span>
              </div>
              <div className="p-3 rounded-xl bg-background border border-border text-center">
                <span className="text-[10px] text-text-muted uppercase font-bold block">Story + Extras</span>
                <span className="text-sm font-bold text-amber-700 dark:text-amber-400">{details.playtime.extras}</span>
              </div>
              <div className="p-3 rounded-xl bg-background border border-border text-center">
                <span className="text-[10px] text-text-muted uppercase font-bold block">100% Meisterung</span>
                <span className="text-sm font-bold text-purple-700 dark:text-purple-400">{details.playtime.completionist}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Right Col: Key Metadata Sidebar */}
      <div className="space-y-4">
        <div className="p-5 rounded-2xl bg-surface border border-border space-y-3 text-xs">
          <h2 className="font-bold text-text-primary text-sm pb-2 border-b border-border">
            Wichtigste Daten
          </h2>

          {details.director && (
            <div>
              <span className="text-text-muted block">Regie / Leitung:</span>
              <span className="font-bold text-text-primary">{details.director}</span>
            </div>
          )}

          {details.studio && (
            <div>
              <span className="text-text-muted block">Studio:</span>
              <span className="font-bold text-text-primary">{details.studio}</span>
            </div>
          )}

          {details.developer && (
            <div>
              <span className="text-text-muted block">Entwickler:</span>
              <span className="font-bold text-text-primary">{details.developer}</span>
            </div>
          )}

          {details.publisher || item.publisher ? (
            <div className="flex items-center justify-between group">
              <div>
                <span className="text-text-muted block">
                  {item.type === 'book' ? 'Verlag / Herausgeber:' : 'Publisher / Verlag:'}
                </span>
                <span className="font-bold text-text-primary">{item.publisher || details.publisher}</span>
              </div>
              <button
                type="button"
                onClick={onOpenEditModal}
                className="opacity-80 hover:opacity-100 px-2 py-0.5 rounded-md bg-surfaceHover hover:bg-border text-text-primary text-[11px] font-medium transition-all flex items-center gap-1"
                title="Verlag anpassen"
              >
                <Edit2 className="w-3 h-3 text-orange-700 dark:text-orange-400" />
                <span>Ändern</span>
              </button>
            </div>
          ) : item.type === 'book' ? (
            <div className="flex items-center justify-between">
              <div>
                <span className="text-text-muted block">Verlag / Herausgeber:</span>
                <span className="text-text-muted text-xs italic">Kein Verlag hinterlegt</span>
              </div>
              <button
                type="button"
                onClick={onOpenEditModal}
                className="px-2 py-0.5 rounded-md bg-orange-500/10 hover:bg-orange-500/20 text-orange-800 dark:text-orange-400 text-xs font-semibold border border-orange-500/30 transition-all flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>Eintragen</span>
              </button>
            </div>
          ) : null}

          {details.writers && details.writers.length > 0 && (
            <div>
              <span className="text-text-muted block">
                {item.type === 'book' ? 'Autor / Verfasser:' : 'Autoren / Schöpfer:'}
              </span>
              <span className="font-bold text-text-primary">{details.writers.join(', ')}</span>
            </div>
          )}

          {details.pageCount && (
            <div>
              <span className="text-text-muted block">Umfang:</span>
              <span className="font-bold text-text-primary tabular-nums">{details.pageCount} Seiten</span>
            </div>
          )}

          {details.isbn && (
            <div>
              <span className="text-text-muted block">ISBN (Ausgabe):</span>
              <span className="font-mono font-bold text-orange-800 dark:text-orange-400">{details.isbn}</span>
            </div>
          )}

          {item.format && (
            <div>
              <span className="text-text-muted block">Format:</span>
              <span className="font-bold text-text-primary">{item.format}</span>
            </div>
          )}

          {(item.startedAt || item.finishedAt) && (
            <div className="pt-2 border-t border-border space-y-1">
              {item.startedAt && (
                <div>
                  <span className="text-text-muted">Gestartet: </span>
                  <span className="font-mono text-text-primary">{item.startedAt}</span>
                </div>
              )}
              {item.finishedAt && (
                <div>
                  <span className="text-text-muted">Beendet: </span>
                  <span className="font-mono text-emerald-700 dark:text-emerald-300">{item.finishedAt}</span>
                </div>
              )}
            </div>
          )}

          {details.platforms && details.platforms.length > 0 && (
            <div>
              <span className="text-text-muted block mb-1">Verfügbare Plattformen:</span>
              <div className="flex flex-wrap gap-1">
                {details.platforms.map((p) => (
                  <span key={p} className="px-2 py-0.5 rounded bg-surfaceHover text-text-primary font-medium">
                    {p}
                  </span>
                ))}
              </div>
            </div>
          )}

          {item.external_id && (
            <div className="pt-2 border-t border-border">
              <span className="text-text-muted block">Daten-ID:</span>
              <span className="font-mono text-[11px] text-text-muted break-all">{item.external_id}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
