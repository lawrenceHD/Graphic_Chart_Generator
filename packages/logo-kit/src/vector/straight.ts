import type { Point } from './outline.js';

// The straight parts of an outline (05_ENGINES.md §5, ADR-052). A letter runs straight, then turns into a
// curve without any corner: read as one curve, its straight part leans and waves with the noise of the
// upload. Here each straight run is found, measured over its whole length, and set upright when it nearly is.

export interface Line {
  /** First and last points of the run, as ranks in the list of points. */
  readonly from: number;
  readonly to: number;
  /** A point of the line and its direction, in the way of the run. */
  readonly at: Point;
  readonly along: Point;
}

/** A run shorter than this many pixels, plus twice the width of the edges, says nothing. */
const SHORTEST = 5;
/** Spread of the points around a straight run, in pixels. */
const WAVE = 0.24 ** 2;
/** What an arc explains better than the line, at most: beyond, the run is bent. */
const BEND = 0.06 ** 2;
/** An arc this much longer than the run inside it is the true shape. */
const LONGER = 1.6;
/** Slope under which a run is upright or level; a short run may lean more, its ends hardly move. */
const LEAN = 0.03;
const LEAN_ENDS = 0.7;
const SHIFT = 0.6;
/** Off a line by less than this over a few pixels, an outline is still on it: two inks met there. */
const NOTCH = 0.75;
const NODES = 220;
/** A run ends where the outline leaves the line by this much, and a little before: a curve starts there. */
const LEAVES = 0.1;
/** Noise may take it this far off on the way, as long as it comes back. */
const RIPPLE = 0.3;
const ROOM = 1;

/** Running sums over the points: the fit of any run is then read at once. */
class Sums {
  private readonly sums: Float64Array[];
  private readonly middle: Point;

  constructor(points: readonly Point[]) {
    const n = Math.max(1, points.length);
    this.middle = [
      points.reduce((sum, p) => sum + p[0], 0) / n,
      points.reduce((sum, p) => sum + p[1], 0) / n,
    ];
    this.sums = Array.from({ length: 9 }, () => new Float64Array(points.length + 1));
    for (const [index, p] of points.entries()) {
      const [x, y] = [p[0] - this.middle[0], p[1] - this.middle[1]];
      const z = x * x + y * y;
      for (const [rank, value] of [x, y, z, x * x, x * y, y * y, x * z, y * z, z * z].entries()) {
        const row = this.sums[rank];
        if (row !== undefined) row[index + 1] = (row[index] ?? 0) + value;
      }
    }
  }

  /** Mean point and centred second moments of the points from `from` to `to`, both included. */
  private read(from: number, to: number) {
    const n = to - from + 1;
    const [x = 0, y = 0, z = 0, xx = 0, xy = 0, yy = 0, xz = 0, yz = 0, zz = 0] = this.sums.map(
      (row) => ((row[to + 1] ?? 0) - (row[from] ?? 0)) / n,
    );
    return {
      x,
      y,
      xx: xx - x * x,
      xy: xy - x * y,
      yy: yy - y * y,
      xz: xz - x * z,
      yz: yz - y * z,
      zz: zz - z * z,
    };
  }

  /** Best line through a run and the mean square distance to it. */
  line(from: number, to: number): { at: Point; along: Point; error: number } {
    const { x, y, xx, xy, yy } = this.read(from, to);
    const angle = Math.atan2(2 * xy, xx - yy) / 2;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    return {
      at: [x + this.middle[0], y + this.middle[1]],
      along: [c, s],
      error: Math.max(0, xx * s * s - 2 * xy * s * c + yy * c * c),
    };
  }

  /** Mean square distance of a run to its best circle (Kåsa, 1976). */
  arc(from: number, to: number): number {
    const { x, y, xx, xy, yy, xz, yz, zz } = this.read(from, to);
    const det = xx * yy - xy * xy;
    if (det < 1e-9) return 0;
    const a = (xz * yy - yz * xy) / det;
    const b = (yz * xx - xz * xy) / det;
    const [dx, dy] = [a / 2 - x, b / 2 - y];
    const radius = dx * dx + dy * dy + xx + yy;
    return Math.max(0, zz - a * xz - b * yz) / (4 * radius);
  }
}

/** A line set upright or level when it nearly is. */
function upright(at: Point, along: Point, length: number): Point {
  for (const axis of [0, 1] as const) {
    const off = Math.abs(along[axis]);
    if (off <= Math.max(LEAN, LEAN_ENDS / length) && (off * length) / 2 <= SHIFT)
      return axis === 0 ? [0, Math.sign(along[1])] : [Math.sign(along[0]), 0];
  }
  return along;
}

/** The line a whole run follows. */
export function lineOf(points: readonly Point[], from = 0, to = points.length - 1): Line {
  const run = points.slice(from, to + 1);
  const { at, along } = new Sums(run).line(0, run.length - 1);
  const [first, last] = [run[0] ?? at, run[run.length - 1] ?? at];
  const way = [last[0] - first[0], last[1] - first[1]] as const;
  const ahead = way[0] * along[0] + way[1] * along[1] < 0 ? -1 : 1;
  const length = Math.hypot(way[0], way[1]);
  return { from, to, at, along: upright(at, [along[0] * ahead, along[1] * ahead], length) };
}

/** The straight runs of an open list of evenly spaced points, in order. `soft` is the width of the edges. */
export function straightRuns(points: readonly Point[], step: number, soft: number): Line[] {
  const stride = Math.max(1, Math.ceil(points.length / NODES));
  const nodes = points.filter((_, index) => index % stride === 0);
  const pace = step * stride;
  const least = Math.max(4, Math.ceil((SHORTEST + 2 * soft) / pace));
  const sums = new Sums(nodes);
  const straight = (from: number, to: number): boolean => {
    const { error } = sums.line(from, to);
    return error <= WAVE && error - sums.arc(from, to) <= BEND;
  };
  const found: [number, number][] = [];
  const search = (low: number, high: number): void => {
    let best: [number, number] | null = null;
    for (let from = low; from + least <= high; from += 1)
      for (let to = high; to >= from + least; to -= 1) {
        if (best !== null && to - from <= best[1] - best[0]) break;
        if (straight(from, to)) best = [from, to];
      }
    if (best === null) return;
    const [from, to] = best;
    // On a wide arc, any short run looks straight: the arc around it tells.
    let [left, right] = [from, to];
    const round = (a: number, b: number) => a >= low && b <= high && sums.arc(a, b) <= WAVE / 2;
    while (round(left - 1, right)) left -= 1;
    while (round(left, right + 1)) right += 1;
    while (round(left - 1, right)) left -= 1;
    const bent = !straight(left, right);
    if (bent && right - left >= LONGER * (to - from)) {
      // Nothing inside this arc is straight; what lies around it may be.
      if (left > low) search(low, Math.min(left, from));
      if (right < high) search(Math.max(right, to), high);
      return;
    }
    found.push([from, to]);
    search(low, from);
    search(to, high);
  };
  search(0, nodes.length - 1);
  const lines = found
    .sort((a, b) => a[0] - b[0])
    .map(([from, to]) =>
      trimmed(points, from * stride, Math.min(points.length - 1, to * stride), step),
    );
  return withoutNotches(points, lines, Math.round((SHORTEST - 2 + 2 * soft) / step));
}

const offLine = (line: Line, p: Point): number =>
  Math.abs((p[0] - line.at[0]) * line.along[1] - (p[1] - line.at[1]) * line.along[0]);

/** Carries each line over the short notches next to it, up to the end of the run or to the next line. */
function withoutNotches(points: readonly Point[], lines: readonly Line[], short: number): Line[] {
  const holds = (line: Line, from: number, to: number) =>
    points.slice(from, to + 1).every((p) => offLine(line, p) <= NOTCH);
  const out: Line[] = [];
  for (const line of lines) {
    const before = out[out.length - 1];
    const parallel =
      before !== undefined &&
      Math.abs(before.along[0] * line.along[1] - before.along[1] * line.along[0]) < 0.05;
    if (before !== undefined && parallel && line.from - before.to <= short) {
      const longer = before.to - before.from >= line.to - line.from ? before : line;
      if (holds(longer, before.from, line.to)) {
        out[out.length - 1] = { ...longer, from: before.from, to: line.to };
        continue;
      }
    }
    out.push(line);
  }
  const last = points.length - 1;
  return out.map((line, rank) => ({
    ...line,
    from: rank === 0 && line.from <= short && holds(line, 0, line.from) ? 0 : line.from,
    to:
      rank === out.length - 1 && last - line.to <= short && holds(line, line.to, last)
        ? last
        : line.to,
  }));
}

/** The open corner two lines make when only a soft edge rounds it, or null. */
export function openCorner(
  points: readonly Point[],
  one: Line,
  two: Line,
  step: number,
  soft: number,
): Point | null {
  if (two.from - one.to > Math.round((SHORTEST + 2 * soft) / step)) return null;
  const meet = crossing(one, two);
  if (meet === null) return null;
  const near = points
    .slice(one.to, two.from + 1)
    .some((p) => Math.hypot(p[0] - meet[0], p[1] - meet[1]) <= soft);
  return near ? meet : null;
}

/** The line of a run, without the ends that already turn into a curve. */
function trimmed(points: readonly Point[], low: number, high: number, step: number): Line {
  // Its middle tells the line: the ends may already bend.
  const margin = Math.floor((high - low) / 5);
  const core = lineOf(
    points,
    low === 0 ? low : low + margin,
    high === points.length - 1 ? high : high - margin,
  );
  const off = (index: number): number => offLine(core, points[index] ?? core.at);
  const room = Math.round(ROOM / step);
  let [from, to] = [low, high];
  if (low > 0) {
    from = core.from;
    for (let index = core.from; index >= low && off(index) <= RIPPLE; index -= 1)
      if (off(index) <= LEAVES) from = index;
    from = Math.min(core.from, from + room);
  }
  if (high < points.length - 1) {
    to = core.to;
    for (let index = core.to; index <= high && off(index) <= RIPPLE; index += 1)
      if (off(index) <= LEAVES) to = index;
    to = Math.max(core.to, to - room);
  }
  return { ...core, from, to };
}

/** Where two lines cross, or null when they are nearly parallel. */
export function crossing(one: Line, two: Line): Point | null {
  const cross = one.along[0] * two.along[1] - one.along[1] * two.along[0];
  if (Math.abs(cross) < 0.2) return null;
  const gap = [two.at[0] - one.at[0], two.at[1] - one.at[1]] as const;
  const t = (gap[0] * two.along[1] - gap[1] * two.along[0]) / cross;
  return [one.at[0] + one.along[0] * t, one.at[1] + one.along[1] * t];
}

/** The point of a line closest to p. */
export function onto(line: Line, p: Point): Point {
  const t = (p[0] - line.at[0]) * line.along[0] + (p[1] - line.at[1]) * line.along[1];
  return [line.at[0] + line.along[0] * t, line.at[1] + line.along[1] * t];
}
