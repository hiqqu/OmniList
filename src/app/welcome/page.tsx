'use client';

import React from 'react';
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
  Cloud,
  BarChart3,
  FileSpreadsheet,
  Command,
  CheckCircle2,
  Flame,
  Sun,
  Moon,
} from 'lucide-react';
import { LegalFooter } from '@/components/LegalFooter';
import { useTheme } from '@/context/ThemeContext';

const CATEGORIES = [
  {
    label: 'Filme',
    detail: 'Laufzeit in Minuten, Kinoreleases & Watchlist',
    icon: <Film className="w-5 h-5 text-rose-700 dark:text-rose-400" />,
    tone: 'border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-300',
  },
  {
    label: 'Serien',
    detail: 'Automatische Staffel-Erkennung & Episoden-Sprung',
    icon: <Tv className="w-5 h-5 text-amber-700 dark:text-amber-400" />,
    tone: 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300',
  },
  {
    label: 'Anime',
    detail: 'AniList-Metadaten, TV/Film/OVA-Filter & Scores',
    icon: <Sparkles className="w-5 h-5 text-sky-700 dark:text-sky-400" />,
    tone: 'border-sky-500/30 bg-sky-500/10 text-sky-800 dark:text-sky-300',
  },
  {
    label: 'Bücher',
    detail: 'Seitenzahlen, ISBN-Editionswahl & Verlage',
    icon: <BookOpen className="w-5 h-5 text-orange-700 dark:text-orange-400" />,
    tone: 'border-orange-500/30 bg-orange-500/10 text-orange-800 dark:text-orange-300',
  },
  {
    label: 'Videospiele',
    detail: 'Spielzeit, Story, 100%, Trophäen & Steam/PSN/GOG',
    icon: <Gamepad2 className="w-5 h-5 text-purple-700 dark:text-purple-400" />,
    tone: 'border-purple-500/30 bg-purple-500/10 text-purple-800 dark:text-purple-300',
  },
];

const FEATURES = [
  {
    title: 'Automatischer Sequel Radar',
    description:
      'Erkennt fehlende Fortsetzungen, neue Serien-Staffeln, Buchbände und Franchise-Nachfolger zu deinen Einträgen.',
    icon: <Flame className="w-5 h-5 text-rose-700 dark:text-rose-400" />,
  },
  {
    title: 'Steam, PlayStation & GOG Sync',
    description:
      'Gleicht Spielzeiten, Erfolge/Trophäen und neue Titel automatisch ab – mit Duplikatschutz und „Kein Interesse“-Status.',
    icon: <Gamepad2 className="w-5 h-5 text-purple-700 dark:text-purple-400" />,
  },
  {
    title: 'Privacy-First & E2E-Cloud-Sync',
    description:
      'Deine Sammlung bleibt lokal in deinem Browser. Optionaler Geräte-Abgleich mit lokaler AES-256-GCM-Verschlüsselung.',
    icon: <ShieldCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />,
  },
  {
    title: 'CSV & JSON Universal-Import',
    description:
      'Importiere bestehende Listen direkt aus Letterboxd, IMDb, Goodreads, AniList, MyAnimeList oder JSON-Backups.',
    icon: <FileSpreadsheet className="w-5 h-5 text-sky-700 dark:text-sky-400" />,
  },
  {
    title: 'Statistiken & Auswertung',
    description:
      'Sieh auf einen Blick deine Abschlussquote, investierte Stunden, gelesene Seiten, Top-Genres und Jahresverläufe.',
    icon: <BarChart3 className="w-5 h-5 text-amber-700 dark:text-amber-400" />,
  },
  {
    title: 'Listen, Tagebuch & Strg+K',
    description:
      'Eigene Sammlungslisten, Start-/Enddaten, Kachel- oder kompakte Tabellenansicht sowie schnelle Befehlspalette.',
    icon: <Command className="w-5 h-5 text-text-primary" />,
  },
];

export default function WelcomePage() {
  const { resolvedTheme, toggleTheme } = useTheme();
  return (
    <div className="min-h-screen bg-background text-text-primary flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-background/90 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/welcome" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0a0a0a] flex items-center justify-center border border-border/50 shadow-sm">
              <Radar className="w-5 h-5 text-[#c8e636]" />
            </div>
            <div>
              <span className="font-display font-extrabold text-xl uppercase tracking-tight text-text-primary block leading-none">
                OmniList
              </span>
              <span className="text-[11px] text-text-muted">Medien-Tracker &amp; Radar</span>
            </div>
          </Link>

          <div className="flex items-center gap-3 sm:gap-5 text-xs font-semibold">
            <a href="#features" className="hidden sm:inline text-text-muted hover:text-text-primary transition-colors">
              Funktionen
            </a>
            <Link href="/impressum" className="hidden md:inline text-text-muted hover:text-text-primary transition-colors">
              Impressum
            </Link>
            <Link href="/datenschutz" className="hidden md:inline text-text-muted hover:text-text-primary transition-colors">
              Datenschutz
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={resolvedTheme === 'dark' ? 'Zum hellen Design wechseln' : 'Zum dunklen Design wechseln'}
              className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 rounded-full bg-surface hover:bg-surfaceHover text-text-muted hover:text-text-primary border border-border transition-colors"
            >
              {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-4 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-bold shadow-sm transition-all active:scale-95"
            >
              <span>App öffnen</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 relative z-10">
            <div className="max-w-3xl mx-auto text-center space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-surface border border-border text-xs font-semibold text-text-primary">
                <Radar className="w-3.5 h-3.5 text-rose-700 dark:text-rose-400" />
                <span>Filme, Serien, Anime, Bücher &amp; Videospiele an einem Ort</span>
              </div>

              <h1 className="font-display text-4xl sm:text-6xl font-extrabold uppercase tracking-tight text-text-primary leading-[1.04]">
                Alle deine Medien. <br className="hidden sm:inline" />
                Ein Tracker. Kein Chaos.
              </h1>

              <p className="text-sm sm:text-base text-text-muted max-w-2xl mx-auto leading-relaxed">
                Verwalte deinen gesamten Backlog lokal im Browser – ohne Account-Zwang, mit automatischem Sequel Radar,
                Steam/PSN/GOG-Abgleich und Import für Letterboxd, IMDb, Goodreads &amp; AniList.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-sm shadow-sm transition-all active:scale-95"
                >
                  <span>Meine Sammlung öffnen</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/stats"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-surface hover:bg-surfaceHover border border-border text-text-primary font-semibold text-sm transition-all"
                >
                  <BarChart3 className="w-4 h-4 text-sky-700 dark:text-sky-400" />
                  <span>Statistiken ansehen</span>
                </Link>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4 pt-3 text-xs text-text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  Keine Registrierung nötig
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Cloud className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
                  Optionaler verschlüsselter Sync
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-purple-700 dark:text-purple-400" />
                  Daten gehören dir (JSON-Export jederzeit)
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 5 Categories */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 space-y-8">
          <div className="text-center space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-text-primary">
              Spezialisiert auf fünf Medienwelten
            </h2>
            <p className="text-xs sm:text-sm text-text-muted">
              Jede Kategorie bringt eigene Einheiten, Filter und Metadaten-Quellen mit.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {CATEGORIES.map((cat) => (
              <div
                key={cat.label}
                className="p-5 rounded-2xl bg-surface border border-border space-y-3 hover:border-primary/40 transition-colors"
              >
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${cat.tone}`}>
                  {cat.icon}
                </div>
                <h3 className="text-sm font-bold text-text-primary">{cat.label}</h3>
                <p className="text-xs text-text-muted leading-relaxed">{cat.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="border-t border-border bg-surface/60">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-10">
            <div className="text-center space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-text-primary">
                Durchdachte Werkzeuge für große Sammlungen
              </h2>
              <p className="text-xs sm:text-sm text-text-muted">
                Vom schnellen{' '}
                <span className="whitespace-nowrap">
                  <kbd className="px-1.5 py-0.5 rounded bg-surface border border-border font-mono text-[11px] font-bold text-text-primary">
                    +1
                  </kbd>
                  -Klick
                </span>{' '}
                bis zur detaillierten Auswertung.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {FEATURES.map((feat) => (
                <div
                  key={feat.title}
                  className="p-6 rounded-2xl bg-surface border border-border space-y-2.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-background border border-border flex items-center justify-center">
                    {feat.icon}
                  </div>
                  <h3 className="text-sm font-bold text-text-primary">{feat.title}</h3>
                  <p className="text-xs text-text-muted leading-relaxed">{feat.description}</p>
                </div>
              ))}
            </div>

            {/* Bottom CTA */}
            <div className="p-8 rounded-3xl bg-surface border border-border text-center space-y-4">
              <h3 className="text-xl font-bold text-text-primary">Bereit für mehr Überblick?</h3>
              <p className="text-xs sm:text-sm text-text-muted max-w-lg mx-auto">
                Starte direkt in deiner lokalen Sammlung oder importiere deine bestehenden Listen in wenigen Sekunden.
              </p>
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs shadow-sm transition-all active:scale-95"
              >
                <span>Jetzt zu OmniList</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <LegalFooter />
    </div>
  );
}
