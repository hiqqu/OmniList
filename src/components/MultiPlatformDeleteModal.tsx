'use client';

import React, { useEffect } from 'react';
import { Trash2, Unlink, X, Gamepad2 } from 'lucide-react';
import { MediaItem, ConnectedGameService } from '@/types/media';
import { getItemGameConnections } from '@/lib/gaming-sync';
import { useFocusTrap } from '@/lib/use-focus-trap';

interface MultiPlatformDeleteModalProps {
  item: MediaItem | null;
  onClose: () => void;
  onDeleteAll: (id: string) => void;
  onUnlinkPlatform: (
    itemId: string,
    service: ConnectedGameService,
    serviceId?: string,
    platform?: string
  ) => void;
}

export const MultiPlatformDeleteModal: React.FC<MultiPlatformDeleteModalProps> = ({
  item,
  onClose,
  onDeleteAll,
  onUnlinkPlatform,
}) => {
  const trapRef = useFocusTrap<HTMLDivElement>(Boolean(item));

  useEffect(() => {
    if (!item) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [item, onClose]);

  if (!item) return null;
  const connections = getItemGameConnections(item);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={trapRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="multi-delete-title"
        className="dialog-morph-surface w-full max-w-md bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3 bg-background">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30 flex items-center justify-center shrink-0">
              <Trash2 className="w-4 h-4" />
            </div>
            <h2
              id="multi-delete-title"
              className="font-display text-lg font-extrabold uppercase tracking-tight text-text-primary truncate"
            >
              Was möchtest du entfernen?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dialog schließen"
            className="min-w-[40px] min-h-[40px] rounded-full bg-surfaceHover hover:bg-border text-text-muted hover:text-text-primary flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-text-muted leading-relaxed">
            <strong className="text-text-primary">{item.title}</strong> ist auf mehreren Plattformen verknüpft. Du kannst
            nur eine einzelne Plattform trennen oder das gesamte Spiel in den Papierkorb verschieben.
          </p>

          <div className="space-y-2">
            {connections.map((conn, idx) => {
              const label =
                conn.service === 'psn'
                  ? `${conn.platform || 'PS5'} (PlayStation)`
                  : conn.service === 'steam'
                  ? 'Steam (PC)'
                  : 'GOG.com (PC)';
              return (
                <button
                  key={`${conn.service}-${conn.serviceId || idx}`}
                  type="button"
                  onClick={() => {
                    onUnlinkPlatform(item.id, conn.service, conn.serviceId, conn.platform);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-4 py-2.5 min-h-[44px] rounded-xl bg-background hover:bg-surfaceHover border border-border text-xs font-semibold text-text-primary transition-colors text-left"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Gamepad2 className="w-4 h-4 text-text-muted shrink-0" />
                    <span className="truncate">Nur {label} entfernen &amp; ignorieren</span>
                  </span>
                  <Unlink className="w-3.5 h-3.5 text-text-muted shrink-0" />
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-border flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-full bg-surfaceHover hover:bg-border text-text-primary text-xs font-bold border border-border transition-colors"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={() => {
                onDeleteAll(item.id);
                onClose();
              }}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Gesamtes Spiel löschen</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
