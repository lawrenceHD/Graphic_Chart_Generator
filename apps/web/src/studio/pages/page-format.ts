import { PAGE_FORMAT_SIZES, type PageFormat } from '@app/document';

// The sheets are drawn in units (--u) that scale with the page, designed on a content area of 100 x 70.7 units
// (A4 landscape). Another format keeps the same unit when it has the same ratio (A3), and a smaller one when
// the page is shorter than that area (16:9), so the content never overflows: it recomposes in the room left.
const AREA_LONG = 100;
const AREA_SHORT = 70.7;

export function isPortraitFormat(format: PageFormat): boolean {
  const { widthMm, heightMm } = PAGE_FORMAT_SIZES[format];
  return heightMm > widthMm;
}

/** CSS `aspect-ratio` of a page: its width and height in millimetres. */
export function formatAspect(format: PageFormat): string {
  const { widthMm, heightMm } = PAGE_FORMAT_SIZES[format];
  return `${String(widthMm)} / ${String(heightMm)}`;
}

const unitMmOf = (widthMm: number, heightMm: number): number =>
  Math.min(Math.max(widthMm, heightMm) / AREA_LONG, Math.min(widthMm, heightMm) / AREA_SHORT);

/** Width and height of a page in sheet units: 100 x 70.7 in A4 landscape. */
export function formatDims(format: PageFormat): {
  readonly width: number;
  readonly height: number;
} {
  const { widthMm, heightMm } = PAGE_FORMAT_SIZES[format];
  const unitMm = unitMmOf(widthMm, heightMm);
  return { width: widthMm / unitMm, height: heightMm / unitMm };
}

/** One sheet unit, in `cqw` of the page: a hundredth of the long side, limited so the short side holds 70.7. */
export function formatUnit(format: PageFormat): string {
  const { widthMm, heightMm } = PAGE_FORMAT_SIZES[format];
  const unitMm = unitMmOf(widthMm, heightMm);
  const cqw = Math.round((unitMm / widthMm) * 100 * 10000) / 10000;
  return `${String(cqw)}cqw`;
}
