import type { BrandDocument } from '@app/document';

// The one page count the home states (critique of 2026-11-30: "10 pages" here, "11" there). It follows the
// product's plan (packages/document/src/plans.ts, ADR-049): the tokens page is an annex outside the count; every
// other page, mockup pages included, is a page of the guideline. Sections that say "N pages" read it from here.

export function guidelinePageCount(document: BrandDocument): number {
  return document.pages.filter((page) => page.type !== 'tokens').length;
}
