import { type Piece, median, pieceHeight } from './pieces.js';

// K of charte-signature §2: a lockup has a symbol (rules/measure.ts finds it); otherwise a wordmark is at
// least four pieces sitting on one to three baselines, and anything else is an emblem.

export type LogoNature = 'lockup' | 'wordmark' | 'emblem';

const MIN_LETTERS = 4;
const MAX_LINES = 3;
/** Two pieces share a line when their heights overlap by at least this share of the shorter one. */
const LINE_OVERLAP = 0.5;
/** A letter sits on the baseline when its bottom is within this share of the line's letter height. */
const BASELINE_SLACK = 0.15;
/** Share of a line's pieces that must sit on its baseline (descenders, punctuation stand aside). */
const ON_BASELINE = 0.6;
/** A piece this many times taller than the letters of its line (a ring, a frame) is not a letter. */
const NOT_A_LETTER = 2;

interface Line {
  top: number;
  bottom: number;
  readonly pieces: Piece[];
}

/** Pieces grouped into lines by vertical overlap, top to bottom. */
export function linesOf(pieces: readonly Piece[]): Line[] {
  const lines: Line[] = [];
  const sorted = [...pieces].sort((a, b) => a.top + a.bottom - (b.top + b.bottom));
  for (const piece of sorted) {
    const line = lines.find((candidate) => {
      const overlap = Math.min(candidate.bottom, piece.bottom) - Math.max(candidate.top, piece.top);
      const shorter = Math.min(
        pieceHeight(piece),
        median(candidate.pieces.map(pieceHeight)) ?? pieceHeight(piece),
      );
      return overlap >= shorter * LINE_OVERLAP;
    });
    if (line === undefined) lines.push({ top: piece.top, bottom: piece.bottom, pieces: [piece] });
    else {
      line.pieces.push(piece);
      line.top = Math.min(line.top, piece.top);
      line.bottom = Math.max(line.bottom, piece.bottom);
    }
  }
  return lines.sort((a, b) => a.top - b.top);
}

/** Pieces of one size and one area (dots, petals, arms of a star) repeat a shape: they spell nothing. */
const SAME = 0.12;
function isRepeat(pieces: readonly Piece[]): boolean {
  const near = (values: readonly number[]): boolean => {
    const middle = median(values) ?? 0;
    return values.every((value) => Math.abs(value - middle) <= middle * SAME);
  };
  return (
    near(pieces.map((piece) => piece.area)) &&
    near(pieces.map(pieceHeight)) &&
    near(pieces.map((piece) => piece.right - piece.left))
  );
}

function isLineOfLetters(line: Line): boolean {
  const heights = line.pieces.map(pieceHeight);
  const letter = median(heights) ?? 0;
  if (line.pieces.length < 2 || heights.some((height) => height > letter * NOT_A_LETTER))
    return false;
  if (isRepeat(line.pieces)) return false;
  const baseline = median(line.pieces.map((piece) => piece.bottom)) ?? 0;
  const seated = line.pieces.filter(
    (piece) => Math.abs(piece.bottom - baseline) <= letter * BASELINE_SLACK,
  );
  return seated.length >= line.pieces.length * ON_BASELINE;
}

/**
 * Legible letters among `pieces` (the symbol of a lockup, the whole of an emblem): a line of at least two
 * letter-like pieces once frames and rings (much taller than the rest) are set aside. `undefined` when it
 * cannot be told: one piece alone may be a monogram as well as a pictogram.
 */
export function holdsLetters(pieces: readonly Piece[], primitive: boolean): boolean | undefined {
  const letter = median(pieces.map(pieceHeight)) ?? 0;
  const inner = pieces.filter((piece) => pieceHeight(piece) <= letter * NOT_A_LETTER);
  if (linesOf(inner).some((line) => line.pieces.length >= 2 && isLineOfLetters(line))) return true;
  // A circle, a square or a triangle is no letter; a lone silhouette stays undecided.
  if (pieces.length === 1) return primitive ? false : undefined;
  return false;
}

const isWordmark = (pieces: readonly Piece[], lines: readonly Line[]): boolean =>
  pieces.length >= MIN_LETTERS && lines.length <= MAX_LINES && lines.every(isLineOfLetters);

interface Extent {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}
// reduce, not Math.min(...): a halftone logo may have more pieces than the call stack takes arguments.
const extentOf = (pieces: readonly Piece[]): Extent =>
  pieces.reduce(
    (box, piece) => ({
      left: Math.min(box.left, piece.left),
      top: Math.min(box.top, piece.top),
      right: Math.max(box.right, piece.right),
      bottom: Math.max(box.bottom, piece.bottom),
    }),
    { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity },
  );
const holds = (box: Extent, piece: Piece): boolean => {
  const [x, y] = [(piece.left + piece.right) / 2, (piece.top + piece.bottom) / 2];
  return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
};
const apart = (a: Extent, b: Extent): boolean =>
  a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;

/**
 * A symbol rules/measure.ts did not split off: the pieces much taller than the letters, with the pieces they
 * hold (the letter of an app icon), standing beside or above a name that is a wordmark on its own. Tall
 * pieces that hold the name (a ring, a frame) make a badge, not a lockup.
 */
function sideSymbol(pieces: readonly Piece[]): Piece[] | undefined {
  const letter = median(pieces.map(pieceHeight)) ?? 0;
  const tall = pieces.filter((piece) => pieceHeight(piece) > letter * NOT_A_LETTER);
  if (tall.length === 0 || tall.length === pieces.length) return undefined;
  const box = extentOf(tall);
  const symbol = pieces.filter((piece) => tall.includes(piece) || holds(box, piece));
  const name = pieces.filter((piece) => !symbol.includes(piece));
  if (name.length === 0 || !apart(extentOf(symbol), extentOf(name))) return undefined;
  return isWordmark(name, linesOf(name)) ? symbol : undefined;
}

export interface Nature {
  readonly nature: LogoNature;
  /** Lines of a wordmark; 0 otherwise. */
  readonly lines: number;
  /** Pieces of a symbol found here, when rules/measure.ts gave none. */
  readonly symbol?: readonly Piece[];
}

/** Nature of the logo and, for a wordmark, its number of lines. */
export function natureOf(pieces: readonly Piece[], hasSymbol: boolean): Nature {
  if (hasSymbol) return { nature: 'lockup', lines: 0 };
  const lines = linesOf(pieces);
  if (isWordmark(pieces, lines)) return { nature: 'wordmark', lines: lines.length };
  const symbol = sideSymbol(pieces);
  return symbol === undefined
    ? { nature: 'emblem', lines: 0 }
    : { nature: 'lockup', lines: 0, symbol };
}
