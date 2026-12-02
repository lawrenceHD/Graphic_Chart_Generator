import { parseHex } from '@app/color-engine';
import type { RasterError } from '@app/contracts';
import { err, ok, type Result } from '@app/kernel';
import type { RgbaRaster } from '../mono/fidelity.js';

// Cut-out of a raster logo uploaded on an opaque background: the background becomes transparent and every
// other pixel is kept, unmixed from the background (alpha = how far it stands from it). Laid back on its
// own background, the cut-out gives the upload again; no colour is snapped to an ink, so gradients,
// textures and anti-aliased edges survive. The inks only tell an edge (ink over ground, partial alpha) from
// a blend of two inks (opaque).

type Rgb = readonly [number, number, number];

/** RGB distance under which a pixel is the background (compression noise of a JPEG). */
export const CUTOUT_NOISE = 6;
// Fallback distance of full ink for a pixel no ink explains, when the logo has no ink to measure it by.
const DEFAULT_FULL = 128;

const rgbOf = (hex: string): Rgb | null => {
  const parsed = parseHex(hex);
  return parsed.ok ? [parsed.value.r, parsed.value.g, parsed.value.b] : null;
};
const distance = (a: Rgb, b: Rgb): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Position t of p along a→b (clamped to [0, 1]) and its distance to the segment. */
function along(p: Rgb, a: Rgb, b: Rgb): readonly [number, number] {
  const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
  const length = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
  const raw =
    length === 0
      ? 0
      : ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1] + (p[2] - a[2]) * v[2]) / length;
  const t = Math.min(1, Math.max(0, raw));
  return [t, Math.hypot(p[0] - a[0] - t * v[0], p[1] - a[1] - t * v[1], p[2] - a[2] - t * v[2])];
}

/** Least alpha for which the unmixed colour stays within 0..255 on every channel. */
function leastAlpha(p: Rgb, ground: Rgb): number {
  let alpha = 0;
  for (let channel = 0; channel < 3; channel += 1) {
    const value = p[channel] ?? 0;
    const base = ground[channel] ?? 0;
    if (value > base) alpha = Math.max(alpha, (value - base) / (255 - base));
    else if (value < base) alpha = Math.max(alpha, (base - value) / base);
  }
  return alpha;
}

interface Ink {
  readonly rgb: Rgb;
  /** Distance of the ink from the ground. */
  readonly reach: number;
}

/** Alpha of one opaque pixel against the ground. */
function alphaOf(p: Rgb, ground: Rgb, inks: readonly Ink[], full: number): number {
  const gap = distance(p, ground);
  if (gap <= CUTOUT_NOISE) return 0;
  let best = Number.POSITIVE_INFINITY;
  let estimate = Math.min(1, gap / full);
  if (full - gap <= CUTOUT_NOISE) estimate = 1;
  for (const [index, ink] of inks.entries()) {
    const tolerance = Math.max(16, 0.12 * ink.reach);
    const [t, off] = along(p, ground, ink.rgb);
    if (off <= tolerance && off < best) {
      best = off;
      // Within the noise of the ink itself: the ink, opaque, not a lighter translucent pixel.
      estimate = (1 - t) * ink.reach <= CUTOUT_NOISE ? 1 : t;
    }
    // A blend of two touching inks is opaque.
    for (const other of inks.slice(index + 1)) {
      const [, between] = along(p, ink.rgb, other.rgb);
      if (between <= Math.max(16, 0.12 * distance(ink.rgb, other.rgb)) && between < best) {
        best = between;
        estimate = 1;
      }
    }
  }
  return Math.min(1, Math.max(leastAlpha(p, ground), estimate));
}

/**
 * The logo of an opaque upload cut out of its `background` (#RRGGBB). `inks` are the logo's colours
 * (palette clusters); without them every pixel is unmixed by its distance alone.
 */
export function cutOut(
  raster: RgbaRaster,
  background: string,
  inks: readonly string[] = [],
): Result<RgbaRaster, RasterError> {
  const ground = rgbOf(background);
  if (ground === null)
    return err({ code: 'RASTER_FAILED', reason: 'background is not a #RRGGBB colour' });
  const measured = inks
    .map(rgbOf)
    .filter((rgb): rgb is Rgb => rgb !== null)
    .map((rgb) => ({ rgb, reach: distance(rgb, ground) }))
    .filter((ink) => ink.reach > CUTOUT_NOISE);
  const full = measured.length === 0 ? DEFAULT_FULL : Math.min(...measured.map((ink) => ink.reach));
  const out = new Uint8Array(raster.rgba.length);
  // Logos hold few distinct colours: each is unmixed once.
  const memo = new Map<number, readonly [number, number, number, number]>();
  for (let offset = 0; offset + 3 < raster.rgba.length; offset += 4) {
    const source = raster.rgba[offset + 3] ?? 0;
    if (source === 0) continue;
    const p: Rgb = [
      raster.rgba[offset] ?? 0,
      raster.rgba[offset + 1] ?? 0,
      raster.rgba[offset + 2] ?? 0,
    ];
    const key = (p[0] << 16) | (p[1] << 8) | p[2];
    let unmixed = memo.get(key);
    if (unmixed === undefined) {
      const alpha = alphaOf(p, ground, measured, full);
      // Rounded up, so the unmixed colour never leaves 0..255; laid on the ground it gives p back.
      const level = Math.min(255, Math.ceil(alpha * 255 - 1e-6));
      const channel = (index: 0 | 1 | 2): number =>
        level === 0
          ? 0
          : Math.min(
              255,
              Math.max(0, Math.round(ground[index] + (p[index] - ground[index]) / (level / 255))),
            );
      unmixed = [channel(0), channel(1), channel(2), level];
      memo.set(key, unmixed);
    }
    const [r, g, b, level] = unmixed;
    if (level === 0) continue;
    out[offset] = r;
    out[offset + 1] = g;
    out[offset + 2] = b;
    out[offset + 3] = Math.round((level * source) / 255);
  }
  return ok({ width: raster.width, height: raster.height, rgba: out });
}
