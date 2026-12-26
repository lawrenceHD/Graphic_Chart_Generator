import type { RgbaRaster } from '../mono/fidelity.js';

// A logo is often saved larger than it was: enlarged by a chat application, a web page, a slide. The extra
// pixels hold no detail, only soft edges full of colours that are not in the logo. The upload is brought back
// to the size its sharpness is worth before its colours and its shapes are read (05_ENGINES.md §5, ADR-052).

/** An edge counts when it changes a channel at least this much. */
const CONTRAST = 72;
/** Widest edges, in pixels, that still place the outline well: anti-aliasing, or a light blur. */
const SHARP_EDGE = 2.2;
/** A logo is never brought below this many pixels on its larger side. */
const LEAST_SIDE = 160;
const LINES = 160;

/** Median width of the edges, in pixels: contrast of each edge over its steepest step. */
export function edgeWidth({ width, height, rgba }: RgbaRaster): number {
  const widths: number[] = [];
  const read = (length: number, offsetOf: (index: number) => number): void => {
    for (let channel = 0; channel < 4; channel += 1) {
      let previous = rgba[offsetOf(0) + channel] ?? 0;
      let [way, change, steepest] = [0, 0, 0];
      for (let index = 1; index <= length; index += 1) {
        const value = index < length ? (rgba[offsetOf(index) + channel] ?? 0) : previous;
        const step = value - previous;
        previous = value;
        // A run goes on while it keeps its way; a step of 1 or 2 is noise.
        if (Math.abs(step) > 2 && (way === 0 || Math.sign(step) === way)) {
          way = Math.sign(step);
          change += Math.abs(step);
          steepest = Math.max(steepest, Math.abs(step));
          continue;
        }
        if (change >= CONTRAST) widths.push(change / steepest);
        way = Math.abs(step) > 2 ? Math.sign(step) : 0;
        change = steepest = way === 0 ? 0 : Math.abs(step);
      }
    }
  };
  for (let line = 0; line < LINES; line += 1) {
    const y = Math.floor(((line + 0.5) * height) / LINES);
    const x = Math.floor(((line + 0.5) * width) / LINES);
    read(width, (index) => (y * width + index) * 4);
    read(height, (index) => (index * width + x) * 4);
  }
  if (widths.length === 0) return 1;
  widths.sort((a, b) => a - b);
  return widths[Math.floor(widths.length / 2)] ?? 1;
}

/** The upload at the size its sharpness is worth; the same raster when it is sharp. */
export function naturalSize(raster: RgbaRaster): RgbaRaster {
  const { width, height, rgba } = raster;
  const factor = Math.min(
    Math.floor(edgeWidth(raster) / SHARP_EDGE),
    Math.floor(Math.max(width, height) / LEAST_SIDE),
  );
  if (factor < 2) return raster;
  const w = Math.floor(width / factor);
  const h = Math.floor(height / factor);
  if (w < 1 || h < 1) return raster;
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1) {
      const sum = [0, 0, 0];
      let alpha = 0;
      for (let j = 0; j < factor; j += 1)
        for (let i = 0; i < factor; i += 1) {
          const offset = ((y * factor + j) * width + x * factor + i) * 4;
          const a = rgba[offset + 3] ?? 0;
          alpha += a;
          // Colours weigh by their alpha: a clear pixel has none.
          for (let channel = 0; channel < 3; channel += 1)
            sum[channel] = (sum[channel] ?? 0) + (rgba[offset + channel] ?? 0) * a;
        }
      const offset = (y * w + x) * 4;
      for (let channel = 0; channel < 3; channel += 1)
        out[offset + channel] = alpha === 0 ? 0 : Math.round((sum[channel] ?? 0) / alpha);
      out[offset + 3] = Math.round(alpha / (factor * factor));
    }
  return { width: w, height: h, rgba: out };
}
