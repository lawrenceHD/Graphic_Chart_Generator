import { contrastRatio } from '@app/color-engine';

// The ground the logo node shows the colour logo on, chosen by measured contrast (critique of 2026-11-30: a white
// logo on pale pink paper was nearly invisible). The colour file is shown untouched; only its ground changes.

export interface LogoGrounds {
  /** The brand's light neutral: the first choice. */
  readonly paper: string;
  /** The brand's primary colour. */
  readonly field: string;
  /** The brand's dark neutral. */
  readonly ink: string;
}

/** A mark reads at 3:1 against its ground (WCAG 1.4.11, non-text contrast). */
const READS = 3;
/** Inks this close to white are counters inside a coloured mark when the mark has other inks. */
const NEAR_WHITE = 1.2;

const NAMED: Readonly<Record<string, string>> = { white: '#FFFFFF', black: '#000000' };
const COLOUR =
  /(?:fill|stroke|stop-color)\s*[:=]\s*["']?\s*(#[0-9a-f]{6}|#[0-9a-f]{3}|white|black)\b/giu;

function normalise(raw: string): string {
  const lower = raw.toLowerCase();
  const named = NAMED[lower];
  if (named !== undefined) return named;
  if (lower.length === 4) {
    return `#${lower.slice(1).replace(/./gu, (digit) => digit + digit)}`.toUpperCase();
  }
  return lower.toUpperCase();
}

/** The colours a drawing paints with (fills, strokes, gradient stops), once each, in order of appearance. */
export function svgInks(svg: string): readonly string[] {
  const inks = new Set<string>();
  for (const match of svg.matchAll(COLOUR)) {
    const [, raw] = match;
    if (raw !== undefined) inks.add(normalise(raw));
  }
  return [...inks];
}

/** The weakest contrast of the inks on a ground. */
const weakest = (inks: readonly string[], ground: string): number =>
  Math.min(...inks.map((ink) => contrastRatio(ink, ground)));

/**
 * Paper, then the brand field, then the dark neutral: the first where every ink reads at 3:1; else the one where
 * the weakest ink reads best. White counters are ignored when the mark has other inks; no known ink keeps paper.
 */
export function logoGround(inks: readonly string[], grounds: LogoGrounds): string {
  if (inks.length === 0) return grounds.paper;
  const coloured = inks.filter((ink) => contrastRatio(ink, '#FFFFFF') >= NEAR_WHITE);
  const measured = coloured.length > 0 ? coloured : inks;
  const order = [grounds.paper, grounds.field, grounds.ink];
  const first = order.find((ground) => weakest(measured, ground) >= READS);
  if (first !== undefined) return first;
  return order.reduce((best, ground) =>
    weakest(measured, ground) > weakest(measured, best) ? ground : best,
  );
}
