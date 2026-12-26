import { describe, expect, it } from 'vitest';
import { letteringOf, type Coverage } from './reading.js';
import { readTypefaces, type Face } from './typefaces.js';

// Five letters built from bars, so a "typeface" is only a thickness and a width: no font file is needed.
type Box = readonly [left: number, top: number, right: number, bottom: number];

interface Drawing {
  /** Thickness and width of the letters, in heights of a capital. */
  readonly stroke: number;
  readonly width: number;
}

const barsOf = (letter: string, { stroke: s, width: w }: Drawing): readonly Box[] => {
  const middle: Box = [0, 0.5 - s / 2, w, 0.5 + s / 2];
  const [stem, foot, head]: readonly [Box, Box, Box] = [
    [0, 0, s, 1],
    [0, 1 - s, w, 1],
    [0, 0, w, s],
  ];
  if (letter === 'H') return [stem, [w - s, 0, w, 1], middle];
  if (letter === 'L') return [stem, foot];
  if (letter === 'T') return [head, [w / 2 - s / 2, 0, w / 2 + s / 2, 1]];
  if (letter === 'E') return [stem, foot, head, middle];
  // An i on a foot, its dot apart.
  const [left, right] = [w / 2 - s / 2, w / 2 + s / 2];
  if (letter === 'i') return [foot, [left, 0.375, right, 1], [left, 0, right, 0.25]];
  return [];
};

const LETTERS = 'EHLTi';
const CAP = 16;

const covered = (boxes: readonly Box[], x: number, y: number): boolean =>
  boxes.some(([left, top, right, bottom]) => x >= left && x < right && y >= top && y < bottom);

/** The file written by tools/references/typefaces.mjs, for these letters. */
function typefaces(drawings: readonly (readonly [string, number, Drawing])[]): Uint8Array {
  const index = new TextEncoder().encode(
    [
      String(CAP),
      LETTERS,
      ...drawings.map(([family, weight]) => `${family}\t${String(weight)}`),
    ].join('\n'),
  );
  const body: number[] = [];
  for (const [, , drawing] of drawings)
    for (const letter of LETTERS) {
      const columns = Math.round(drawing.width * CAP);
      const boxes = barsOf(letter, drawing);
      body.push(columns * 8, CAP * 8);
      const cells: number[] = [];
      for (let row = 0; row < CAP; row += 1)
        for (let column = 0; column < columns; column += 1) {
          let inked = 0;
          for (let part = 0; part < 64; part += 1) {
            const x = (column + ((part % 8) + 0.5) / 8) / CAP;
            const y = (row + (Math.floor(part / 8) + 0.5) / 8) / CAP;
            if (covered(boxes, x, y)) inked += 1;
          }
          cells.push(Math.round((inked / 64) * 15));
        }
      for (let at = 0; at < cells.length; at += 2)
        body.push(((cells[at] ?? 0) << 4) | (cells[at + 1] ?? 0));
    }
  const head = new Uint8Array(4);
  new DataView(head.buffer).setUint32(0, index.length, true);
  return Uint8Array.from([...new TextEncoder().encode('TYPE1'), ...head, ...index, ...body]);
}

const thin: Drawing = { stroke: 0.125, width: 0.75 };
const bold: Drawing = { stroke: 0.25, width: 0.75 };
const narrow: Drawing = { stroke: 0.125, width: 0.5 };

const file = typefaces([
  ['Thin', 400, thin],
  ['Bold', 400, { stroke: 0.1875, width: 0.75 }],
  ['Bold', 700, bold],
  ['Narrow', 400, narrow],
]);

const facesOf = (bytes: Uint8Array): readonly Face[] => {
  const read = readTypefaces(bytes);
  if (!read.ok) throw new Error(read.error);
  return read.value;
};

type Line = readonly [word: string, drawing: Drawing, cap: number];

/** Lines of text, one under the other, beside a round symbol. At 96 or 32 pixels, every bar ends on a whole one. */
function logo(...lines: readonly Line[]): Coverage {
  const [width, height] = [900, 240];
  const alpha = new Uint8Array(width * height);
  const ink = (x: number, y: number): boolean => {
    if (Math.hypot(x - 120, y - 120) < 100) return true;
    let top = 60;
    for (const [word, drawing, cap] of lines) {
      const step = Math.round((drawing.width + 0.25) * cap);
      const rank = Math.floor((x - 260) / step);
      const letter = rank < 0 ? '' : (word[rank] ?? '');
      if (covered(barsOf(letter, drawing), (x - 260 - rank * step) / cap, (y - top) / cap))
        return true;
      top += cap + 30;
    }
    return false;
  };
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) if (ink(x, y)) alpha[y * width + x] = 255;
  return { width, height, alpha };
}

describe('readTypefaces', () => {
  it('reads every face with its letters', () => {
    const faces = facesOf(file);
    expect(faces.map(({ family, weight }) => [family, weight])).toEqual([
      ['Thin', 400],
      ['Bold', 400],
      ['Bold', 700],
      ['Narrow', 400],
    ]);
    expect(faces[3]?.letters.get('H')).toMatchObject({
      width: 8,
      height: 16,
      columns: 8,
      rows: 16,
    });
  });

  it.each([
    ['empty', new Uint8Array()],
    ['of another kind', new TextEncoder().encode('something else entirely')],
    ['cut short', file.subarray(0, file.length - 3)],
    ['too long', Uint8Array.from([...file, 0])],
  ])('refuses a file %s', (_, bytes) => {
    expect(readTypefaces(bytes)).toEqual({ ok: false, error: 'TYPEFACES_UNREADABLE' });
  });
});

describe('letteringOf', () => {
  const faces = facesOf(file);

  it.each([
    ['Thin', 400, thin],
    ['Bold', 700, bold],
    ['Narrow', 400, narrow],
  ])('finds the typeface the name is written in: %s', (family, weight, drawing) => {
    const [found, ...others] = letteringOf(logo(['THEL', drawing, 96]), 'Thel', faces);
    expect(others).toEqual([]);
    expect(found?.words).toEqual(['THEL']);
    expect(found?.matches[0]).toMatchObject({ family, weight });
    expect(found?.matches[0]?.score).toBeGreaterThan(0.95);
    expect(found?.matches[1]?.score).toBeLessThan(0.9);
  });

  it('gives its dot back to an i', () => {
    const [found] = letteringOf(logo(['TiLE', thin, 96]), 'TiLE', faces);
    expect(found?.words).toEqual(['TiLE']);
    expect(found?.matches[0]).toMatchObject({ family: 'Thin' });
    expect(found?.matches[0]?.score).toBeGreaterThan(0.95);
  });

  it('gives each family once, in its closest weight', () => {
    const [found] = letteringOf(logo(['HELL', bold, 96]), 'hell', faces);
    expect(found?.matches.map(({ family }) => family).sort()).toEqual(['Bold', 'Narrow', 'Thin']);
  });

  it('tells the name from the line under it, the larger first', () => {
    const found = letteringOf(logo(['HELL', bold, 96], ['THE', narrow, 32]), 'The Hell', faces);
    expect(found.map(({ words, matches }) => [words, matches[0]?.family])).toEqual([
      [['HELL'], 'Bold'],
      [['THE'], 'Narrow'],
    ]);
  });

  it('reads a name far larger than a long line under it', () => {
    const found = letteringOf(
      logo(['HELL', bold, 96], ['TELETELETE', narrow, 32]),
      'Hell teletelete',
      faces,
    );
    expect(found.map(({ words, matches }) => [words, matches[0]?.family])).toEqual([
      [['HELL'], 'Bold'],
      [['TELETELETE'], 'Narrow'],
    ]);
  });

  it('reads two words of one size as one lettering', () => {
    const found = letteringOf(logo(['HELL', bold, 64], ['THE', bold, 64]), 'The Hell', faces);
    expect(found.map(({ words, matches }) => [words, matches[0]?.family])).toEqual([
      [['THE', 'HELL'], 'Bold'],
    ]);
  });

  it('does not look for a name in a drawing of hundreds of pieces: it would take minutes', () => {
    const { width, height, alpha } = logo(['HELL', bold, 96]);
    for (let y = 200; y < height; y += 4)
      for (let x = 300; x < width; x += 4) alpha[y * width + x] = 255;
    expect(letteringOf({ width, height, alpha }, 'Hell', faces)).toEqual([]);
  });

  it('says nothing when the letters of the name are not in the logo', () => {
    expect(letteringOf(logo(), 'Hell', faces)).toEqual([]);
    expect(letteringOf(logo(['HE', bold, 96]), 'Hell', faces)).toEqual([]);
  });
});
