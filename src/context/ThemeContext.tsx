'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { safeGetItem, safeSetItem } from '@/lib/storage';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

interface ThemeContextValue {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const STORAGE_KEY = 'omnilist_theme_mode_v1';

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyThemeToDom(resolved: ResolvedTheme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const isAlreadyApplied = root.classList.contains('dark') === (resolved === 'dark');

  // Transitionen während des Theme-Wechsels kurz deaktivieren, damit Farben
  // nicht einzeln (mit kurzem Kontrast-Flash) überblenden.
  if (!isAlreadyApplied) {
    root.classList.add('disable-transitions');
  }

  if (resolved === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  if (!isAlreadyApplied) {
    // Reflow erzwingen, damit die neuen Farben ohne Transition übernommen werden
    void root.offsetHeight;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        root.classList.remove('disable-transitions');
      });
    });
  }

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', resolved === 'dark' ? '#0a0a0a' : '#f3f3f3');
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('light');
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>('light');

  useEffect(() => {
    const saved = safeGetItem(STORAGE_KEY) as ThemeMode | null;
    const initialMode: ThemeMode =
      saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'light';
    setModeState(initialMode);

    const resolved = initialMode === 'system' ? getSystemTheme() : initialMode;
    setResolvedTheme(resolved);
    applyThemeToDom(resolved);
  }, []);

  useEffect(() => {
    if (mode !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      const next = mq.matches ? 'dark' : 'light';
      setResolvedTheme(next);
      applyThemeToDom(next);
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, [mode]);

  const setMode = useCallback((nextMode: ThemeMode) => {
    setModeState(nextMode);
    safeSetItem(STORAGE_KEY, nextMode);
    const resolved = nextMode === 'system' ? getSystemTheme() : nextMode;
    setResolvedTheme(resolved);
    applyThemeToDom(resolved);
  }, []);

  const toggleTheme = useCallback(() => {
    setMode(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setMode]);

  return (
    <ThemeContext.Provider value={{ mode, resolvedTheme, setMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
