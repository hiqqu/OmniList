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
  Sparkles,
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
    title: 'Dayos Light',
    subtitle: 'Off-White Editorial',
    description: 'Helles #f3f3f3-Canvas mit reinem #000000-Kontrast und verdichteter Typografie.',
    swatches: ['#f3f3f3', '#ffffff', '#000000'],
    icon: <Sun className="w-5 h-5" />,
  },
  {
    id: 'dark',
    title: 'Dayos Dark',
    subtitle: 'Obsidian High-Contrast',
    description: 'Tiefschwarzes #0a0a0a-Canvas mit #141414-Cards, #f3f3f3-Text und #c8e636-Akzent.',
    swatches: ['#0a0a0a', '#141414', '#c8e636'],
    icon: <Moon className="w-5 h-5" />,
  },
  {
    id: 'system',
    title: 'System',
    subtitle: 'OS-Synchronisation',
    description: 'Folgt automatisch der Hell-/Dunkel-Einstellung deines Betriebssystems.',
    swatches: ['#f3f3f3', '#0a0a0a', '#c8e636'],
    icon: <Monitor className="w-5 h-5" />,
  },
];

const ACTIVE_TOKENS = [
  { token: '--bg-canvas', label: 'Canvas', light: '#f3f3f3', dark: '#0a0a0a' },
  { token: '--bg-surface', label: 'Surface / Cards', light: '#ffffff', dark: '#141414' },
  { token: '--bg-surface-hover', label: 'Surface Hover', light: '#e7e7e7', dark: '#1f1f1f' },
  { token: '--border-subtle', label: 'Border', light: '#d4d4d4', dark: '#2a2a2a' },
  { token: '--text-primary', label: 'Text Primary', light: '#000000', dark: '#f3f3f3' },
  { token: '--color-accent', label: 'Dayos Lime Accent', light: '#c8e636', dark: '#c8e636' },
];

export default function DarkModePage() {
  const { mode, resolvedTheme, setMode, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-background text-text-primary flex flex-col">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-md border-b border-border px-4 sm:px-6 py-3.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-text-muted hover:text-text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Zurück zur Sammlung</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface border border-border text-[11px] font-mono text-text-muted">
              <Contrast className="w-3.5 h-3.5 text-text-primary" />
              <span>Aktiv: {resolvedTheme === 'dark' ? 'Dayos Dark' : 'Dayos Light'}</span>
            </span>

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition-all active:scale-95"
            >
              {resolvedTheme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" />
                  <span>Zu Light wechseln</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  <span>Zu Dark wechseln</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        {/* Hero */}
        <section className="p-6 sm:p-8 rounded-3xl bg-surface border border-border space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent text-accent-foreground text-[11px] font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Dayos Erscheinungsbild</span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-text-primary leading-none">
            Dark Mode &amp; Kontrast-Steuerung
          </h1>
          <p className="text-sm text-text-muted max-w-2xl leading-relaxed">
            Wähle zwischen dem hellen Dayos-Editorial-Modus, dem tiefschwarzen Dayos Dark Mode oder der automatischen
            System-Synchronisation. Deine Auswahl wird lokal gespeichert und ohne Flackern beim Laden angewendet.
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
                    'p-5 rounded-2xl border text-left transition-all flex flex-col justify-between gap-4',
                    isSelected
                      ? 'bg-surface border-primary ring-2 ring-primary/20 shadow-sm'
                      : 'bg-surface/70 border-border hover:border-primary hover:bg-surface'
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
                      <p className="text-[11px] font-mono text-text-muted mt-1">{opt.subtitle}</p>
                    </div>

                    <p className="text-xs text-text-muted leading-relaxed">{opt.description}</p>
                  </div>

                  {/* Color Swatches */}
                  <div className="flex items-center gap-2 pt-3 border-t border-border">
                    {opt.swatches.map((hex, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <span
                          className="w-4 h-4 rounded-full border border-border inline-block"
                          style={{ backgroundColor: hex }}
                        />
                        <span className="text-[10px] font-mono text-text-muted">{hex}</span>
                      </div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Live Preview & Token Matrix */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Live Preview */}
          <div className="p-6 rounded-3xl bg-surface border border-border space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold uppercase tracking-tight text-text-primary">
                Live-Vorschau
              </h2>
              <span className="text-[11px] font-mono text-text-muted">
                {resolvedTheme === 'dark' ? 'html.dark' : ':root'}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-background border border-border space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#0a0a0a] text-[#c8e636] border border-border flex items-center justify-center">
                    <Radar className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-display text-lg font-extrabold uppercase text-text-primary leading-none">
                      Sequel Radar
                    </div>
                    <div className="text-xs text-text-muted mt-0.5">3 neue Fortsetzungen erkannt</div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-accent text-accent-foreground text-xs font-bold">
                  +3 NEU
                </span>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="px-4 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition-all"
                >
                  Modus umschalten
                </button>
                <Link
                  href="/"
                  className="px-4 py-2 rounded-full bg-surface hover:bg-surfaceHover text-text-primary border border-border text-xs font-bold transition-all"
                >
                  Zur Sammlung
                </Link>
              </div>
            </div>
          </div>

          {/* Token Reference */}
          <div className="p-6 rounded-3xl bg-surface border border-border space-y-4">
            <h2 className="font-display text-xl font-extrabold uppercase tracking-tight text-text-primary">
              Aktive Farb-Tokens
            </h2>
            <div className="divide-y divide-border">
              {ACTIVE_TOKENS.map((item) => {
                const currentHex = resolvedTheme === 'dark' ? item.dark : item.light;
                return (
                  <div key={item.token} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-semibold text-text-primary">{item.label}</div>
                      <div className="font-mono text-[11px] text-text-muted">{item.token}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-4 h-4 rounded-full border border-border inline-block"
                        style={{ backgroundColor: currentHex }}
                      />
                      <span className="font-mono text-[11px] text-text-primary">{currentHex}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <LegalFooter />
    </div>
  );
}
