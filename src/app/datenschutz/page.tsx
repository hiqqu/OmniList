import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck, AlertCircle } from 'lucide-react';
import { LegalFooter } from '@/components/LegalFooter';

export default function DatenschutzPage() {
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
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-text-primary">
              Datenschutzerklärung (DSGVO)
            </h1>
            <p className="text-xs text-text-muted">Informationen zur Verarbeitung personenbezogener Daten</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
          <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong>Hinweis vor Veröffentlichung:</strong> Bitte ergänze die Platzhalter (
            <code className="font-mono">[...]</code>) in{' '}
            <code className="font-mono">src/app/datenschutz/page.tsx</code> mit den Angaben zum Betreiber und zum
            verwendeten Hosting-Anbieter.
          </div>
        </div>

        <div className="p-6 sm:p-8 rounded-3xl bg-surface border border-border space-y-6 text-xs sm:text-sm text-text-primary leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-text-primary">1. Verantwortlicher (Art. 4 Nr. 7 DSGVO)</h2>
            <p className="text-text-muted">
              [Vorname Nachname / Unternehmensname]
              <br />
              [Straße und Hausnummer], [PLZ Ort], [Land]
              <br />
              E-Mail: <span className="font-mono text-text-primary">[deine@email-adresse.de]</span>
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-text-primary">
              2. Grundsatz: Lokale Speicherung im Browser (<code className="font-mono">localStorage</code>)
            </h2>
            <p className="text-text-muted">
              OmniList funktioniert ohne Benutzerkonto und speichert deine Mediensammlung, Bewertungen, Notizen,
              Tagebuch-Daten, eigenen Listen, den Papierkorb sowie optional hinterlegte Gaming-Zugangsdaten
              (Steam-ID, PSN NPSSO-Token, GOG-Token) standardmäßig <strong>ausschließlich lokal</strong> im{' '}
              <code className="font-mono text-text-primary">localStorage</code> deines Endgeräts (Art. 6 Abs. 1 lit. b bzw.
              lit. f DSGVO – Bereitstellung der App-Funktion). Diese Daten werden ohne dein aktives Zutun nicht an
              Dritte übertragen. Du kannst sie jederzeit über die App zurücksetzen oder im Browser löschen.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-text-primary">
              3. Optionaler Geräte-Sync (<code className="font-mono">/api/sync</code>)
            </h2>
            <p className="text-text-muted">
              Wenn du aktiv die Funktion <strong>„Geräte-Sync &amp; Cloud-Backup“</strong> nutzt, wird dein
              Export-Stand unter dem von dir gewählten Sync-Code auf dem konfigurierten Sync-Server bzw.
              Cloud-Speicher abgelegt, damit du ihn auf einem anderen Gerät wieder abrufen kannst (Art. 6 Abs. 1 lit. a
              / lit. b DSGVO). Optional kannst du vor dem Hochladen ein eigenes Sync-Passwort vergeben; dann werden
              die Daten bereits lokal im Browser per <strong>AES-256-GCM</strong> verschlüsselt. Gaming-Zugangsdaten
              werden nur mit hochgeladen, wenn du dies explizit aktivierst.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-text-primary">
              4. Abruf externer Medien- &amp; Gaming-Schnittstellen
            </h2>
            <p className="text-text-muted">
              Wenn du im Katalog nach Titeln suchst, Metadaten anreicherst, den Sequel Radar prüfst oder einen
              Gaming-Account synchronisierst, werden die jeweiligen Suchbegriffe bzw. Account-IDs/Tokens über die
              Server-Routen der App (<code className="font-mono text-text-primary">/api/*</code>) an die benötigten
              Drittanbieter übermittelt:
            </p>
            <ul className="list-disc list-inside text-text-muted space-y-1">
              <li>Filme &amp; Serien: TMDB, OMDb, TVmaze</li>
              <li>Anime: AniList GraphQL API</li>
              <li>Bücher: Open Library, Google Books, Deutsche Nationalbibliothek (DNB)</li>
              <li>Videospiele: Wikipedia, Lutris, Steam Store / Steam Web API, RAWG, PlayStation Network, GOG.com</li>
              <li>
                Schriftarten: Google Fonts (<code className="font-mono">Barlow Condensed</code>,{' '}
                <code className="font-mono">IBM Plex Sans</code>, <code className="font-mono">JetBrains Mono</code>)
              </li>
            </ul>
            <p className="text-text-muted">
              Rechtsgrundlage ist jeweils die von dir ausgelöste Nutzung der Such- bzw. Synchronisationsfunktion (Art. 6
              Abs. 1 lit. b DSGVO) sowie beim Ausliefern der Webfonts unser berechtigtes Interesse an einer
              einheitlichen Darstellung (Art. 6 Abs. 1 lit. f DSGVO).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-text-primary">5. Server-Logfiles &amp; Hosting</h2>
            <p className="text-text-muted">
              Beim Aufruf der Website erfasst der Hosting-Anbieter <strong>[Name des Hosters, z. B. Vercel / eigener Server]</strong>{' '}
              technisch notwendige Zugriffsdaten (z. B. IP-Adresse, Zeitpunkt des Abrufs, angeforderte URL, User-Agent)
              zur Gewährleistung von Sicherheit und Stabilität (Art. 6 Abs. 1 lit. f DSGVO). Zudem wird für{' '}
              <code className="font-mono text-text-primary">POST /api/sync</code> ein kurzzeitiges IP-Rate-Limiting im
              Arbeitsspeicher geführt, um Missbrauch zu verhindern.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-text-primary">6. Deine Rechte nach der DSGVO</h2>
            <p className="text-text-muted">
              Dir stehen bei Vorliegen der gesetzlichen Voraussetzungen folgende Rechte zu: Auskunft (Art. 15 DSGVO),
              Berichtigung (Art. 16 DSGVO), Löschung (Art. 17 DSGVO), Einschränkung der Verarbeitung (Art. 18 DSGVO),
              Datenübertragbarkeit (Art. 20 DSGVO – direkt über den JSON-Export in OmniList möglich) sowie Widerspruch
              (Art. 21 DSGVO). Zudem hast du das Recht auf Beschwerde bei einer Datenschutz-Aufsichtsbehörde (Art. 77
              DSGVO).
            </p>
          </section>

          <p className="text-[11px] text-text-muted pt-2 border-t border-border">
            Stand: [Monat / Jahr]
          </p>
        </div>
      </main>

      <LegalFooter />
    </div>
  );
}
