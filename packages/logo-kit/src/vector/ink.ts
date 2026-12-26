import { parseHex } from '@app/color-engine';

// What a shape of the logo is painted with (05_ENGINES.md §5, ADR-052): one colour, or a colour that changes
// along a straight line. Positions are in upload pixels.

export type Rgb = readonly [number, number, number];

export interface Stop {
  /** From 0, at `from`, to 1, at `to`. */
  readonly offset: number;
  readonly colour: Rgb;
}
export interface Gradient {
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
  readonly stops: readonly Stop[];
}
export type Ink = Rgb | Gradient;

export const isGradient = (ink: Ink): ink is Gradient => 'stops' in ink;

export const rgb = (hex: string): Rgb | null => {
  const parsed = parseHex(hex);
  return parsed.ok ? [parsed.value.r, parsed.value.g, parsed.value.b] : null;
};
export const hexOf = (colour: Rgb): string =>
  `#${colour
    .map((channel) =>
      Math.min(255, Math.max(0, Math.round(channel)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
    .toUpperCase()}`;

export const squared = (a: Rgb, b: Rgb): number =>
  (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

export const between = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

function alongStops(stops: readonly Stop[], offset: number): Rgb {
  const first = stops[0];
  if (first === undefined) return [0, 0, 0];
  let previous = first;
  for (const stop of stops) {
    if (offset < stop.offset) {
      const gap = stop.offset - previous.offset;
      return gap <= 0
        ? stop.colour
        : between(previous.colour, stop.colour, Math.max(0, offset - previous.offset) / gap);
    }
    previous = stop;
  }
  return previous.colour;
}

/** The colour of an ink at the centre of a pixel. */
export function colourAt(ink: Ink, x: number, y: number): Rgb {
  if (!isGradient(ink)) return ink;
  const [dx, dy] = [ink.to[0] - ink.from[0], ink.to[1] - ink.from[1]];
  const length = dx * dx + dy * dy;
  const offset =
    length === 0 ? 0 : ((x + 0.5 - ink.from[0]) * dx + (y + 0.5 - ink.from[1]) * dy) / length;
  return alongStops(ink.stops, offset);
}

const SAMPLES = 2500;
const BINS = 32;
/** Mean distance, over the three channels, between a gradient and the pixels it stands for. */
const MISFIT = 14;
/** Half of the change of a gradient covers at least this share of its pixels; a blurred edge does not. */
const CHANGING = 0.25;
/** Largest distance between a dropped stop and the line between its neighbours. */
const STOP_GAP = 5;

interface Slice {
  readonly misfit: number;
  readonly low: number;
  readonly high: number;
  readonly means: readonly (Stop & { readonly count: number })[];
}

/** The pixels cut into slices across one direction: how even each slice is, and its mean colour. */
function slices(
  points: readonly (readonly [number, number])[],
  colours: readonly Rgb[],
  angle: number,
): Slice {
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  const along = points.map(([x, y]) => x * dx + y * dy);
  const low = Math.min(...along);
  const high = Math.max(...along);
  const sums = Array.from({ length: BINS }, () => ({ count: 0, sum: [0, 0, 0], square: 0 }));
  for (const [index, t] of along.entries()) {
    const bin = sums[Math.min(BINS - 1, Math.floor(((t - low) / (high - low || 1)) * BINS))];
    const colour = colours[index];
    if (bin === undefined || colour === undefined) continue;
    bin.count += 1;
    bin.square += squared(colour, [0, 0, 0]);
    bin.sum = bin.sum.map((value, channel) => value + (colour[channel] ?? 0));
  }
  let rest = 0;
  const means: (Stop & { readonly count: number })[] = [];
  for (const [rank, { count, sum, square }] of sums.entries()) {
    if (count === 0) continue;
    const mean: Rgb = [(sum[0] ?? 0) / count, (sum[1] ?? 0) / count, (sum[2] ?? 0) / count];
    rest += square - count * squared(mean, [0, 0, 0]);
    means.push({ offset: (rank + 0.5) / BINS, colour: mean, count });
  }
  return { misfit: Math.sqrt(Math.max(0, rest) / points.length), low, high, means };
}

/** Only the stops a line between their neighbours would miss (Douglas-Peucker). */
function fewest(stops: readonly Stop[]): Stop[] {
  const [first, last] = [stops[0], stops[stops.length - 1]];
  if (first === undefined || last === undefined || stops.length < 3) return [...stops];
  let [worst, at] = [0, 0];
  for (const [index, stop] of stops.entries()) {
    const off = Math.sqrt(squared(stop.colour, alongStops([first, last], stop.offset)));
    if (off > worst) [worst, at] = [off, index];
  }
  if (worst <= STOP_GAP || at === 0 || at === stops.length - 1) return [first, last];
  return [...fewest(stops.slice(0, at + 1)).slice(0, -1), ...fewest(stops.slice(at))];
}

/** The straight gradient that paints these pixels, or null when none does. */
export function gradientOf(
  pixels: ArrayLike<number>,
  width: number,
  colour: (pixel: number) => Rgb,
): Gradient | null {
  const step = Math.max(1, Math.floor(pixels.length / SAMPLES));
  const points: (readonly [number, number])[] = [];
  const colours: Rgb[] = [];
  for (let index = 0; index < pixels.length; index += step) {
    const pixel = pixels[index] ?? 0;
    points.push([(pixel % width) + 0.5, Math.floor(pixel / width) + 0.5]);
    colours.push(colour(pixel));
  }
  const degrees = Math.PI / 180;
  const best = (angles: readonly number[]): number =>
    angles
      .map((angle) => [slices(points, colours, angle).misfit, angle] as const)
      .reduce((a, b) => (b[0] < a[0] ? b : a))[1];
  const coarse = best(Array.from({ length: 24 }, (_, k) => k * 7.5 * degrees));
  const angle = best([-6, -4, -2, 0, 2, 4, 6].map((off) => coarse + off * degrees));
  const { misfit, low, high, means } = slices(points, colours, angle);
  if (misfit > MISFIT) return null;
  const changes = means
    .slice(1)
    .map(({ colour, count }, index) => {
      const before = means[index];
      return { count, by: before === undefined ? 0 : Math.sqrt(squared(colour, before.colour)) };
    })
    .sort((a, b) => b.by - a.by);
  const half = changes.reduce((sum, { by }) => sum + by, 0) / 2;
  let [change, held] = [0, 0];
  for (const { by, count } of changes) {
    if (change >= half) break;
    change += by;
    held += count;
  }
  if (held < CHANGING * points.length) return null;
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  return {
    from: [low * dx, low * dy],
    to: [high * dx, high * dy],
    stops: fewest(means.map(({ offset, colour }) => ({ offset, colour }))),
  };
}

/** Mean distance between an ink and the pixels of an area. */
export function misfitOf(
  ink: Ink,
  pixels: ArrayLike<number>,
  width: number,
  colour: (pixel: number) => Rgb,
): number {
  const step = Math.max(1, Math.floor(pixels.length / SAMPLES));
  let [sum, count] = [0, 0];
  for (let index = 0; index < pixels.length; index += step) {
    const pixel = pixels[index] ?? 0;
    sum += squared(colour(pixel), colourAt(ink, pixel % width, Math.floor(pixel / width)));
    count += 1;
  }
  return Math.sqrt(sum / Math.max(1, count));
}
export const fits = (misfit: number): boolean => misfit <= MISFIT;
