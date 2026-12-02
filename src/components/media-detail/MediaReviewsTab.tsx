'use client';

import React from 'react';
import { Star, ExternalLink, MessageSquare } from 'lucide-react';
import { MediaItem } from '@/types/media';
import { EnrichedMediaDetails } from '@/lib/media-details';
import { getMediaMetacriticScore, getMetacriticBadgeStyle } from '@/lib/metacritic';
import { cn } from '@/lib/utils';

interface MediaReviewsTabProps {
  item: MediaItem;
  details: EnrichedMediaDetails;
  hoverRating: number | null;
  onHoverRating: (val: number | null) => void;
  onSetRating: (val: number) => void;
  onGoToNotes: () => void;
}

interface ReviewPortalLink {
  name: string;
  description: string;
  url: string;
}

function getExternalReviewLinks(item: MediaItem): ReviewPortalLink[] {
  const q = encodeURIComponent(item.title);
  switch (item.type) {
    case 'game':
      return [
        { name: 'Metacritic', description: 'Kritiker-Metascore & Tests', url: `https://www.metacritic.com/search/${q}` },
        { name: 'OpenCritic', description: 'Gaming-Reviews & Empfehlungen', url: `https://opencritic.com/search?q=${q}` },
        { name: 'Steam Community', description: 'Spielerrezensionen & Diskussionen', url: `https://store.steampowered.com/search/?term=${q}` },
        { name: 'HowLongToBeat', description: 'Spieldauer & 100%-Meisterungszeiten', url: `https://howlongtobeat.com/?q=${q}` },
      ];
    case 'movie':
      return [
        { name: 'IMDb', description: 'Filmbewertungen & User-Reviews', url: `https://www.imdb.com/find/?q=${q}&s=tt` },
        { name: 'Rotten Tomatoes', description: 'Tomatometer & Audience Score', url: `https://www.rottentomatoes.com/search?search=${q}` },
        { name: 'Metacritic', description: 'Pressekritiken & Metascore', url: `https://www.metacritic.com/search/${q}` },
        { name: 'Letterboxd', description: 'Cineasten-Community & Tagebuch', url: `https://letterboxd.com/search/${q}` },
      ];
    case 'show':
      return [
        { name: 'IMDb', description: 'Episoden- & Staffelbewertungen', url: `https://www.imdb.com/find/?q=${q}&s=tt` },
        { name: 'Rotten Tomatoes', description: 'Staffel-Kritiken & Tomatometer', url: `https://www.rottentomatoes.com/search?search=${q}` },
        { name: 'Metacritic', description: 'TV-Pressestimmen & Metascore', url: `https://www.metacritic.com/search/${q}` },
        { name: 'Serienjunkies', description: 'Deutsche Episoden-Reviews & Guides', url: `https://www.serienjunkies.de/suche.html?q=${q}` },
      ];
    case 'anime':
      return [
        { name: 'MyAnimeList', description: 'MAL Score, Rankings & Reviews', url: `https://myanimelist.net/anime.php?q=${q}` },
        { name: 'AniList', description: 'Community-Wertungen & Empfehlungen', url: `https://anilist.co/search/anime?search=${q}` },
        { name: 'Crunchyroll', description: 'Streaming & Community-Kritiken', url: `https://www.crunchyroll.com/search?q=${q}` },
        { name: 'Anime-Planet', description: 'Nutzerwertungen, Tags & Reviews', url: `https://www.anime-planet.com/anime/all?name=${q}` },
      ];
    case 'book':
      return [
        { name: 'Goodreads', description: 'Leserrezensionen & Ratings', url: `https://www.goodreads.com/search?q=${q}` },
        { name: 'Open Library', description: 'Freier Buchkatalog & Details', url: `https://openlibrary.org/search?q=${q}` },
        { name: 'LovelyBooks', description: 'Deutschsprachige Buch-Community', url: `https://www.lovelybooks.de/suche/${q}/` },
        { name: 'Google Books', description: 'Leseproben & Verlagsangaben', url: `https://books.google.de/books?q=${q}` },
      ];
    default:
      return [{ name: 'Metacritic', description: 'Kritiken & Metascore', url: `https://www.metacritic.com/search/${q}` }];
  }
}

export const MediaReviewsTab: React.FC<MediaReviewsTabProps> = ({
  item,
  details,
  hoverRating,
  onHoverRating,
  onSetRating,
  onGoToNotes,
}) => {
  const metacriticScore = getMediaMetacriticScore(item);
  const metacriticStyle = metacriticScore !== null ? getMetacriticBadgeStyle(metacriticScore) : null;

  return (
    <div className="space-y-6">
      {/* Aggregated Scores Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Critics Card */}
        <div className="p-4 rounded-2xl bg-surface border border-border flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
              {item.type === 'anime' ? 'Kritiker & Rang (MAL)' : 'Kritiker (Metascore)'}
            </span>
            <span className="text-xs text-text-muted mt-0.5 block">
              {item.type === 'anime' ? 'MyAnimeList Aggregator' : 'Metacritic Aggregator'}
            </span>
          </div>
          {metacriticScore !== null && metacriticStyle ? (
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'w-9 h-9 rounded-xl flex items-center justify-center text-sm font-black text-black font-mono shadow-md',
                  metacriticStyle.badgeBg
                )}
              >
                {metacriticScore}
              </span>
              <span className={cn('text-xs font-bold', metacriticStyle.colorClass)}>/ 100</span>
            </div>
          ) : item.type === 'anime' && item.metacritic ? (
            <div className="flex items-center gap-2">
              <span className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-black font-mono shadow-md bg-amber-500 text-black">
                {item.metacritic > 10 ? (item.metacritic / 10).toFixed(1) : item.metacritic.toFixed(1)}
              </span>
              <span className="text-xs font-bold text-amber-700 dark:text-amber-300">/ 10</span>
            </div>
          ) : (
            <span className="text-xs text-text-muted italic">Nicht erfasst</span>
          )}
        </div>

        {/* Community Card */}
        <div className="p-4 rounded-2xl bg-surface border border-border flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
              {item.type === 'anime'
                ? 'AniList Community'
                : item.type === 'game'
                ? 'Spieler-Community'
                : 'Community & Publikum'}
            </span>
            <span className="text-xs text-text-muted mt-0.5 block">
              {item.communityRatingsCount
                ? `${item.communityRatingsCount.toLocaleString('de-DE')} Bewertungen`
                : 'Externe Plattformen'}
            </span>
          </div>
          {item.communityRating ? (
            <div className="flex items-center gap-1.5">
              <Star className="w-4 h-4 text-amber-600 fill-amber-500 dark:text-amber-400 dark:fill-amber-400" />
              <span className="text-base font-black text-text-primary tabular-nums">
                {item.type === 'anime'
                  ? item.communityRating > 10
                    ? `${Math.round(item.communityRating)}%`
                    : `${(item.communityRating * 10).toFixed(0)}%`
                  : item.communityRating.toFixed(1)}
              </span>
              <span className="text-xs text-text-muted">{item.type === 'anime' ? '' : '/ 5.0'}</span>
            </div>
          ) : (
            <span className="text-xs text-text-muted italic">Nicht erfasst</span>
          )}
        </div>

        {/* Personal Rating Card */}
        <div className="p-4 rounded-2xl bg-surface border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
              Persönliche Wertung
            </span>
            <span className="text-xs text-text-muted mt-0.5 block">Dein Eindruck in OmniList (1 bis 5 Sterne)</span>
          </div>
          <div
            role="radiogroup"
            aria-label="Persönliche Wertung"
            onKeyDown={(e) => {
              if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
              const stars = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
              const idx = stars.indexOf(document.activeElement as HTMLButtonElement);
              if (idx < 0 || stars.length === 0) return;
              e.preventDefault();
              stars[(idx + (e.key === 'ArrowRight' ? 1 : stars.length - 1)) % stars.length]?.focus();
            }}
            className="flex items-center gap-1"
          >
            {[1, 2, 3, 4, 5].map((starVal) => {
              const filled = hoverRating !== null ? hoverRating >= starVal : (item.rating || 0) >= starVal;
              return (
                <button
                  key={starVal}
                  type="button"
                  role="radio"
                  aria-checked={item.rating === starVal}
                  aria-label={`${starVal} von 5 Sternen`}
                  onClick={() => onSetRating(item.rating === starVal ? 0 : starVal)}
                  onMouseEnter={() => onHoverRating(starVal)}
                  onMouseLeave={() => onHoverRating(null)}
                  className="p-1 rounded hover:scale-110 transition-transform"
                  title={`${starVal} Sterne`}
                >
                  <Star
                    className={cn(
                      'w-5 h-5 transition-colors',
                      filled ? 'fill-amber-500 text-amber-600 dark:fill-amber-400 dark:text-amber-400' : 'text-text-muted/50 hover:text-text-muted'
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Curated Reviews */}
      {details.reviews.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xs font-bold text-text-muted uppercase tracking-wider">Ausgewählte Pressestimmen</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {details.reviews.map((rev, i) => (
              <div key={i} className="p-5 rounded-2xl bg-surface border border-border space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-sm text-text-primary">{rev.author}</h3>
                    <span className="text-[11px] text-text-muted">
                      {rev.source} • {rev.date}
                    </span>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                    {rev.score}
                  </span>
                </div>
                <p className="text-xs text-text-primary leading-relaxed italic">&bdquo;{rev.text}&ldquo;</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* External Reviews Directory */}
      <div className="p-6 rounded-2xl bg-surface border border-border space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-text-primary">
              {details.reviews.length === 0
                ? 'Keine redaktionellen Rezensionstexte hinterlegt'
                : 'Kritiken & Wertungen im Web nachschlagen'}
            </h2>
            <p className="text-xs text-text-muted mt-1 max-w-xl leading-relaxed">
              Rezensionen und Detailwertungen direkt auf den führenden Plattformen nachschlagen:
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToNotes}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white transition-all shadow-md flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Eigene Rezension &amp; Notizen erfassen</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-border">
          {getExternalReviewLinks(item).map((portal) => (
            <a
              key={portal.name}
              href={portal.url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3.5 rounded-xl bg-background border border-border hover:border-zinc-500 hover:bg-background/60 transition-all group flex items-center justify-between"
            >
              <div className="min-w-0 pr-2">
                <span className="text-xs font-bold text-text-primary group-hover:text-text-primary block truncate">
                  {portal.name}
                </span>
                <span className="text-[11px] text-text-muted block truncate mt-0.5">{portal.description}</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-text-muted group-hover:text-text-primary shrink-0" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};
