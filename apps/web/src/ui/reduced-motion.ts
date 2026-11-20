'use client';

import { useSyncExternalStore } from 'react';

// motion's useReducedMotion reads the media query during the first client render, so a visitor who asked for
// reduced motion hydrates different markup from the server's (styles, initial states): a hydration mismatch.
// This store answers "no preference" on the server and during hydration, then the real preference.
const QUERY = '(prefers-reduced-motion: reduce)';

const subscribe = (onChange: () => void): (() => void) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => {
    media.removeEventListener('change', onChange);
  };
};
const readClient = (): boolean => window.matchMedia(QUERY).matches;
const readServer = (): boolean => false;

/** True when the visitor asked for reduced motion; false on the server and while hydrating. */
export function useReducedMotionSafe(): boolean {
  return useSyncExternalStore(subscribe, readClient, readServer);
}
