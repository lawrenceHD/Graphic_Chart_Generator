'use client';

import { motion } from 'motion/react';
import { useReducedMotionSafe } from '../../../ui/reduced-motion';

// The halo of 4.jpg turns slowly behind the card (one turn a minute); under reduced motion it stands still.
const TURN_SECONDS = 60;

export function Halo() {
  const reduce = useReducedMotionSafe();
  return (
    <motion.div
      aria-hidden="true"
      data-still={reduce ? '' : undefined}
      className="drop-halo pointer-events-none absolute top-[8%] left-1/2 -ml-[min(45vw,560px)] aspect-[1.6] w-[min(90vw,1120px)] opacity-70"
      animate={reduce ? { rotate: 0 } : { rotate: 360 }}
      transition={
        reduce ? { duration: 0 } : { duration: TURN_SECONDS, ease: 'linear', repeat: Infinity }
      }
    />
  );
}
