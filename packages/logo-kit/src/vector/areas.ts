import type { RgbaRaster } from '../mono/fidelity.js';
import {
  colourAt,
  fits,
  gradientOf,
  isGradient,
  misfitOf,
  squared,
  type Ink,
  type Rgb,
} from './ink.js';

// The flat areas of a logo, each with one ink (05_ENGINES.md §5, ADR-052). They are read before the soft
// edges: compression noise inside a letter never becomes a second colour, and a colour the palette had no
// room for, or one that changes along a shape, is found here.

export const OPEN = -1;
export const GROUND = -2;
export const MIN_ALPHA = 0.03;

/** Two neighbours further apart than this, on any channel, are not the same flat area. */
const FLAT = 16;
/** A flat area smaller than this is noise, or a corner of the anti-aliasing. */
const MIN_AREA = 6;
/** Above this spread (standard deviation), the colour of an area is not one ink. */
const GRADIENT = 14;
/** Inks closer than this may be one ink that compression split. */
const KIN = 48 ** 2;
/** A flat area this far from every ink has its own. */
const FAR = 45 ** 2;
/** In an area of several colours, a pixel this close to one of them is flat; further, it is a soft edge. */
const NEAR = 24 ** 2;
const TONES = 8;
/** Such an area holds at least this many pixels, and this share of the logo. */
const OWN_AREA = 16;
const OWN_SHARE = 3e-4;
/** A gradient holds at least this many pixels: a smaller one reads as one colour. */
const GRADIENT_AREA = 200;
/** Two areas this close to each other touch: only a soft edge lies between them. */
const TOUCH = 3;

const AROUND = [1, 2, TOUCH].flatMap((reach) =>
  [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => [dx * reach, dy * reach] as const)),
);

/** Closest point of segment a→b to p: position t in [0, 1] and squared distance. */
export function project(p: Rgb, a: Rgb, b: Rgb): readonly [number, number] {
  const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
  const length = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
  const raw =
    length === 0
      ? 0
      : ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1] + (p[2] - a[2]) * v[2]) / length;
  const t = Math.min(1, Math.max(0, raw));
  return [t, squared(p, [a[0] + t * v[0], a[1] + t * v[1], a[2] + t * v[2]])];
}

interface Area {
  label: number;
  readonly pixels: Int32Array;
  readonly mean: Rgb;
  readonly spread: number;
}

export interface FlatAreas {
  /** Ink of each pixel of a flat area, GROUND, or OPEN between the areas. */
  readonly labels: Int16Array;
  /** The inks asked for, in order, then the ones found in the logo. */
  readonly inks: readonly Ink[];
}

/** Connected pixels that look alike, each group with its mean colour. */
function alikeAreas(raster: RgbaRaster): Area[] {
  const { width, height, rgba } = raster;
  const size = width * height;
  const at = (pixel: number, channel: number) => rgba[pixel * 4 + channel] ?? 0;
  const clear = (pixel: number) => at(pixel, 3) / 255 < MIN_ALPHA;
  const alike = (a: number, b: number): boolean => {
    if (clear(a) || clear(b)) return clear(a) && clear(b);
    for (let channel = 0; channel < 4; channel += 1)
      if (Math.abs(at(a, channel) - at(b, channel)) > FLAT) return false;
    return true;
  };
  const solid = new Uint8Array(size);
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const pixel = y * width + x;
      if (
        (x === 0 || alike(pixel, pixel - 1)) &&
        (x === width - 1 || alike(pixel, pixel + 1)) &&
        (y === 0 || alike(pixel, pixel - width)) &&
        (y === height - 1 || alike(pixel, pixel + width))
      )
        solid[pixel] = 1;
    }
  const areas: Area[] = [];
  const queue = new Int32Array(size);
  const seen = new Uint8Array(size);
  for (let start = 0; start < size; start += 1) {
    if (solid[start] !== 1 || seen[start] === 1) continue;
    let tail = 0;
    queue[tail++] = start;
    seen[start] = 1;
    const sum = [0, 0, 0];
    const squares = [0, 0, 0];
    for (let head = 0; head < tail; head += 1) {
      const pixel = queue[head] ?? 0;
      for (let channel = 0; channel < 3; channel += 1) {
        const value = at(pixel, channel);
        sum[channel] = (sum[channel] ?? 0) + value;
        squares[channel] = (squares[channel] ?? 0) + value * value;
      }
      const x = pixel % width;
      const next = [
        x > 0 ? pixel - 1 : -1,
        x < width - 1 ? pixel + 1 : -1,
        pixel - width,
        pixel + width,
      ];
      for (const other of next)
        if (other >= 0 && other < size && solid[other] === 1 && seen[other] !== 1)
          if (alike(pixel, other)) {
            seen[other] = 1;
            queue[tail++] = other;
          }
    }
    if (tail < MIN_AREA) continue;
    const mean: Rgb = [(sum[0] ?? 0) / tail, (sum[1] ?? 0) / tail, (sum[2] ?? 0) / tail];
    const spread = Math.sqrt(
      Math.max(...squares.map((value, channel) => value / tail - (mean[channel] ?? 0) ** 2)),
    );
    areas.push({
      label: clear(start) ? GROUND : OPEN,
      pixels: queue.slice(0, tail),
      mean,
      spread,
    });
  }
  return areas;
}

/**
 * An area cut into its flat colours: a soft edge between two of them joined them into one. The pixels of the
 * edge itself stay open.
 */
function tonesOf(area: Area, colour: (pixel: number) => Rgb, least: number): Area[] {
  const found: { mean: Rgb; pixels: number[] }[] = [];
  let left = area.pixels;
  while (found.length < TONES && left.length >= least) {
    // The most frequent colour of what is left, to 16 levels each way.
    const buckets = new Map<number, { count: number; sum: Rgb }>();
    for (const pixel of left) {
      const [r, g, b] = colour(pixel);
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      const { count, sum } = buckets.get(key) ?? { count: 0, sum: [0, 0, 0] as const };
      buckets.set(key, { count: count + 1, sum: [sum[0] + r, sum[1] + g, sum[2] + b] });
    }
    const top = [...buckets.values()].reduce((a, b) => (b.count > a.count ? b : a));
    const mean: Rgb = [top.sum[0] / top.count, top.sum[1] / top.count, top.sum[2] / top.count];
    found.push({ mean, pixels: [] });
    left = left.filter((pixel) => squared(colour(pixel), mean) > FAR);
  }
  for (const pixel of area.pixels) {
    const p = colour(pixel);
    const tone = found.reduce((a, b) => (squared(p, b.mean) < squared(p, a.mean) ? b : a));
    if (squared(p, tone.mean) <= NEAR) tone.pixels.push(pixel);
  }
  return found
    .filter(({ pixels }) => pixels.length >= MIN_AREA)
    .map(({ mean, pixels }) => ({ label: OPEN, pixels: Int32Array.from(pixels), mean, spread: 0 }));
}

/** The flat areas of the logo, each with one ink. */
export function flatAreas(
  raster: RgbaRaster,
  asked: readonly Rgb[],
  ground: Rgb | null,
): FlatAreas {
  const { width, height, rgba } = raster;
  const colour = (pixel: number): Rgb => [
    rgba[pixel * 4] ?? 0,
    rgba[pixel * 4 + 1] ?? 0,
    rgba[pixel * 4 + 2] ?? 0,
  ];
  const labels = new Int16Array(width * height).fill(OPEN);
  const inks: Ink[] = [...asked];
  const areas = alikeAreas(raster).sort((a, b) => b.pixels.length - a.pixels.length);
  const painted = areas.reduce(
    (sum, { label, pixels }) => sum + (label === GROUND ? 0 : pixels.length),
    0,
  );
  const fill = (area: Area, label: number): void => {
    area.label = label;
    for (const pixel of area.pixels) labels[pixel] = label;
  };
  const closest = (p: Rgb, x: number, y: number, part = false): readonly [number, number] => {
    let [best, distance] = [OPEN, Number.POSITIVE_INFINITY];
    // A small piece cut off a gradient is still of it, whatever colour of the palette it looks like.
    if (part)
      for (const [index, ink] of inks.entries())
        if (isGradient(ink) && squared(p, colourAt(ink, x, y)) <= NEAR)
          return [index, squared(p, colourAt(ink, x, y))];
    for (const [index, ink] of inks.entries()) {
      const d = squared(p, colourAt(ink, x, y));
      if (d < distance) [best, distance] = [index, d];
    }
    return ground !== null && squared(p, ground) < distance
      ? [GROUND, squared(p, ground)]
      : [best, distance];
  };
  const kin = (a: number, b: number): boolean => {
    const [one, two] = [inks[a], inks[b]];
    if (a === b || one === undefined || two === undefined) return false;
    return !isGradient(one) && !isGradient(two) && squared(one, two) <= KIN;
  };

  const least = Math.max(OWN_AREA, painted * OWN_SHARE);
  // The areas whose colour changes come first: they may bring a gradient of which other areas are a part.
  const even: Area[] = [];
  for (const area of areas) {
    if (area.label === GROUND) {
      fill(area, GROUND);
      continue;
    }
    if (area.spread > GRADIENT && area.pixels.length >= GRADIENT_AREA) {
      const known = inks.findIndex(
        (ink) => isGradient(ink) && fits(misfitOf(ink, area.pixels, width, colour)),
      );
      const found = known < 0 ? gradientOf(area.pixels, width, colour) : null;
      if (found !== null) inks.push(found);
      if (known >= 0 || found !== null) {
        fill(area, known < 0 ? inks.length - 1 : known);
        continue;
      }
    }
    const strangers = area.pixels.filter((pixel) => squared(colour(pixel), area.mean) > FAR);
    const several = area.spread > GRADIENT || strangers.length >= least;
    even.push(...(several ? tonesOf(area, colour, least) : [area]));
  }
  even.sort((a, b) => b.pixels.length - a.pixels.length);
  for (const area of even) {
    const middle = area.pixels[Math.floor(area.pixels.length / 2)] ?? 0;
    const [label, distance] = closest(
      area.mean,
      middle % width,
      Math.floor(middle / width),
      area.pixels.length < GRADIENT_AREA,
    );
    const own =
      distance > FAR &&
      area.pixels.length >= least &&
      // A pale veil of an ink on the ground is the middle of a thin stroke, not a colour.
      (ground === null ||
        inks.every((ink) => isGradient(ink) || project(area.mean, ground, ink)[1] > FAR / 4));
    if (own)
      inks.push([Math.round(area.mean[0]), Math.round(area.mean[1]), Math.round(area.mean[2])]);
    fill(area, own ? inks.length - 1 : label);
  }

  // Compression leaves patches of a near colour inside a letter: a patch that touches a wider area of an ink
  // of its kin is that ink. Two near inks that never touch stay two inks.
  const split = even.filter((area) => inks.some((_, other) => kin(area.label, other))).reverse();
  const areaOf = new Int32Array(split.length === 0 ? 0 : labels.length).fill(OPEN);
  for (const [index, area] of split.entries())
    for (const pixel of area.pixels) areaOf[pixel] = index;
  for (const area of split) {
    let host: Area | undefined;
    for (const pixel of area.pixels) {
      const x = pixel % width;
      const y = (pixel - x) / width;
      for (const [dx, dy] of AROUND) {
        if (x + dx < 0 || x + dx >= width || y + dy < 0 || y + dy >= height) continue;
        const other = split[areaOf[pixel + dy * width + dx] ?? OPEN];
        if (other === undefined || other.pixels.length <= area.pixels.length) continue;
        if (!kin(area.label, other.label)) continue;
        if (host === undefined || other.pixels.length > host.pixels.length) host = other;
      }
    }
    if (host !== undefined) fill(area, host.label);
  }
  return { labels, inks };
}
