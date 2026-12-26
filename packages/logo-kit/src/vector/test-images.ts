import type { Rasterizer } from '@app/contracts';
import { sanitizeSvg } from '@app/svg-engine';
import type { RgbaRaster } from '../mono/fidelity.js';

// Uploads for the tests of the tracer: drawings rendered as a PNG or a JPEG would hold them. The rasterizer
// comes from the test: only tests and the worker may load it.

/** A drawing the rasterizer accepts. */
export function page(body: string, width: number, height: number): string {
  const clean = sanitizeSvg(
    new TextEncoder().encode(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${String(width)} ${String(height)}">${body}</svg>`,
    ),
  );
  if (!clean.ok) throw new Error(clean.error.code);
  return clean.value.svg;
}

/** A drawing as the upload it would be: rendered with soft edges, on white unless `clear`. */
async function upload(
  rasterizer: Rasterizer,
  body: string,
  width: number,
  height: number,
  clear = false,
): Promise<RgbaRaster> {
  const paper = `<rect width="${String(width)}" height="${String(height)}" fill="#FFFFFF"/>`;
  const svg = page(clear ? body : paper + body, width, height);
  const image = await rasterizer.rasterize(svg, width);
  if (!image.ok) throw new Error(image.error.reason);
  return { width: image.value.width, height: image.value.height, rgba: image.value.rgba.slice() };
}

/** What JPEG does to colours: one hue for each block of 4 × 4 pixels, only the brightness stays sharp. */
export function compressed({ width, height, rgba }: RgbaRaster): RgbaRaster {
  const out = rgba.slice();
  const read = (x: number, y: number) =>
    [0, 1, 2].map((channel) => rgba[(y * width + x) * 4 + channel] ?? 0);
  const light = (colour: readonly number[]) =>
    0.299 * (colour[0] ?? 0) + 0.587 * (colour[1] ?? 0) + 0.114 * (colour[2] ?? 0);
  for (let top = 0; top + 4 <= height; top += 4)
    for (let left = 0; left + 4 <= width; left += 4) {
      const block = Array.from({ length: 16 }, (_, k) => read(left + (k % 4), top + (k >> 2)));
      const mean = [0, 1, 2].map((c) => block.reduce((sum, p) => sum + (p[c] ?? 0), 0) / 16);
      for (const [k, pixel] of block.entries())
        for (const [channel, value] of mean.entries())
          out[((top + (k >> 2)) * width + left + (k % 4)) * 4 + channel] = Math.round(
            Math.min(255, Math.max(0, light(pixel) + value - light(mean))),
          );
    }
  return { width, height, rgba: out };
}

/** Share of pixels where two drawings differ by more than a soft edge, seen `scale` times larger. */
async function difference(
  rasterizer: Rasterizer,
  first: string,
  second: string,
  width: number,
): Promise<number> {
  const [a, b] = await Promise.all([
    rasterizer.rasterize(first, width),
    rasterizer.rasterize(second, width),
  ]);
  if (!a.ok || !b.ok) throw new Error('render failed');
  let wrong = 0;
  let inked = 0;
  for (let offset = 3; offset < a.value.rgba.length; offset += 4) {
    const [x, y] = [a.value.rgba[offset] ?? 0, b.value.rgba[offset] ?? 0];
    if (x > 0 || y > 0) inked += 1;
    if (Math.abs(x - y) > 128) wrong += 1;
  }
  return wrong / inked;
}

export const imagesBy = (rasterizer: Rasterizer) => ({
  upload: (body: string, width: number, height: number, clear?: boolean) =>
    upload(rasterizer, body, width, height, clear),
  difference: (first: string, second: string, width: number) =>
    difference(rasterizer, first, second, width),
});
