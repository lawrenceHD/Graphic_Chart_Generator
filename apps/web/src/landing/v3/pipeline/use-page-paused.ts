'use client';

import { useSyncExternalStore } from 'react';

// The page's own pause button (WCAG 2.2.2) writes data-motion-paused on <html>. This is the only thing that
// freezes the pipeline: the system's reduced-motion setting calms it (no large movement) but never stops it,
// since the pipeline is the section that shows how a guideline gets made.

const subscribe = (onChange: () => void): (() => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ['data-motion-paused'] });
  return () => {
    observer.disconnect();
  };
};

export function usePagePaused(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.motionPaused !== undefined,
    () => false,
  );
}
