'use client';

import type { RefObject } from 'react';
import type { Selection } from './selection';

/**
 * A jump from the navigator brings the sheet to the top of the table; a page is selected only once it
 * is really on the table (while the analysis runs, the sheets shown are placeholders).
 * Only the table scrolls (scrollIntoView would also move the page and push the top bar out of view).
 */
export function useSheetJump(
  area: RefObject<HTMLDivElement | null>,
  onSelect: (selection: Selection) => void,
): { readonly goTo: (id: string) => void; readonly goToMockups: () => void } {
  const bring = (node: Element | null | undefined): boolean => {
    const table = area.current;
    if (node === null || node === undefined || table === null) return false;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Under the table's CSS zoom the box is measured in screen pixels, the margin in CSS pixels: scaled.
    const box = node.getBoundingClientRect();
    const scale =
      node instanceof HTMLElement && node.offsetHeight > 0 ? box.height / node.offsetHeight : 1;
    const margin = (Number.parseFloat(getComputedStyle(node).scrollMarginTop) || 0) * scale;
    const top = table.scrollTop + box.top - table.getBoundingClientRect().top - margin;
    table.scrollTo({ top, behavior: still ? 'auto' : 'smooth' });
    return true;
  };
  return {
    goTo: (id) => {
      if (bring(area.current?.querySelector(`[data-sheet="${CSS.escape(id)}"]`)))
        onSelect({ kind: 'page', id });
    },
    goToMockups: () => {
      bring(area.current?.querySelector('[data-mockups]'));
    },
  };
}
