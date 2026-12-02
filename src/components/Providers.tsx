'use client';

import React from 'react';
import { LibraryProvider } from '@/context/LibraryContext';

export function Providers({ children }: { children: React.ReactNode }) {
  return <LibraryProvider>{children}</LibraryProvider>;
}
