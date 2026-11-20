import { z } from 'zod';

// ADR-046: 'landscape' and 'portrait' keep their name and mean A4, the size the sheet has always been drawn
// at (apps/web/src/studio/pages/sheet.tsx, 297/210); the other formats are explicit.
export const PAGE_FORMATS = [
  'landscape',
  'portrait',
  'a3-landscape',
  'a3-portrait',
  'letter-landscape',
  'letter-portrait',
  'screen-16-9',
] as const;

export const PageFormatSchema = z.enum(PAGE_FORMATS);
export type PageFormat = z.infer<typeof PageFormatSchema>;

export const DEFAULT_PAGE_FORMAT: PageFormat = 'landscape';

// Sizes in millimetres; 16:9 is the widescreen slide, 13.333 × 7.5 in.
export const PAGE_FORMAT_SIZES: Readonly<
  Record<PageFormat, { readonly widthMm: number; readonly heightMm: number }>
> = {
  landscape: { widthMm: 297, heightMm: 210 },
  portrait: { widthMm: 210, heightMm: 297 },
  'a3-landscape': { widthMm: 420, heightMm: 297 },
  'a3-portrait': { widthMm: 297, heightMm: 420 },
  'letter-landscape': { widthMm: 279.4, heightMm: 215.9 },
  'letter-portrait': { widthMm: 215.9, heightMm: 279.4 },
  'screen-16-9': { widthMm: (25.4 * 40) / 3, heightMm: 190.5 },
};

/** Format of a page: its own override, else the document's, else A4 landscape. */
export function pageFormat(
  document: { readonly format?: PageFormat | undefined },
  page: { readonly overrides: { readonly format?: PageFormat | undefined } },
): PageFormat {
  return page.overrides.format ?? document.format ?? DEFAULT_PAGE_FORMAT;
}
