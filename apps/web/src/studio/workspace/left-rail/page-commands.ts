import { PAGE_CAPACITY, type PageType } from '@app/contracts';
import type { Command, Page } from '@app/document';

// Commands of the pages tab. `pages` is always in reading order. Pure, so that the order logic is tested
// without the interface.

/** ReorderPage moving `pageId` to `toIndex` of the final list; null when nothing would change. */
export function moveCommand(
  pages: readonly Page[],
  pageId: string,
  toIndex: number,
): Command | null {
  const from = pages.findIndex((page) => page.id === pageId);
  if (from < 0 || toIndex < 0 || toIndex >= pages.length || toIndex === from) return null;
  const others = pages.filter((page) => page.id !== pageId);
  return {
    type: 'ReorderPage',
    pageId,
    afterPageId: toIndex === 0 ? null : (others[toIndex - 1]?.id ?? null),
    expect: pages[from - 1]?.id ?? null,
  };
}

export function removeCommand(page: Page): Command {
  return { type: 'RemovePage', pageId: page.id, expect: page };
}

export function addCommand(type: PageType, afterPageId: string | null, pageId: string): Command {
  return { type: 'AddPage', pageId, pageType: type, afterPageId, expect: null };
}

/** A type can be added while its pages can still show distinct content (PAGE_CAPACITY). */
export function canAdd(pages: readonly Page[], type: PageType): boolean {
  return pages.filter((page) => page.type === type).length < PAGE_CAPACITY[type];
}
