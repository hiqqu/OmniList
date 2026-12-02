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
}) => {
  const [activeTab, setActiveTab] = useState<'cloud' | 'gaming' | 'file'>('cloud');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (initialTab) setActiveTab(initialTab);
      setFeedback(null);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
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
        role="dialog"
        aria-modal="true"
        aria-labelledby="sync-modal-title"
        className="w-full max-w-xl bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-border flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Cloud className="w-4 h-4" />
            </div>
            <div>
              <h3 id="sync-modal-title" className="font-bold text-text-primary text-sm sm:text-base">
                Geräte-Sync &amp; Import
              </h3>
              <p className="text-[10px] sm:text-[11px] text-text-muted">
                Cloud-Backup, Spiele-Accounts (Steam, PSN, GOG) &amp; CSV/JSON-Import
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dialog schließen"
            className="w-7 h-7 rounded-full bg-surfaceHover hover:bg-border text-text-muted hover:text-text-primary flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-border bg-background/40 px-3 sm:px-4 pt-2 gap-2 overflow-x-auto scrollbar-none shrink-0">
          <button
            type="button"
            onClick={() => { setActiveTab('cloud'); setFeedback(null); }}
            className={cn(
              'flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-t-xl transition-all border-b-2 whitespace-nowrap',
              activeTab === 'cloud'
                ? 'border-emerald-500 text-emerald-300 bg-surface'
                : 'border-transparent text-text-muted hover:text-text-primary'
            )}
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>Cloud-Sync</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('gaming'); setFeedback(null); }}
            className={cn(
              'flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-t-xl transition-all border-b-2 whitespace-nowrap',
              activeTab === 'gaming'
                ? 'border-blue-500 text-blue-300 bg-surface'
                : 'border-transparent text-text-muted hover:text-text-primary'
            )}
          >
            <Gamepad2 className="w-3.5 h-3.5 text-blue-400" />
            <span>Gaming-Accounts</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('file'); setFeedback(null); }}
            className={cn(
              'flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-t-xl transition-all border-b-2 whitespace-nowrap',
              activeTab === 'file'
                ? 'border-sky-500 text-sky-300 bg-surface'
                : 'border-transparent text-text-muted hover:text-text-primary'
            )}
          >
            <HardDrive className="w-3.5 h-3.5 text-sky-400" />
            <span>Backup &amp; Import</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          {feedback && (
            <div
              className={cn(
                'p-3.5 rounded-2xl text-xs flex items-start gap-2.5 leading-relaxed animate-fadeIn border',
                feedback.type === 'success' && 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
                feedback.type === 'error' && 'bg-rose-500/15 text-rose-300 border-rose-500/30',
                feedback.type === 'info' && 'bg-sky-500/15 text-sky-300 border-sky-500/30'
              )}
            >
              {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-400" />}
              {feedback.type === 'error' && <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />}
              {feedback.type === 'info' && <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-sky-400" />}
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
            <BackupImportTab
              media={media}
              sequels={sequels}
              onApplySync={onApplySync}
              setFeedback={setFeedback}
              addToast={addToast}
            />
          )}
        </div>
      </div>
    </div>
  );
};
