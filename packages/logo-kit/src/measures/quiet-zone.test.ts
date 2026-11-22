import { describe, expect, it } from 'vitest';
import { quietZone } from './index.js';

// A photo 80 × 80: a 1-pixel black and white checkerboard everywhere (busy), except one flat grey area.
function photo(flat: { x: number; y: number; size: number }): {
  width: number;
  height: number;
  rgba: Uint8Array;
} {
  const width = 80;
  const height = 80;
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const inFlat = x >= flat.x && x < flat.x + flat.size && y >= flat.y && y < flat.y + flat.size;
      const value = inFlat ? 128 : (x + y) % 2 === 0 ? 0 : 255;
      rgba.set([value, value, value, 255], (y * width + x) * 4);
    }
  return { width, height, rgba };
}

describe('quietZone (charte-signature §5 p. 11: minimum luminance variance on an 8 × 8 grid)', () => {
  it('finds the flat cell of a busy photo, as fractions of the photo', () => {
    const zone = quietZone(photo({ x: 50, y: 10, size: 10 }));
    if (!zone.ok) throw new Error(zone.error);
    expect(zone.value.rect).toEqual({ x: 5 / 8, y: 1 / 8, width: 1 / 8, height: 1 / 8 });
    expect(zone.value.variance).toBeCloseTo(0, 6);
    // sRGB 128 is 0.2158 in relative luminance: the logo's ink is chosen against this, not the average photo.
    expect(zone.value.luminance).toBeCloseTo(0.2158, 3);
  });

  it('searches a window of several cells when the logo needs more room', () => {
    const zone = quietZone(photo({ x: 20, y: 40, size: 20 }), { columns: 2, rows: 2 });
    if (!zone.ok) throw new Error(zone.error);
    expect(zone.value.rect).toEqual({ x: 2 / 8, y: 4 / 8, width: 2 / 8, height: 2 / 8 });
  });

  it('refuses a photo smaller than its grid and a window larger than it', () => {
    expect(quietZone({ width: 4, height: 4, rgba: new Uint8Array(64) })).toEqual({
      ok: false,
      error: 'PHOTO_TOO_SMALL',
    });
    expect(quietZone(photo({ x: 0, y: 0, size: 1 }), { columns: 9, rows: 1 })).toEqual({
      ok: false,
      error: 'WINDOW_TOO_LARGE',
    });
  });
});
