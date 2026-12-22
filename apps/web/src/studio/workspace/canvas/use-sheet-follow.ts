'use client';

import { useEffect, useRef, type RefObject } from 'react';

// The sheet that crosses a thin band of the table, a third of the way down, is the one being read.
const BAND = '-30% 0px -65% 0px';

/** What the reader reached: a guideline sheet (`data-sheet`) or a mockup of the section below (`data-mockup`). */
export interface Followed {
  readonly kind: 'page' | 'mockup';
  readonly id: string;
}

// Not `data-scene`: the pages of the guideline draw scenes too, and reading one must keep its page selected.
const SELECTOR = '[data-sheet],[data-mockup]';

/**
 * Tells which sheet the reader scrolled to, so the navigator and the inspector follow the table.
 * The first batch only describes where the table already is: it selects nothing (a click on a page that
 * is not at the band must not be undone), only a later crossing does.
 */
export function useSheetFollow(
  area: RefObject<HTMLElement | null>,
  ids: readonly string[],
  onFollow: (followed: Followed) => void,
): void {
  const follow = useRef(onFollow);
  useEffect(() => {
    follow.current = onFollow;
  });
  const key = ids.join('\u0000');
  useEffect(() => {
    const table = area.current;
    if (table === null || typeof IntersectionObserver === 'undefined') return;
    let initial = true;
    const observer = new IntersectionObserver(
      (entries) => {
        if (initial) {
          initial = false;
          return;
        }
        const entering = entries.find((entry) => entry.isIntersecting);
        if (entering === undefined) return;
        const page = entering.target.getAttribute('data-sheet');
        const scene = entering.target.getAttribute('data-mockup');
        if (page !== null) follow.current({ kind: 'page', id: page });
        else if (scene !== null) follow.current({ kind: 'mockup', id: scene });
      },
      { root: table, rootMargin: BAND },
    );
    for (const sheet of table.querySelectorAll(SELECTOR)) observer.observe(sheet);
    return () => {
      observer.disconnect();
    };
  }, [area, key]);
}
