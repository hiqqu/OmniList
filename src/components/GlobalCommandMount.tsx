'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { useLibrary } from '@/context/LibraryContext';
import { MediaType } from '@/types/media';

const CommandPalette = dynamic(
  () => import('@/components/CommandPalette').then((m) => m.CommandPalette),
  { ssr: false }
);
const HelpModal = dynamic(
  () => import('@/components/HelpModal').then((m) => m.HelpModal),
  { ssr: false }
);

const DASHBOARD_SESSION_STATE_KEY = 'omnilist_dashboard_state_v1';
const PENDING_ACTION_KEY = 'omnilist_pending_dashboard_action_v1';

export const GlobalCommandMount: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { media } = useLibrary();
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  useEffect(() => {
    if (pathname === '/' || pathname === '/sammlung') {
      setIsPaletteOpen(false);
      setIsHelpOpen(false);
      return;
    }

    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [pathname]);

  if (pathname === '/' || pathname === '/sammlung') return null;

  const updateSessionDashboard = (patch: Record<string, any>) => {
    try {
      const raw = sessionStorage.getItem(DASHBOARD_SESSION_STATE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      sessionStorage.setItem(DASHBOARD_SESSION_STATE_KEY, JSON.stringify({ ...parsed, ...patch }));
    } catch {
      // ignore sessionStorage error
    }
  };

  const triggerDashboardAction = (action: Record<string, any>) => {
    try {
      sessionStorage.setItem(PENDING_ACTION_KEY, JSON.stringify(action));
    } catch {
      // ignore sessionStorage error
    }
    router.push('/sammlung');
  };

  return (
    <>
      {isPaletteOpen && (
        <CommandPalette
          isOpen={isPaletteOpen}
          onClose={() => setIsPaletteOpen(false)}
          media={media}
          onSelectType={(type: MediaType | 'all') => {
            updateSessionDashboard({ currentView: 'dashboard', selectedType: type });
            router.push('/sammlung');
          }}
          onSelectView={(view) => {
            updateSessionDashboard({ currentView: view });
            router.push('/sammlung');
          }}
          onOpenAddModal={(query) => triggerDashboardAction({ type: 'add', query })}
          onOpenSyncModal={() => triggerDashboardAction({ type: 'sync' })}
          onOpenTrashModal={() => triggerDashboardAction({ type: 'trash' })}
          onOpenHelpModal={() => setIsHelpOpen(true)}
        />
      )}

      {isHelpOpen && (
        <HelpModal
          isOpen={isHelpOpen}
          onClose={() => setIsHelpOpen(false)}
        />
      )}
    </>
  );
};
