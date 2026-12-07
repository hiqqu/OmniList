'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Sun,
  Moon,
  Monitor,
  Check,
  Radar,
  Contrast,
} from 'lucide-react';
import { useTheme, ThemeMode } from '@/context/ThemeContext';
import { LegalFooter } from '@/components/LegalFooter';
import { cn } from '@/lib/utils';

const THEME_OPTIONS: {
  id: ThemeMode;
  title: string;
  subtitle: string;
  description: string;
  swatches: [string, string, string];
  icon: React.ReactNode;
}[] = [
  {
    id: 'light',
    title: 'Helles Design',
    subtitle: 'Tageslicht & Editorial',
    description: 'Heller Hintergrund mit klarem Dunkelgrau-Kontrast und ruhigen Kartenflächen für helle Umgebungen.',
    swatches: ['#f3f3f3', '#ffffff', '#27272a'],
    icon: <Sun className="w-5 h-5" />,
  },
  {
    id: 'dark',
    title: 'Dunkles Design',
    subtitle: 'Hoher Kontrast bei Nacht',
    description: 'Tiefdunkler Hintergrund mit klar abgesetzten Karten, heller Schrift und Lime-Akzent.',
    swatches: ['#0a0a0a', '#141414', '#c8e636'],
    icon: <Moon className="w-5 h-5" />,
  },
  {
    id: 'system',
    title: 'System',
    subtitle: 'Automatisch wie dein Gerät',
    description: 'Folgt automatisch der Hell-/Dunkel-Einstellung deines Betriebssystems.',
    swatches: ['#f3f3f3', '#0a0a0a', '#c8e636'],
    icon: <Monitor className="w-5 h-5" />,
  },
];

export default function DarkModePage() {
  const { mode, resolvedTheme, setMode, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-background text-text-primary flex flex-col">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-md border-b border-border px-4 sm:px-6 py-3.5">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <Link
            href="/sammlung"
            className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-text-muted hover:text-text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Zurück zur Sammlung</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-surface border border-border text-[11px] font-semibold text-text-muted">
              <Contrast className="w-3.5 h-3.5 text-text-primary" />
              <span className="sm:hidden">{resolvedTheme === 'dark' ? 'Dunkel' : 'Hell'}</span>
              <span className="hidden sm:inline">Aktiv: {resolvedTheme === 'dark' ? 'Dunkles Design' : 'Helles Design'}</span>
            </span>

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-0 px-3.5 py-1.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition-all active:scale-95"
            >
              {resolvedTheme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" />
                  <span>Zu Hell wechseln</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  <span>Zu Dunkel wechseln</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        {/* Hero */}
        <section className="p-6 sm:p-8 rounded-3xl bg-surface border border-border space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent text-accent-foreground text-[11px] font-bold uppercase tracking-wider">
            OmniList Darstellung
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-text-primary leading-none">
            Erscheinungsbild &amp; Kontrast
          </h1>
          <p className="text-sm text-text-muted max-w-2xl leading-relaxed">
            Wähle zwischen hellem Design, dunklem Design oder automatischer System-Anpassung. Deine Auswahl wird lokal
            im Browser gespeichert und ohne Flackern beim Laden angewendet.
          </p>
        </section>

        {/* 3-Way Theme Selector */}
        <section aria-labelledby="theme-modes-heading" className="space-y-4">
          <h2
            id="theme-modes-heading"
            className="font-display text-2xl font-extrabold uppercase tracking-tight text-text-primary"
          >
            Darstellungsmodus wählen
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {THEME_OPTIONS.map((opt) => {
              const isSelected = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMode(opt.id)}
                  aria-pressed={isSelected}
                  className={cn(
                    'p-5 rounded-2xl border text-left transition-all flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                    isSelected
                      ? 'bg-surface border-primary ring-2 ring-primary/20 shadow-sm'
                      : 'bg-surface/70 border-border hover:border-text-muted/60 hover:bg-surface'
                  )}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={cn(
                          'w-10 h-10 rounded-xl flex items-center justify-center border',
                          isSelected
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-background text-text-primary border-border'
                        )}
                      >
                        {opt.icon}
                      </div>

                      {isSelected && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent text-accent-foreground text-[11px] font-bold">
                          <Check className="w-3 h-3 stroke-[3]" />
                          <span>Aktiv</span>
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="font-display text-xl font-extrabold uppercase tracking-tight text-text-primary leading-none">
                        {opt.title}
                      </h3>
                      <p className="text-[11px] text-text-muted mt-1">{opt.subtitle}</p>
                    </div>

                    <p className="text-xs text-text-muted leading-relaxed">{opt.description}</p>
                  </div>

                  {/* Color Swatches */}
                  <div className="flex items-center gap-2 pt-3 border-t border-border">
                    {opt.swatches.map((hex, idx) => (
                      <span
                        key={idx}
                        aria-hidden="true"
                        className="w-5 h-5 rounded-full border border-border ring-1 ring-black/15 dark:ring-white/20 inline-block"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Live Preview */}
        <section aria-labelledby="theme-preview-heading" className="p-6 rounded-3xl bg-surface border border-border space-y-4">
          <h2
            id="theme-preview-heading"
            className="font-display text-xl font-extrabold uppercase tracking-tight text-text-primary"
          >
            Vorschau
          </h2>

          <div className="p-4 rounded-2xl bg-background border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0a0a0a] text-[#c8e636] border border-border flex items-center justify-center shrink-0">
                <Radar className="w-5 h-5" />
              </div>
              <div>
                <div className="font-display text-lg font-extrabold uppercase text-text-primary leading-none">
                  Sequel Radar
                </div>
                <div className="text-xs text-text-muted mt-0.5">3 neue Fortsetzungen erkannt</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-accent text-accent-foreground text-xs font-bold">
                +3 NEU
              </span>
              <Link
                href="/sammlung"
                className="px-4 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition-all"
              >
                Zur Sammlung
              </Link>
            </div>
          </div>
        </section>
      </main>

      <LegalFooter />
    </div>
  );
}
