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
        <div className="p-6 rounded-2xl bg-[#181B22] border border-[#282D37] space-y-4">
          <h3 className="text-base font-bold text-[#F1F3F7]">Handlung &amp; Zusammenfassung</h3>
          <div className="relative">
            <p
              className={cn(
                'text-sm text-zinc-300 leading-relaxed whitespace-pre-line transition-all duration-300',
                !isSummaryExpanded && item.summary && item.summary.length > 360 ? 'line-clamp-4' : ''
              )}
            >
              {item.summary || 'Keine Zusammenfassung hinterlegt.'}
            </p>
            {item.summary && item.summary.length > 360 && (
              <button
                type="button"
                onClick={() => setIsSummaryExpanded(!isSummaryExpanded)}
                className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-sky-400 hover:text-sky-300 transition-colors py-1 px-2.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/15 border border-sky-500/20"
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
            <div className="pt-3 border-t border-[#282D37]">
              <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-2">
                Genres &amp; Themen
              </span>
              <div className="flex flex-wrap gap-2">
                {item.genres.map((g) => (
                  <span
                    key={g}
                    className="text-xs px-3 py-1 rounded-full bg-zinc-800 text-zinc-200 border border-zinc-700 font-medium"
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
          <div className="p-6 rounded-2xl bg-[#181B22] border border-[#282D37] space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="text-base font-bold text-[#F1F3F7] flex items-center gap-2">
                <Film className="w-4 h-4 text-amber-400" />
                <span>Staffeln &amp; Episoden</span>
              </h3>
              <span className="text-xs text-amber-300 font-bold bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 rounded-full tabular-nums">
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
                          onJumpToSeason && 'hover:border-amber-400/60 cursor-pointer active:scale-95',
                          isCurrent
                            ? 'bg-amber-500/15 border-amber-500/40 text-amber-200 shadow-md shadow-amber-950/20'
                            : 'bg-[#0F1117] border-[#282D37] text-zinc-300'
                        )}
                      >
                        <span className="text-[10px] text-zinc-400 uppercase font-bold block mb-0.5 truncate">
                          {s.name || `Staffel ${s.season}`}
                        </span>
                        <span className="text-sm font-extrabold text-[#F1F3F7] tabular-nums">
                          {s.episodes} <span className="text-xs font-normal text-zinc-400">Folgen</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {onJumpToSeason && (
                  <p className="text-[11px] text-zinc-500">
                    Tipp: Klicke auf eine Staffel, um deinen Episoden-Fortschritt direkt dorthin zu setzen.
                  </p>
                )}
              </>
            ) : (
              <p className="text-xs text-zinc-400">
                Insgesamt {item.progress.totalSeasons || 1} Staffeln mit {item.progress.total || 0} Episoden.
              </p>
            )}
          </div>
        )}

        {/* Game Playtime Stats */}
        {item.type === 'game' && details.playtime && (
          <div className="p-6 rounded-2xl bg-[#181B22] border border-[#282D37] space-y-3">
            <h3 className="text-base font-bold text-[#F1F3F7]">Durchschnittliche Spielzeit (HowLongToBeat)</h3>
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-[#0F1117] border border-[#282D37] text-center">
                <span className="text-[10px] text-zinc-400 uppercase font-bold block">Hauptstory</span>
                <span className="text-sm font-bold text-[#F1F3F7]">{details.playtime.mainStory}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#0F1117] border border-[#282D37] text-center">
                <span className="text-[10px] text-zinc-400 uppercase font-bold block">Story + Extras</span>
                <span className="text-sm font-bold text-amber-400">{details.playtime.extras}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#0F1117] border border-[#282D37] text-center">
                <span className="text-[10px] text-zinc-400 uppercase font-bold block">Completionist (100%)</span>
                <span className="text-sm font-bold text-purple-400">{details.playtime.completionist}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Right Col: Key Metadata Sidebar */}
      <div className="space-y-4">
        <div className="p-5 rounded-2xl bg-[#181B22] border border-[#282D37] space-y-3 text-xs">
          <h4 className="font-bold text-[#F1F3F7] text-sm pb-2 border-b border-[#282D37]">
            Wichtigste Daten
          </h4>

          {details.director && (
            <div>
              <span className="text-zinc-500 block">Regie / Leitung:</span>
              <span className="font-bold text-zinc-200">{details.director}</span>
            </div>
          )}

          {details.studio && (
            <div>
              <span className="text-zinc-500 block">Studio:</span>
              <span className="font-bold text-zinc-200">{details.studio}</span>
            </div>
          )}

          {details.developer && (
            <div>
              <span className="text-zinc-500 block">Entwickler:</span>
              <span className="font-bold text-zinc-200">{details.developer}</span>
            </div>
          )}

          {details.publisher || item.publisher ? (
            <div className="flex items-center justify-between group">
              <div>
                <span className="text-zinc-500 block">
                  {item.type === 'book' ? 'Verlag / Herausgeber:' : 'Publisher / Verlag:'}
                </span>
                <span className="font-bold text-zinc-200">{item.publisher || details.publisher}</span>
              </div>
              <button
                type="button"
                onClick={onOpenEditModal}
                className="opacity-0 group-hover:opacity-100 px-2 py-0.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-[11px] font-medium transition-all flex items-center gap-1"
                title="Verlag anpassen"
              >
                <Edit2 className="w-3 h-3 text-orange-400" />
                <span>Ändern</span>
              </button>
            </div>
          ) : item.type === 'book' ? (
            <div className="flex items-center justify-between">
              <div>
                <span className="text-zinc-500 block">Verlag / Herausgeber:</span>
                <span className="text-zinc-500 text-xs italic">Kein Verlag hinterlegt</span>
              </div>
              <button
                type="button"
                onClick={onOpenEditModal}
                className="px-2 py-0.5 rounded-md bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 text-xs font-semibold border border-orange-500/30 transition-all flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>Eintragen</span>
              </button>
            </div>
          ) : null}

          {details.writers && details.writers.length > 0 && (
            <div>
              <span className="text-zinc-500 block">
                {item.type === 'book' ? 'Autor / Verfasser:' : 'Autoren / Schöpfer:'}
              </span>
              <span className="font-bold text-zinc-200">{details.writers.join(', ')}</span>
            </div>
          )}

          {details.pageCount && (
            <div>
              <span className="text-zinc-500 block">Umfang:</span>
              <span className="font-bold text-zinc-200 tabular-nums">{details.pageCount} Seiten</span>
            </div>
          )}

          {details.isbn && (
            <div>
              <span className="text-zinc-500 block">ISBN (Ausgabe):</span>
              <span className="font-mono font-bold text-orange-400">{details.isbn}</span>
            </div>
          )}

          {item.format && (
            <div>
              <span className="text-zinc-500 block">Format:</span>
              <span className="font-bold text-zinc-200">{item.format}</span>
            </div>
          )}

          {(item.startedAt || item.finishedAt) && (
            <div className="pt-2 border-t border-[#282D37] space-y-1">
              {item.startedAt && (
                <div>
                  <span className="text-zinc-500">Gestartet: </span>
                  <span className="font-mono text-zinc-300">{item.startedAt}</span>
                </div>
              )}
              {item.finishedAt && (
                <div>
                  <span className="text-zinc-500">Beendet: </span>
                  <span className="font-mono text-emerald-300">{item.finishedAt}</span>
                </div>
              )}
            </div>
          )}

          {details.platforms && details.platforms.length > 0 && (
            <div>
              <span className="text-zinc-500 block mb-1">Verfügbare Plattformen:</span>
              <div className="flex flex-wrap gap-1">
                {details.platforms.map((p) => (
                  <span key={p} className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 font-medium">
                    {p}
                  </span>
                ))}
              </div>
            </div>
          )}

          {item.external_id && (
            <div className="pt-2 border-t border-[#282D37]">
              <span className="text-zinc-500 block">Daten-ID:</span>
              <span className="font-mono text-[11px] text-zinc-400 break-all">{item.external_id}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
