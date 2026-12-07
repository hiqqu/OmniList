'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Cloud,
  HardDrive,
  Gamepad2,
  CheckCircle2,
  AlertCircle,
  Info,
} from 'lucide-react';
import { MediaItem, SequelNotification } from '@/types/media';
import { cn } from '@/lib/utils';
import { useFocusTrap } from '@/lib/use-focus-trap';
import { CloudSyncTab } from './sync/CloudSyncTab';
import { GamingSyncTab } from './sync/GamingSyncTab';
import { BackupImportTab } from './sync/BackupImportTab';

interface SyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  media: MediaItem[];
  sequels: SequelNotification[];
  onApplySync: (media: MediaItem[], sequels?: SequelNotification[]) => void;
  addToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
  initialTab?: 'cloud' | 'gaming' | 'file';
  initialGamingSubTab?: 'steam' | 'psn' | 'gog';
  onResetLibrary?: () => void;
}

export const SyncModal: React.FC<SyncModalProps> = ({
  isOpen,
  onClose,
  media,
  sequels,
  onApplySync,
  addToast,
  initialTab,
  initialGamingSubTab,
  onResetLibrary,
}) => {
  const [activeTab, setActiveTab] = useState<'cloud' | 'gaming' | 'file'>('cloud');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
  const dialogTrapRef = useFocusTrap<HTMLDivElement>(isOpen);

  useEffect(() => {
    if (isOpen) {
      if (initialTab) setActiveTab(initialTab);
      setFeedback(null);
    }
  }, [isOpen, initialTab]);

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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogTrapRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sync-modal-title"
        className="dialog-morph-surface w-full max-w-xl bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-border flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-surfaceHover border border-border flex items-center justify-center text-text-primary shrink-0">
              {activeTab === 'gaming' ? (
                <Gamepad2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              ) : activeTab === 'file' ? (
                <HardDrive className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              ) : (
                <Cloud className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              )}
            </div>
            <div>
              <h2 id="sync-modal-title" className="font-display font-extrabold uppercase tracking-tight text-text-primary text-base sm:text-lg leading-none">
                Geräte-Sync &amp; Import
              </h2>
              <p className="text-[10px] sm:text-[11px] text-text-muted">
                Cloud-Backup, Spiele-Accounts (Steam, PSN, GOG) &amp; CSV/JSON-Import
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dialog schließen"
            className="w-9 h-9 rounded-full bg-surfaceHover hover:bg-border text-text-muted hover:text-text-primary flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div
          role="tablist"
          aria-label="Sync-Bereiche"
          onKeyDown={(e) => {
            const tabs: ('cloud' | 'gaming' | 'file')[] = ['cloud', 'gaming', 'file'];
            const idx = tabs.indexOf(activeTab);
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
            e.preventDefault();
            const nextTab =
              e.key === 'Home'
                ? tabs[0]
                : e.key === 'End'
                ? tabs[tabs.length - 1]
                : tabs[(idx + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
            setActiveTab(nextTab);
            setFeedback(null);
            requestAnimationFrame(() => document.getElementById(`sync-tab-${nextTab}`)?.focus());
          }}
          className="flex border-b border-border bg-background/40 px-3 sm:px-4 py-2 gap-2 overflow-x-auto scrollbar-none shrink-0"
        >
          <button
            id="sync-tab-cloud"
            type="button"
            role="tab"
            tabIndex={activeTab === 'cloud' ? 0 : -1}
            aria-selected={activeTab === 'cloud'}
            aria-controls="sync-panel-content"
            onClick={() => { setActiveTab('cloud'); setFeedback(null); }}
            className={cn(
              'min-h-[44px] sm:min-h-0 flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 text-xs font-bold rounded-full border transition-all whitespace-nowrap shrink-0',
              activeTab === 'cloud'
                ? 'border-emerald-600 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 shadow-sm'
                : 'border-border bg-surface text-text-muted hover:text-text-primary'
            )}
          >
            <Cloud className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Cloud</span>
            <span className="hidden sm:inline">Cloud-Sync</span>
          </button>

          <button
            id="sync-tab-gaming"
            type="button"
            role="tab"
            tabIndex={activeTab === 'gaming' ? 0 : -1}
            aria-selected={activeTab === 'gaming'}
            aria-controls="sync-panel-content"
            onClick={() => { setActiveTab('gaming'); setFeedback(null); }}
            className={cn(
              'min-h-[44px] sm:min-h-0 flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 text-xs font-bold rounded-full border transition-all whitespace-nowrap shrink-0',
              activeTab === 'gaming'
                ? 'border-blue-600 bg-blue-500/15 text-blue-800 dark:text-blue-300 shadow-sm'
                : 'border-border bg-surface text-text-muted hover:text-text-primary'
            )}
          >
            <Gamepad2 className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
            <span className="sm:hidden">Gaming</span>
            <span className="hidden sm:inline">Gaming-Accounts</span>
          </button>

          <button
            id="sync-tab-file"
            type="button"
            role="tab"
            tabIndex={activeTab === 'file' ? 0 : -1}
            aria-selected={activeTab === 'file'}
            aria-controls="sync-panel-content"
            onClick={() => { setActiveTab('file'); setFeedback(null); }}
            className={cn(
              'min-h-[44px] sm:min-h-0 flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 text-xs font-bold rounded-full border transition-all whitespace-nowrap shrink-0',
              activeTab === 'file'
                ? 'border-sky-600 bg-sky-500/15 text-sky-800 dark:text-sky-300 shadow-sm'
                : 'border-border bg-surface text-text-muted hover:text-text-primary'
            )}
          >
            <HardDrive className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400 shrink-0" />
            <span className="sm:hidden">Import</span>
            <span className="hidden sm:inline">Backup &amp; Import</span>
          </button>
        </div>

        {/* Body Content */}
        <div
          id="sync-panel-content"
          role="tabpanel"
          aria-labelledby={`sync-tab-${activeTab}`}
          className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1"
        >
          {feedback && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              aria-live="polite"
              className={cn(
                'p-3.5 rounded-2xl text-xs flex items-start gap-2.5 leading-relaxed animate-fadeIn border',
                feedback.type === 'success' && 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
                feedback.type === 'error' && 'bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-500/30',
                feedback.type === 'info' && 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/30'
              )}
            >
              {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />}
              {feedback.type === 'error' && <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />}
              {feedback.type === 'info' && <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-sky-600 dark:text-sky-400" />}
              <div>{feedback.message}</div>
            </div>
          )}

          {activeTab === 'cloud' && (
            <CloudSyncTab
              media={media}
              sequels={sequels}
              onApplySync={onApplySync}
              setFeedback={setFeedback}
              addToast={addToast}
            />
          )}

          {activeTab === 'gaming' && (
            <GamingSyncTab
              media={media}
              sequels={sequels}
              initialSubTab={initialGamingSubTab}
              onApplySync={onApplySync}
              setFeedback={setFeedback}
              addToast={addToast}
            />
          )}

          {activeTab === 'file' && (
            <>
              <BackupImportTab
                media={media}
                sequels={sequels}
                onApplySync={onApplySync}
                setFeedback={setFeedback}
                addToast={addToast}
              />

              {onResetLibrary && (
                <div className="mt-4 pt-4 border-t border-border">
                  <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-rose-800 dark:text-rose-200">
                        Gefahrenbereich: Sammlung zurücksetzen
                      </h3>
                      <p className="text-[11px] text-text-muted mt-0.5">
                        Löscht alle lokal gespeicherten Einträge und Listen (mit vorheriger Backup-Option).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onResetLibrary();
                      }}
                      className="px-3.5 py-1.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors shrink-0"
                    >
                      Zurücksetzen
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
