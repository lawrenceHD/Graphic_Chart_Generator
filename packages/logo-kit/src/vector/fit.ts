import { areaOf, type Point } from './outline.js';
import { crossing, lineOf, onto, openCorner, straightRuns, type Line } from './straight.js';

// From the outline of an ink to the few lines and curves a designer would have drawn (05_ENGINES.md §5,
// ADR-052): sharp corners are found and put back where their two sides meet, straight sides become lines,
// circles become circles, the rest becomes smooth Bézier curves (P. J. Schneider, Graphics Gems, 1990).

/** Largest distance between the drawing and the measured outline, in upload pixels. */
const TOLERANCE = 0.3;
/** The same where it halves the number of curves: the outline waves with the noise of the upload. */
const LOOSE = 0.5;
/** The same for a part of a circle, whose shape is known: noise cannot be mistaken for it. */
const ARC = 0.55;
const ARC_MEAN = 0.24;
/** An arc turns at least this much: a shorter bend may be a side that noise has bowed. */
const ARC_TURN = (60 * Math.PI) / 180;
/** And stands out from the straight line between its ends by this many pixels. */
const ARC_RISE = 1.2;
/** A shape without corners has a straight side when it is this long, or a quarter of its outline: not a pebble. */
const LOOP_SIDE = 15;
/** Largest angle between an arc and the straight side it follows. */
const ARC_JOINT = 0.14;
/** The same for a thin stroke, where a third of a pixel would change its shape. */
const FINE = 0.12;
const STEP = 0.5;
/** A corner turns at least this much over a long arm, and most of it over a short one. */
const TURN = (35 * Math.PI) / 180;
const SHARP = 0.54;
const CIRCLE = 0.5523;

const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const plus = (a: Point, b: Point, k = 1): Point => [a[0] + b[0] * k, a[1] + b[1] * k];
const dot = (a: Point, b: Point): number => a[0] * b[0] + a[1] * b[1];
const norm = (a: Point): number => Math.hypot(a[0], a[1]);
const unit = (a: Point): Point => {
  const length = norm(a);
  return length === 0 ? [0, 0] : [a[0] / length, a[1] / length];
};
const ORIGIN: Point = [0, 0];

/** The loop walked at an even pace. */
function resample(loop: readonly Point[]): Point[] {
  const lengths = loop.map((p, index) => norm(minus(loop[(index + 1) % loop.length] ?? p, p)));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  const count = Math.max(8, Math.round(total / STEP));
  const out: Point[] = [];
  let index = 0;
  let walked = 0;
  for (let k = 0; k < count; k += 1) {
    const target = (k * total) / count;
    while (index < loop.length - 1 && walked + (lengths[index] ?? 0) < target) {
      walked += lengths[index] ?? 0;
      index += 1;
    }
    const from = loop[index] ?? ORIGIN;
    const to = loop[(index + 1) % loop.length] ?? from;
    const length = lengths[index] ?? 0;
    out.push(plus(from, minus(to, from), length === 0 ? 0 : (target - walked) / length));
  }
  return out;
}

/** Best straight line through points: a point on it, its direction, and the largest distance to it. */
function lineThrough(points: readonly Point[]): { at: Point; along: Point; off: number } {
  const n = Math.max(1, points.length);
  const at: Point = [
    points.reduce((sum, p) => sum + p[0], 0) / n,
    points.reduce((sum, p) => sum + p[1], 0) / n,
  ];
  let [xx, xy, yy] = [0, 0, 0];
  for (const p of points) {
    const [x, y] = minus(p, at);
    xx += x * x;
    xy += x * y;
    yy += y * y;
  }
  const angle = Math.atan2(2 * xy, xx - yy) / 2;
  const along: Point = [Math.cos(angle), Math.sin(angle)];
  const off = Math.max(0, ...points.map((p) => distanceTo(p, at, along)));
  return { at, along, off };
}
const distanceTo = (p: Point, at: Point, along: Point): number => {
  const v = minus(p, at);
  return Math.abs(v[0] * along[1] - v[1] * along[0]);
};

/** Soft edges round the outline this close to a corner. */
const roundedBy = (soft: number): number => 0.5 + 0.75 * soft;

interface Corner {
  readonly index: number;
  readonly point: Point;
}

/**
 * Sharp corners of a loop, each put back where its two sides meet. `soft` is the width of the upload's edges
 * in pixels: the softer they are, the further from a corner its sides have to be read.
 */
function cornersOf(points: readonly Point[], soft: number): Corner[] {
  const LONG = 2 + soft;
  const SHORT = LONG / 2;
  const ROUNDED = roundedBy(soft);
  const n = points.length;
  const at = (index: number): Point => points[((index % n) + n) % n] ?? ORIGIN;
  const turn = (index: number, arm: number): number => {
    const k = Math.max(1, Math.round(arm / STEP));
    const before = unit(minus(at(index), at(index - k)));
    const after = unit(minus(at(index + k), at(index)));
    return Math.acos(Math.min(1, Math.max(-1, dot(before, after))));
  };
  const long = points.map((_, index) => turn(index, LONG));
  const short = points.map((_, index) => turn(index, SHORT));
  const strength = (index: number) =>
    (long[((index % n) + n) % n] ?? 0) + (short[((index % n) + n) % n] ?? 0);
  const found: number[] = [];
  const reach = Math.round(LONG / STEP / 1.5);
  for (let index = 0; index < n; index += 1) {
    const [l, s] = [long[index] ?? 0, short[index] ?? 0];
    if (l < TURN || s < l * SHARP) continue;
    let top = true;
    for (let k = 1; k <= reach && top; k += 1)
      top = strength(index) > strength(index - k) && strength(index) >= strength(index + k);
    if (top) found.push(index);
  }
  return found.map((index, rank) => {
    const before = found[(rank - 1 + found.length) % found.length] ?? index;
    const after = found[(rank + 1) % found.length] ?? index;
    const room = (gap: number) => (((gap % n) + n) % n || n) / 2;
    const side = (way: 1 | -1, gap: number) => {
      const half = Math.floor(room(gap));
      let from = Math.round(ROUNDED / STEP);
      let to = Math.min(Math.round(7 / STEP), half);
      // A side too short to have a straight part (the end of a thin stroke) is read around its middle.
      if (to - from < 4) [from, to] = [Math.max(1, half - 2), Math.max(3, half + 2)];
      const arm: Point[] = [];
      for (let k = from; k <= to; k += 1) arm.push(at(index + way * k));
      let line = lineThrough(arm);
      // A curved side: only its first steps say where it leaves from.
      if (line.off > 0.15) line = lineThrough(arm.slice(0, 5));
      return line;
    };
    const [one, two] = [side(-1, index - before), side(1, after - index)];
    const cross = one.along[0] * two.along[1] - one.along[1] * two.along[0];
    const here = at(index);
    if (Math.abs(cross) < 0.2) return { index, point: here };
    // Both lines read outwards from the corner: `way` tells whether the fitted directions do.
    const way = Math.sign(
      dot(one.along, minus(one.at, here)) * dot(two.along, minus(two.at, here)),
    );
    const gap = minus(two.at, one.at);
    const t = (gap[0] * two.along[1] - gap[1] * two.along[0]) / cross;
    const meet = plus(one.at, one.along, t);
    // A sharp point is cut further from its tip than a square one.
    const open = Math.sqrt(Math.max(0.05, (1 - dot(one.along, two.along) * way) / 2));
    return { index, point: norm(minus(meet, here)) <= (1.5 * soft) / open ? meet : here };
  });
}

type Curve = readonly [Point, Point, Point, Point];

const bezier = ([a, b, c, d]: Curve, t: number): Point => {
  const s = 1 - t;
  const w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t] as const;
  return [
    a[0] * w[0] + b[0] * w[1] + c[0] * w[2] + d[0] * w[3],
    a[1] * w[0] + b[1] * w[1] + c[1] * w[2] + d[1] * w[3],
  ];
};

/** One Bézier curve through points, leaving along `start` and arriving against `end`. */
function oneCurve(points: readonly Point[], u: readonly number[], start: Point, end: Point): Curve {
  const first = points[0] ?? ORIGIN;
  const last = points[points.length - 1] ?? first;
  let [c00, c01, c11, x0, x1] = [0, 0, 0, 0, 0];
  for (const [index, p] of points.entries()) {
    const t = u[index] ?? 0;
    const s = 1 - t;
    const [b0, b1, b2, b3] = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
    const a0: Point = [start[0] * b1, start[1] * b1];
    const a1: Point = [end[0] * b2, end[1] * b2];
    c00 += dot(a0, a0);
    c01 += dot(a0, a1);
    c11 += dot(a1, a1);
    const rest = minus(p, plus([first[0] * (b0 + b1), first[1] * (b0 + b1)], last, b2 + b3));
    x0 += dot(a0, rest);
    x1 += dot(a1, rest);
  }
  const det = c00 * c11 - c01 * c01;
  const chord = norm(minus(last, first));
  let [left, right] =
    Math.abs(det) < 1e-9 ? [0, 0] : [(x0 * c11 - x1 * c01) / det, (c00 * x1 - c01 * x0) / det];
  if (left < chord * 0.01 || right < chord * 0.01 || left > chord * 3 || right > chord * 3)
    left = right = chord / 3;
  return [first, plus(first, start, left), plus(last, end, right), last];
}

/** Direction in which a run of points leaves its first point. */
const leaving = (points: readonly Point[]): Point => {
  const first = points[0] ?? ORIGIN;
  const near = points.slice(1, 7);
  const mean = near.reduce<Point>((sum, p) => plus(sum, unit(minus(p, first))), ORIGIN);
  return unit(mean);
};

function curves(
  points: readonly Point[],
  start: Point,
  end: Point,
  tolerance = TOLERANCE,
): Curve[] {
  const first = points[0] ?? ORIGIN;
  const last = points[points.length - 1] ?? first;
  if (points.length <= 3) {
    const third = norm(minus(last, first)) / 3;
    return [[first, plus(first, start, third), plus(last, end, third), last]];
  }
  const along = [0];
  for (let index = 1; index < points.length; index += 1)
    along.push(
      (along[index - 1] ?? 0) + norm(minus(points[index] ?? ORIGIN, points[index - 1] ?? ORIGIN)),
    );
  const total = along[along.length - 1] ?? 1;
  let u = along.map((length) => length / total);
  let split = Math.floor(points.length / 2);
  for (let pass = 0; pass < 6; pass += 1) {
    const curve = oneCurve(points, u, start, end);
    let worst = 0;
    for (const [index, p] of points.entries()) {
      const error = norm(minus(bezier(curve, u[index] ?? 0), p));
      if (error > worst) {
        worst = error;
        split = index;
      }
    }
    if (worst <= tolerance) return [curve];
    if (worst > tolerance * 12) break;
    u = u.map((t, index) => closer(curve, points[index] ?? ORIGIN, t));
  }
  split = Math.min(points.length - 2, Math.max(1, split));
  const reach = Math.min(5, split, points.length - 1 - split);
  const middle = unit(minus(points[split - reach] ?? ORIGIN, points[split + reach] ?? ORIGIN));
  return [
    ...curves(points.slice(0, split + 1), start, middle, tolerance),
    ...curves(points.slice(split), [-middle[0], -middle[1]], end, tolerance),
  ];
}

/** One Newton step towards the point of the curve closest to p. */
function closer(curve: Curve, p: Point, t: number): number {
  const [a, b, c, d] = curve;
  const s = 1 - t;
  const [ab, bc, cd] = [minus(b, a), minus(c, b), minus(d, c)];
  const first = plus(plus([ab[0] * 3 * s * s, ab[1] * 3 * s * s], bc, 6 * s * t), cd, 3 * t * t);
  const second = plus(
    [(bc[0] - ab[0]) * 6 * s, (bc[1] - ab[1]) * 6 * s],
    [cd[0] - bc[0], cd[1] - bc[1]],
    6 * t,
  );
  const off = minus(bezier(curve, t), p);
  const slope = dot(first, first) + dot(off, second);
  return Math.abs(slope) < 1e-9 ? t : Math.min(1, Math.max(0, t - dot(off, first) / slope));
}

/** The circle a loop draws, or null. */
function circleOf(points: readonly Point[]): { centre: Point; radius: number } | null {
  const n = points.length;
  const centre: Point = [
    points.reduce((sum, p) => sum + p[0], 0) / n,
    points.reduce((sum, p) => sum + p[1], 0) / n,
  ];
  const radii = points.map((p) => norm(minus(p, centre)));
  const radius = radii.reduce((sum, r) => sum + r, 0) / n;
  return radii.every((r) => Math.abs(r - radius) <= TOLERANCE) ? { centre, radius } : null;
}

/** The part of a circle that a run of points follows between two ends (Kåsa, 1976), or null. */
function arcOf(
  run: readonly Point[],
  ends: readonly [Point, Point],
  ways: readonly [Point | null, Point | null],
): Curve[] | null {
  const n = run.length;
  if (n < 8) return null;
  const mean: Point = [
    run.reduce((sum, p) => sum + p[0], 0) / n,
    run.reduce((sum, p) => sum + p[1], 0) / n,
  ];
  let [xx, xy, yy, xz, yz, zs] = [0, 0, 0, 0, 0, 0];
  for (const p of run) {
    const [x, y] = minus(p, mean);
    const z = x * x + y * y;
    xx += x * x;
    xy += x * y;
    yy += y * y;
    xz += x * z;
    yz += y * z;
    zs += z;
  }
  const det = xx * yy - xy * xy;
  if (det < 1e-6) return null;
  const off: Point = [(xz * yy - yz * xy) / det / 2, (yz * xx - xz * xy) / det / 2];
  const centre = plus(mean, off);
  const radius = Math.sqrt(dot(off, off) + zs / n);
  const errors = run.map((p) => Math.abs(norm(minus(p, centre)) - radius));
  if (Math.max(...errors) > ARC) return null;
  if (Math.sqrt(errors.reduce((sum, e) => sum + e * e, 0) / n) > ARC_MEAN) return null;
  if (ends.some((p) => Math.abs(norm(minus(p, centre)) - radius) > 2 * ARC)) return null;
  const angles = [ends[0], ...run, ends[1]].map((p) => {
    const [x, y] = minus(p, centre);
    return Math.atan2(y, x);
  });
  let turn = 0;
  for (const [index, angle] of angles.entries()) {
    const step = angle - (angles[index - 1] ?? angle);
    turn += step > Math.PI ? step - 2 * Math.PI : step < -Math.PI ? step + 2 * Math.PI : step;
  }
  if (Math.abs(turn) < ARC_TURN) return null;
  if (radius * (1 - Math.cos(Math.min(Math.PI, Math.abs(turn) / 2))) < ARC_RISE) return null;
  const side = Math.sign(turn);
  const tangent = (angle: number): Point => [-Math.sin(angle) * side, Math.cos(angle) * side];
  const first = angles[0] ?? 0;
  const last = first + turn;
  const [leave, arrive] = ways;
  if (leave !== null && dot(leave, tangent(first)) < Math.cos(ARC_JOINT)) return null;
  if (arrive !== null && -dot(arrive, tangent(last)) < Math.cos(ARC_JOINT)) return null;
  const count = Math.ceil(Math.abs(turn) / (Math.PI / 2) - 1e-6);
  const step = turn / count;
  const handle = (4 / 3) * Math.tan(Math.abs(step) / 4) * radius;
  const at = (rank: number): Point => {
    if (rank === 0) return ends[0];
    if (rank === count) return ends[1];
    const angle = first + rank * step;
    return plus(centre, [Math.cos(angle), Math.sin(angle)], radius);
  };
  return Array.from({ length: count }, (_, rank): Curve => {
    const [from, to] = [at(rank), at(rank + 1)];
    const out = rank === 0 && leave !== null ? leave : tangent(first + rank * step);
    const into: Point =
      rank === count - 1 && arrive !== null
        ? [-arrive[0], -arrive[1]]
        : tangent(first + (rank + 1) * step);
    return [from, plus(from, out, handle), plus(to, into, -handle), to];
  });
}

/** A side of the outline, from one end to the other: its straight runs, and smooth curves between them. */
function side(
  run: readonly Point[],
  lines: readonly Line[],
  ends: readonly [Point, Point],
  soft: number,
): Piece[] {
  const pieces: Piece[] = [];
  let from = 0;
  let here = ends[0];
  let way: Point | null = null;
  const curve = (to: number, there: Point, arriving: Point | null): void => {
    const arc = arcOf(run.slice(from, to), [here, there], [way, arriving]);
    if (arc !== null) {
      pieces.push(...arc.map((each): Piece => ['C', each]));
      return;
    }
    const points = [here, ...run.slice(from, to), there];
    const start = way ?? leaving(points);
    const end: Point = arriving ?? leaving([...points].reverse());
    const close = curves(points, start, end);
    const loose = close.length < 2 ? close : curves(points, start, end, LOOSE);
    const fewer = loose.length * 2 <= close.length ? loose : close;
    pieces.push(...fewer.map((each): Piece => ['C', each]));
  };
  for (const [rank, line] of lines.entries()) {
    const before = lines[rank - 1];
    const meet = before === undefined ? null : openCorner(run, before, line, STEP, soft);
    if (meet !== null) {
      pieces[pieces.length - 1] = ['L', meet];
      here = line.to === run.length - 1 ? ends[1] : onto(line, run[line.to] ?? meet);
      pieces.push(['L', here]);
      from = line.to + 1;
      way = line.along;
      continue;
    }
    const first = line.from === 0;
    const last = line.to === run.length - 1;
    const start = first ? here : onto(line, run[line.from] ?? here);
    if (!first) curve(line.from, start, [-line.along[0], -line.along[1]]);
    here = last ? ends[1] : onto(line, run[line.to] ?? start);
    pieces.push(['L', here]);
    from = line.to + 1;
    way = line.along;
  }
  if (from < run.length) curve(run.length, ends[1], null);
  return pieces;
}
type Piece = readonly ['L', Point] | readonly ['C', Curve];

/** Path data of a closed outline, enlarged `scale` times; `soft` is the width of its edges in pixels, and
 * `thin` says it is a stroke too thin to have readable corners: it is followed closely instead. */
export function pathOf(loop: readonly Point[], scale: number, soft = 1, thin = false): string {
  const text = (p: Point) =>
    `${String(Math.round(p[0] * scale * 100) / 100)} ${String(Math.round(p[1] * scale * 100) / 100)}`;
  const cubic = ([, b, c, d]: Curve) => `C${text(b)} ${text(c)} ${text(d)}`;
  const points = resample(loop);
  const circle = circleOf(points);
  if (circle !== null) {
    const { centre, radius: r } = circle;
    const k = r * CIRCLE;
    // A hole turns the other way round, or it would be filled.
    const way = areaOf(points) < 0 ? -1 : 1;
    const at = (x: number, y: number) => text([centre[0] + x, centre[1] + y * way]);
    return `M${at(r, 0)}C${at(r, k)} ${at(k, r)} ${at(0, r)}C${at(-k, r)} ${at(-r, k)} ${at(-r, 0)}C${at(-r, -k)} ${at(-k, -r)} ${at(0, -r)}C${at(k, -r)} ${at(r, -k)} ${at(r, 0)}Z`;
  }
  const draw = (pieces: readonly Piece[]) =>
    pieces.map((piece) => (piece[0] === 'L' ? `L${text(piece[1])}` : cubic(piece[1]))).join('');
  const corners = thin ? [] : cornersOf(points, soft);
  if (corners.length === 0) {
    const least = Math.min(LOOP_SIDE / STEP, points.length / 4);
    const longest = thin
      ? undefined
      : straightRuns(points, STEP, soft)
          .filter(({ from, to }) => to - from >= least)
          .sort((a, b) => b.to - b.from - (a.to - a.from))[0];
    if (longest !== undefined) {
      // The outline is walked from the end of its longest straight run round to its start.
      const rest = [...points.slice(longest.to), ...points.slice(0, longest.from + 1)];
      const back = onto(longest, points[longest.from] ?? ORIGIN);
      const start = onto(longest, points[longest.to] ?? ORIGIN);
      const inner = rest.slice(1, -1);
      const lines = straightRuns(inner, STEP, soft).filter(
        ({ from, to }) => from > 0 && to < inner.length - 1,
      );
      return `M${text(start)}${draw(side(inner, lines, [start, back], soft))}Z`;
    }
    const first = points[0] ?? ORIGIN;
    const way = unit(minus(points[4 % points.length] ?? first, points[points.length - 4] ?? first));
    const closed = curves([...points, first], way, [-way[0], -way[1]], thin ? FINE : TOLERANCE);
    return `M${text(first)}${closed.map(cubic).join('')}Z`;
  }
  const spans = corners.map((corner, rank) => {
    const after = corners[(rank + 1) % corners.length] ?? corner;
    const count = (after.index - corner.index + points.length) % points.length || points.length;
    const skip = Math.min(Math.round(roundedBy(soft) / STEP), Math.floor((count - 1) / 3));
    const run: Point[] = [];
    for (let k = skip; k <= count - skip; k += 1)
      run.push(points[(corner.index + k) % points.length] ?? ORIGIN);
    const along = unit(minus(after.point, corner.point));
    const whole =
      corners.length > 1 && run.every((p) => distanceTo(p, corner.point, along) <= TOLERANCE);
    return { run, lines: whole ? [lineOf(run)] : straightRuns(run, STEP, soft) };
  });
  // A corner is where its two sides meet: a side measured over its whole length places it best.
  const ends = corners.map(({ point }, rank) => {
    const before = spans[(rank + spans.length - 1) % spans.length];
    const after = spans[rank];
    const into = before?.lines.find(({ to }) => to === before.run.length - 1);
    const out = after?.lines.find(({ from }) => from === 0);
    const meet = into !== undefined && out !== undefined ? crossing(into, out) : null;
    if (meet !== null && norm(minus(meet, point)) <= 1 + soft) return meet;
    const only = out ?? into;
    return only === undefined || (into !== undefined && out !== undefined)
      ? point
      : onto(only, point);
  });
  const parts = spans.map(({ run, lines }, rank) => {
    const a = ends[rank] ?? ORIGIN;
    return draw(side(run, lines, [a, ends[(rank + 1) % ends.length] ?? a], soft));
  });
  return `M${text(ends[0] ?? ORIGIN)}${parts.join('')}Z`;
}
