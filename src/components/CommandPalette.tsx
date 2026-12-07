'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  X,
  Plus,
  Radar,
  BarChart3,
  Cloud,
  Trash2,
  Library,
  ArrowRight,
  Film,
  Tv,
  Sparkles,
  BookOpen,
  Gamepad2,
  Sun,
  Moon,
  Monitor,
  HelpCircle,
} from 'lucide-react';
import { MediaItem, MediaType } from '@/types/media';
import { getMediaTypeBadge, cn } from '@/lib/utils';
import { navigateWithViewTransition } from '@/lib/view-transitions';
import { useFocusTrap } from '@/lib/use-focus-trap';
import { useTheme } from '@/context/ThemeContext';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  media: MediaItem[];
  onSelectType: (type: MediaType | 'all') => void;
  onSelectView: (view: 'dashboard' | 'sequel_radar') => void;
  onOpenAddModal: (query?: string) => void;
  onOpenSyncModal: () => void;
  onOpenTrashModal: () => void;
  onOpenHelpModal?: () => void;
}

interface CommandAction {
  id: string;
  group: 'Deine Sammlung' | 'Aktionen' | 'Kategorien' | 'Darstellung';
  label: string;
  subtitle?: string;
  icon: React.ReactNode;
  badge?: string;
  run: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  media,
  onSelectType,
  onSelectView,
  onOpenAddModal,
  onOpenSyncModal,
  onOpenTrashModal,
  onOpenHelpModal,
}) => {
  const router = useRouter();
  const { resolvedTheme, toggleTheme, setMode } = useTheme();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogTrapRef = useFocusTrap<HTMLDivElement>(isOpen);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const commands = useMemo<CommandAction[]>(() => {
    const q = query.trim().toLowerCase();
    const list: CommandAction[] = [];

    // 1. Matching Library Media Items
    const matchingItems = q
      ? media
          .filter(
            (m) =>
              m.title.toLowerCase().includes(q) ||
              m.creator?.toLowerCase().includes(q) ||
              m.genres?.some((g) => g.toLowerCase().includes(q)) ||
              m.customLists?.some((l) => l.toLowerCase().includes(q))
          )
          .slice(0, 7)
      : media.slice(0, 4);

    for (const item of matchingItems) {
      const badge = getMediaTypeBadge(item.type);
      list.push({
        id: `item:${item.id}`,
        group: 'Deine Sammlung',
        label: item.title,
        subtitle: item.creator || badge.label,
        badge: badge.label,
        icon: <ArrowRight className="w-4 h-4 text-text-muted" />,
        run: () => {
          onClose();
          navigateWithViewTransition(router, `/media/${encodeURIComponent(item.id)}`);
        },
      });
    }

    // 2. Catalog Search Action if query typed
    if (q.length > 0) {
      list.push({
        id: 'action:catalog-search',
        group: 'Aktionen',
        label: `Im Online-Katalog nach "${query.trim()}" suchen`,
        subtitle: 'Neues Medium aus API/Katalog hinzufügen',
        icon: <Plus className="w-4 h-4 text-purple-600 dark:text-purple-400" />,
        run: () => {
          const text = query.trim();
          onClose();
          onOpenAddModal(text);
        },
      });
    }

    // 3. Static Navigation & Filter Commands
    const quickActions: CommandAction[] = [
      {
        id: 'nav:add',
        group: 'Aktionen',
        label: 'Neues Medium hinzufügen',
        subtitle: 'Katalogsuche öffnen',
        icon: <Plus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
        run: () => {
          onClose();
          onOpenAddModal();
        },
      },
      {
        id: 'nav:stats',
        group: 'Aktionen',
        label: 'Statistiken & Auswertung öffnen',
        subtitle: 'Spielzeit, Seiten, Abschlussquote & Top-Genres',
        icon: <BarChart3 className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
        run: () => {
          onClose();
          router.push('/stats');
        },
      },
      {
        id: 'nav:radar',
        group: 'Aktionen',
        label: 'Sequel Radar anzeigen',
        subtitle: 'Neue Fortsetzungen & Staffeln prüfen',
        icon: <Radar className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
        run: () => {
          onClose();
          onSelectView('sequel_radar');
        },
      },
      {
        id: 'nav:sync',
        group: 'Aktionen',
        label: 'Geräte-Sync, Gaming & Import',
        subtitle: 'Cloud-Backup, Steam/PSN/GOG, Letterboxd/IMDb/Goodreads',
        icon: <Cloud className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
        run: () => {
          onClose();
          onOpenSyncModal();
        },
      },
      {
        id: 'nav:trash',
        group: 'Aktionen',
        label: 'Papierkorb öffnen',
        subtitle: 'Gelöschte Einträge wiederherstellen',
        icon: <Trash2 className="w-4 h-4 text-text-muted" />,
        run: () => {
          onClose();
          onOpenTrashModal();
        },
      },
      {
        id: 'filter:all',
        group: 'Kategorien',
        label: 'Alle Medien anzeigen',
        icon: <Library className="w-4 h-4 text-text-primary" />,
        run: () => {
          onClose();
          onSelectView('dashboard');
          onSelectType('all');
        },
      },
      {
        id: 'filter:movie',
        group: 'Kategorien',
        label: 'Kategorie: Filme',
        icon: <Film className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
        run: () => {
          onClose();
          onSelectView('dashboard');
          onSelectType('movie');
        },
      },
      {
        id: 'filter:show',
        group: 'Kategorien',
        label: 'Kategorie: Serien',
        icon: <Tv className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
        run: () => {
          onClose();
          onSelectView('dashboard');
          onSelectType('show');
        },
      },
      {
        id: 'filter:anime',
        group: 'Kategorien',
        label: 'Kategorie: Anime',
        icon: <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
        run: () => {
          onClose();
          onSelectView('dashboard');
          onSelectType('anime');
        },
      },
      {
        id: 'filter:book',
        group: 'Kategorien',
        label: 'Kategorie: Bücher',
        icon: <BookOpen className="w-4 h-4 text-orange-600 dark:text-orange-400" />,
        run: () => {
          onClose();
          onSelectView('dashboard');
          onSelectType('book');
        },
      },
      {
        id: 'filter:game',
        group: 'Kategorien',
        label: 'Kategorie: Videospiele',
        icon: <Gamepad2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />,
        run: () => {
          onClose();
          onSelectView('dashboard');
          onSelectType('game');
        },
      },
      {
        id: 'action:theme',
        group: 'Darstellung',
        label: resolvedTheme === 'dark' ? 'Zum hellen Design wechseln' : 'Zum dunklen Design wechseln',
        subtitle: 'Erscheinungsbild umschalten',
        icon: resolvedTheme === 'dark' ? <Sun className="w-4 h-4 text-amber-600 dark:text-amber-400" /> : <Moon className="w-4 h-4 text-text-primary" />,
        run: () => {
          toggleTheme();
          onClose();
        },
      },
      {
        id: 'action:theme-system',
        group: 'Darstellung',
        label: 'Systemdesign verwenden',
        subtitle: 'Automatisch der Geräte-Einstellung folgen',
        icon: <Monitor className="w-4 h-4 text-text-muted" />,
        run: () => {
          setMode('system');
          onClose();
        },
      },
      {
        id: 'nav:help',
        group: 'Darstellung',
        label: 'Hilfe & Tastenkürzel',
        subtitle: 'Tastenkürzel, Sequel Radar, Live-Service & Sync-Codes erklärt',
        icon: <HelpCircle className="w-4 h-4 text-text-muted" />,
        run: () => {
          onClose();
          if (onOpenHelpModal) {
            onOpenHelpModal();
          } else {
            router.push('/');
          }
        },
      },
    ];

    for (const qa of quickActions) {
      if (
        !q ||
        qa.label.toLowerCase().includes(q) ||
        qa.subtitle?.toLowerCase().includes(q)
      ) {
        list.push(qa);
      }
    }

    return list;
  }, [query, media, onClose, router, onOpenAddModal, onOpenSyncModal, onOpenTrashModal, onOpenHelpModal, onSelectType, onSelectView, resolvedTheme, toggleTheme, setMode]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const activeEl = document.querySelector('#command-palette-listbox [aria-selected="true"]');
    if (activeEl instanceof HTMLElement) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (commands.length > 0 ? (prev + 1) % commands.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (commands.length > 0 ? (prev - 1 + commands.length) % commands.length : 0));
      } else if (e.key === 'Enter' && commands[selectedIndex]) {
        e.preventDefault();
        commands[selectedIndex].run();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, commands, selectedIndex, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-3 sm:px-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogTrapRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Schnellbefehle und Navigation"
        className="dialog-morph-surface w-full max-w-xl bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-background">
          <Search className="w-4 h-4 text-text-muted shrink-0" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={isOpen}
            aria-controls="command-palette-listbox"
            aria-activedescendant={
              commands[selectedIndex] ? `cmd-opt-${commands[selectedIndex].id}` : undefined
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Medien oder Befehle suchen…"
            aria-label="Schnellbefehle durchsuchen"
            className="flex-1 bg-transparent text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 rounded-md px-1"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-surfaceHover transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          id="command-palette-listbox"
          role="listbox"
          aria-label="Befehle und Treffer"
          className="max-h-[380px] overflow-y-auto p-2 space-y-0.5"
        >
          {commands.length === 0 ? (
            <div className="p-6 text-center text-xs text-text-muted">Keine passenden Befehle gefunden.</div>
          ) : (
            (() => {
              const groupOrder: CommandAction['group'][] = [
                'Deine Sammlung',
                'Aktionen',
                'Kategorien',
                'Darstellung',
              ];
              return groupOrder
                .map((gName) => ({
                  name: gName,
                  items: commands
                    .map((cmd, idx) => ({ cmd, idx }))
                    .filter((entry) => entry.cmd.group === gName),
                }))
                .filter((g) => g.items.length > 0)
                .map((g) => (
                  <div key={g.name} role="group" aria-label={g.name} className="pt-1 first:pt-0">
                    <div className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-text-muted">
                      {g.name}
                    </div>
                    <div className="space-y-0.5">
                      {g.items.map(({ cmd, idx }) => (
                        <button
                          id={`cmd-opt-${cmd.id}`}
                          key={cmd.id}
                          type="button"
                          tabIndex={-1}
                          role="option"
                          aria-selected={idx === selectedIndex}
                          onClick={cmd.run}
                          onMouseEnter={() => setSelectedIndex(idx)}
                          className={cn(
                            'w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left transition-colors',
                            idx === selectedIndex
                              ? 'bg-primary text-primary-foreground'
                              : 'text-text-primary hover:bg-surfaceHover'
                          )}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-background border border-border flex items-center justify-center shrink-0">
                              {cmd.icon}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">{cmd.label}</div>
                              {cmd.subtitle && (
                                <div
                                  className={cn(
                                    'text-[11px] truncate',
                                    idx === selectedIndex ? 'text-primary-foreground/80' : 'text-text-muted'
                                  )}
                                >
                                  {cmd.subtitle}
                                </div>
                              )}
                            </div>
                          </div>
                          {cmd.badge && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-background text-text-muted border border-border shrink-0">
                              {cmd.badge}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                ));
            })()
          )}
        </div>

        <div className="hidden sm:flex px-4 py-2 border-t border-border bg-background items-center justify-between text-[10px] text-text-muted gap-2">
          <span>↑↓ navigieren • Enter öffnen • Esc schließen</span>
          <span className="font-mono shrink-0">/ Suche • Strg+K Palette</span>
        </div>
      </div>
    </div>
  );
};
