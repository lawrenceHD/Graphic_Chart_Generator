import { pageFormat, type BrandDocument, type Page } from '@app/document';
import { isPortraitFormat } from '../pages/page-format';
import { sectionOfData } from '../pages/section';
import type { SheetContext } from '../pages/sheet';
import { SHEET_WORDS } from '../pages/sheet-words';
import { evidenceOf, type Occurrence } from '../pages/variant';
import type { BrandView } from './brand-view';

/**
 * What a sheet is drawn from in the print view: the same fields as on the canvas (sheet-slot.tsx), so that
 * the PDF follows the format of each page (its own, else the document's, else A4 landscape) and its block
 * overrides.
 */
export function printContext({
  document,
  page,
  view,
  number,
  total,
  year,
  occurrence,
}: {
  readonly document: BrandDocument;
  readonly page: Page;
  readonly view: BrandView;
  readonly number: number;
  readonly total: number;
  readonly year: number;
  readonly occurrence: Occurrence;
}): SheetContext {
  const format = pageFormat(document, page);
  return {
    view,
    words: SHEET_WORDS[view.language],
    number,
    total,
    portrait: isPortraitFormat(format),
    format,
    type: page.type,
    blocks: page.overrides.blocks,
    title: page.title,
    background: page.overrides.background,
    year,
    occurrence,
    evidence: evidenceOf(page.data),
    section: sectionOfData(page.data),
  };
}
