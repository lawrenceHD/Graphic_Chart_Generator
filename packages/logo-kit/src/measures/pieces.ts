// 8-connected pieces of a coverage mask with a label per pixel: the key shape needs the pixels of one
// piece, not only its box (rules/measure.ts keeps boxes only).

export interface Piece {
  /** Label of the piece's pixels in `Labelled.labels`. */
  readonly label: number;
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly area: number;
}

export interface Labelled {
  /** 0 = background, otherwise the label of the pixel's piece. */
  readonly labels: Int32Array;
  readonly pieces: readonly Piece[];
}

export function labelPieces(mask: Uint8Array, width: number, height: number): Labelled {
  const labels = new Int32Array(mask.length);
  const stack = new Int32Array(mask.length);
  const pieces: Piece[] = [];
  for (let start = 0; start < mask.length; start += 1) {
    if (mask[start] !== 1 || labels[start] !== 0) continue;
    const label = pieces.length + 1;
    let size = 0;
    stack[size++] = start;
    labels[start] = label;
    let [left, top, right, bottom, area] = [width, height, 0, 0, 0];
    while (size > 0) {
      const index = stack[--size] ?? 0;
      const x = index % width;
      const y = (index - x) / width;
      area += 1;
      if (x < left) left = x;
      if (x + 1 > right) right = x + 1;
      if (y < top) top = y;
      if (y + 1 > bottom) bottom = y + 1;
      for (let dy = -1; dy <= 1; dy += 1) {
        const ny = y + dy;
        if (ny < 0 || ny >= height) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx;
          if (nx < 0 || nx >= width) continue;
          const next = ny * width + nx;
          if (mask[next] === 1 && labels[next] === 0) {
            labels[next] = label;
            stack[size++] = next;
          }
        }
      }
    }
    pieces.push({ label, left, top, right, bottom, area });
  }
  return { labels, pieces };
}

export const pieceWidth = (piece: Piece): number => piece.right - piece.left;
export const pieceHeight = (piece: Piece): number => piece.bottom - piece.top;
/** Covered share of the piece's box: 1 for a filled rectangle. */
export const rectangularity = (piece: Piece): number =>
  piece.area / (pieceWidth(piece) * pieceHeight(piece));

export function median(values: readonly number[]): number | undefined {
  if (values.length === 0) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[middle]
    : ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
}
