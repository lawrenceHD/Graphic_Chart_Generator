import { pathOfLoops, simplifyLoop, traceLoops, type Grid } from './outline.js';
import { type Labelled, type Piece, pieceHeight, pieceWidth, rectangularity } from './pieces.js';
import { PRIMITIVES, type Orientation, type PrimitiveKind } from './primitives.js';

// S of charte-signature §3.3: the most singular piece of the logo (score = area × (1 − rectangularity)),
// kept as a primitive when one covers it within 8 % of its area, otherwise as its own outline, recut to
// its box and never redrawn.

/** Largest area error (pixels that differ / pixels of the piece) for which the primitive replaces the piece. */
export const PRIMITIVE_TOLERANCE = 0.08;
/** A primitive with a set proportion (circle, square…) describes a box within this factor of it. */
const ASPECT_SLACK = 1.15;
/** Side of the normalised box of the key shape: its longer side. */
export const KEY_SHAPE_SIDE = 100;
/** The outline is traced on at most this many cells along the piece's longer side. */
const OUTLINE_CELLS = 128;
/** Straightening tolerance of the outline, in cells. */
const OUTLINE_TOLERANCE = 0.6;

export interface KeyShapeOutline {
  readonly kind: PrimitiveKind | 'silhouette';
  readonly orientation?: Orientation;
  /** Path data in the box 0 0 width height; fill-rule evenodd (a silhouette may have holes). */
  readonly path: string;
  readonly width: number;
  readonly height: number;
  /** Area error of the best primitive: below PRIMITIVE_TOLERANCE the kind is that primitive. */
  readonly areaError: number;
}

/** The most singular piece; a logo of rectangles alone keeps its largest one. */
export function mostSingular(pieces: readonly Piece[]): Piece | undefined {
  let best: Piece | undefined;
  let bestScore = -1;
  for (const piece of pieces) {
    const score = piece.area * (1 - rectangularity(piece));
    const better =
      score > bestScore || (score === bestScore && best !== undefined && piece.area > best.area);
    if (better) [best, bestScore] = [piece, score];
  }
  return best;
}

function fits(aspect: number, wanted: number | undefined): boolean {
  return (
    wanted === undefined || (aspect <= wanted * ASPECT_SLACK && aspect >= wanted / ASPECT_SLACK)
  );
}

export function keyShapeOf(labelled: Labelled, width: number, piece: Piece): KeyShapeOutline {
  const [w, h] = [pieceWidth(piece), pieceHeight(piece)];
  const scale = KEY_SHAPE_SIDE / Math.max(w, h);
  const [boxWidth, boxHeight] = [w * scale, h * scale];
  const member = (x: number, y: number): boolean =>
    labelled.labels[(piece.top + y) * width + piece.left + x] === piece.label;

  let best: { error: number; index: number } = { error: Infinity, index: -1 };
  PRIMITIVES.forEach((primitive, index) => {
    if (!fits(w / h, primitive.aspect)) return;
    let differing = 0;
    for (let y = 0; y < h; y += 1)
      for (let x = 0; x < w; x += 1)
        if (member(x, y) !== primitive.inside((x + 0.5) / w, (y + 0.5) / h)) differing += 1;
    const error = differing / piece.area;
    if (error < best.error) best = { error, index };
  });
  const primitive = PRIMITIVES[best.index];
  if (primitive !== undefined && best.error < PRIMITIVE_TOLERANCE)
    return {
      kind: primitive.kind,
      ...(primitive.orientation === undefined ? {} : { orientation: primitive.orientation }),
      path: primitive.path(boxWidth, boxHeight),
      width: boxWidth,
      height: boxHeight,
      areaError: best.error,
    };

  // The outline on a grid of cells sampled at their centre, then scaled to the normalised box.
  const step = Math.max(1, Math.max(w, h) / OUTLINE_CELLS);
  const columns = Math.max(1, Math.round(w / step));
  const rows = Math.max(1, Math.round(h / step));
  const data = new Uint8Array(columns * rows);
  for (let row = 0; row < rows; row += 1)
    for (let column = 0; column < columns; column += 1) {
      const x = Math.min(w - 1, Math.floor(((column + 0.5) * w) / columns));
      const y = Math.min(h - 1, Math.floor(((row + 0.5) * h) / rows));
      data[row * columns + column] = member(x, y) ? 1 : 0;
    }
  const grid: Grid = { width: columns, height: rows, data };
  const loops = traceLoops(grid).map((loop) => simplifyLoop(loop, OUTLINE_TOLERANCE));
  return {
    kind: 'silhouette',
    path: pathOfLoops(loops, KEY_SHAPE_SIDE / Math.max(columns, rows)),
    width: (columns * KEY_SHAPE_SIDE) / Math.max(columns, rows),
    height: (rows * KEY_SHAPE_SIDE) / Math.max(columns, rows),
    areaError: best.error,
  };
}
