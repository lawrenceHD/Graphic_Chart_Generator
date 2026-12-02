'use client';

import type { PageType } from '@app/contracts';
import type { PageFormat } from '@app/document';
import { HeadingScope } from '../../../studio/pages/heading';
import { layoutAt } from '../../../studio/pages/layout';
import { RENDERERS } from '../../../studio/pages/pages';
import { occurrencesOf } from '../../../studio/pages/variant';
import { orderedPages } from '../../../studio/workspace/brand-view';
import { printContext } from '../../../studio/workspace/print-context';
import { demoFor } from '../../demo';

// A real page of an example brand's guideline, drawn by the studio's own renderers (the same context as the
// print view), in the format the home needs. Shared by the three sections of bayiha (hero, inside, wall).
const YEAR = 2026;

export interface CharterPage {
  readonly id: string;
  readonly type: Exclude<PageType, 'mockup'>;
  readonly title: string;
  /** True when the page is printed on the brand's colour or its dark neutral rather than on white. */
  readonly painted: boolean;
}

const printed = (type: PageType): type is Exclude<PageType, 'mockup'> => type !== 'mockup';

/** The printed pages of an example's guideline (mockup pages left out), in reading order. */
export function charterPages(exampleId: string): readonly CharterPage[] {
  const { document, view } = demoFor(exampleId);
  return orderedPages(document).flatMap((page, index) => {
    if (!printed(page.type)) return [];
    const frame = layoutAt(view.outline, index + 1, page.title).frame ?? 'white';
    return [{ id: page.id, type: page.type, title: page.title, painted: frame !== 'white' }];
  });
}

/**
 * `count` pages of the guideline, each page once: the cover first, then the pages printed in colour, then
 * the others, each group in reading order. Fewer when the guideline has fewer printed pages.
 */
export function pickPages(exampleId: string, count: number): readonly CharterPage[] {
  const pages = charterPages(exampleId);
  const cover = pages.filter((page) => page.type === 'cover').slice(0, 1);
  const rest = pages.filter((page) => !cover.includes(page));
  const painted = rest.filter((page) => page.painted);
  const white = rest.filter((page) => !page.painted);
  return [...cover, ...painted, ...white].slice(0, Math.max(count, 0));
}

export function CharterSheet({
  exampleId,
  pageId,
  format,
}: {
  readonly exampleId: string;
  readonly pageId: string;
  readonly format: Extract<PageFormat, 'portrait' | 'landscape'>;
}) {
  const { document, view } = demoFor(exampleId);
  const pages = orderedPages(document);
  const index = pages.findIndex((page) => page.id === pageId);
  const page = pages[index];
  if (page === undefined) return null;
  const occurrence = occurrencesOf(pages)[index] ?? { index: 0, count: 1 };
  const context = {
    ...printContext({
      document,
      page,
      view,
      number: index + 1,
      total: pages.length,
      year: YEAR,
      occurrence,
    }),
    format,
    portrait: format === 'portrait',
  };
  const Renderer = RENDERERS[page.type];
  return (
    <HeadingScope value="none">
      <Renderer context={context} />
    </HeadingScope>
  );
}
