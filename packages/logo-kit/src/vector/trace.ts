import type { RasterError, Rasterizer } from '@app/contracts';
import { err, ok, type Result } from '@app/kernel';
import { sanitizeSvg } from '@app/svg-engine';
import { iou, type RgbaRaster } from '../mono/fidelity.js';
import { readInks } from './coverage.js';
import { pathOf } from './fit.js';
import { colourAt, hexOf, isGradient, rgb, squared, type Gradient, type Ink } from './ink.js';
import { naturalSize } from './natural.js';
import { areaOf, outlines, type Point } from './outline.js';

// Raster path of 05_ENGINES.md §5 (T-011, ADR-052): a PNG or JPEG logo becomes a vector one, ink by ink, and
// comes out cleaner than it went in. coverage.ts says which ink each pixel holds, outline.ts reads the edge
// between the pixels, fit.ts draws it. The result is scored against the upload, never shown as the original.

export interface VectorizeOptions {
  /** Inks of the logo (palette clusters), background excluded, the widest first. */
  readonly colors: readonly string[];
  /** Opaque background colour, or null for a transparent upload. */
  readonly background: string | null;
  /** Least width of the drawing, in units of its viewBox. */
  readonly width: number;
  /** Frame of the drawing: the one of the upload (by default), or the logo alone, without its margins. */
  readonly frame?: 'upload' | 'ink';
}
export interface VectorLogo {
  /** Sanitized SVG, one path group per ink; the shapes of a changing colour share one gradient. */
  readonly svg: string;
  /** How much of the upload's shape and colours the drawing kept, from 0 to 1. */
  readonly fidelity: number;
  /** Colours drawn, in order: the inks of the logo, then the stops of its gradients. */
  readonly colors: readonly string[];
}

/** Share from which a pixel is fully one ink. */
const FULL = 0.98;
/** Alpha from which a pixel belongs to the logo. */
const PAINTED = 24;
/** A stroke thinner than this many edge widths has no straight part between its corners. */
const THIN = 2.4;

/**
 * Two inks that touch share an edge, and a thin line of paper would show through it. The ink drawn first
 * runs one pixel under the ones drawn over it.
 */
function trap(layers: readonly Float32Array[], width: number): Float32Array[] {
  const above = new Float32Array(layers[0]?.length ?? 0);
  const trapped = layers.map((layer) => layer);
  for (let rank = layers.length - 1; rank >= 0; rank -= 1) {
    const layer = layers[rank];
    if (layer === undefined) continue;
    const out = layer.slice();
    for (let pixel = 0; pixel < layer.length; pixel += 1) {
      const over = above[pixel] ?? 0;
      if (over === 0) continue;
      let near = (layer[pixel] ?? 0) > 0;
      const x = pixel % width;
      for (let dy = -width; dy <= width && !near; dy += width)
        for (let dx = -1; dx <= 1 && !near; dx += 1)
          near = x + dx >= 0 && x + dx < width && (layer[pixel + dy + dx] ?? 0) >= 0.5;
      if (near) out[pixel] = Math.min(1, (layer[pixel] ?? 0) + over);
    }
    trapped[rank] = out;
    for (let pixel = 0; pixel < layer.length; pixel += 1)
      above[pixel] = Math.min(1, (above[pixel] ?? 0) + (layer[pixel] ?? 0));
  }
  return trapped;
}

function inside(point: Point, loop: readonly Point[]): boolean {
  let within = false;
  for (const [index, [x, y]] of loop.entries()) {
    const [px, py] = loop[(index + loop.length - 1) % loop.length] ?? [x, y];
    if (y > point[1] !== py > point[1] && point[0] < ((px - x) * (point[1] - y)) / (py - y) + x)
      within = !within;
  }
  return within;
}

/** One path per shape: an outer edge with the holes cut in it. */
function shapes(loops: readonly (readonly Point[])[], scale: number, soft: number): string[] {
  const areas = loops.map(areaOf);
  // The largest outline of an ink is always an outer edge: the sign of its area is the one of them all.
  const largest = areas.reduce((top, area) => (Math.abs(area) > Math.abs(top) ? area : top), 0);
  const outer = loops.flatMap((loop, index) => {
    const area = areas[index] ?? 0;
    return area * largest > 0 ? [{ edge: loop, area: Math.abs(area), loops: [loop] }] : [];
  });
  for (const [index, loop] of loops.entries()) {
    if ((areas[index] ?? 0) * largest > 0) continue;
    const first = loop[0];
    const owner = outer
      .filter(({ edge }) => first !== undefined && inside(first, edge))
      .sort((a, b) => a.area - b.area)[0];
    owner?.loops.push(loop);
  }
  return outer.map((shape) => {
    // Mean thickness of the shape: its area over half its edges. A hole has its own: thin letters cut out of
    // a wide label are followed as closely as thin letters drawn on paper.
    const area = shape.loops.reduce((sum, loop) => sum + areaOf(loop), 0);
    const edges = shape.loops.reduce((sum, loop) => sum + lengthOf(loop), 0);
    const isThin = (surface: number, edge: number) => (2 * Math.abs(surface)) / edge < THIN * soft;
    const thin = isThin(area, edges);
    return shape.loops
      .map((loop) => pathOf(loop, scale, soft, thin || isThin(areaOf(loop), lengthOf(loop))))
      .join('');
  });
}

const lengthOf = (loop: readonly Point[]): number =>
  loop.reduce((sum, [x, y], index) => {
    const [nx, ny] = loop[(index + 1) % loop.length] ?? [x, y];
    return sum + Math.hypot(nx - x, ny - y);
  }, 0);

/** Width of an ink's edges in pixels: 1 on a sharp upload, more on a blurred or enlarged one. */
function softnessOf(layer: Float32Array, loops: readonly (readonly Point[])[]): number {
  let mixed = 0;
  for (const share of layer) if (share > 0.05 && share < 0.95) mixed += 1;
  const edge = loops.reduce((sum, loop) => sum + lengthOf(loop), 0);
  return edge === 0 ? 1 : Math.min(3, Math.max(1, mixed / edge));
}

/** A gradient as SVG draws it, in the units of the drawing. */
function gradientSvg(id: string, { from, to, stops }: Gradient, scale: number): string {
  const at = (value: number) => String(Math.round(value * scale * 100) / 100);
  const drawn = stops
    .map(
      ({ offset, colour }) =>
        `<stop offset="${String(Math.round(offset * 1000) / 1000)}" stop-color="${hexOf(colour)}"/>`,
    )
    .join('');
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${at(from[0])}" y1="${at(from[1])}" x2="${at(to[0])}" y2="${at(to[1])}">${drawn}</linearGradient>`;
}

/** The drawing framed on what it paints, from its render at the size of the upload. */
function onInk(svg: string, { width, height, rgba }: RgbaRaster, scale: number): string {
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    if ((rgba[pixel * 4 + 3] ?? 0) < PAINTED) continue;
    const x = pixel % width;
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, Math.floor(pixel / width));
    bottom = Math.floor(pixel / width);
  }
  if (right < 0) return svg;
  const box = [left, top, right - left + 1, bottom - top + 1].map((side) => String(side * scale));
  return svg.replace(/viewBox="[^"]*"/u, `viewBox="${box.join(' ')}"`);
}

const failed = (reason: string): RasterError => ({ code: 'RASTER_FAILED', reason });

/** Draws each ink of a raster logo and assembles a sanitized SVG, scored against the upload. */
export async function vectorizeRaster(
  upload: RgbaRaster,
  options: VectorizeOptions,
  rasterizer: Rasterizer,
): Promise<Result<VectorLogo, RasterError>> {
  const raster = naturalSize(upload);
  const { width, height } = raster;
  const scale = Math.max(1, Math.ceil(options.width / width));
  const colors = options.colors.map((hex) => hex.toUpperCase()).filter((hex) => rgb(hex) !== null);
  const { inks, layers } = readInks(raster, colors, options.background);
  const drawn: string[] = [];
  const gradients: string[] = [];
  const groups: string[] = [];
  for (const [index, layer] of trap(layers, width).entries()) {
    const loops = outlines(layer, width, height);
    const paths = shapes(loops, scale, softnessOf(layers[index] ?? layer, loops)).map(
      (d) => `<path d="${d}"/>`,
    );
    if (paths.length === 0) continue;
    const ink = inks[index] ?? [0, 0, 0];
    if (isGradient(ink)) {
      const id = `ink-${String(index)}`;
      gradients.push(gradientSvg(id, ink, scale));
      drawn.push(...ink.stops.map(({ colour }) => hexOf(colour)));
      groups.push(`<g fill="url(#${id})">${paths.join('')}</g>`);
      continue;
    }
    drawn.push(hexOf(ink));
    groups.push(`<g fill="${hexOf(ink)}">${paths.join('')}</g>`);
  }
  if (groups.length === 0) return err(failed('no ink to trace'));
  const [w, h] = [width * scale, height * scale].map(String);
  const sanitized = sanitizeSvg(
    new TextEncoder().encode(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w ?? ''} ${h ?? ''}" width="${w ?? ''}" height="${h ?? ''}">${gradients.length === 0 ? '' : `<defs>${gradients.join('')}</defs>`}${groups.join('')}</svg>`,
    ),
  );
  if (!sanitized.ok) return err(failed(sanitized.error.code));
  const rendered = await rasterizer.rasterize(sanitized.value.svg, width);
  if (!rendered.ok) return rendered;
  return ok({
    svg:
      options.frame === 'ink'
        ? onInk(sanitized.value.svg, rendered.value, scale)
        : sanitized.value.svg,
    fidelity: fidelityOf(rendered.value, layers, inks, width, height),
    colors: drawn,
  });
}

/** The lower of two scores: the shape (covered pixels in common) and the colours (each area in its ink). */
function fidelityOf(
  rendered: RgbaRaster,
  layers: readonly Float32Array[],
  inks: readonly Ink[],
  width: number,
  height: number,
): number {
  if (rendered.width !== width || rendered.height !== height) return 0;
  const original = new Uint8Array(width * height);
  const drawing = new Uint8Array(width * height);
  let [areas, kept] = [0, 0];
  for (let pixel = 0; pixel < original.length; pixel += 1) {
    const alpha = rendered.rgba[pixel * 4 + 3] ?? 0;
    let sum = 0;
    let held = -1;
    for (const [index, layer] of layers.entries()) {
      sum += layer[pixel] ?? 0;
      if ((layer[pixel] ?? 0) >= FULL) held = index;
    }
    original[pixel] = sum >= 0.5 ? 1 : 0;
    drawing[pixel] = alpha >= 128 ? 1 : 0;
    if (held < 0) continue;
    areas += 1;
    const seen = [
      rendered.rgba[pixel * 4] ?? 0,
      rendered.rgba[pixel * 4 + 1] ?? 0,
      rendered.rgba[pixel * 4 + 2] ?? 0,
    ] as const;
    const distances = inks.map((ink) =>
      squared(seen, colourAt(ink, pixel % width, Math.floor(pixel / width))),
    );
    if (alpha >= 128 && distances[held] === Math.min(...distances)) kept += 1;
  }
  return Math.min(iou(original, drawing), areas === 0 ? 1 : kept / areas);
}
