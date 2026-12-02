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
  RotateCcw,
  Cloud,
  Check,
  XCircle,
  X,
  Infinity,
  Trash2,
  BarChart3,
  ListChecks,
  Plus,
  Search,
  Ban,
} from 'lucide-react';
import { MediaType, MediaStatus } from '@/types/media';
import { cn } from '@/lib/utils';

interface SidebarProps {
  currentView: 'dashboard' | 'sequel_radar';
  onSelectView: (view: 'dashboard' | 'sequel_radar') => void;
  selectedType: MediaType | 'all';
  onSelectType: (type: MediaType | 'all') => void;
  activeStatuses?: MediaStatus[];
  selectedStatus?: MediaStatus | 'all';
  onSelectStatus: (status: MediaStatus | 'all') => void;
  onlyOwned?: boolean;
  onToggleOnlyOwned?: () => void;
  customLists?: string[];
  activeCustomLists?: string[];
  onToggleCustomList?: (listName: string) => void;
  onCreateCustomList?: (listName: string) => void;
  onOpenCommandPalette?: () => void;
  sequelCount: number;
  totalMediaCount: number;
  trashCount?: number;
  onOpenTrashModal?: () => void;
  isCheckingSequels: boolean;
  onCheckSequels: () => void;
  onResetLibrary: () => void;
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
  selectedStatus = 'all',
  onSelectStatus,
  onlyOwned = false,
  onToggleOnlyOwned,
  customLists = [],
  activeCustomLists = [],
  onToggleCustomList,
  onCreateCustomList,
  onOpenCommandPalette,
  sequelCount,
  totalMediaCount,
  trashCount = 0,
  onOpenTrashModal,
  isCheckingSequels,
  onCheckSequels,
  onResetLibrary,
  onOpenSyncModal,
  onQuickGamingSync,
  isQuickSyncing = false,
  isMobileOpen = false,
  onCloseMobile,
  className,
}) => {
  const [newListName, setNewListName] = useState('');
  const [showNewListInput, setShowNewListInput] = useState(false);

  useEffect(() => {
    if (!isMobileOpen || !onCloseMobile) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isMobileOpen, onCloseMobile]);

  const handleItemClick = (action: () => void) => {
    action();
    onCloseMobile?.();
  };

  const isStatusActive = (status: MediaStatus | 'all') => {
    if (activeStatuses) {
      return status === 'all' ? activeStatuses.length === 0 : activeStatuses.includes(status);
    }
    return selectedStatus === status;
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
      activeStyle: 'bg-primary text-primary-foreground border-primary font-semibold',
      hoverStyle: 'text-text-muted hover:bg-surfaceHover hover:text-text-primary',
    },
    {
      id: 'movie',
      label: 'Filme',
      icon: <Film className="w-4 h-4" />,
      color: 'text-rose-600',
      activeStyle: 'bg-rose-100 text-rose-900 border-rose-300 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-rose-50 hover:text-rose-800',
    },
    {
      id: 'show',
      label: 'Serien',
      icon: <Tv className="w-4 h-4" />,
      color: 'text-amber-600',
      activeStyle: 'bg-amber-100 text-amber-900 border-amber-300 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-amber-50 hover:text-amber-800',
    },
    {
      id: 'anime',
      label: 'Anime',
      icon: <Sparkles className="w-4 h-4" />,
      color: 'text-sky-600',
      activeStyle: 'bg-sky-100 text-sky-900 border-sky-300 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-sky-50 hover:text-sky-800',
    },
    {
      id: 'book',
      label: 'Bücher',
      icon: <BookOpen className="w-4 h-4" />,
      color: 'text-orange-600',
      activeStyle: 'bg-orange-100 text-orange-900 border-orange-300 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-orange-50 hover:text-orange-800',
    },
    {
      id: 'game',
      label: 'Videospiele',
      icon: <Gamepad2 className="w-4 h-4" />,
      color: 'text-purple-600',
      activeStyle: 'bg-purple-100 text-purple-900 border-purple-300 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-purple-50 hover:text-purple-800',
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
      icon: <Clock className="w-3.5 h-3.5 text-emerald-600" />,
      activeStyle: 'bg-emerald-100 text-emerald-900 border-emerald-300 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-emerald-50 hover:text-emerald-800',
    },
    {
      id: 'planned',
      label: 'Geplant',
      icon: <BookmarkCheck className="w-3.5 h-3.5 text-sky-600" />,
      activeStyle: 'bg-sky-100 text-sky-900 border-sky-300 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-sky-50 hover:text-sky-800',
    },
    {
      id: 'completed',
      label: 'Beendet',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />,
      activeStyle: 'bg-indigo-100 text-indigo-900 border-indigo-300 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-indigo-50 hover:text-indigo-800',
    },
    {
      id: 'paused',
      label: 'Pausiert',
      icon: <PauseCircle className="w-3.5 h-3.5 text-amber-600" />,
      activeStyle: 'bg-amber-100 text-amber-900 border-amber-300 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-amber-50 hover:text-amber-800',
    },
    {
      id: 'dropped',
      label: 'Abgebrochen',
      icon: <XCircle className="w-3.5 h-3.5 text-rose-600" />,
      activeStyle: 'bg-rose-100 text-rose-900 border-rose-300 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-rose-50 hover:text-rose-800',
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
      icon: <Infinity className="w-3.5 h-3.5 text-cyan-600" />,
      activeStyle: 'bg-cyan-100 text-cyan-900 border-cyan-300 font-semibold',
      hoverStyle: 'text-text-muted hover:bg-cyan-50 hover:text-cyan-800',
    },
  ];

  const renderContent = (isMobile: boolean) => (
    <>
      {/* Brand Header */}
      <div className="p-4 sm:p-5 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#0a0a0a] text-[#c8e636] border border-border flex items-center justify-center shrink-0">
            <Radar className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-extrabold uppercase tracking-tight text-text-primary leading-none">OmniList</h1>
            <p className="text-[11px] text-text-muted mt-0.5">Medien-Tracker &amp; Radar</p>
          </div>
        </div>

        {isMobile && onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="w-8 h-8 rounded-full bg-background hover:bg-surfaceHover text-text-muted hover:text-text-primary flex items-center justify-center transition-colors border border-border"
            title="Menü schließen"
            aria-label="Menü schließen"
          >
            <X className="w-4 h-4" />
          </button>
        ) : onOpenCommandPalette ? (
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="p-2 rounded-xl bg-background border border-border hover:border-primary text-text-muted hover:text-text-primary transition-colors"
            title="Schnellsuche (Strg+K)"
            aria-label="Befehlspalette öffnen"
          >
            <Search className="w-4 h-4" />
          </button>
        ) : null}
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div>
          <div className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-text-muted">
            Hauptmenü
          </div>
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => handleItemClick(() => onSelectView('dashboard'))}
              className={cn(
                'w-full flex items-center justify-between px-3.5 py-2.5 rounded-full text-sm font-bold transition-all',
                currentView === 'dashboard'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-text-muted hover:bg-surfaceHover hover:text-text-primary'
              )}
            >
              <div className="flex items-center gap-3">
                <Library className="w-4 h-4" />
                <span>Meine Sammlung</span>
              </div>
              <span
                className={cn(
                  'text-xs px-2 py-0.5 rounded-full font-bold tabular-nums',
                  currentView === 'dashboard' ? 'bg-white/20 text-white' : 'bg-background text-text-muted'
                )}
              >
                {totalMediaCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleItemClick(() => onSelectView('sequel_radar'))}
              className={cn(
                'w-full flex items-center justify-between px-3.5 py-2.5 rounded-full text-sm font-bold transition-all',
                currentView === 'sequel_radar'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-text-muted hover:bg-rose-50 hover:text-rose-700'
              )}
            >
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Radar
                    className={cn(
                      'w-4 h-4',
                      sequelCount > 0 && (currentView === 'sequel_radar' ? 'text-white' : 'text-rose-600')
                    )}
                  />
                  {sequelCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                  )}
                </div>
                <span>Sequel Radar</span>
              </div>
              {sequelCount > 0 && (
                <span
                  className={cn(
                    'text-xs px-2 py-0.5 rounded-full font-bold tabular-nums',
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
              className="w-full flex items-center justify-between px-3.5 py-2 rounded-full text-xs font-semibold text-text-muted hover:bg-surfaceHover hover:text-text-primary transition-all"
            >
              <div className="flex items-center gap-3">
                <BarChart3 className="w-4 h-4 text-text-primary" />
                <span>Statistiken &amp; Auswertung</span>
              </div>
              <span className="text-[10px] text-text-muted">&rarr;</span>
            </Link>
          </div>
        </div>

        {/* Medientypen Filter */}
        {currentView === 'dashboard' && (
          <div>
            <div className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-text-muted">
              Medientypen
            </div>
            <div className="space-y-1">
              {typeFilters.map((tf) => {
                const isActive = selectedType === tf.id;
                return (
                  <button
                    key={tf.id}
                    type="button"
                    onClick={() => handleItemClick(() => onSelectType(tf.id))}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium border transition-all',
                      isActive ? tf.activeStyle : `border-transparent ${tf.hoverStyle}`
                    )}
                  >
                    <span className={isActive && tf.id === 'all' ? 'text-primary-foreground' : tf.color}>{tf.icon}</span>
                    <span>{tf.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Custom Lists */}
        {currentView === 'dashboard' && onToggleCustomList && (
          <div>
            <div className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-text-muted flex items-center justify-between">
              <span>Eigene Listen</span>
              {onCreateCustomList && (
                <button
                  type="button"
                  onClick={() => setShowNewListInput((prev) => !prev)}
                  className="text-text-muted hover:text-text-primary p-0.5 rounded transition-colors"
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
                  placeholder="Listenname..."
                  autoFocus
                  className="flex-1 min-w-0 bg-background border border-border focus:border-primary rounded-lg px-2.5 py-1 text-xs text-text-primary focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-2 py-1 rounded-lg bg-primary hover:bg-primary-hover text-primary-foreground text-[11px] font-bold"
                >
                  OK
                </button>
              </form>
            )}

            {customLists.length === 0 ? (
              <p className="px-3 text-[11px] text-text-muted">
                Keine eigenen Listen. Klicke auf + um z. B. &ldquo;Favoriten&rdquo; anzulegen.
              </p>
            ) : (
              <div className="space-y-1">
                {customLists.map((listName) => {
                  const isActive = activeCustomLists.includes(listName);
                  return (
                    <button
                      key={listName}
                      type="button"
                      onClick={() => handleItemClick(() => onToggleCustomList(listName))}
                      className={cn(
                        'w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-medium border transition-all text-left',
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
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Status Filter */}
        {currentView === 'dashboard' && (
          <div>
            <div className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-text-muted">
              Status
            </div>
            <div className="space-y-1">
              {statusFilters.map((sf) => {
                const isActive = isStatusActive(sf.id);
                return (
                  <button
                    key={sf.id}
                    type="button"
                    onClick={() => handleItemClick(() => onSelectStatus(sf.id))}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all',
                      isActive ? sf.activeStyle : `border-transparent ${sf.hoverStyle}`
                    )}
                  >
                    {sf.icon}
                    <span>{sf.label}</span>
                  </button>
                );
              })}
            </div>

            {onToggleOnlyOwned && (
              <div className="mt-4 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => handleItemClick(() => onToggleOnlyOwned())}
                  className={cn(
                    'w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium border transition-all',
                    onlyOwned
                      ? 'bg-emerald-100 text-emerald-900 border-emerald-400 font-semibold'
                      : 'border-border text-text-muted hover:bg-surfaceHover hover:text-text-primary'
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <PackageCheck className={cn('w-4 h-4', onlyOwned ? 'text-emerald-700' : 'text-text-muted')} />
                    <span>Nur im Besitz</span>
                  </div>
                  <div
                    className={cn(
                      'w-4 h-4 rounded border flex items-center justify-center transition-colors',
                      onlyOwned ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-border bg-background'
                    )}
                  >
                    {onlyOwned && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="p-3 border-t border-border space-y-2 bg-background/60">
        {onQuickGamingSync && (
          <button
            type="button"
            onClick={() => handleItemClick(() => onQuickGamingSync())}
            disabled={isQuickSyncing}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-full text-xs font-semibold bg-surface hover:bg-surfaceHover text-text-primary border border-border transition-all active:scale-95 disabled:opacity-50"
            title="Gleicht Spielzeiten, Erfolge und neue Titel von Steam, PSN & GOG ab"
          >
            <RefreshCw className={cn('w-3.5 h-3.5 text-purple-600', isQuickSyncing && 'animate-spin')} />
            <span>{isQuickSyncing ? 'Gleicht ab...' : 'Gaming-Sync'}</span>
          </button>
        )}

        {onOpenSyncModal && (
          <button
            type="button"
            onClick={() => handleItemClick(() => onOpenSyncModal())}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-full text-xs font-semibold bg-surface hover:bg-surfaceHover text-text-primary border border-border transition-all active:scale-95"
          >
            <Cloud className="w-3.5 h-3.5 text-emerald-600" />
            <span>Sync &amp; Import</span>
          </button>
        )}

        {onOpenTrashModal && (
          <button
            type="button"
            onClick={() => handleItemClick(() => onOpenTrashModal())}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-full text-xs font-semibold bg-surface hover:bg-surfaceHover text-text-primary border border-border transition-all active:scale-95"
            title="Gelöschte Medien & Fortsetzungen anzeigen"
          >
            <Trash2 className="w-3.5 h-3.5 text-text-muted" />
            <span>Papierkorb</span>
            {trashCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-primary text-primary-foreground tabular-nums">
                {trashCount}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onCheckSequels}
          disabled={isCheckingSequels}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-full text-xs font-semibold bg-primary hover:bg-primary-hover text-primary-foreground transition-all disabled:opacity-50"
        >
          <RefreshCw className={cn('w-3.5 h-3.5', isCheckingSequels && 'animate-spin')} />
          <span>{isCheckingSequels ? 'Prüfe Fortsetzungen...' : 'Sequel Radar prüfen'}</span>
        </button>

        <button
          type="button"
          onClick={() => handleItemClick(() => onResetLibrary())}
          className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-medium text-text-muted hover:text-rose-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Sammlung zurücksetzen</span>
        </button>

        <div className="pt-2 border-t border-border flex items-center justify-center gap-2 text-[11px] text-text-muted">
          <Link href="/welcome" onClick={() => onCloseMobile?.()} className="hover:text-text-primary transition-colors">
            Über
          </Link>
          <span>•</span>
          <Link href="/impressum" onClick={() => onCloseMobile?.()} className="hover:text-text-primary transition-colors">
            Impressum
          </Link>
          <span>•</span>
          <Link href="/datenschutz" onClick={() => onCloseMobile?.()} className="hover:text-text-primary transition-colors">
            DSGVO
          </Link>
        </div>
      </div>
    </>
  );

  return (
    <>
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity" onClick={onCloseMobile} />
          <aside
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
          'hidden lg:flex w-64 xl:w-72 flex-shrink-0 bg-surface border-r border-border flex-col h-screen sticky top-0 select-none z-30',
          className
        )}
      >
        {renderContent(false)}
      </aside>
    </>
  );
};
