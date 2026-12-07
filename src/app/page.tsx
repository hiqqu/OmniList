'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Radar,
  Film,
  Tv,
  Sparkles,
  BookOpen,
  Gamepad2,
  ArrowRight,
  ShieldCheck,
  BarChart3,
  Command,
  CheckCircle2,
  Sun,
  Moon,
  Plus,
  Check,
  HardDrive,
  Lock,
} from 'lucide-react';
import { LegalFooter } from '@/components/LegalFooter';
import { useTheme } from '@/context/ThemeContext';
import { InteractiveHeroPreview } from '@/components/welcome/InteractiveHeroPreview';
import { SyncHubDiagram } from '@/components/welcome/SyncHubDiagram';
import { ScrollReveal } from '@/components/ScrollReveal';

interface RadarFeedItem {
  id: string;
  sourceTitle: string;
  sourceStatus: string;
  detectedTitle: string;
  detectedMeta: string;
  category: string;
}

const RADAR_FEED: RadarFeedItem[] = [
  {
    id: 'rf-1',
    sourceTitle: 'Severance · Staffel 2',
    sourceStatus: 'Laufend (E07/10)',
    detectedTitle: 'Severance · Staffel 3',
    detectedMeta: 'Angekündigt · TVmaze',
    category: 'Serie',
  },
  {
    id: 'rf-2',
    sourceTitle: 'Dune: Part Two',
    sourceStatus: 'Abgeschlossen (166 Min.)',
    detectedTitle: 'Dune: Messiah',
    detectedMeta: 'Kinostart 2026 · TMDB',
    category: 'Film',
  },
  {
    id: 'rf-3',
    sourceTitle: 'Frieren',
    sourceStatus: 'Abgeschlossen (28/28 Ep.)',
    detectedTitle: 'Frieren · Staffel 2',
    detectedMeta: 'Bestätigt · AniList',
    category: 'Anime',
  },
];

const MEDIA_WORLDS = [
  {
    index: '01',
    title: 'Filme',
    unit: 'Minuten',
    description: 'Laufzeit in Minuten, Kinoreleases, Watchlist & Bewertungen.',
    icon: <Film className="w-4 h-4 text-rose-700 dark:text-rose-400" />,
    dotClass: 'bg-rose-600 dark:bg-rose-400',
    fragmentLabel: '112 / 166 Min.',
    fragmentBadge: 'TMDB · OMDb',
  },
  {
    index: '02',
    title: 'Serien',
    unit: 'Staffeln & Ep.',
    description: 'Automatische Staffel-Erkennung und schneller Episoden-Sprung.',
    icon: <Tv className="w-4 h-4 text-amber-700 dark:text-amber-400" />,
    dotClass: 'bg-amber-600 dark:bg-amber-400',
    fragmentLabel: 'S02 · E07/10',
    fragmentBadge: 'TVmaze · +1',
  },
  {
    index: '03',
    title: 'Anime',
    unit: 'AniList-Format',
    description: 'TV, Film & OVA getrennt filterbar mit AniList-Metadaten & Score.',
    icon: <Sparkles className="w-4 h-4 text-sky-700 dark:text-sky-400" />,
    dotClass: 'bg-sky-600 dark:bg-sky-400',
    fragmentLabel: 'E18 / 28 · TV',
    fragmentBadge: 'AniList · MAL',
  },
  {
    index: '04',
    title: 'Bücher',
    unit: 'Seiten & ISBN',
    description: 'Seiten-Fortschritt, ISBN-Editionswahl, Verlage & deutsche Titel.',
    icon: <BookOpen className="w-4 h-4 text-orange-700 dark:text-orange-400" />,
    dotClass: 'bg-orange-600 dark:bg-orange-400',
    fragmentLabel: 'S. 412 / 560',
    fragmentBadge: 'Open Library · DNB',
  },
  {
    index: '05',
    title: 'Videospiele',
    unit: 'Spielzeit & %',
    description: 'Story, 100 %, Trophäen, Live-Service & „Kein Interesse“-Status.',
    icon: <Gamepad2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />,
    dotClass: 'bg-emerald-600 dark:bg-emerald-400',
    fragmentLabel: '48 Std. · Story 62%',
    fragmentBadge: 'Steam · PSN · GOG',
  },
];

export default function WelcomePage() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [bookmarkedRadarIds, setBookmarkedRadarIds] = useState<string[]>([]);

  const toggleRadarBookmark = (id: string) => {
    setBookmarkedRadarIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="min-h-screen bg-background text-text-primary flex flex-col">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-30 bg-background/90 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#0a0a0a] flex items-center justify-center border border-border/60 shadow-sm">
              <Radar className="w-5 h-5 text-[#c8e636]" />
            </div>
            <div>
              <span className="font-display font-extrabold text-xl uppercase tracking-tight text-text-primary block leading-none">
                OmniList
              </span>
              <span className="text-[11px] text-text-muted">Medien-Tracker &amp; Radar</span>
            </div>
          </Link>

          <nav
            aria-label="Sektionen auf dieser Seite"
            className="hidden md:flex items-center gap-6 text-xs font-semibold text-text-muted"
          >
            <a href="#radar" className="hover:text-text-primary transition-colors">
              Sequel Radar
            </a>
            <a href="#kategorien" className="hover:text-text-primary transition-colors">
              Medienwelten
            </a>
            <a href="#sync" className="hover:text-text-primary transition-colors">
              Sync &amp; Import
            </a>
            <a href="#privacy" className="hover:text-text-primary transition-colors">
              Datenschutz
            </a>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3 text-xs font-semibold">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                resolvedTheme === 'dark'
                  ? 'Zum hellen Design wechseln'
                  : 'Zum dunklen Design wechseln'
              }
              className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-full bg-surface hover:bg-surfaceHover text-text-muted hover:text-text-primary border border-border transition-colors"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <Link
              href="/sammlung"
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-4 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-bold shadow-sm transition-all active:scale-95"
            >
              <span>App öffnen</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Section 1: Hero + Interactive Product Window */}
        <section className="relative overflow-hidden border-b border-border hero-grid-bg">
          {/* Subtle Top-Right Radar Sweep Arcs */}
          <svg
            aria-hidden="true"
            viewBox="0 0 420 420"
            className="pointer-events-none absolute -top-24 -right-24 w-[380px] h-[380px] sm:w-[460px] sm:h-[460px] text-text-primary opacity-[0.07] dark:opacity-[0.09]"
            fill="none"
          >
            <circle cx="210" cy="210" r="70" stroke="currentColor" strokeWidth="1" />
            <circle cx="210" cy="210" r="120" stroke="currentColor" strokeWidth="1" />
            <circle cx="210" cy="210" r="170" stroke="currentColor" strokeWidth="1" />
            <circle cx="210" cy="210" r="208" stroke="currentColor" strokeWidth="1" strokeDasharray="4 6" />
            <line x1="210" y1="2" x2="210" y2="418" stroke="currentColor" strokeWidth="1" />
            <line x1="2" y1="210" x2="418" y2="210" stroke="currentColor" strokeWidth="1" />
          </svg>

          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-14 sm:pt-16 sm:pb-20 relative z-10 space-y-10">
            <div className="max-w-3xl mx-auto text-center space-y-5 animate-slideUp">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface border border-border text-xs font-mono text-text-primary shadow-sm">
                <span className="w-2 h-2 rounded-full bg-[#c8e636] ring-2 ring-[#0a0a0a]/15 dark:ring-0" />
                <span>5 Medienarten · 100 % lokal im Browser</span>
              </div>

              <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-extrabold uppercase tracking-tight text-text-primary leading-[0.98]">
                Alle deine Medien. <br className="hidden sm:inline" />
                Ein Tracker. Kein Chaos.
              </h1>

              <p className="text-sm sm:text-base text-text-muted max-w-2xl mx-auto leading-relaxed">
                Filme, Serien, Anime, Bücher und Videospiele an einem Ort — ohne Account-Zwang,
                mit automatischem Sequel Radar, Steam/PSN/GOG-Sync und Import für Letterboxd, IMDb, Goodreads &amp; AniList.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1">
                <Link
                  href="/sammlung"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-sm shadow-sm transition-all active:scale-95"
                >
                  <span>Sammlung öffnen</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/stats"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-3 rounded-full bg-surface hover:bg-surfaceHover border border-border text-text-primary font-semibold text-sm transition-all active:scale-95"
                >
                  <BarChart3 className="w-4 h-4 text-text-muted" />
                  <span>Statistiken ansehen</span>
                </Link>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1 text-xs font-mono text-text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-[#c8e636]" />
                  0 Accounts nötig
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-text-primary" />
                  AES-256-GCM Sync optional
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5 text-text-primary" />
                  JSON-Export jederzeit
                </span>
              </div>
            </div>

            {/* Interactive Browser-Framed App Preview */}
            <ScrollReveal>
              <InteractiveHeroPreview />
            </ScrollReveal>
          </div>
        </section>

        {/* Section 2: Sequel Radar in Action */}
        <section id="radar" className="border-b border-border bg-background">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <ScrollReveal className="lg:col-span-5 space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0a0a0a] text-[#c8e636] text-xs font-mono font-semibold">
                  <Radar className="w-3.5 h-3.5" />
                  <span>AUTOMATISCHER SEQUEL RADAR</span>
                </div>

                <h2 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-text-primary leading-[1.02]">
                  Nie wieder eine Fortsetzung verpassen.
                </h2>

                <p className="text-sm sm:text-base text-text-muted leading-relaxed">
                  Der Sequel Radar gleicht deine laufenden und abgeschlossenen Einträge automatisch mit
                  TMDB, TVmaze, AniList und Buchreihen ab. Neue Staffeln, Kinofilme oder Folgebände
                  landen direkt als Vorschlag in deinem Radar.
                </p>

                <ul className="space-y-2.5 text-xs sm:text-sm text-text-primary">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-[#c8e636] shrink-0 mt-0.5" />
                    <span>Erkennt fehlende Nachfolger zu Filmen, Serien, Anime, Büchern &amp; Spielen</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-[#c8e636] shrink-0 mt-0.5" />
                    <span>Mit einem Klick auf die Merkliste setzen oder als „Kein Interesse“ ausblenden</span>
                  </li>
                </ul>
              </ScrollReveal>

              <ScrollReveal className="lg:col-span-7" delayMs={100}>
                <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
                    <span className="text-xs font-mono font-semibold uppercase tracking-wider text-text-primary">
                      Radar-Scan · Beispiel-Treffer
                    </span>
                    <span className="text-[11px] font-mono text-text-muted">
                      Klicke zum Testen
                    </span>
                  </div>

                  <div className="space-y-3">
                    {RADAR_FEED.map((item) => {
                      const isAdded = bookmarkedRadarIds.includes(item.id);
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border border-border bg-background/70 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-start sm:items-center gap-2 sm:gap-3 flex-1 min-w-0">
                            <div className="min-w-0">
                              <p className="text-[11px] font-mono text-text-muted">
                                In deiner Liste
                              </p>
                              <p className="text-sm font-bold text-text-primary truncate">
                                {item.sourceTitle}
                              </p>
                              <p className="text-[11px] text-text-muted truncate">
                                {item.sourceStatus}
                              </p>
                            </div>

                            <ArrowRight className="hidden sm:block w-4 h-4 text-text-muted shrink-0" />

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-[#c8e636]" />
                                <span className="text-[11px] font-mono text-text-muted">
                                  Neu erkannt · {item.category}
                                </span>
                              </div>
                              <p className="text-sm font-bold text-text-primary truncate">
                                {item.detectedTitle}
                              </p>
                              <p className="text-[11px] text-text-muted truncate">
                                {item.detectedMeta}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleRadarBookmark(item.id)}
                            aria-pressed={isAdded}
                            className={`shrink-0 min-h-[40px] px-3.5 py-2 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                              isAdded
                                ? 'bg-[#0a0a0a] text-[#c8e636] border border-[#0a0a0a] dark:border-[#c8e636]/40'
                                : 'bg-surface hover:bg-surfaceHover border border-border text-text-primary'
                            }`}
                          >
                            {isAdded ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Vorgemerkt</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5" />
                                <span>Auf Merkliste</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* Section 3: Five Media Worlds */}
        <section id="kategorien" className="border-b border-border bg-surface/50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-10">
            <ScrollReveal className="max-w-2xl space-y-2">
              <p className="text-xs font-mono uppercase tracking-wider text-text-muted">
                Fünf Datenmodelle
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-text-primary leading-[1.02]">
                Spezialisiert auf fünf Medienwelten.
              </h2>
              <p className="text-sm sm:text-base text-text-muted">
                Jede Kategorie bringt eigene Fortschrittseinheiten, Status-Optionen und angebundene Kataloge mit.
              </p>
            </ScrollReveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {MEDIA_WORLDS.map((world, idx) => (
                <ScrollReveal key={world.index} delayMs={idx * 65} className="h-full">
                <div
                  className="h-full rounded-2xl border border-border bg-surface p-5 flex flex-col justify-between gap-5 hover:border-primary/40 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-text-muted">
                        {world.index}
                      </span>
                      <div className="w-8 h-8 rounded-lg border border-border bg-background flex items-center justify-center">
                        {world.icon}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${world.dotClass}`} />
                        <h3 className="text-base font-bold text-text-primary">
                          {world.title}
                        </h3>
                      </div>
                      <p className="text-[11px] font-mono text-text-muted mt-0.5">
                        Einheit: {world.unit}
                      </p>
                    </div>

                    <p className="text-xs text-text-muted leading-relaxed">
                      {world.description}
                    </p>
                  </div>

                  {/* Mini UI Fragment */}
                  <div className="rounded-xl border border-border bg-background/80 p-2.5 space-y-1">
                    <p className="font-mono text-xs font-semibold text-text-primary tabular-nums">
                      {world.fragmentLabel}
                    </p>
                    <p className="font-mono text-[10px] text-text-muted truncate">
                      {world.fragmentBadge}
                    </p>
                  </div>
                </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* Section 4: Sync Hub & Universal Import */}
        <section id="sync" className="border-b border-border bg-background">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-10">
            <ScrollReveal className="max-w-2xl space-y-2">
              <p className="text-xs font-mono uppercase tracking-wider text-text-muted">
                Migration &amp; Abgleich
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-text-primary leading-[1.02]">
                Bestehende Listen in Sekunden übernehmen.
              </h2>
              <p className="text-sm sm:text-base text-text-muted">
                Verbinde Steam, PlayStation Network und GOG Galaxy direkt – oder importiere Exporte
                aus Letterboxd, IMDb, Goodreads, AniList und MyAnimeList.
              </p>
            </ScrollReveal>

            <ScrollReveal delayMs={100}>
              <SyncHubDiagram />
            </ScrollReveal>
          </div>
        </section>

        {/* Section 5: Privacy-First, Tools & Closing CTA */}
        <section id="privacy" className="bg-surface/50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-12">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <ScrollReveal delayMs={0} className="h-full">
              <div className="h-full rounded-2xl border border-border bg-surface p-6 space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-background border border-border flex items-center justify-center">
                  <HardDrive className="w-5 h-5 text-text-primary" />
                </div>
                <h3 className="text-sm font-bold text-text-primary">
                  Lokal im Browser (localStorage)
                </h3>
                <p className="text-xs text-text-muted leading-relaxed">
                  Deine Sammlung startet sofort ohne Konto oder Pflicht-Datenbank. Alle Einträge bleiben lokal auf deinem Gerät.
                </p>
              </div>
              </ScrollReveal>

              <ScrollReveal delayMs={75} className="h-full">
              <div className="h-full rounded-2xl border border-border bg-surface p-6 space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-background border border-border flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5 text-emerald-700 dark:text-[#c8e636]" />
                </div>
                <h3 className="text-sm font-bold text-text-primary">
                  Optionaler AES-256-GCM Sync
                </h3>
                <p className="text-xs text-text-muted leading-relaxed">
                  Gerätewechsel per Sync-Code mit clientseitiger Verschlüsselung – ergänzt durch jederzeitigen JSON-Export.
                </p>
              </div>
              </ScrollReveal>

              <ScrollReveal delayMs={150} className="h-full">
              <div className="h-full rounded-2xl border border-border bg-surface p-6 space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-background border border-border flex items-center justify-center">
                  <Command className="w-5 h-5 text-text-primary" />
                </div>
                <h3 className="text-sm font-bold text-text-primary">
                  Strg+K, Listen &amp; Statistiken
                </h3>
                <p className="text-xs text-text-muted leading-relaxed">
                  Schnellnavigation per Befehlspalette, eigene Sammlungslisten, Start-/Enddaten sowie detaillierte Auswertungen.
                </p>
              </div>
              </ScrollReveal>
            </div>

            {/* Closing Banner */}
            <ScrollReveal>
            <div className="rounded-3xl bg-[#0a0a0a] text-[#f3f3f3] border border-neutral-800 p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <div className="inline-flex items-center gap-2 text-xs font-mono text-[#c8e636]">
                  <Radar className="w-4 h-4" />
                  <span>SOFORT STARTKLAR · INSTALLIERBARE WEB-APP</span>
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight leading-none">
                  Deine Sammlung gehört deinem Browser.
                </h2>
                <p className="text-xs sm:text-sm text-neutral-400">
                  Starte direkt mit deiner ersten Liste oder importiere dein bestehendes Archiv.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                <Link
                  href="/sammlung"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3 rounded-full bg-[#c8e636] hover:bg-[#d4ee52] text-[#0a0a0a] font-bold text-sm transition-all active:scale-95 flex-1 sm:flex-initial"
                >
                  <span>Jetzt zu OmniList</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/stats"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-3 rounded-full bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-[#f3f3f3] font-semibold text-sm transition-all active:scale-95"
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>Statistiken</span>
                </Link>
              </div>
            </div>
            </ScrollReveal>
          </div>
        </section>
      </main>

      <LegalFooter />
    </div>
  );
}
