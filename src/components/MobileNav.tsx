'use client';

import React from 'react';
import { Library, SlidersHorizontal, Plus, Radar, Cloud } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MobileNavProps {
  currentView: 'dashboard' | 'sequel_radar';
  onSelectView: (view: 'dashboard' | 'sequel_radar') => void;
  onOpenMobileDrawer: () => void;
  onOpenAddModal: () => void;
  onOpenSyncModal: () => void;
  sequelCount: number;
  isFilterActive?: boolean;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  currentView,
  onSelectView,
  onOpenMobileDrawer,
  onOpenAddModal,
  onOpenSyncModal,
  sequelCount,
  isFilterActive = false,
}) => {
  return (
    <nav
      aria-label="Mobile Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-xl border-t border-border px-3 py-1.5 pb-safe shadow-[0_-4px_24px_rgba(0,0,0,0.08)]"
    >
      <div className="flex items-center justify-around max-w-lg mx-auto">
        <button
          type="button"
          onClick={() => onSelectView('dashboard')}
          className={cn(
            'flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all relative min-w-[56px]',
            currentView === 'dashboard' ? 'text-text-primary font-bold' : 'text-text-muted hover:text-text-primary'
          )}
        >
          <div className="relative">
            <Library
              className={cn(
                'w-5 h-5 transition-transform',
                currentView === 'dashboard' && 'scale-110 text-text-primary'
              )}
            />
            {currentView === 'dashboard' && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-primary" />
            )}
          </div>
          <span className="text-[10px] mt-1 tracking-tight">Sammlung</span>
        </button>

        <button
          type="button"
          onClick={onOpenMobileDrawer}
          className={cn(
            'flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all relative min-w-[56px]',
            isFilterActive ? 'text-text-primary font-bold' : 'text-text-muted hover:text-text-primary'
          )}
        >
          <div className="relative">
            <SlidersHorizontal
              className={cn(
                'w-5 h-5 transition-transform',
                isFilterActive && 'scale-110 text-text-primary'
              )}
            />
            {isFilterActive && (
              <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-accent ring-2 ring-primary" />
            )}
          </div>
          <span className="text-[10px] mt-1 tracking-tight">Menü</span>
        </button>

        <button
          type="button"
          onClick={onOpenAddModal}
          className="flex flex-col items-center justify-center -mt-3.5 group"
          title="Medium hinzufügen"
        >
          <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-black/20 group-active:scale-95 transition-all border-2 border-surface">
            <Plus className="w-6 h-6 stroke-[2.8]" />
          </div>
          <span className="text-[10px] font-bold text-text-primary mt-0.5 tracking-tight">Hinzufügen</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView('sequel_radar')}
          className={cn(
            'flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all relative min-w-[56px]',
            currentView === 'sequel_radar' ? 'text-rose-600 font-bold' : 'text-text-muted hover:text-text-primary'
          )}
        >
          <div className="relative">
            <Radar
              className={cn(
                'w-5 h-5 transition-transform',
                currentView === 'sequel_radar'
                  ? 'scale-110 text-rose-600'
                  : sequelCount > 0
                  ? 'text-rose-600 animate-pulse'
                  : ''
              )}
            />
            {sequelCount > 0 && (
              <span className="absolute -top-1 -right-2.5 px-1.5 py-0.2 rounded-full text-[9px] font-extrabold bg-rose-600 text-white shadow-sm ring-1 ring-surface tabular-nums">
                {sequelCount}
              </span>
            )}
            {currentView === 'sequel_radar' && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-rose-600" />
            )}
          </div>
          <span className="text-[10px] mt-1 tracking-tight">Radar</span>
        </button>

        <button
          type="button"
          onClick={onOpenSyncModal}
          className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all relative min-w-[56px] text-text-muted hover:text-text-primary"
          title="Sync & Import"
        >
          <Cloud className="w-5 h-5 text-emerald-700" />
          <span className="text-[10px] mt-1 tracking-tight">Sync</span>
        </button>
      </div>
    </nav>
  );
};
