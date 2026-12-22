// The grounds of the fan's side cards in 18.jpg: each card its own saturated colour, never the same as its
// neighbour. Every ground comes from the brand's palette (its colours or a blend of two of them), so a brand
// change repaints the fan. They are hex colours, not CSS mixes: the page printed on a ground reads its ink
// and its logo version from the ground's value (painted-sheet.tsx), and the card shows the ground itself
// while a page turns over.
import { rgbOf } from '../../../brand/color';

export interface FanPalette {
  readonly primary: string;
  readonly accent: string;
  readonly neutralLight: string;
  readonly neutralDark: string;
}

const hex2 = (value: number): string =>
  Math.round(Math.min(255, Math.max(0, value)))
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();

/** `share` percent of `a` over `b`, mixed in sRGB. */
export function blend(a: string, share: number, b: string): string {
  const top = rgbOf(a);
  const under = rgbOf(b);
  const part = (index: 0 | 1 | 2): string =>
    hex2((top[index] * share + under[index] * (100 - share)) / 100);
  return `#${part(0)}${part(1)}${part(2)}`;
}

/**
 * The grounds by place, as `tintAt` reads them: the centre first, then k = -1, 1, -2, 2, -3, 3.
 * Centre: a light primary (the cover is printed on the primary, the ground only shows while it turns).
 * Side cards: the primary, the accent, the dark neutral, a deep primary (the negative logo), a blend of
 * primary and accent, and the pattern's accent-over-light blend.
 */
export function fanTints(palette: FanPalette): readonly string[] {
  const { primary, accent, neutralLight, neutralDark } = palette;
  return [
    blend(primary, 32, neutralLight),
    primary,
    accent,
    neutralDark,
    blend(primary, 62, neutralDark),
    blend(primary, 50, accent),
    blend(accent, 45, neutralLight),
  ];
}

/** The ground of the card `k` places from the centre (-3 to 3). */
export function tintAt(tints: readonly string[], k: number): string | null {
  const index = k === 0 ? 0 : (Math.abs(k) - 1) * 2 + (k < 0 ? 1 : 2);
  return tints[index] ?? null;
}
