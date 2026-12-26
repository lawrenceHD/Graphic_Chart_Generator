import { err, ok, type Result } from '@app/kernel';

// The letters of the free typefaces, drawn once and small by tools/references/typefaces.mjs (ADR-053). The
// format is written there.

/** A letter in cells of 1/cap of the height of H, standing on the bottom of its lowest row. */
export interface Cells {
  /** Its true size, in cells: the last column and the first row may be partly outside. */
  readonly width: number;
  readonly height: number;
  readonly columns: number;
  readonly rows: number;
  /** Ink of each cell from the top left, 0 to 15, two cells per byte from `at`. */
  readonly bytes: Uint8Array;
  readonly at: number;
}

export interface Face {
  readonly family: string;
  readonly weight: number;
  readonly letters: ReadonlyMap<string, Cells>;
}

const MAGIC = 'TYPE1';
const EIGHTHS = 8;

export type TypefacesError = 'TYPEFACES_UNREADABLE';

export function readTypefaces(bytes: Uint8Array): Result<readonly Face[], TypefacesError> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const start = MAGIC.length + 4;
  if (bytes.length < start) return err('TYPEFACES_UNREADABLE');
  const decoder = new TextDecoder();
  if (decoder.decode(bytes.subarray(0, MAGIC.length)) !== MAGIC) return err('TYPEFACES_UNREADABLE');
  let at = start + view.getUint32(MAGIC.length, true);
  if (at > bytes.length) return err('TYPEFACES_UNREADABLE');
  const [, letters = '', ...names] = decoder.decode(bytes.subarray(start, at)).split('\n');
  const faces: Face[] = [];
  for (const name of names) {
    const [family = '', weight = ''] = name.split('\t');
    if (family === '' || !/^\d+$/.test(weight)) return err('TYPEFACES_UNREADABLE');
    const drawn = new Map<string, Cells>();
    for (const letter of letters) {
      const [width, height] = [bytes[at], bytes[at + 1]];
      if (width === undefined || height === undefined) return err('TYPEFACES_UNREADABLE');
      at += 2;
      if (width === 0 || height === 0) continue;
      const [columns, rows] = [Math.ceil(width / EIGHTHS), Math.ceil(height / EIGHTHS)];
      drawn.set(letter, {
        width: width / EIGHTHS,
        height: height / EIGHTHS,
        columns,
        rows,
        bytes,
        at,
      });
      at += Math.ceil((columns * rows) / 2);
    }
    faces.push({ family, weight: Number(weight), letters: drawn });
  }
  return at === bytes.length ? ok(faces) : err('TYPEFACES_UNREADABLE');
}

/** Ink of a cell, 0 to 1. */
export function cellInk({ bytes, at, columns }: Cells, column: number, row: number): number {
  const rank = row * columns + column;
  const pair = bytes[at + (rank >> 1)] ?? 0;
  return ((rank & 1) === 0 ? pair >> 4 : pair & 15) / 15;
}
