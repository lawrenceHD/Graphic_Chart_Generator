'use client';

import { motion, useScroll, useTransform } from 'motion/react';
import { useRef, useSyncExternalStore, type ReactNode } from 'react';
import { useReducedMotionSafe } from '../../../ui/reduced-motion';

// Scroll-linked rise of the frosted cards over the giant word: as they climb, their glass covers more of it, so
// the word blurs with the scroll (the blur is the cards' own backdrop filter). Server render, hydration and
// reduced motion get the final, still layout.

const noop = (): void => undefined;
const subscribe = (): (() => void) => noop;

export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

export function Rise({
  children,
  className = '',
  distance = 120,
}: {
  readonly children: ReactNode;
  readonly className?: string;
  readonly distance?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotionSafe();
  const hydrated = useHydrated();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.35'] });
  const y = useTransform(scrollYProgress, [0, 1], [distance, 0]);
  const still = reduce || !hydrated;
  return (
    <motion.div ref={ref} className={className} style={still ? {} : { y }}>
      {children}
    </motion.div>
  );
}
