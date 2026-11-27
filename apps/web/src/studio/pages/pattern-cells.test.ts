import { describe, expect, it } from 'vitest';
import { patternCells } from './pattern-cells';

describe('cells of the pattern (spec §3.2)', () => {
  it('lays a checkerboard on the grid, turning each cell by the rotations of the signature', () => {
    const cells = patternCells({ tiling: 'checker', rotations: [0, 90, 180], cols: 3, rows: 2 });
    expect(cells).toHaveLength(6);
    expect(cells.map((cell) => [cell.x, cell.y])).toEqual([
      [0.5, 0.5],
      [1.5, 0.5],
      [2.5, 0.5],
      [0.5, 1.5],
      [1.5, 1.5],
      [2.5, 1.5],
    ]);
    expect(cells.map((cell) => cell.rotation)).toEqual([0, 90, 180, 0, 90, 180]);
  });

  it('offsets every other row by half a cell in brick bond, with one more cell to fill the edge', () => {
    const cells = patternCells({ tiling: 'brick', rotations: [], cols: 2, rows: 2 });
    const second = cells.filter((cell) => cell.row === 1).map((cell) => cell.x);
    expect(second).toEqual([0, 1, 2]);
    expect(cells.filter((cell) => cell.row === 0).map((cell) => cell.x)).toEqual([0.5, 1.5]);
    expect(cells.every((cell) => cell.rotation === 0)).toBe(true);
  });

  it('offsets every other column by half a cell for a tall logo', () => {
    const cells = patternCells({ tiling: 'column', rotations: [], cols: 2, rows: 2 });
    expect(cells.filter((cell) => cell.col === 1).map((cell) => cell.y)).toEqual([0, 1, 2]);
  });

  it('keeps a single row for a ribbon, never rotated', () => {
    const cells = patternCells({ tiling: 'ribbon', rotations: [90], cols: 4, rows: 3 });
    expect(new Set(cells.map((cell) => cell.row))).toEqual(new Set([1]));
    expect(cells.every((cell) => cell.rotation === 0)).toBe(true);
  });
});

describe('cells of the pattern, edges and positions (spec §3.2)', () => {
  it('never turns a cell in brick bond or offset columns, whatever the signature gives', () => {
    for (const tiling of ['brick', 'column'] as const) {
      const cells = patternCells({ tiling, rotations: [90, 180, 270], cols: 3, rows: 3 });
      expect(
        cells.every((cell) => cell.rotation === 0),
        tiling,
      ).toBe(true);
    }
  });

  it('keeps column 0 in place and adds one cell at the bottom of every offset column', () => {
    const cells = patternCells({ tiling: 'column', rotations: [], cols: 3, rows: 2 });
    expect(cells.filter((cell) => cell.col === 0).map((cell) => cell.y)).toEqual([0.5, 1.5]);
    expect(cells.filter((cell) => cell.col === 2).map((cell) => cell.y)).toEqual([0.5, 1.5]);
    const added = cells.filter((cell) => cell.row === 2);
    expect(added).toEqual([{ col: 1, row: 2, x: 1.5, y: 2, rotation: 0 }]);
    expect(cells).toHaveLength(7);
  });

  it('centres each cell of a brick row and of the ribbon on its column', () => {
    const brick = patternCells({ tiling: 'brick', rotations: [], cols: 3, rows: 1 });
    expect(brick.map((cell) => [cell.col, cell.x, cell.y])).toEqual([
      [0, 0.5, 0.5],
      [1, 1.5, 0.5],
      [2, 2.5, 0.5],
    ]);
    const ribbon = patternCells({ tiling: 'ribbon', rotations: [], cols: 2, rows: 4 });
    expect(ribbon.map((cell) => [cell.x, cell.y])).toEqual([
      [0.5, 2.5],
      [1.5, 2.5],
    ]);
  });
});
