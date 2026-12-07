'use client';

import React from 'react';
import { LibraryProvider } from '@/context/LibraryContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { GlobalCommandMount } from '@/components/GlobalCommandMount';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <LibraryProvider>
        {children}
        <GlobalCommandMount />
      </LibraryProvider>
    </ThemeProvider>
  );
}
