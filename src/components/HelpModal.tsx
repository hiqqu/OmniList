'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  X,
  HelpCircle,
  Keyboard,
  Radar,
  Infinity as InfinityIcon,
  Cloud,
  ArrowUpRight,
} from 'lucide-react';
import { useFocusTrap } from '@/lib/use-focus-trap';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const GUIDES: { title: string; steps: string[] }[] = [
  { title: 'CSV/JSON importieren', steps: ['Öffne „Sync & Import“ und wähle den Tab „Backup & Import“.', 'Ziehe die Datei in das Feld oder wähle sie aus.', 'Wähle „Zusammenführen“ (behält vorhandene Einträge) oder „Ersetzen“.'] },
  { title: 'PSN verbinden (NPSSO)', steps: ['Melde dich bei playstation.com an.', 'Rufe ca.playstation.com/ca/ssocookie auf und kopiere den 64-stelligen npsso-Code.', 'Füge ihn im Tab „Gaming“ ein. Er bleibt verschlüsselt auf deinem Gerät.'] },
  { title: 'GOG verbinden', steps: ['Öffne im Tab „Gaming“ den Bereich GOG.', 'Gib deinen Benutzernamen oder den Anmelde-Code ein.', 'Starte den Abgleich.'] },
  { title: 'Buchausgaben und ISBN', steps: ['Suche das Buch im Dialog „Hinzufügen“.', 'Wähle die gewünschte Ausgabe aus der Liste.', 'Die ISBN kannst du später im Bearbeiten-Dialog ändern.'] },
  { title: 'Mehrere Einträge bearbeiten', steps: ['Schalte in der Werkzeugleiste den Auswahlmodus ein.', 'Wähle Karten aus oder nutze „Alle Treffer wählen“.', 'Setze Status, Besitz oder lösche gesammelt.'] },
  { title: 'Geräte per Sync-Code abgleichen', steps: ['Erzeuge im Tab „Cloud-Sync“ einen Sync-Code und notiere ihn.', 'Gib denselben Code auf dem anderen Gerät ein.', 'Wähle „Zusammenführen“, damit nichts verloren geht.'] },
];

const SHORTCUTS = [
  { keys: 'Strg / Cmd + K', label: 'Befehlspalette öffnen (Suche, Navigation & Aktionen)' },
  { keys: '/', label: 'Suchfeld in der Sammlung fokussieren' },
  { keys: 'N', label: 'Neues Medium hinzufügen' },
  { keys: 'Esc', label: 'Aktives Fenster, Menü oder Auswahlmodus schließen' },
];

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen);
  const [guideQuery, setGuideQuery] = useState('');
  const filteredGuides = GUIDES.filter((g) => {
    const q = guideQuery.trim().toLowerCase();
    return !q || g.title.toLowerCase().includes(q) || g.steps.some((st) => st.toLowerCase().includes(q));
  });

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-modal-title"
        className="dialog-morph-surface w-full max-w-xl bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-border bg-background flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="help-modal-title"
                className="font-display text-lg font-extrabold uppercase tracking-tight text-text-primary leading-none"
              >
                Hilfe &amp; Tastenkürzel
              </h2>
              <p className="text-[11px] text-text-muted mt-0.5">
                Schnellüberblick für OmniList im Alltag
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Hilfe schließen"
            className="w-9 h-9 rounded-full bg-surfaceHover hover:bg-border text-text-muted hover:text-text-primary flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Keyboard Shortcuts */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
              <Keyboard className="w-3.5 h-3.5 text-text-primary" />
              <span>Tastenkürzel</span>
            </h3>
            <div className="divide-y divide-border rounded-xl border border-border bg-background overflow-hidden">
              {SHORTCUTS.map((s) => (
                <div
                  key={s.keys}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="text-text-primary">{s.label}</span>
                  <kbd className="px-2 py-0.5 rounded-md bg-surface border border-border font-mono text-[11px] font-bold text-text-primary shrink-0">
                    {s.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </section>

          {/* Task Guides */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">Anleitungen</h3>
            <label htmlFor="help-guide-search" className="sr-only">Anleitungen durchsuchen</label>
            <input
              id="help-guide-search"
              type="search"
              value={guideQuery}
              onChange={(e) => setGuideQuery(e.target.value)}
              placeholder="Anleitung suchen (z. B. PSN, ISBN, Import)…"
              className="w-full bg-background border border-border focus:border-primary rounded-xl px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            />
            <div className="space-y-1.5">
              {filteredGuides.length === 0 && (
                <p className="text-xs text-text-muted px-1">Keine Anleitung gefunden.</p>
              )}
              {filteredGuides.map((g) => (
                <details key={g.title} className="group rounded-xl border border-border bg-background">
                  <summary className="cursor-pointer list-none px-3.5 py-2.5 text-xs font-bold text-text-primary flex items-center justify-between min-h-[44px] sm:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 rounded-xl">
                    {g.title}
                    <span aria-hidden="true" className="text-text-muted group-open:rotate-45 transition-transform">+</span>
                  </summary>
                  <ol className="px-3.5 pb-3 pt-0.5 list-decimal list-inside space-y-1 text-xs text-text-muted leading-relaxed">
                    {g.steps.map((st) => (<li key={st}>{st}</li>))}
                  </ol>
                </details>
              ))}
            </div>
          </section>

          {/* Core Workflows */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
              Kernfunktionen
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="p-3.5 rounded-xl bg-background border border-border space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-300">
                  <Radar className="w-3.5 h-3.5 shrink-0" />
                  <span>Sequel Radar</span>
                </div>
                <p className="text-[11px] text-text-muted leading-relaxed">
                  Prüft deine Sammlung auf neue Staffeln, Fortsetzungen und DLCs und blendet sie gesammelt ein.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-background border border-border space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-700 dark:text-cyan-300">
                  <InfinityIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>Live-Service</span>
                </div>
                <p className="text-[11px] text-text-muted leading-relaxed">
                  Endlos-Spiele ohne festes Ende. Spielzeit &amp; Erfolge werden getrackt, ohne dass ein Story-Abschluss fehlt.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-background border border-border space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <Cloud className="w-3.5 h-3.5 shrink-0" />
                  <span>Sync-Codes</span>
                </div>
                <p className="text-[11px] text-text-muted leading-relaxed">
                  Alle Daten liegen lokal. Über deinen Sync-Code (optional AES-256-verschlüsselt) gleichst du Geräte ab.
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-border bg-background flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-text-primary hover:underline"
          >
            <span>Ausführliche Produkt-Tour (Startseite)</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition-colors"
          >
            Verstanden
          </button>
        </div>
      </div>
    </div>
  );
};
