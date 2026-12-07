import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Scale, AlertCircle } from 'lucide-react';
import { LegalFooter } from '@/components/LegalFooter';

export default function ImpressumPage() {
  return (
    <div className="min-h-screen bg-background text-text-primary flex flex-col">
      <header className="sticky top-0 z-30 bg-background/90 backdrop-blur-md border-b border-border px-4 sm:px-6 h-14 flex items-center">
        <div className="max-w-4xl mx-auto w-full flex items-center justify-between gap-3">
          <Link
            href="/sammlung"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface hover:bg-surfaceHover border border-border text-xs font-bold text-text-primary hover:text-text-primary transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Zur Sammlung</span>
          </Link>
          <Link href="/" className="text-xs font-semibold text-text-muted hover:text-text-primary transition-colors">
            Über OmniList
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center text-text-primary">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-text-primary">Impressum</h1>
            <p className="text-xs text-text-muted">Angaben gemäß § 5 DDG (Digitale-Dienste-Gesetz)</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
          <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong>Hinweis vor Veröffentlichung:</strong> Bitte ersetze alle Angaben in eckigen Klammern (
            <code className="font-mono">[...]</code>) in{' '}
            <code className="font-mono">src/app/impressum/page.tsx</code> durch deine eigenen Kontaktdaten.
          </div>
        </div>

        <div className="p-6 sm:p-8 rounded-3xl bg-surface border border-border space-y-6 text-sm text-text-primary leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-text-primary">Anbieter / Betreiber</h2>
            <p>
              <strong>[Vorname Nachname / Unternehmensname]</strong>
              <br />
              [Straße und Hausnummer]
              <br />
              [PLZ Ort]
              <br />
              [Land, z. B. Deutschland]
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-text-primary">Kontakt</h2>
            <p>
              E-Mail: <span className="font-mono text-text-primary">[deine@email-adresse.de]</span>
              <br />
              Telefon: <span className="text-text-muted">[+49 ... optional]</span>
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-text-primary">
              Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV
            </h2>
            <p>
              [Vorname Nachname]
              <br />
              [Anschrift wie oben]
            </p>
          </section>

          <section className="space-y-2 pt-2 border-t border-border">
            <h2 className="text-base font-bold text-text-primary">Haftung für Inhalte &amp; externe Links</h2>
            <p className="text-xs text-text-muted">
              OmniList ist eine Webanwendung zur Verwaltung persönlicher Medienlisten. Die dargestellten Metadaten,
              Coverbilder, Bewertungen und Links werden teilweise aus externen Katalogen und öffentlichen
              Schnittstellen (z. B. AniList, Open Library, Google Books, TVmaze, OMDb, TMDB, Wikipedia, Lutris, Steam,
              PlayStation Network, GOG.com) abgerufen. Für die Inhalte verlinkter externer Seiten sind ausschließlich
              deren jeweilige Betreiber verantwortlich.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-text-primary">Urheberrecht</h2>
            <p className="text-xs text-text-muted">
              Alle im Zusammenhang mit Filmen, Serien, Anime, Büchern und Videospielen angezeigten Titel, Marken, Logos
              und Coverbilder gehören den jeweiligen Rechteinhabern.
            </p>
          </section>
        </div>
      </main>

      <LegalFooter />
    </div>
  );
}
