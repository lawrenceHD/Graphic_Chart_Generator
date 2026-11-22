import { srgbToLinear } from '@app/color-engine';
import type { Rect } from '@app/contracts';
import { err, ok, type Result } from '@app/kernel';
import type { RgbaRaster } from '../mono/index.js';

// The calm area of a photo where the logo is laid (charte-signature §5, page 11): the window of grid cells
// whose relative luminance varies least. Its mean luminance is what the logo's ink is measured against.

const GRID = 8;
const LINEAR = Array.from({ length: 256 }, (_, value) => srgbToLinear(value / 255));

export type QuietZoneError = 'PHOTO_TOO_SMALL' | 'WINDOW_TOO_LARGE';
export interface QuietZoneOptions {
  /** Width and height of the window, in cells of the 8 × 8 grid. */
  readonly columns: number;
  readonly rows: number;
}
export interface QuietZone {
  /** The window, as fractions of the photo's width and height. */
  readonly rect: Rect;
  /** Mean relative luminance (WCAG) of the window. */
  readonly luminance: number;
  /** Variance of the relative luminance over the window. */
  readonly variance: number;
}

export function quietZone(
  photo: RgbaRaster,
  options: QuietZoneOptions = { columns: 1, rows: 1 },
): Result<QuietZone, QuietZoneError> {
  const { width, height, rgba } = photo;
  if (width < GRID || height < GRID) return err('PHOTO_TOO_SMALL');
  const { columns, rows } = options;
  if (columns < 1 || rows < 1 || columns > GRID || rows > GRID) return err('WINDOW_TOO_LARGE');
  // Per cell: pixel count, sum and sum of squares of the luminance; a window adds its cells.
  const count = new Float64Array(GRID * GRID);
  const sum = new Float64Array(GRID * GRID);
  const squares = new Float64Array(GRID * GRID);
  for (let y = 0; y < height; y += 1) {
    const row = Math.floor((y * GRID) / height);
    for (let x = 0; x < width; x += 1) {
      const cell = row * GRID + Math.floor((x * GRID) / width);
      const offset = (y * width + x) * 4;
      const luminance =
        0.2126 * (LINEAR[rgba[offset] ?? 0] ?? 0) +
        0.7152 * (LINEAR[rgba[offset + 1] ?? 0] ?? 0) +
        0.0722 * (LINEAR[rgba[offset + 2] ?? 0] ?? 0);
      count[cell] = (count[cell] ?? 0) + 1;
      sum[cell] = (sum[cell] ?? 0) + luminance;
      squares[cell] = (squares[cell] ?? 0) + luminance * luminance;
    }
  }
  let best: QuietZone | undefined;
  for (let top = 0; top + rows <= GRID; top += 1)
    for (let left = 0; left + columns <= GRID; left += 1) {
      let [n, s, q] = [0, 0, 0];
      for (let row = top; row < top + rows; row += 1)
        for (let column = left; column < left + columns; column += 1) {
          const cell = row * GRID + column;
          n += count[cell] ?? 0;
          s += sum[cell] ?? 0;
          q += squares[cell] ?? 0;
        }
      const mean = s / n;
      const variance = Math.max(0, q / n - mean * mean);
      if (best === undefined || variance < best.variance)
        best = {
          rect: { x: left / GRID, y: top / GRID, width: columns / GRID, height: rows / GRID },
          luminance: mean,
          variance,
        };
    }
  return best === undefined ? err('WINDOW_TOO_LARGE') : ok(best);
}
