'use client';

import React from 'react';
import { Radar, Sparkles, RefreshCw, X, Library } from 'lucide-react';
import { MediaStatus, SequelNotification } from '@/types/media';
import { SequelCard } from '@/components/SequelCard';
import { cn } from '@/lib/utils';

interface SequelRadarViewProps {
  sequels: SequelNotification[];
  isCheckingSequels: boolean;
  onCheckSequels: () => void;
  onAcceptSequel: (sequel: SequelNotification, status: MediaStatus) => void;
  onDismissSequel: (sequel: SequelNotification) => void;
  onDismissAll: () => void;
  onBackToDashboard: () => void;
}

export const SequelRadarView: React.FC<SequelRadarViewProps> = ({
  sequels,
  isCheckingSequels,
  onCheckSequels,
  onAcceptSequel,
  onDismissSequel,
  onDismissAll,
  onBackToDashboard,
}) => {
  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Radar Banner */}
      <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-br from-rose-950/40 via-[#181B22] to-[#181B22] border border-rose-500/30 relative overflow-hidden shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold tracking-wider uppercase">
              <Radar className={cn('w-3.5 h-3.5 text-rose-400', isCheckingSequels && 'animate-spin')} />
              <span>Automatische Benachrichtigungs-Zentrale</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-[#F1F3F7] tracking-tight">
              Sequel Radar ({sequels.length} {sequels.length === 1 ? 'Treffer' : 'Treffer'})
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              OmniList analysiert deine Sammlung auf fehlende Fortsetzungen, Nachfolger, angekündigte Staffeln und
              verwandte Franchise-Titel.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onCheckSequels}
              disabled={isCheckingSequels}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-950/40 transition-all active:scale-95 disabled:opacity-50"
            >
              <RefreshCw className={cn('w-4 h-4', isCheckingSequels && 'animate-spin')} />
              <span>{isCheckingSequels ? 'Prüfe Kataloge...' : 'Jetzt prüfen'}</span>
            </button>

            {sequels.length > 0 && (
              <button
                type="button"
                onClick={onDismissAll}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white font-semibold text-xs border border-zinc-700 transition-all"
              >
                <X className="w-3.5 h-3.5" />
                <span>Alle ignorieren</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Cards or Empty State */}
      {sequels.length > 0 ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {sequels.map((seq) => (
            <SequelCard
              key={seq.id}
              sequel={seq}
              onAccept={onAcceptSequel}
              onDismiss={onDismissSequel}
            />
          ))}
        </div>
      ) : (
        <div className="py-16 px-4 text-center rounded-3xl bg-[#181B22] border border-[#282D37] space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-zinc-800/80 border border-zinc-700 flex items-center justify-center mx-auto text-emerald-400">
            <Sparkles className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-lg font-bold text-[#F1F3F7]">Alles auf dem neuesten Stand</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Momentan wurden keine fehlenden Fortsetzungen oder neuen Staffeln zu deinen Einträgen gefunden.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-zinc-100 hover:bg-white text-zinc-950 font-bold text-xs transition-all"
          >
            <Library className="w-3.5 h-3.5" />
            <span>Zurück zur Sammlung</span>
          </button>
        </div>
      )}
    </div>
  );
};
