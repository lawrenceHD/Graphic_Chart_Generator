// Outline of one piece as SVG path data: the pixel edges between the piece and the rest, joined into closed
// loops (outer outline and holes, opposite turning), then straightened. Drawn with fill-rule evenodd or
// nonzero it covers exactly the pixels it was traced from, before straightening.

export interface Grid {
  readonly width: number;
  readonly height: number;
  /** 1 = inside, row-major. */
  readonly data: Uint8Array;
}

type Point = readonly [number, number];

/** Closed loops of vertices on the pixel corner lattice, each pixel turned clockwise (y down). */
export function traceLoops(grid: Grid): Point[][] {
  const { width, height, data } = grid;
  const inside = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < width && y < height && data[y * width + x] === 1;
  const stride = width + 1;
  // Up to two edges leave a lattice vertex (where two pixels touch by a corner).
  const out = new Map<number, number[]>();
  const add = (from: Point, to: Point): void => {
    const key = from[1] * stride + from[0];
    const list = out.get(key) ?? [];
    list.push(to[1] * stride + to[0]);
    out.set(key, list);
  };
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      if (!inside(x, y)) continue;
      if (!inside(x, y - 1)) add([x, y], [x + 1, y]);
      if (!inside(x + 1, y)) add([x + 1, y], [x + 1, y + 1]);
      if (!inside(x, y + 1)) add([x + 1, y + 1], [x, y + 1]);
      if (!inside(x - 1, y)) add([x, y + 1], [x, y]);
    }
  const loops: Point[][] = [];
  const point = (key: number): Point => [key % stride, Math.floor(key / stride)];
  for (const [start, targets] of out) {
    while (targets.length > 0) {
      const loop: Point[] = [point(start)];
      let current = targets.pop() ?? start;
      while (current !== start) {
        loop.push(point(current));
        const next = out.get(current);
        current = next?.pop() ?? start;
      }
      loops.push(loop);
    }
  }
  return loops;
}

function distanceToSegment(p: Point, a: Point, b: Point): number {
  const [vx, vy] = [b[0] - a[0], b[1] - a[1]];
  const length = vx * vx + vy * vy;
  const t =
    length === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / length));
  return Math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy);
}

/** Ramer-Douglas-Peucker on an open run of points: keeps the ends and every point farther than `tolerance`. */
function simplifyRun(points: readonly Point[], tolerance: number): Point[] {
  const first = points[0];
  const last = points[points.length - 1];
  if (first === undefined || last === undefined || points.length < 3) return [...points];
  let [farthest, index] = [0, 0];
  for (let at = 1; at < points.length - 1; at += 1) {
    const candidate = points[at];
    if (candidate === undefined) continue;
    const distance = distanceToSegment(candidate, first, last);
    if (distance > farthest) [farthest, index] = [distance, at];
  }
  if (farthest <= tolerance) return [first, last];
  const head = simplifyRun(points.slice(0, index + 1), tolerance);
  return [...head.slice(0, -1), ...simplifyRun(points.slice(index), tolerance)];
}

/** A closed loop straightened: split at its farthest point from the start so both halves keep their ends. */
export function simplifyLoop(loop: readonly Point[], tolerance: number): Point[] {
  const start = loop[0];
  if (start === undefined || loop.length < 4) return [...loop];
  let [farthest, index] = [0, 0];
  loop.forEach((candidate, at) => {
    const distance = Math.hypot(candidate[0] - start[0], candidate[1] - start[1]);
    if (distance > farthest) [farthest, index] = [distance, at];
  });
  const first = simplifyRun(loop.slice(0, index + 1), tolerance);
  const second = simplifyRun([...loop.slice(index), start], tolerance);
  return [...first.slice(0, -1), ...second.slice(0, -1)];
}

const coordinate = (value: number): string => String(Math.round(value * 100) / 100);

/** Path data of loops scaled by `scale`: one `M … L … Z` subpath per loop of at least three points. */
export function pathOfLoops(loops: readonly (readonly Point[])[], scale: number): string {
  return loops
    .filter((loop) => loop.length >= 3)
    .map(
      (loop) =>
        loop
          .map(
            ([x, y], index) =>
              `${index === 0 ? 'M' : 'L'}${coordinate(x * scale)} ${coordinate(y * scale)}`,
          )
          .join('') + 'Z',
    )
    .join('');
}
