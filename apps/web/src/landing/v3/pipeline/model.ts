import type { PageType } from '@app/contracts';
import type { BrandDocument } from '@app/document';
import { orderedPages } from '../../../studio/workspace/brand-view';

// Pure logic of the node editor: the cable curves the pulses travel, the page strip, and the colouring of the
// exported token files. No React here, so each rule is tested alone.

export interface Point {
  readonly x: number;
  readonly y: number;
}

export type Curve = readonly [Point, Point, Point, Point];

/** `count` points evenly spread in t along a cubic Bézier curve, both ends included. */
export function bezierPoints(curve: Curve, count: number): readonly Point[] {
  const [a, b, c, d] = curve;
  const total = Math.max(2, Math.round(count));
  return Array.from({ length: total }, (_, index) => {
    const t = index / (total - 1);
    const u = 1 - t;
    const w0 = u * u * u;
    const w1 = 3 * u * u * t;
    const w2 = 3 * u * t * t;
    const w3 = t * t * t;
    return {
      x: w0 * a.x + w1 * b.x + w2 * c.x + w3 * d.x,
      y: w0 * a.y + w1 * b.y + w2 * c.y + w3 * d.y,
    };
  });
}

/** The SVG path of a curve. */
export function curvePath(curve: Curve): string {
  const [a, b, c, d] = curve;
  return `M${String(a.x)} ${String(a.y)} C${String(b.x)} ${String(b.y)} ${String(c.x)} ${String(c.y)} ${String(d.x)} ${String(d.y)}`;
}

export type SheetType = Exclude<PageType, 'mockup'>;

export interface StripPage {
  readonly type: SheetType;
  readonly title: string;
}

const isSheet = (type: PageType): type is SheetType => type !== 'mockup';

/** One entry per page type, in reading order: the preview draws the first page of each type. */
export function stripPages(document: BrandDocument): readonly StripPage[] {
  const seen = new Set<PageType>();
  const pages: StripPage[] = [];
  for (const page of orderedPages(document)) {
    if (seen.has(page.type)) continue;
    seen.add(page.type);
    if (isSheet(page.type)) pages.push({ type: page.type, title: page.title });
  }
  return pages;
}

/** Moves along the strip and wraps at both ends; an empty strip stays at 0. */
export function stepIndex(index: number, delta: number, length: number): number {
  if (length <= 0) return 0;
  return (((index + delta) % length) + length) % length;
}

export type TokenFormat = 'css' | 'dtcg';
export type TokenKind = 'comment' | 'name' | 'value' | 'colour' | 'punct' | 'plain';

export interface TokenSegment {
  readonly kind: TokenKind;
  readonly text: string;
}

const HEX = /^#[0-9a-f]{3,8}$/iu;
const CSS_DECLARATION = /^(\s*)(--[\w-]+)(:\s*)(.+?)(;)$/u;
const JSON_PAIR = /^(\s*)("[^"]+")(:\s*)(.*?)(,?)$/u;

function valueKind(raw: string): TokenKind {
  const bare = raw.replace(/^"|"$/gu, '');
  return HEX.test(bare) ? 'colour' : 'value';
}

/** Splits one line of an exported token file into coloured segments; the text is kept exactly. */
export function highlight(line: string, format: TokenFormat): readonly TokenSegment[] {
  if (line.trim() === '') return [{ kind: 'plain', text: line }];
  if (format === 'css') {
    if (line.trim().startsWith('/*')) return [{ kind: 'comment', text: line }];
    const match = CSS_DECLARATION.exec(line);
    if (match === null) return [{ kind: 'punct', text: line }];
    const [, indent = '', name = '', colon = '', value = '', end = ''] = match;
    return [
      { kind: 'plain', text: indent },
      { kind: 'name', text: name },
      { kind: 'punct', text: colon },
      { kind: valueKind(value), text: value },
      { kind: 'punct', text: end },
    ];
  }
  const match = JSON_PAIR.exec(line);
  if (match === null) return [{ kind: 'punct', text: line }];
  const [, indent = '', key = '', colon = '', value = '', comma = ''] = match;
  const segments: TokenSegment[] = [
    { kind: 'plain', text: indent },
    { kind: 'name', text: key },
    { kind: 'punct', text: colon },
  ];
  if (value === '{' || value === '') segments.push({ kind: 'punct', text: value });
  else segments.push({ kind: valueKind(value), text: value });
  segments.push({ kind: 'punct', text: comma });
  return segments.filter((segment) => segment.text !== '');
}

/** The hex colour a segment names, for its swatch, or null. */
export function segmentColour(segment: TokenSegment): string | null {
  if (segment.kind !== 'colour') return null;
  return segment.text.replace(/^"|"$/gu, '');
}
