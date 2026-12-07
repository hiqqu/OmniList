'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Film,
  Tv,
  Sparkles,
  BookOpen,
  Gamepad2,
  Radar,
  Library,
  Clock,
  BookmarkCheck,
  CheckCircle2,
  PauseCircle,
  PackageCheck,
  RefreshCw,
  Cloud,
  Check,
  XCircle,
  X,
  Infinity,
  Trash2,
  BarChart3,
  ListChecks,
  Plus,
  Ban,
  ChevronDown,
  HelpCircle,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { MediaType, MediaStatus } from '@/types/media';
import { cn } from '@/lib/utils';
import { useFocusTrap } from '@/lib/use-focus-trap';
import { safeGetItem, safeSetItem } from '@/lib/storage';

const STORAGE_SIDEBAR_COLLAPSED_KEY = 'omnilist_sidebar_collapsed_v1';

interface SidebarProps {
  currentView: 'dashboard' | 'sequel_radar';
  onSelectView: (view: 'dashboard' | 'sequel_radar') => void;
  selectedType: MediaType | 'all';
  onSelectType: (type: MediaType | 'all') => void;
  activeStatuses?: MediaStatus[];
  onSelectStatus: (status: MediaStatus | 'all') => void;
  onlyOwned?: boolean;
  onToggleOnlyOwned?: () => void;
  customLists?: string[];
  activeCustomLists?: string[];
  onToggleCustomList?: (listName: string) => void;
  onCreateCustomList?: (listName: string) => void;
  onDeleteCustomList?: (listName: string) => void;
  sequelCount: number;
  totalMediaCount: number;
  trashCount?: number;
  onOpenTrashModal?: () => void;
  onOpenHelpModal?: () => void;
  isCheckingSequels: boolean;
  onCheckSequels: () => void;
  onOpenSyncModal?: () => void;
  onQuickGamingSync?: () => void;
  isQuickSyncing?: boolean;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  className?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onSelectView,
  selectedType,
  onSelectType,
  activeStatuses,
  onSelectStatus,
  onlyOwned = false,
  onToggleOnlyOwned,
  customLists = [],
  activeCustomLists = [],
  onToggleCustomList,
  onCreateCustomList,
  onDeleteCustomList,
  sequelCount,
  totalMediaCount,
  trashCount = 0,
  onOpenTrashModal,
  onOpenHelpModal,
  isCheckingSequels,
  onCheckSequels,
  onOpenSyncModal,
  onQuickGamingSync,
  isQuickSyncing = false,
  isMobileOpen = false,
  onCloseMobile,
  className,
}) => {
  const [newListName, setNewListName] = useState('');
  const [showNewListInput, setShowNewListInput] = useState(false);
  const [confirmDeleteList, setConfirmDeleteList] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const mobileDrawerRef = useFocusTrap<HTMLElement>(isMobileOpen);

  useEffect(() => {
    const saved = safeGetItem(STORAGE_SIDEBAR_COLLAPSED_KEY);
    if (saved === 'true') {
      setIsCollapsed(true);
    }
  }, []);

  const toggleCollapsed = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      safeSetItem(STORAGE_SIDEBAR_COLLAPSED_KEY, next ? 'true' : 'false');
      return next;
    });
  };

  useEffect(() => {
    if (!isMobileOpen || !onCloseMobile) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (showNewListInput) {
          setShowNewListInput(false);
          setNewListName('');
          return;
        }
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isMobileOpen, onCloseMobile, showNewListInput]);

  const handleItemClick = (action: () => void) => {
    action();
    onCloseMobile?.();
  };

  const isStatusActive = (status: MediaStatus | 'all') => {
    if (activeStatuses) {
      return status === 'all' ? activeStatuses.length === 0 : activeStatuses.includes(status);
    }
    return status === 'all';
  };

  const handleCreateListSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed || !onCreateCustomList) return;
    onCreateCustomList(trimmed);
    setNewListName('');
    setShowNewListInput(false);
  };

  const typeFilters: {
    id: MediaType | 'all';
    label: string;
    icon: React.ReactNode;
    color: string;
    activeStyle: string;
    hoverStyle: string;
  }[] = [
    {
      id: 'all',
      label: 'Alle Medien',
      icon: <Library className="w-4 h-4" />,
      color: 'text-text-muted',
      activeStyle: 'bg-surfaceHover text-text-primary border-primary/40 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-surfaceHover hover:text-text-primary',
    },
    {
      id: 'movie',
      label: 'Filme',
      icon: <Film className="w-4 h-4" />,
      color: 'text-rose-600 dark:text-rose-400',
      activeStyle: 'bg-rose-500/15 text-rose-800 dark:text-rose-200 border-rose-500/30 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300',
    },
    {
      id: 'show',
      label: 'Serien',
      icon: <Tv className="w-4 h-4" />,
      color: 'text-amber-600 dark:text-amber-400',
      activeStyle: 'bg-amber-500/15 text-amber-800 dark:text-amber-200 border-amber-500/30 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-amber-500/10 hover:text-amber-700 dark:hover:text-amber-300',
    },
    {
      id: 'anime',
      label: 'Anime',
      icon: <Sparkles className="w-4 h-4" />,
      color: 'text-sky-600 dark:text-sky-400',
      activeStyle: 'bg-sky-500/15 text-sky-800 dark:text-sky-200 border-sky-500/30 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-sky-500/10 hover:text-sky-700 dark:hover:text-sky-300',
    },
    {
      id: 'book',
      label: 'Bücher',
      icon: <BookOpen className="w-4 h-4" />,
      color: 'text-orange-600 dark:text-orange-400',
      activeStyle: 'bg-orange-500/15 text-orange-800 dark:text-orange-200 border-orange-500/30 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-orange-500/10 hover:text-orange-700 dark:hover:text-orange-300',
    },
    {
      id: 'game',
      label: 'Videospiele',
      icon: <Gamepad2 className="w-4 h-4" />,
      color: 'text-purple-600 dark:text-purple-400',
      activeStyle: 'bg-purple-500/15 text-purple-800 dark:text-purple-200 border-purple-500/30 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-purple-500/10 hover:text-purple-700 dark:hover:text-purple-300',
    },
  ];

  const statusFilters: {
    id: MediaStatus | 'all';
    label: string;
    icon: React.ReactNode;
    activeStyle: string;
    hoverStyle: string;
  }[] = [
    {
      id: 'all',
      label: 'Alle Status',
      icon: <Library className="w-3.5 h-3.5" />,
      activeStyle: 'bg-primary text-primary-foreground border-primary font-semibold',
      hoverStyle: 'text-text-muted hover:bg-surfaceHover hover:text-text-primary',
    },
    {
      id: 'in_progress',
      label: 'Gerade dabei',
      icon: <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />,
      activeStyle: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border-emerald-500/30 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-300',
    },
    {
      id: 'planned',
      label: 'Geplant',
      icon: <BookmarkCheck className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />,
      activeStyle: 'bg-sky-500/15 text-sky-800 dark:text-sky-200 border-sky-500/30 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-sky-500/10 hover:text-sky-700 dark:hover:text-sky-300',
    },
    {
      id: 'completed',
      label: 'Beendet',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />,
      activeStyle: 'bg-indigo-500/15 text-indigo-800 dark:text-indigo-200 border-indigo-500/30 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-indigo-500/10 hover:text-indigo-700 dark:hover:text-indigo-300',
    },
    {
      id: 'paused',
      label: 'Pausiert',
      icon: <PauseCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />,
      activeStyle: 'bg-amber-500/15 text-amber-800 dark:text-amber-200 border-amber-500/30 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-amber-500/10 hover:text-amber-700 dark:hover:text-amber-300',
    },
    {
      id: 'dropped',
      label: 'Abgebrochen',
      icon: <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />,
      activeStyle: 'bg-rose-500/15 text-rose-800 dark:text-rose-200 border-rose-500/30 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300',
    },
    {
      id: 'not_interested',
      label: 'Kein Interesse',
      icon: <Ban className="w-3.5 h-3.5 text-text-muted" />,
      activeStyle: 'bg-surfaceHover text-text-primary border-border font-semibold',
      hoverStyle: 'text-text-muted hover:bg-surfaceHover hover:text-text-primary',
    },
    {
      id: 'live_service',
      label: 'Live-Service',
      icon: <Infinity className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />,
      activeStyle: 'bg-cyan-500/15 text-cyan-800 dark:text-cyan-200 border-cyan-500/30 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-cyan-500/10 hover:text-cyan-700 dark:hover:text-cyan-300',
    },
  ];

  const renderContent = (isMobile: boolean) => {
    const collapsed = !isMobile && isCollapsed;
    const labelTransition =
      'overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-200 ease-out';
    const sectionHeaderTransition =
      'px-3 text-[11px] font-bold uppercase tracking-wider text-text-muted overflow-hidden whitespace-nowrap transition-[max-height,opacity,margin] duration-200 ease-out';

    return (
    <>
      {/* Brand Header */}
      <div className="px-4 py-4 h-[68px] border-b border-border flex items-center justify-between gap-2 shrink-0">
        <Link
          href="/"
          onClick={() => onCloseMobile?.()}
          title="Zur Startseite"
          className="flex items-center gap-3 min-w-0 hover:opacity-85 transition-opacity"
        >
          <div className="w-9 h-9 rounded-lg bg-[#0a0a0a] text-[#c8e636] border border-border flex items-center justify-center shrink-0">
            <Radar className="w-5 h-5" />
          </div>
          <div
            className={cn(
              'min-w-0',
              labelTransition,
              collapsed ? 'max-w-0 opacity-0 pointer-events-none' : 'max-w-[170px] opacity-100'
            )}
          >
            <span className="font-display text-xl font-extrabold uppercase tracking-tight text-text-primary leading-none block truncate">
              OmniList
            </span>
            <p className="text-[11px] text-text-muted mt-0.5 truncate">Medien-Tracker &amp; Radar</p>
          </div>
        </Link>

        {isMobile && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="w-9 h-9 rounded-full bg-background hover:bg-surfaceHover text-text-muted hover:text-text-primary flex items-center justify-center transition-colors border border-border shrink-0"
            title="Menü schließen"
            aria-label="Menü schließen"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden py-4 px-3 space-y-5">
        <div>
          <div
            className={cn(
              sectionHeaderTransition,
              collapsed ? 'max-h-0 opacity-0 mb-0' : 'max-h-6 opacity-100 mb-2'
            )}
            aria-hidden={collapsed}
          >
            Hauptmenü
          </div>
          <div className="space-y-1.5">
            <button
              type="button"
              aria-current={currentView === 'dashboard' ? 'page' : undefined}
              aria-label="Meine Sammlung"
              title={collapsed ? `Meine Sammlung (${totalMediaCount})` : undefined}
              onClick={() => handleItemClick(() => onSelectView('dashboard'))}
              className={cn(
                'w-full flex items-center justify-start gap-3 px-3.5 h-10 rounded-full text-sm font-bold transition-colors',
                currentView === 'dashboard'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-text-muted hover:bg-surfaceHover hover:text-text-primary'
              )}
            >
              <Library className="w-4 h-4 shrink-0" />
              <span
                className={cn(
                  'flex-1 text-left truncate',
                  labelTransition,
                  collapsed ? 'max-w-0 opacity-0' : 'max-w-[160px] opacity-100'
                )}
              >
                Meine Sammlung
              </span>
              <span
                className={cn(
                  'text-xs rounded-full font-bold tabular-nums shrink-0',
                  labelTransition,
                  collapsed
                    ? 'max-w-0 opacity-0 px-0 py-0'
                    : 'max-w-[60px] opacity-100 px-2 py-0.5',
                  currentView === 'dashboard'
                    ? 'bg-primary-foreground/15 text-primary-foreground'
                    : 'bg-background text-text-muted'
                )}
              >
                {totalMediaCount}
              </span>
            </button>

            <button
              type="button"
              aria-current={currentView === 'sequel_radar' ? 'page' : undefined}
              aria-label="Sequel Radar"
              title={collapsed ? `Sequel Radar${sequelCount > 0 ? ` (${sequelCount} neu)` : ''}` : undefined}
              onClick={() => handleItemClick(() => onSelectView('sequel_radar'))}
              className={cn(
                'w-full flex items-center justify-start gap-3 px-3.5 h-10 rounded-full text-sm font-bold transition-colors',
                currentView === 'sequel_radar'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-text-muted hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300'
              )}
            >
              <div className="relative shrink-0">
                <Radar
                  className={cn(
                    'w-4 h-4 shrink-0',
                    sequelCount > 0 && (currentView === 'sequel_radar' ? 'text-white' : 'text-rose-600')
                  )}
                />
                {sequelCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-600 motion-safe:animate-ping" />
                )}
              </div>
              <span
                className={cn(
                  'flex-1 text-left truncate',
                  labelTransition,
                  collapsed ? 'max-w-0 opacity-0' : 'max-w-[160px] opacity-100'
                )}
              >
                Sequel Radar
              </span>
              {sequelCount > 0 && (
                <span
                  className={cn(
                    'text-xs rounded-full font-bold tabular-nums shrink-0',
                    labelTransition,
                    collapsed
                      ? 'max-w-0 opacity-0 px-0 py-0'
                      : 'max-w-[72px] opacity-100 px-2 py-0.5',
                    currentView === 'sequel_radar' ? 'bg-white/20 text-white' : 'bg-rose-600 text-white'
                  )}
                >
                  {sequelCount} neu
                </span>
              )}
            </button>

            <Link
              href="/stats"
              onClick={() => onCloseMobile?.()}
              aria-label="Statistiken & Auswertung"
              title={collapsed ? 'Statistiken & Auswertung' : undefined}
              className="w-full flex items-center justify-start gap-3 px-3.5 h-9 rounded-full text-xs font-semibold text-text-muted hover:bg-surfaceHover hover:text-text-primary transition-colors"
            >
              <BarChart3 className="w-4 h-4 text-text-primary shrink-0" />
              <span
                className={cn(
                  'flex-1 truncate',
                  labelTransition,
                  collapsed ? 'max-w-0 opacity-0' : 'max-w-[170px] opacity-100'
                )}
              >
                Statistiken &amp; Auswertung
              </span>
              <span
                className={cn(
                  'text-[10px] text-text-muted shrink-0',
                  labelTransition,
                  collapsed ? 'max-w-0 opacity-0' : 'max-w-[24px] opacity-100'
                )}
              >
                &rarr;
              </span>
            </Link>
          </div>
        </div>

        {/* Medientypen Filter */}
        {currentView === 'dashboard' && totalMediaCount > 0 && (
          <div>
            <div
              className={cn(
                sectionHeaderTransition,
                collapsed ? 'max-h-0 opacity-0 mb-0' : 'max-h-6 opacity-100 mb-2'
              )}
              aria-hidden={collapsed}
            >
              Medientypen
            </div>
            <div className="space-y-1">
              {typeFilters.map((tf) => {
                const isActive = selectedType === tf.id;
                return (
                  <button
                    key={tf.id}
                    type="button"
                    aria-pressed={isActive}
                    aria-label={tf.label}
                    title={collapsed ? tf.label : undefined}
                    onClick={() => handleItemClick(() => onSelectType(tf.id))}
                    className={cn(
                      'w-full flex items-center justify-start gap-3 px-3 h-9 rounded-xl text-xs font-medium border transition-colors',
                      isActive ? tf.activeStyle : `border-transparent ${tf.hoverStyle}`
                    )}
                  >
                    <span className={cn(tf.color, 'shrink-0')}>{tf.icon}</span>
                    <span
                      className={cn(
                        'truncate',
                        labelTransition,
                        collapsed ? 'max-w-0 opacity-0' : 'max-w-[160px] opacity-100'
                      )}
                    >
                      {tf.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Custom Lists */}
        {currentView === 'dashboard' && totalMediaCount > 0 && onToggleCustomList && (
          collapsed ? (
            customLists.length > 0 && (
              <div className="pt-2 border-t border-border flex justify-center">
                <button
                  type="button"
                  onClick={toggleCollapsed}
                  title="Eigene Listen anzeigen"
                  aria-label="Eigene Listen anzeigen"
                  className="p-2.5 rounded-xl text-text-muted hover:text-text-primary hover:bg-surfaceHover transition-colors"
                >
                  <ListChecks className="w-4 h-4" />
                </button>
              </div>
            )
          ) : (
          <div>
            <div className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-text-muted flex items-center justify-between">
              <span>Eigene Listen</span>
              {onCreateCustomList && (
                <button
                  type="button"
                  onClick={() => setShowNewListInput((prev) => !prev)}
                  className="text-text-muted hover:text-text-primary p-1.5 rounded-lg hover:bg-surfaceHover transition-colors"
                  title="Neue Liste erstellen"
                  aria-label="Neue Liste erstellen"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {showNewListInput && (
              <form onSubmit={handleCreateListSubmit} className="px-2 mb-2 flex items-center gap-1.5">
                <input
                  type="text"
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.stopPropagation();
                      setShowNewListInput(false);
                      setNewListName('');
                    }
                  }}
                  aria-label="Listenname"
                  placeholder="Listenname..."
                  autoFocus
                  className="flex-1 min-w-0 bg-background border border-border focus:border-primary rounded-lg px-2.5 py-1 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                />
                <button
                  type="submit"
                  className="px-2 py-1 rounded-lg bg-primary hover:bg-primary-hover text-primary-foreground text-[11px] font-bold"
                >
                  OK
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowNewListInput(false);
                    setNewListName('');
                  }}
                  aria-label="Eingabe abbrechen"
                  className="p-1 rounded-lg text-text-muted hover:text-text-primary hover:bg-surfaceHover"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </form>
            )}

            {customLists.length > 0 && (
              <div className="space-y-1">
                {customLists.map((listName) => {
                  const isActive = activeCustomLists.includes(listName);
                  return (
                    <div key={listName} className="flex items-center gap-1 group">
                      <button
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => handleItemClick(() => onToggleCustomList(listName))}
                        className={cn(
                          'flex-1 min-w-0 flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-medium border transition-all text-left',
                          isActive
                            ? 'bg-accent/40 text-text-primary border-primary font-semibold'
                            : 'border-transparent text-text-muted hover:bg-surfaceHover hover:text-text-primary'
                        )}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <ListChecks className={cn('w-3.5 h-3.5 shrink-0', isActive ? 'text-text-primary' : 'text-text-muted')} />
                          <span className="truncate">{listName}</span>
                        </span>
                        {isActive && <Check className="w-3 h-3 text-text-primary shrink-0" />}
                      </button>
                      {onDeleteCustomList && (
                        confirmDeleteList === listName ? (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteCustomList(listName);
                                setConfirmDeleteList(null);
                              }}
                              aria-label={`Liste ${listName} endgültig löschen`}
                              className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold transition-colors"
                            >
                              Löschen?
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteList(null)}
                              aria-label="Löschen abbrechen"
                              className="p-1 rounded-lg text-text-muted hover:text-text-primary hover:bg-surfaceHover"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteList(listName)}
                            aria-label={`Liste ${listName} löschen`}
                            title={`Liste "${listName}" löschen`}
                            className="p-2 sm:p-1.5 rounded-lg text-text-muted hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-500/10 opacity-75 hover:opacity-100 focus-visible:opacity-100 transition-all shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          )
        )}
      </div>

      {/* Footer Actions */}
      <div className="border-t border-border bg-background/60 p-3 space-y-1.5 shrink-0">
        {onOpenSyncModal && (
          <button
            type="button"
            onClick={() => handleItemClick(() => onOpenSyncModal())}
            aria-label="Sync & Import"
            title={collapsed ? 'Sync & Import' : undefined}
            className="w-full flex items-center justify-start gap-2.5 px-3 h-9 rounded-full text-xs font-semibold bg-surface hover:bg-surfaceHover text-text-primary border border-border transition-colors active:scale-95"
          >
            <Cloud className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span
              className={cn(
                'truncate',
                labelTransition,
                collapsed ? 'max-w-0 opacity-0' : 'max-w-[170px] opacity-100'
              )}
            >
              Sync &amp; Import
            </span>
          </button>
        )}

        {onOpenTrashModal && (
          <button
            type="button"
            onClick={() => handleItemClick(() => onOpenTrashModal())}
            aria-label={`Papierkorb${trashCount > 0 ? ` (${trashCount})` : ''}`}
            title={collapsed ? `Papierkorb${trashCount > 0 ? ` (${trashCount})` : ''}` : 'Gelöschte Medien & Fortsetzungen anzeigen'}
            className="relative w-full flex items-center justify-start gap-2.5 px-3 h-9 rounded-full text-xs font-semibold bg-surface hover:bg-surfaceHover text-text-primary border border-border transition-colors active:scale-95"
          >
            <Trash2 className="w-3.5 h-3.5 text-text-muted shrink-0" />
            <span
              className={cn(
                'flex-1 text-left truncate',
                labelTransition,
                collapsed ? 'max-w-0 opacity-0' : 'max-w-[140px] opacity-100'
              )}
            >
              Papierkorb
            </span>
            {trashCount > 0 && (
              <span
                className={cn(
                  'rounded-full text-[10px] font-bold bg-primary text-primary-foreground tabular-nums shrink-0',
                  collapsed
                    ? 'absolute -top-1 -right-1 px-1 min-w-[16px] h-4 flex items-center justify-center'
                    : 'px-1.5 py-0.5'
                )}
              >
                {trashCount}
              </span>
            )}
          </button>
        )}

        <div className="pt-1 flex items-center justify-start gap-2 text-[11px] text-text-muted">
          {onOpenHelpModal ? (
            <button
              type="button"
              onClick={() => handleItemClick(onOpenHelpModal)}
              aria-label="Hilfe & Überblick"
              title={collapsed ? 'Hilfe & Überblick' : undefined}
              className="inline-flex items-center gap-2 hover:text-text-primary transition-colors font-medium px-3 py-1"
            >
              <HelpCircle className="w-3.5 h-3.5 shrink-0" />
              <span
                className={cn(
                  labelTransition,
                  collapsed ? 'max-w-0 opacity-0' : 'max-w-[150px] opacity-100'
                )}
              >
                Hilfe &amp; Überblick
              </span>
            </button>
          ) : (
            <Link
              href="/"
              onClick={() => onCloseMobile?.()}
              aria-label="Hilfe & Überblick"
              title={collapsed ? 'Hilfe & Überblick' : undefined}
              className="inline-flex items-center gap-2 hover:text-text-primary transition-colors font-medium px-3 py-1"
            >
              <HelpCircle className="w-3.5 h-3.5 shrink-0" />
              <span
                className={cn(
                  labelTransition,
                  collapsed ? 'max-w-0 opacity-0' : 'max-w-[150px] opacity-100'
                )}
              >
                Hilfe &amp; Überblick
              </span>
            </Link>
          )}
          {!collapsed && isMobile && (
            <>
              <span>•</span>
              <Link href="/impressum" onClick={() => onCloseMobile?.()} className="hover:text-text-primary transition-colors">
                Impressum
              </Link>
              <span>•</span>
              <Link href="/datenschutz" onClick={() => onCloseMobile?.()} className="hover:text-text-primary transition-colors">
                DSGVO
              </Link>
            </>
          )}
        </div>
      </div>
    </>
    );
  };

  return (
    <>
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity" onClick={onCloseMobile} />
          <aside
            ref={mobileDrawerRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation und Filter"
            className="relative z-50 w-72 max-w-[85vw] h-full bg-surface border-r border-border flex flex-col shadow-2xl animate-slideRight select-none"
          >
            {renderContent(true)}
          </aside>
        </div>
      )}

      <aside
        className={cn(
          'relative hidden lg:flex flex-shrink-0 bg-surface border-r border-border flex-col h-screen sticky top-0 select-none z-40 transition-[width] duration-200 ease-out',
          isCollapsed ? 'w-[72px]' : 'w-64 xl:w-72',
          className
        )}
      >
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? 'Seitenleiste ausklappen' : 'Seitenleiste einklappen'}
          title={isCollapsed ? 'Seitenleiste ausklappen' : 'Seitenleiste einklappen'}
          className="absolute -right-3.5 top-5 z-40 w-7 h-7 rounded-full bg-surface hover:bg-surfaceHover text-text-muted hover:text-text-primary border border-border shadow-sm flex items-center justify-center transition-colors"
        >
          {isCollapsed ? <PanelLeftOpen className="w-3.5 h-3.5" /> : <PanelLeftClose className="w-3.5 h-3.5" />}
        </button>
        <div className="flex flex-col h-full w-full overflow-x-hidden">
          {renderContent(false)}
        </div>
      </aside>
    </>
  );
};
