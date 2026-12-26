import type { RgbaRaster } from '../mono/fidelity.js';
import { flatAreas, GROUND, MIN_ALPHA, OPEN, project } from './areas.js';
import { colourAt, isGradient, rgb, squared, type Ink, type Rgb } from './ink.js';

// Which ink each pixel of a raster logo holds, and how much of it (05_ENGINES.md §5, ADR-052). A pixel read
// alone cannot tell the soft edge of a navy letter from a dark grey: the edge would be painted grey. So the
// flat areas are read first, one ink each, and an edge pixel is only ever a mix of the inks it lies between.

/** How many steps past the nearest flat area the other side of an edge may be. */
const PAST = 2;
const MAX_REACH = 12;
/** An ink holds a thin stroke when at least this share of its purest pixels say so. */
const VOTE = 0.25;
const PURE = 40 ** 2;
/** Below this coverage, or this close to the colour of the ground, a pixel is the gap between two shapes. */
const FAINT = 0.15;
const PAPER = 24 ** 2;

export interface Reading {
  /** The inks asked for, in order, then the ones found in the logo. */
  readonly inks: readonly Ink[];
  /** Share of each ink in every pixel: 1 inside its flat areas, a fraction on their edges. */
  readonly layers: readonly Float32Array[];
}

function isOpaque(raster: RgbaRaster): boolean {
  for (let offset = 3; offset < raster.rgba.length; offset += 4)
    if ((raster.rgba[offset] ?? 0) < 250) return false;
  return true;
}

/** A drawing of one flat ink, as a renderer makes it: its transparency already is the share of the ink. */
function isPaintedIn({ rgba }: RgbaRaster, ink: Rgb): boolean {
  for (let offset = 0; offset < rgba.length; offset += 4)
    if (
      (rgba[offset + 3] ?? 0) / 255 >= FAINT &&
      [0, 1, 2].some((channel) => Math.abs((rgba[offset + channel] ?? 0) - (ink[channel] ?? 0)) > 8)
    )
      return false;
  return true;
}

/**
 * The inks each soft pixel lies between: those of the flat areas it is reached from, walking on the drawing.
 * The walk never crosses the ground, or the dirty edge of a letter would take the ink of its neighbour.
 */
function inksAround(
  labels: Int16Array,
  width: number,
  isGround: (pixel: number) => boolean,
): Map<number, number[]> {
  const around = new Map<number, number[]>();
  const first = new Uint8Array(labels.length);
  const steps = [-width - 1, -width, 1 - width, -1, 1, width - 1, width, width + 1];
  const spread = (pixel: number, label: number, step: number, next: [number, number][]): void => {
    const x = pixel % width;
    for (const [rank, move] of steps.entries()) {
      const other = pixel + move;
      const side = [-1, 0, 1, -1, 1, -1, 0, 1][rank] ?? 0;
      if (x + side < 0 || x + side >= width || labels[other] !== OPEN) continue;
      const known = around.get(other);
      if (known === undefined) {
        around.set(other, [label]);
        first[other] = step;
      } else {
        if (known.includes(label) || step > (first[other] ?? 0) + PAST) continue;
        known.push(label);
      }
      if (!isGround(other)) next.push([other, label]);
    }
  };
  let front: [number, number][] = [];
  for (const [pixel, label] of labels.entries())
    if (label !== OPEN && label !== GROUND) spread(pixel, label, 1, front);
  for (let step = 2; step <= MAX_REACH && front.length > 0; step += 1) {
    const next: [number, number][] = [];
    for (const [pixel, label] of front) spread(pixel, label, step, next);
    front = next;
  }
  return around;
}

/** Reads the inks of a logo. An opaque upload without a detected background is read on white. */
export function readInks(
  raster: RgbaRaster,
  colors: readonly string[],
  background: string | null,
): Reading {
  const asked = colors.map(rgb).filter((ink): ink is Rgb => ink !== null);
  const ground = background === null ? (isOpaque(raster) ? rgb('#FFFFFF') : null) : rgb(background);
  const { width, height, rgba } = raster;
  const size = width * height;
  const only = asked.length === 1 && ground === null ? asked[0] : undefined;
  if (only !== undefined && isPaintedIn(raster, only)) {
    const layer = new Float32Array(size);
    for (let pixel = 0; pixel < size; pixel += 1) layer[pixel] = (rgba[pixel * 4 + 3] ?? 0) / 255;
    return { inks: [only], layers: [layer] };
  }
  const { labels, inks } = flatAreas(raster, asked, ground);
  const layers = inks.map(() => new Float32Array(size));
  const colour = (pixel: number): Rgb => [
    rgba[pixel * 4] ?? 0,
    rgba[pixel * 4 + 1] ?? 0,
    rgba[pixel * 4 + 2] ?? 0,
  ];
  const alphaOf = (pixel: number) => (rgba[pixel * 4 + 3] ?? 0) / 255;
  const inkAt = (index: number, pixel: number): Rgb => {
    const ink = inks[index];
    if (ink === undefined) return colour(pixel);
    return isGradient(ink) ? colourAt(ink, pixel % width, Math.floor(pixel / width)) : ink;
  };

  /** Splits an edge pixel between the ground and the inks it may hold. */
  const mix = (pixel: number, among: readonly number[]): void => {
    const p = colour(pixel);
    let best = Number.POSITIVE_INFINITY;
    let shares: readonly (readonly [number, number])[] = [];
    among.forEach((index, rank) => {
      const ink = inkAt(index, pixel);
      // A transparent edge pixel keeps its ink colour: only an opaque one is mixed with the ground.
      const [t, distance] = ground === null ? [1, squared(p, ink)] : project(p, ground, ink);
      if (distance < best) {
        best = distance;
        shares = [[index, t]];
      }
      for (const other of among.slice(rank + 1)) {
        const [s, away] = project(p, ink, inkAt(other, pixel));
        if (away < best) {
          best = away;
          shares = [
            [index, 1 - s],
            [other, s],
          ];
        }
      }
    });
    for (const [index, share] of shares) {
      const layer = layers[index];
      if (layer !== undefined) layer[pixel] = share * alphaOf(pixel);
    }
  };

  const isGround = (pixel: number): boolean =>
    alphaOf(pixel) < FAINT || (ground !== null && squared(colour(pixel), ground) <= PAPER);
  const around = inksAround(labels, width, isGround);
  const thin = new Uint8Array(size);
  for (let pixel = 0; pixel < size; pixel += 1) {
    const label = labels[pixel] ?? OPEN;
    if (label === GROUND || alphaOf(pixel) < MIN_ALPHA) continue;
    if (label !== OPEN) {
      const layer = layers[label];
      if (layer !== undefined) layer[pixel] = alphaOf(pixel);
      continue;
    }
    const among = around.get(pixel);
    if (among === undefined) thin[pixel] = 1;
    else
      mix(
        pixel,
        among.sort((one, two) => one - two),
      );
  }

  const strokeInks = inks.flatMap((ink, index) => (isGradient(ink) ? [] : [[index, ink] as const]));
  for (const stroke of groupsOf(thin, width)) {
    // A stroke too thin to have a flat area: its purest pixels vote for the ink, not each pixel for itself.
    const votes = new Map<number, number>();
    for (const pixel of stroke) {
      const p = colour(pixel);
      const [index, least] = strokeInks.reduce<readonly [number, number]>(
        (best, [at, ink]) => (squared(p, ink) < best[1] ? [at, squared(p, ink)] : best),
        [OPEN, Number.POSITIVE_INFINITY],
      );
      if (least <= PURE) votes.set(index, (votes.get(index) ?? 0) + 1);
    }
    const total = [...votes.values()].reduce((sum, count) => sum + count, 0);
    const held = [...votes]
      .filter(([, count]) => count / total >= VOTE)
      .map(([index]) => index)
      .sort((a, b) => a - b);
    const among = held.length > 0 ? held : [darkest(stroke.map(colour), strokeInks, ground)];
    for (const pixel of stroke) mix(pixel, among);
  }
  return { inks, layers };
}

/** Share of each ink in every pixel, in the order of `colors`; inks found in the logo come after them. */
export function coverageLayers(
  raster: RgbaRaster,
  colors: readonly string[],
  background: string | null,
): readonly Float32Array[] {
  return readInks(raster, colors, background).layers;
}

/** The ink that explains a whole pale stroke best, as a veil of it on the ground. */
function darkest(
  pixels: readonly Rgb[],
  inks: readonly (readonly [number, Rgb])[],
  ground: Rgb | null,
): number {
  // Its fullest pixels tell the colour; the faint ones mostly tell the compression.
  const full =
    ground === null
      ? pixels
      : [...pixels]
          .sort((a, b) => squared(b, ground) - squared(a, ground))
          .slice(0, Math.max(1, Math.ceil(pixels.length / 4)));
  return inks
    .map(([index, ink]) => {
      const errors = full.map((p) =>
        ground === null ? squared(p, ink) : project(p, ground, ink)[1],
      );
      return [index, errors.reduce((sum, error) => sum + error, 0)] as const;
    })
    .reduce<readonly [number, number]>(
      (best, each) => (each[1] < best[1] ? each : best),
      [0, Number.POSITIVE_INFINITY],
    )[0];
}

/** Connected groups of the marked pixels, diagonals included. */
function groupsOf(marked: Uint8Array, width: number): number[][] {
  const groups: number[][] = [];
  const left = marked.slice();
  for (let start = 0; start < left.length; start += 1) {
    if (left[start] !== 1) continue;
    const group = [start];
    left[start] = 0;
    for (let head = 0; head < group.length; head += 1) {
      const pixel = group[head] ?? 0;
      const x = pixel % width;
      for (let dy = -width; dy <= width; dy += width)
        for (let dx = -1; dx <= 1; dx += 1) {
          const other = pixel + dy + dx;
          if (x + dx < 0 || x + dx >= width || left[other] !== 1) continue;
          left[other] = 0;
          group.push(other);
        }
    }
    groups.push(group);
  }
  return groups;
}
