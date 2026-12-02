'use client';

import React from 'react';
import { Users } from 'lucide-react';
import { MediaItem } from '@/types/media';
import { EnrichedMediaDetails } from '@/lib/media-details';
import { cn } from '@/lib/utils';

interface MediaCastTabProps {
  item: MediaItem;
  details: EnrichedMediaDetails;
}

const AVATAR_TONES = [
  'bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-500/30',
  'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/30',
  'bg-purple-500/15 text-purple-800 dark:text-purple-300 border-purple-500/30',
  'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
];

function extractInitials(name: string): string {
  const parts = name
    .replace(/\([^)]*\)/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const MediaCastTab: React.FC<MediaCastTabProps> = ({ item, details }) => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-text-primary">
          {item.type === 'anime'
            ? 'Charaktere & Synchronsprecher (Seiyuu)'
            : item.type === 'book'
            ? 'Autoren & Mitwirkende'
            : item.type === 'game'
            ? 'Besetzung, Sprecher & Game Director'
            : 'Schauspieler & Rollenbesetzung'}
        </h2>
        <p className="text-xs text-text-muted mt-0.5">
          {item.type === 'book'
            ? 'Schriftsteller, Verfasser und Übersetzung'
            : item.type === 'anime'
            ? 'Charaktere, japanische Originalstimmen und Synchronisation'
            : item.type === 'game'
            ? 'Synchronsprecher, Motion Capture und leitende Entwickler'
            : 'Hauptdarsteller, Regie und Lokalisierungsstimmen'}
        </p>
      </div>

      {details.cast.length === 0 ? (
        <div className="p-8 rounded-2xl bg-surface border border-border text-center space-y-2">
          <Users className="w-8 h-8 text-text-muted mx-auto" />
          <p className="text-sm font-semibold text-text-primary">
            Keine Besetzungs- oder Mitwirkenden-Daten hinterlegt
          </p>
          <p className="text-xs text-text-muted max-w-md mx-auto">
            Für diesen Titel wurden keine detaillierten Mitwirkenden im lokalen Datenbestand hinterlegt.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {details.cast.map((c, i) => {
            const hasRealAvatar = Boolean(c.avatarUrl && !c.avatarUrl.includes('images.unsplash.com'));
            const toneClass = AVATAR_TONES[i % AVATAR_TONES.length];

            return (
              <div
                key={i}
                className="p-4 rounded-2xl bg-surface border border-border flex items-start gap-3.5 hover:border-zinc-600 transition-all"
              >
                <div
                  className={cn(
                    'w-12 h-12 rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0 border font-bold text-sm',
                    hasRealAvatar ? 'bg-surfaceHover border-border' : toneClass
                  )}
                >
                  {hasRealAvatar ? (
                    <img src={c.avatarUrl} alt={c.name} className="w-full h-full object-cover" />
                  ) : (
                    <span>{extractInitials(c.name)}</span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-sm text-text-primary truncate">{c.name}</h3>
                  <p className="text-xs text-text-muted font-medium truncate">{c.role}</p>

                  {c.voiceActorJp && (
                    <div className="mt-2 text-[11px] text-sky-800 dark:text-sky-300 bg-sky-500/10 dark:bg-sky-950/30 border border-sky-500/30 dark:border-sky-900/40 rounded px-2 py-0.5 truncate">
                      JP: {c.voiceActorJp}
                    </div>
                  )}
                  {c.voiceActorDe && (
                    <div className="mt-1 text-[11px] text-amber-800 dark:text-amber-300 bg-amber-500/10 dark:bg-amber-950/30 border border-amber-500/30 dark:border-amber-900/40 rounded px-2 py-0.5 truncate">
                      DE: {c.voiceActorDe}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
