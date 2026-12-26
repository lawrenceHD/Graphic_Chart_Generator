// The outline of one ink, read between the pixels (05_ENGINES.md §5, ADR-052). The soft edge of a raster
// logo says where the true edge passes inside each pixel: the line of half coverage follows it to a tenth of
// a pixel, where a black-and-white mask would only keep the staircase. Coordinates are in upload pixels.

export type Point = readonly [number, number];

/** Below this local peak, coverage is noise (JPEG ringing, a shadow), not a stroke. */
const MIN_PEAK = 0.05;
/** Below this depth, a dip in solid ink is noise, not a slit. */
const MIN_SLIT = 0.2;
const SOLID = 0.98;
/** A loop smaller than this many square pixels is dust. */
const MIN_LOOP = 1.2;

/** Highest coverage around each pixel, one pixel each way. */
function localPeak(values: Float32Array, width: number, height: number): Float32Array {
  const rows = new Float32Array(values.length);
  const out = new Float32Array(values.length);
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const pixel = y * width + x;
      rows[pixel] = Math.max(
        values[pixel] ?? 0,
        x > 0 ? (values[pixel - 1] ?? 0) : 0,
        x < width - 1 ? (values[pixel + 1] ?? 0) : 0,
      );
    }
  for (let pixel = 0; pixel < values.length; pixel += 1)
    out[pixel] = Math.max(rows[pixel] ?? 0, rows[pixel - width] ?? 0, rows[pixel + width] ?? 0);
  return out;
}

// Segments of a marching-squares cell, by which corners are inside (a top left, b top right, c bottom
// right, d bottom left), ink always on the left. Sides: 0 top, 1 right, 2 bottom, 3 left.
const CELLS: readonly (readonly (readonly [number, number])[])[] = [
  [],
  [[3, 0]],
  [[0, 1]],
  [[3, 1]],
  [[1, 2]],
  [
    [3, 0],
    [1, 2],
  ],
  [[0, 2]],
  [[3, 2]],
  [[2, 3]],
  [[2, 0]],
  [
    [0, 1],
    [2, 3],
  ],
  [[2, 1]],
  [[1, 3]],
  [[1, 0]],
  [[0, 3]],
  [],
];
const JOINED = new Map<number, readonly (readonly [number, number])[]>([
  [
    5,
    [
      [3, 2],
      [1, 0],
    ],
  ],
  [
    10,
    [
      [0, 3],
      [2, 1],
    ],
  ],
]);

export const areaOf = (loop: readonly Point[]): number => {
  let sum = 0;
  for (const [index, [x, y]] of loop.entries()) {
    const [nx, ny] = loop[(index + 1) % loop.length] ?? [x, y];
    sum += x * ny - nx * y;
  }
  return sum / 2;
};

/** How deep the ink opens at each pixel that lies between solid ink on both sides, two pixels away at most. */
function slits(coverage: Float32Array, width: number, height: number): Float32Array {
  const depth = new Float32Array(coverage.length);
  const solid = (x: number, y: number) =>
    x >= 0 && x < width && y >= 0 && y < height && (coverage[y * width + x] ?? 0) >= SOLID;
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const value = coverage[y * width + x] ?? 0;
      if (value >= SOLID) continue;
      const between = WAYS.some(
        ([dx, dy]) =>
          (solid(x + dx, y + dy) || solid(x + 2 * dx, y + 2 * dy)) &&
          (solid(x - dx, y - dy) || solid(x - 2 * dx, y - 2 * dy)),
      );
      if (between && 1 - value >= MIN_SLIT) depth[y * width + x] = 1 - value;
    }
  return depth;
}
const WAYS = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
] as const;

/**
 * Coverage at which the edge passes, from the local peak and the depth of the slit it lies in: 0.5 between
 * solid ink and none, m(1 − m/2) on a stroke thinner than a pixel, which keeps its width, and the reverse in
 * a slit thinner than a pixel, which stays open.
 */
const cutOf = (peak: number, slit: number, value: number): number =>
  slit > 0 && value < SOLID ? 1 - slit * (1 - slit / 2) : peak * (1 - peak / 2);

/** Closed outlines of an ink: outer edges turn one way, holes the other. */
export function outlines(layer: Float32Array, fullWidth: number, fullHeight: number): Point[][] {
  // Only the part of the page that holds this ink is walked: a logo often floats in a wide margin.
  let [left, top, right, bottom] = [fullWidth, fullHeight, -1, -1];
  for (let y = 0; y < fullHeight; y += 1)
    for (let x = 0; x < fullWidth; x += 1)
      if ((layer[y * fullWidth + x] ?? 0) > 0) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = y;
      }
  if (right < 0) return [];
  const width = right - left + 1;
  const height = bottom - top + 1;
  const coverage = new Float32Array(width * height);
  for (let y = 0; y < height; y += 1) {
    const from = (top + y) * fullWidth + left;
    coverage.set(layer.subarray(from, from + width), y * width);
  }
  const peak = localPeak(coverage, width, height);
  const slit = localPeak(slits(coverage, width, height), width, height);
  // One empty pixel all around closes the shapes that touch the border.
  const W = width + 2;
  const H = height + 2;
  const field = new Float32Array(W * H).fill(-0.5);
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const m = Math.min(1, peak[y * width + x] ?? 0);
      const value = coverage[y * width + x] ?? 0;
      field[(y + 1) * W + x + 1] =
        m < MIN_PEAK ? -0.5 : value - cutOf(m, slit[y * width + x] ?? 0, value) || -1e-6;
    }
  const next = new Map<number, number>();
  const points = new Map<number, Point>();
  const crossing = (key: number, from: number, to: number): void => {
    if (points.has(key)) return;
    const f = field[from] ?? 0;
    const g = field[to] ?? 0;
    const t = f / (f - g);
    const [x, y] = [from % W, Math.floor(from / W)];
    // Pixel centres, minus the empty border.
    points.set(
      key,
      to === from + 1 ? [left + x - 0.5 + t, top + y - 0.5] : [left + x - 0.5, top + y - 0.5 + t],
    );
  };
  for (let y = 0; y < H - 1; y += 1)
    for (let x = 0; x < W - 1; x += 1) {
      const a = y * W + x;
      const [va, vb] = [field[a] ?? 0, field[a + 1] ?? 0];
      const [vd, vc] = [field[a + W] ?? 0, field[a + W + 1] ?? 0];
      const cell = (va > 0 ? 1 : 0) + (vb > 0 ? 2 : 0) + (vc > 0 ? 4 : 0) + (vd > 0 ? 8 : 0);
      if (cell === 0 || cell === 15) continue;
      const sides = [
        [2 * a, a, a + 1],
        [2 * (a + 1) + 1, a + 1, a + W + 1],
        [2 * (a + W), a + W, a + W + 1],
        [2 * a + 1, a, a + W],
      ] as const;
      const joined = va + vb + vc + vd > 0 ? JOINED.get(cell) : undefined;
      for (const [from, to] of joined ?? CELLS[cell] ?? []) {
        const [start, end] = [sides[from], sides[to]];
        if (start === undefined || end === undefined) continue;
        crossing(...start);
        crossing(...end);
        next.set(start[0], end[0]);
      }
    }
  const loops: Point[][] = [];
  for (const first of [...next.keys()]) {
    if (!next.has(first)) continue;
    const loop: Point[] = [];
    let key: number | undefined = first;
    while (key !== undefined) {
      const point = points.get(key);
      if (point !== undefined) loop.push(point);
      const after: number | undefined = next.get(key);
      next.delete(key);
      key = after === first ? undefined : after;
    }
    if (loop.length >= 3 && Math.abs(areaOf(loop)) >= MIN_LOOP) loops.push(loop);
  }
  return loops;
}
