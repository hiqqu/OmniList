'use client';

import React from 'react';
import { LibraryProvider } from '@/context/LibraryContext';
import { ThemeProvider } from '@/context/ThemeContext';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <LibraryProvider>{children}</LibraryProvider>
    </ThemeProvider>
  );
}
