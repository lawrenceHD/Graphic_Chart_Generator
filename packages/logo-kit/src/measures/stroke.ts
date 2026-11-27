import { median } from './pieces.js';

// T of charte-signature §2: median stroke thickness, read on the distance transform of the ink. A pixel
// whose distance to the background is a local maximum lies on the stroke's middle line; twice that
// distance is the stroke's width there. The median over the middle lines weighs each stroke by its
// length, so a long letter stem counts more than the centre of a filled dot.

const STRAIGHT = 3;
const DIAGONAL = 4;

/** Chamfer 3-4 distance to the nearest background pixel, in pixels (outside the image is background). */
export function distanceToBackground(
  mask: Uint8Array,
  width: number,
  height: number,
): Float32Array {
  const far = (width + height) * STRAIGHT;
  const steps = new Int32Array(mask.length);
  const at = (x: number, y: number): number =>
    x < 0 || y < 0 || x >= width || y >= height ? 0 : (steps[y * width + x] ?? 0);
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      if (mask[index] !== 1) continue;
      steps[index] = Math.min(
        far,
        at(x - 1, y) + STRAIGHT,
        at(x, y - 1) + STRAIGHT,
        at(x - 1, y - 1) + DIAGONAL,
        at(x + 1, y - 1) + DIAGONAL,
      );
    }
  for (let y = height - 1; y >= 0; y -= 1)
    for (let x = width - 1; x >= 0; x -= 1) {
      const index = y * width + x;
      if (mask[index] !== 1) continue;
      steps[index] = Math.min(
        steps[index] ?? far,
        at(x + 1, y) + STRAIGHT,
        at(x, y + 1) + STRAIGHT,
        at(x + 1, y + 1) + DIAGONAL,
        at(x - 1, y + 1) + DIAGONAL,
      );
    }
  return Float32Array.from(steps, (value) => value / STRAIGHT);
}

/** Median stroke width in pixels; 0 when the mask holds no ink. */
export function medianStroke(mask: Uint8Array, width: number, height: number): number {
  const distance = distanceToBackground(mask, width, height);
  const widths: number[] = [];
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const value = distance[y * width + x] ?? 0;
      if (value === 0) continue;
      let ridge = true;
      for (let dy = -1; dy <= 1 && ridge; dy += 1)
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          if ((distance[ny * width + nx] ?? 0) > value) {
            ridge = false;
            break;
          }
        }
      // Distance 1 is the edge pixel itself: a stroke of width w has its middle at about w / 2.
      if (ridge) widths.push(2 * value - 0.5);
    }
  return median(widths) ?? 0;
}
