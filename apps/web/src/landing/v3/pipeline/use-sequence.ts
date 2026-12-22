'use client';

import { useEffect, useRef, useState } from 'react';
import { MARK } from './sequence';

// The clock of the 8 s sequence. On the server (and without script) it reads the end: the editor is complete.
// Once hydrated and until the editor comes into view it reads -1 (nothing yet), so the visitor never sees a
// complete editor empty itself. It starts the first time `active` turns true, starts again on each `run` key
// (another brand, a replay), and holds while `held` (the page's pause, WCAG 2.2.2). It stops ticking at the end.

export function useSequence(active: boolean, run: string, held: boolean): number {
  const [mounted, setMounted] = useState(false);
  const [clock, setClock] = useState<{ run: string; time: number }>({ run: '', time: 0 });
  const [started, setStarted] = useState<string | null>(null);
  // Where a held sequence resumes from: read when play (re)starts, written on each frame.
  const elapsed = useRef({ run: '', time: 0 });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (active && started !== run) setStarted(run);
  }, [active, run, started]);

  const playing = started === run && !held;

  useEffect(() => {
    if (!playing) return;
    const resume = elapsed.current.run === run ? elapsed.current.time : 0;
    if (resume >= MARK.end) return;
    let frame = 0;
    const origin = performance.now() - resume;
    const tick = (now: number): void => {
      const time = Math.min(MARK.end, now - origin);
      elapsed.current = { run, time };
      setClock({ run, time });
      if (time < MARK.end) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [playing, run]);

  if (!mounted) return MARK.end;
  if (started !== run) return started === null ? -1 : 0;
  return clock.run === run ? clock.time : 0;
}
