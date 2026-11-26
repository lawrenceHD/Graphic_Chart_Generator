// Cells of the brand pattern (spec §3.2), in cell units: (x, y) is the centre of the symbol. The tiling
// follows the logo's ratio: checkerboard for a square logo, brick bond for a wide one, offset columns for a
// tall one, a single ribbon for a banner. Rotations, when the signature gives some, cycle over the cells.

export type Tiling = 'checker' | 'brick' | 'column' | 'ribbon';
export type Rotation = 0 | 90 | 180 | 270;

export interface PatternCell {
  readonly col: number;
  readonly row: number;
  readonly x: number;
  readonly y: number;
  readonly rotation: Rotation;
}

export function patternCells(input: {
  readonly tiling: Tiling;
  readonly rotations: readonly Rotation[];
  readonly cols: number;
  readonly rows: number;
}): readonly PatternCell[] {
  const { tiling, rotations, cols, rows } = input;
  const turn = (index: number): Rotation =>
    tiling === 'checker' && rotations.length > 0 ? (rotations[index % rotations.length] ?? 0) : 0;
  const cells: PatternCell[] = [];
  if (tiling === 'ribbon') {
    const row = Math.floor(rows / 2);
    for (let col = 0; col < cols; col += 1)
      cells.push({ col, row, x: col + 0.5, y: row + 0.5, rotation: 0 });
    return cells;
  }
  for (let row = 0; row < rows; row += 1) {
    const shifted = tiling === 'brick' && row % 2 === 1;
    for (let col = 0; col < cols + (shifted ? 1 : 0); col += 1) {
      cells.push({
        col,
        row,
        x: shifted ? col : col + 0.5,
        y: row + 0.5,
        rotation: turn(row * cols + col),
      });
    }
  }
  if (tiling !== 'column') return cells;
  // Offset columns: every other column moves down half a cell and takes one more cell at the top.
  return cells.flatMap((cell) => {
    if (cell.col % 2 === 0) return [cell];
    const moved = { ...cell, y: cell.y - 0.5 };
    return cell.row === rows - 1 ? [moved, { ...moved, row: rows, y: rows }] : [moved];
  });
}
