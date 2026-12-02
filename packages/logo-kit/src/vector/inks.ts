import { deltaEOk, extractPalette } from '@app/color-engine';
import { ok, err, type Result } from '@app/kernel';
import type { RgbaRaster } from '../mono/fidelity.js';

// Inks of a raster logo for its tracing, read apart from the four colour roles: up to 16 flat colours. A
// logo drawn with a gradient or a texture is not a set of flat inks: its palette breaks into neighbouring
// clusters, each one close to the next. Measured on the corpus (05_ENGINES.md §6): the closest pair of
// clusters of every gradient logo lies within 0.06 OKLab, of every flat logo beyond 0.25. The step sits just above
// the gradient side: two flat inks may be 0.10 apart (yellow #FFE119 and lime #BCF60C of the 12-ink test).

export const MAX_TRACE_INKS = 16;
/** Two sizeable clusters closer than this (OKLab) are steps of one gradient, not two inks. */
export const GRADIENT_STEP = 0.08;
// Clusters below this share (anti-aliasing leftovers, a small detail) do not decide the gradient.
const SIZEABLE_SHARE = 0.02;

export interface InkReading {
  /** Flat colours of the logo, #RRGGBB, largest first, background excluded. */
  readonly inks: readonly string[];
  /** Uniform background of an opaque upload, or null. */
  readonly background: string | null;
  /** True when the colours are steps of gradients or a texture: a tracing would band them. */
  readonly gradient: boolean;
}

export function readInks(raster: RgbaRaster): Result<InkReading, 'EMPTY_IMAGE'> {
  const extracted = extractPalette(
    { width: raster.width, height: raster.height, data: new Uint8ClampedArray(raster.rgba) },
    { maxClusters: MAX_TRACE_INKS },
  );
  if (!extracted.ok) return err(extracted.error);
  const { clusters, background } = extracted.value;
  const sizeable = clusters.filter((cluster) => cluster.share >= SIZEABLE_SHARE);
  const gradient = sizeable.some((cluster, index) =>
    sizeable.slice(index + 1).some((other) => deltaEOk(cluster.hex, other.hex) < GRADIENT_STEP),
  );
  return ok({
    inks: clusters.map((cluster) => cluster.hex),
    background: background?.hex ?? null,
    gradient,
  });
}
