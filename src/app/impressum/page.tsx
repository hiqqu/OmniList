import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Scale, AlertCircle } from 'lucide-react';
import { LegalFooter } from '@/components/LegalFooter';

export default function ImpressumPage() {
  return (
    <div className="min-h-screen bg-[#0F1117] text-[#F1F3F7] flex flex-col">
      <header className="sticky top-0 z-30 bg-[#0F1117]/90 backdrop-blur-md border-b border-[#282D37] px-4 sm:px-6 h-14 flex items-center">
        <div className="max-w-4xl mx-auto w-full flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#181B22] hover:bg-[#212631] border border-[#282D37] text-xs font-bold text-zinc-300 hover:text-white transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Zur App</span>
          </Link>
          <Link href="/welcome" className="text-xs font-semibold text-zinc-400 hover:text-white transition-colors">
            Über OmniList
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#181B22] border border-[#282D37] flex items-center justify-center text-zinc-300">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F1F3F7]">Impressum</h1>
            <p className="text-xs text-zinc-400">Angaben gemäß § 5 DDG (Digitale-Dienste-Gesetz)</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-xs text-amber-200 leading-relaxed">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong>Hinweis vor Veröffentlichung:</strong> Bitte ersetze alle Angaben in eckigen Klammern (
            <code className="font-mono">[...]</code>) in{' '}
            <code className="font-mono">src/app/impressum/page.tsx</code> durch deine eigenen Kontaktdaten.
          </div>
        </div>

        <div className="p-6 sm:p-8 rounded-3xl bg-[#181B22] border border-[#282D37] space-y-6 text-sm text-zinc-300 leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#F1F3F7]">Anbieter / Betreiber</h2>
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
            <h2 className="text-base font-bold text-[#F1F3F7]">Kontakt</h2>
            <p>
              E-Mail: <span className="font-mono text-zinc-200">[deine@email-adresse.de]</span>
              <br />
              Telefon: <span className="text-zinc-400">[+49 ... optional]</span>
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#F1F3F7]">
              Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV
            </h2>
            <p>
              [Vorname Nachname]
              <br />
              [Anschrift wie oben]
            </p>
          </section>

          <section className="space-y-2 pt-2 border-t border-[#282D37]">
            <h2 className="text-base font-bold text-[#F1F3F7]">Haftung für Inhalte &amp; externe Links</h2>
            <p className="text-xs text-zinc-400">
              OmniList ist eine Webanwendung zur Verwaltung persönlicher Medienlisten. Die dargestellten Metadaten,
              Coverbilder, Bewertungen und Links werden teilweise aus externen Katalogen und öffentlichen
              Schnittstellen (z. B. AniList, Open Library, Google Books, TVmaze, OMDb, TMDB, Wikipedia, Lutris, Steam,
              PlayStation Network, GOG.com) abgerufen. Für die Inhalte verlinkter externer Seiten sind ausschließlich
              deren jeweilige Betreiber verantwortlich.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#F1F3F7]">Urheberrecht</h2>
            <p className="text-xs text-zinc-400">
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
