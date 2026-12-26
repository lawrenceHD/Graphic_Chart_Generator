import { cellInk, type Cells, type Face } from './typefaces.js';

// How well the letters of a logo lie on those of a typeface: same size, same foot, same middle, then the ink
// they share over the ink they cover together. The size is the one that suits the whole word, so a letter too
// tall or too narrow for the others counts against the typeface.

/** A letter cut out of the logo, in pixels, its box tight. */
export interface LetterShape {
  readonly letter: string;
  readonly width: number;
  readonly height: number;
  /** Sums of the ink above and left of each pixel corner: (width + 1) × (height + 1), so any area is read at once. */
  readonly sums: Float64Array;
}

export interface FaceMatch {
  readonly family: string;
  readonly weight: number;
  /** 1: the same letters. */
  readonly score: number;
}

export function letterShape(
  letter: string,
  width: number,
  height: number,
  ink: (x: number, y: number) => number,
): LetterShape {
  const stride = width + 1;
  const sums = new Float64Array(stride * (height + 1));
  for (let y = 0; y < height; y += 1) {
    let row = 0;
    for (let x = 0; x < width; x += 1) {
      row += ink(x, y);
      sums[(y + 1) * stride + x + 1] = (sums[y * stride + x + 1] ?? 0) + row;
    }
  }
  return { letter, width, height, sums };
}

/** Ink above and left of a point anywhere in the letter, read between the pixel corners. */
function inkBefore({ width, height, sums }: LetterShape, x: number, y: number): number {
  const [cx, cy] = [Math.min(width, Math.max(0, x)), Math.min(height, Math.max(0, y))];
  const [x0, y0] = [Math.min(width - 1, Math.floor(cx)), Math.min(height - 1, Math.floor(cy))];
  const [fx, fy] = [cx - x0, cy - y0];
  const at = y0 * (width + 1) + x0;
  const below = at + width + 1;
  return (
    ((sums[at] ?? 0) * (1 - fx) + (sums[at + 1] ?? 0) * fx) * (1 - fy) +
    ((sums[below] ?? 0) * (1 - fx) + (sums[below + 1] ?? 0) * fx) * fy
  );
}

/** Shared ink over covered ink, the logo's letter being `scale` cells per pixel. */
function overlap(shape: LetterShape, cells: Cells, scale: number): number {
  const shift = (cells.width - shape.width * scale) / 2;
  const across = Array.from({ length: cells.columns + 1 }, (_, column) => (column - shift) / scale);
  const down = Array.from(
    { length: cells.rows + 1 },
    (_, row) => shape.height - (cells.rows - row) / scale,
  );
  const area = scale * scale;
  let [shared, covered, seen] = [0, 0, 0];
  let above = across.map((x) => inkBefore(shape, x, down[0] ?? 0));
  for (let row = 0; row < cells.rows; row += 1) {
    const here = across.map((x) => inkBefore(shape, x, down[row + 1] ?? 0));
    for (let column = 0; column < cells.columns; column += 1) {
      const own =
        ((here[column + 1] ?? 0) -
          (here[column] ?? 0) -
          (above[column + 1] ?? 0) +
          (above[column] ?? 0)) *
        area;
      const theirs = cellInk(cells, column, row);
      shared += Math.min(own, theirs);
      covered += Math.max(own, theirs);
      seen += own;
    }
    above = here;
  }
  const whole = (shape.sums.at(-1) ?? 0) * area;
  return shared / (covered + Math.max(0, whole - seen));
}

export interface WordFit {
  /** Mean likeness of the letters, 1 for the same ones. */
  readonly score: number;
  /** Cells of the typeface per pixel of the logo: how small the word is written. */
  readonly scale: number;
}

/** A word laid on a typeface at the size that suits it best, or null when the typeface lacks a letter. */
export function fitOf(word: readonly LetterShape[], face: Face): WordFit | null {
  const pairs: (readonly [LetterShape, Cells])[] = [];
  let [cross, square] = [0, 0];
  for (const shape of word) {
    const cells = face.letters.get(shape.letter);
    if (cells === undefined) return null;
    pairs.push([shape, cells]);
    cross += shape.height * cells.height;
    square += shape.height * shape.height;
  }
  if (square === 0) return null;
  const scale = cross / square;
  const sum = pairs.reduce((total, [shape, cells]) => total + overlap(shape, cells, scale), 0);
  return { score: sum / pairs.length, scale };
}

/** Likeness of a typeface with words, each at its own size; 0 when it lacks a letter. */
function likeness(words: readonly (readonly LetterShape[])[], face: Face): number {
  let [sum, count] = [0, 0];
  for (const word of words) {
    const fit = fitOf(word, face);
    if (fit === null) return 0;
    sum += fit.score * word.length;
    count += word.length;
  }
  return count === 0 ? 0 : sum / count;
}

/** The typefaces that look most like the words, each family once in its closest weight. */
export function closestFaces(
  words: readonly (readonly LetterShape[])[],
  faces: readonly Face[],
  limit: number,
): readonly FaceMatch[] {
  const best = new Map<string, FaceMatch>();
  for (const face of faces) {
    const score = likeness(words, face);
    if (score > (best.get(face.family)?.score ?? 0))
      best.set(face.family, { family: face.family, weight: face.weight, score });
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, limit);
}
