'use client';

import { useEffect, useRef, type RefObject } from 'react';

// The sheet that crosses a thin band of the table, a third of the way down, is the one being read.
const BAND = '-30% 0px -65% 0px';

/**
 * Tells which sheet the reader scrolled to, so the navigator and the inspector follow the table.
 * The first batch only describes where the table already is: it selects nothing (a click on a page that
 * is not at the band must not be undone), only a later crossing does.
 */
export function useSheetFollow(
  area: RefObject<HTMLElement | null>,
  ids: readonly string[],
  onFollow: (id: string) => void,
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
        const id = entering?.target.getAttribute('data-sheet');
        if (id !== null && id !== undefined) follow.current(id);
      },
      { root: table, rootMargin: BAND },
    );
    for (const sheet of table.querySelectorAll('[data-sheet]')) observer.observe(sheet);
    return () => {
      observer.disconnect();
    };
  }, [area, key]);
}
