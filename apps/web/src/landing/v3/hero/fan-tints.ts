// The grounds of the fan's cards in 18.jpg: each card its own saturated colour, never the same as its
// neighbour. Here every ground comes from the brand's palette (its colours, its extra colours, or a mix of
// two of them), so a brand change repaints the fan. Plain CSS colours: the mixes are left to the browser.

export interface FanPalette {
  readonly primary: string;
  readonly accent: string;
  readonly neutralLight: string;
  readonly neutralDark: string;
  readonly extra: readonly string[];
}

const mix = (a: string, share: number, b: string): string =>
  `color-mix(in oklab, ${a} ${String(share)}%, ${b})`;

/**
 * The seven grounds: the centre first, then outwards, left before right. The cover in the centre is printed
 * on the primary colour, so its ground is a light primary and the two cards beside it take the accent and a
 * primary-accent blend; the brand's extra colours come next.
 */
export function fanTints(palette: FanPalette): readonly string[] {
  const { primary, accent, neutralLight, neutralDark, extra } = palette;
  return [
    mix(primary, 32, neutralLight),
    accent,
    mix(primary, 50, accent),
    extra[0] ?? mix(primary, 55, neutralLight),
    extra[1] ?? mix(accent, 55, neutralLight),
    primary,
    mix(accent, 70, neutralDark),
  ];
}

/** The ground of the card `k` places from the centre (-3 to 3). */
export function tintAt(tints: readonly string[], k: number): string | null {
  const index = k === 0 ? 0 : (Math.abs(k) - 1) * 2 + (k < 0 ? 1 : 2);
  return tints[index] ?? null;
}
