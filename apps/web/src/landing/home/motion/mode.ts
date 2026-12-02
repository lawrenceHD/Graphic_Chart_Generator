'use client';

import { useSyncExternalStore } from 'react';
import { useReducedMotionSafe } from '../../../ui/reduced-motion';

// What the motion of the home may do on this device, read the hydration-safe way: the server and the first
// client render answer the static, final state (ADR-039: the masked state only comes after hydration).

const WIDE = '(min-width: 768px)';
const FINE = '(hover: hover) and (pointer: fine)';

const noop = (): void => undefined;
const subscribeNothing = (): (() => void) => noop;

function subscribeMedia(query: string) {
  return (onChange: () => void): (() => void) => {
    const media = window.matchMedia(query);
    media.addEventListener('change', onChange);
    return () => {
      media.removeEventListener('change', onChange);
    };
  };
}
const subscribeWide = subscribeMedia(WIDE);
const subscribeFine = subscribeMedia(FINE);

// The motion toggle of the page writes data-motion-paused on <html> (WCAG 2.2.2).
const subscribePaused = (onChange: () => void): (() => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ['data-motion-paused'] });
  return () => {
    observer.disconnect();
  };
};

export interface MotionMode {
  /** False on the server and while hydrating. */
  readonly hydrated: boolean;
  /** Reduced motion asked by the system or by the motion toggle: final states, no movement. */
  readonly still: boolean;
  /** 768 px and wider: sections may pin. */
  readonly wide: boolean;
  /** A mouse or a trackpad: pointer-following effects may run. */
  readonly finePointer: boolean;
}

export function useMotionMode(): MotionMode {
  const reduced = useReducedMotionSafe();
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  const paused = useSyncExternalStore(
    subscribePaused,
    () => document.documentElement.dataset.motionPaused !== undefined,
    () => false,
  );
  const wide = useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
  const finePointer = useSyncExternalStore(
    subscribeFine,
    () => window.matchMedia(FINE).matches,
    () => false,
  );
  return { hydrated, still: reduced || paused, wide, finePointer };
}
