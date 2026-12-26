import type { RgbaRaster } from '../mono/fidelity.js';
import { readInks } from './coverage.js';
import { colourAt, isGradient, rgb, squared } from './ink.js';

// How much of the logo each colour of its palette covers (ADR-035, ADR-052). A palette read pixel by pixel
// also counts the soft edges of the shapes, and splits a black that compression made uneven.

/** Two colours no eye tells apart are one ink of the palette. */
const TWIN = 16 ** 2;
/** Below this share of the logo, a colour of the palette is only the soft edge of another one. */
const LEAST_SHARE = 0.005;

/**
 * Surface each colour of a palette really covers in the logo, adding up to 1. A colour read on soft edges
 * only gets 0, and so does the narrower of two colours no eye tells apart.
 */
export function inkShares(
  raster: RgbaRaster,
  colors: readonly string[],
  background: string | null,
): number[] {
  const palette = colors.map(rgb);
  const { inks, layers } = readInks(raster, colors, background);
  const surface = colors.map(() => 0);
  const add = (index: number, share: number) => (surface[index] = (surface[index] ?? 0) + share);
  const asked = palette.flatMap((colour, index) =>
    colour === null ? [] : [[index, colour] as const],
  );
  for (const [rank, layer] of layers.entries()) {
    const ink = inks[rank];
    const own = asked[rank]?.[0];
    if (own !== undefined) {
      add(
        own,
        layer.reduce((sum, share) => sum + share, 0),
      );
      continue;
    }
    // A gradient is told by the colours of the palette it goes through.
    if (ink === undefined || !isGradient(ink)) continue;
    for (const [pixel, share] of layer.entries()) {
      if (share === 0) continue;
      const seen = colourAt(ink, pixel % raster.width, Math.floor(pixel / raster.width));
      const [near] = asked.reduce<readonly [number, number]>(
        (best, [index, colour]) =>
          squared(seen, colour) < best[1] ? [index, squared(seen, colour)] : best,
        [-1, Number.POSITIVE_INFINITY],
      );
      if (near >= 0) add(near, share);
    }
  }
  const widest = surface
    .map((_, index) => index)
    .sort((a, b) => (surface[b] ?? 0) - (surface[a] ?? 0));
  for (const [rank, index] of widest.entries()) {
    const colour = palette[index];
    const twin = widest.slice(0, rank).find((other) => {
      const wider = palette[other];
      return (surface[other] ?? 0) > 0 && colour && wider && squared(colour, wider) <= TWIN;
    });
    if (twin === undefined) continue;
    add(twin, surface[index] ?? 0);
    surface[index] = 0;
  }
  const total = surface.reduce((sum, share) => sum + share, 0);
  const kept = surface.map((share) => (share < total * LEAST_SHARE ? 0 : share));
  const rest = kept.reduce((sum, share) => sum + share, 0);
  return kept.map((share) => (rest === 0 ? 0 : share / rest));
}

/**
 * The colours of a palette that cover a surface of the logo, with the share they cover, the widest first; a
 * background kept as a brand colour stays ahead. A palette none of whose colours is found is left as it is.
 */
export function surfaceClusters<T extends { readonly hex: string; readonly share: number }>(
  raster: RgbaRaster,
  clusters: readonly T[],
  background: string | null,
): readonly T[] {
  const shares = inkShares(
    raster,
    clusters.map(({ hex }) => hex),
    background,
  );
  const kept = clusters.flatMap((cluster, index) => {
    const share = shares[index] ?? 0;
    return share === 0 ? [] : [{ ...cluster, share }];
  });
  const rank = ({ hex, share }: T): number => (hex === background ? 2 : share);
  return kept.length === 0 ? clusters : kept.sort((a, b) => rank(b) - rank(a));
}
