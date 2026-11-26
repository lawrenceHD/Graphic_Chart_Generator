'use client';

import type { RefObject } from 'react';
import { bringToTop } from '../left-rail/sheet-jump';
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
    bringToTop(table, node);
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
