import {
  labelPieces,
  pieceHeight,
  pieceWidth,
  type Labelled,
  type Piece,
} from '../measures/pieces.js';
import {
  closestFaces,
  fitOf,
  letterShape,
  type FaceMatch,
  type LetterShape,
  type WordFit,
} from './match.js';
import type { Face } from './typefaces.js';

// Which typeface wrote the name in this logo (ADR-053). The name is known: the letters are the shapes that
// stand on one line, side by side, as many as the name or one of its words has. Which shapes, and whether
// they are capitals, is settled by the typefaces themselves: a wrong reading looks like none of them.

/** Coverage of the logo, one byte per pixel (255 = inked). */
export interface Coverage {
  readonly width: number;
  readonly height: number;
  readonly alpha: Uint8Array;
}

/** Words of the logo written at the same size: the name, or the line under it. */
export interface Lettering {
  /** What was read, one entry per word. */
  readonly words: readonly string[];
  /** Every family that has the letters, the closest first. */
  readonly matches: readonly FaceMatch[];
}

interface Glyph {
  readonly pieces: readonly Piece[];
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** Letters of one line are at most this many times taller than each other: beyond, a symbol or a mark. */
const TALL = 2.4;
/** Two shapes share a line when this much of the smaller one faces the other. */
const FACING = 0.5;
/** Words shorter than this say too little about a typeface, unless the name has nothing else. */
const LEAST_LETTERS = 3;
/** One face out of this many is enough to tell a reading from a wrong one. */
const SAMPLE = 20;
/** Words are of one size when the larger is at most this many times the smaller. */
const SAME_SIZE = 1.25;
/** More pieces than this is a texture, not a name: every one would be tried as a first letter. */
const MOST_PIECES = 300;

const heightOf = ({ top, bottom }: Glyph): number => bottom - top;

/** The dot of an i belongs to the stem under it. */
function glyphsOf(pieces: readonly Piece[]): readonly Glyph[] {
  const glyphs = pieces.map((piece): Glyph => ({ ...piece, pieces: [piece] }));
  const under = (dot: Piece): number =>
    pieces.findIndex((stem) => {
      const middle = (dot.left + dot.right) / 2;
      return (
        stem !== dot &&
        pieceHeight(dot) < pieceHeight(stem) / 2 &&
        pieceWidth(dot) < pieceWidth(stem) * 2 &&
        middle > stem.left &&
        middle < stem.right &&
        dot.bottom <= stem.top + pieceHeight(stem) * 0.1 &&
        stem.top - dot.bottom < pieceHeight(stem) / 2
      );
    });
  const owners = pieces.map(under);
  for (const [rank, owner] of owners.entries()) {
    const [dot, stem] = [glyphs[rank], glyphs[owner]];
    if (dot === undefined || stem === undefined) continue;
    glyphs[owner] = {
      pieces: [...stem.pieces, ...dot.pieces],
      left: Math.min(stem.left, dot.left),
      right: Math.max(stem.right, dot.right),
      top: Math.min(stem.top, dot.top),
      bottom: Math.max(stem.bottom, dot.bottom),
    };
  }
  return glyphs.filter((_, rank) => owners[rank] === -1);
}

function linesOf(glyphs: readonly Glyph[]): readonly (readonly Glyph[])[] {
  const letters = [...glyphs].sort((a, b) => heightOf(b) - heightOf(a));
  const lines: Glyph[][] = [];
  for (const glyph of letters) {
    const line = lines.find(([first]) => {
      if (first === undefined || heightOf(first) > heightOf(glyph) * TALL) return false;
      const facing = Math.min(first.bottom, glyph.bottom) - Math.max(first.top, glyph.top);
      return facing >= FACING * Math.min(heightOf(first), heightOf(glyph));
    });
    if (line === undefined) lines.push([glyph]);
    else line.push(glyph);
  }
  return lines.map((line) => line.sort((a, b) => a.left - b.left));
}

function shapeOf(
  letter: string,
  glyph: Glyph,
  { width, alpha }: Coverage,
  { labels }: Labelled,
): LetterShape {
  const own = new Set(glyph.pieces.map(({ label }) => label));
  return letterShape(letter, glyph.right - glyph.left, heightOf(glyph), (x, y) => {
    const at = (glyph.top + y) * width + glyph.left + x;
    return own.has(labels[at] ?? 0) ? (alpha[at] ?? 0) / 255 : 0;
  });
}

/** The words to look for: the name written in one go, or else each of its words. */
function wordsOf(name: string): readonly (readonly string[])[] {
  const words = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .split(/[^A-Za-z0-9&]+/u)
    .filter((word) => word !== '');
  const joined = words.join('');
  const long = words.filter((word) => word.length >= LEAST_LETTERS);
  return [[joined], ...(words.length > 1 && long.length > 0 ? [long] : [])];
}

interface Reading extends WordFit {
  readonly shapes: readonly LetterShape[];
}

/**
 * The lettering of a logo, the largest words first, with the typefaces closest to it. Empty when the letters of
 * the name cannot be told apart (joined, drawn over a symbol) or are not in the logo.
 */
export function letteringOf(
  coverage: Coverage,
  name: string,
  faces: readonly Face[],
): readonly Lettering[] {
  const { width, height, alpha } = coverage;
  const labelled = labelPieces(
    Uint8Array.from(alpha, (value) => (value > 127 ? 1 : 0)),
    width,
    height,
  );
  if (labelled.pieces.length > MOST_PIECES) return [];
  const lines = linesOf(glyphsOf(labelled.pieces));
  const sample = faces.filter((_, rank) => rank % SAMPLE === 0);

  const read = (word: string): readonly Reading[] => {
    let best: Reading | undefined;
    for (const line of lines)
      for (let start = 0; start + word.length <= line.length; start += 1)
        for (const written of new Set([word, word.toUpperCase(), word.toLowerCase()])) {
          const shapes = Array.from(written).flatMap((letter, rank) => {
            const glyph = line[start + rank];
            return glyph === undefined ? [] : [shapeOf(letter, glyph, coverage, labelled)];
          });
          for (const face of sample) {
            const fit = fitOf(shapes, face);
            if (fit !== null && fit.score > (best?.score ?? 0)) best = { ...fit, shapes };
          }
        }
    return best === undefined ? [] : [best];
  };

  let [found, likeliest]: [readonly Reading[], number] = [[], 0];
  for (const words of wordsOf(name)) {
    const readings = words.flatMap(read);
    const score = readings.reduce((sum, each) => sum + each.score, 0) / readings.length;
    if (score > likeliest) [found, likeliest] = [readings, score];
  }

  const groups: Reading[][] = [];
  for (const reading of [...found].sort((a, b) => a.scale - b.scale)) {
    const group = groups.at(-1);
    const largest = group?.[0]?.scale ?? 0;
    if (group !== undefined && reading.scale <= largest * SAME_SIZE) group.push(reading);
    else groups.push([reading]);
  }
  return groups.map((group) => {
    const words = found.filter((reading) => group.includes(reading)).map(({ shapes }) => shapes);
    return {
      words: words.map((shapes) => shapes.map(({ letter }) => letter).join('')),
      matches: closestFaces(words, faces),
    };
  });
}
