'use client';

import React, { useState } from 'react';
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
  const [confirmDismissAll, setConfirmDismissAll] = useState(false);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Radar Banner */}
      <div className="p-6 md:p-8 rounded-3xl bg-surface border border-border relative overflow-hidden shadow-sm">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/25 text-text-primary border border-primary/30 text-xs font-bold tracking-wider uppercase">
              <Radar className={cn('w-3.5 h-3.5 text-text-primary', isCheckingSequels && 'animate-spin')} />
              <span>Automatische Benachrichtigungs-Zentrale</span>
            </div>
            <h1 className="font-display text-3xl md:text-4xl font-extrabold uppercase text-text-primary tracking-tight leading-none">
              Sequel Radar ({sequels.length} Treffer)
            </h1>
            <p className="text-sm text-text-muted leading-relaxed">
              OmniList analysiert deine Sammlung auf fehlende Fortsetzungen, Nachfolger, angekündigte Staffeln und
              verwandte Franchise-Titel.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onCheckSequels}
              disabled={isCheckingSequels}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs shadow-sm transition-all active:scale-95 disabled:opacity-50"
            >
              <RefreshCw className={cn('w-4 h-4', isCheckingSequels && 'animate-spin')} />
              <span>{isCheckingSequels ? 'Prüfe Kataloge...' : 'Jetzt prüfen'}</span>
            </button>

            {sequels.length > 0 && (
              confirmDismissAll ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDismissAll(false);
                      onDismissAll();
                    }}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-all"
                  >
                    <span>Alle {sequels.length} ignorieren?</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDismissAll(false)}
                    className="px-3.5 py-2.5 rounded-full bg-background hover:bg-surfaceHover text-text-primary font-semibold text-xs border border-border transition-all"
                  >
                    Abbrechen
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDismissAll(true)}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-background hover:bg-surfaceHover text-text-primary font-semibold text-xs border border-border transition-all"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Alle ignorieren</span>
                </button>
              )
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
        <div className="py-16 px-4 text-center rounded-3xl bg-surface border border-border space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-accent/30 border border-primary/20 flex items-center justify-center mx-auto text-emerald-700 dark:text-emerald-400">
            <Sparkles className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-text-primary">Alles auf dem neuesten Stand</h2>
            <p className="text-xs text-text-muted leading-relaxed">
              Momentan wurden keine fehlenden Fortsetzungen oder neuen Staffeln zu deinen Einträgen gefunden.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs transition-all"
          >
            <Library className="w-3.5 h-3.5" />
            <span>Zurück zur Sammlung</span>
          </button>
        </div>
      )}
    </div>
  );
};
