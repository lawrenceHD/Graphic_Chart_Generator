import type { Page, PageFormat } from '@app/document';
import { isPortraitFormat } from '../pages/page-format';
import { sectionOfData } from '../pages/section';
import type { SheetContext } from '../pages/sheet';
import { SHEET_WORDS } from '../pages/sheet-words';
import type { Occurrence } from '../pages/variant';
import type { BrandView } from './brand-view';

/**
 * What a sheet is drawn from, on the canvas and in the print view alike, so that the PDF is the page seen in
 * the studio: its format (its own, else the document's, else A4 landscape) and its block overrides.
 */
export function sheetContext({
  page,
  format,
  view,
  number,
  total,
  year,
  occurrence,
}: {
  readonly page: Page;
  readonly format: PageFormat;
  readonly view: BrandView;
  /** Place of the page in reading order, from 1. */
  readonly number: number;
  readonly total: number;
  readonly year: number;
  readonly occurrence: Occurrence;
}): SheetContext {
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
    section: sectionOfData(page.data),
  };
}
