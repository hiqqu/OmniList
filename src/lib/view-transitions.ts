import type React from 'react';
import type { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void | Promise<void>) => {
    finished: Promise<void>;
  };
};

export function getPosterTransitionName(id: string): string {
  const safe = id.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `omnilist-poster-${safe}`;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function runViewTransition(update: () => void): void {
  if (typeof document === 'undefined' || prefersReducedMotion()) {
    update();
    return;
  }

  const doc = document as DocumentWithViewTransition;
  if (typeof doc.startViewTransition === 'function') {
    doc.startViewTransition(() => {
      update();
    });
  } else {
    update();
  }
}

export function navigateWithViewTransition(
  router: AppRouterInstance,
  href: string,
  event?: React.MouseEvent
): void {
  if (
    event &&
    (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
  ) {
    return;
  }

  event?.preventDefault();
  runViewTransition(() => {
    router.push(href);
  });
}
