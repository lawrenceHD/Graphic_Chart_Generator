import { deltaEOk } from '@app/color-engine';
import { sanitizeSvg } from '@app/svg-engine';
import { createNodeRasterizer, normalizeRaster } from '@app/svg-engine/raster';
import { describe, expect, it } from 'vitest';
import { MAX_TRACE_INKS, readInks } from './inks.js';

const DIR = '../../../svg-engine/fixtures/corpus/';
const svgs = import.meta.glob<string>('../../../svg-engine/fixtures/corpus/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const rasters = import.meta.glob<string>('../../../svg-engine/fixtures/corpus/*.{png,jpg}', {
  query: '?inline',
  import: 'default',
  eager: true,
});
const rasterizer = createNodeRasterizer();

async function load(file: string) {
  const svg = svgs[DIR + file];
  if (svg === undefined) {
    const url = rasters[DIR + file] ?? '';
    const binary = atob(url.slice(url.indexOf(',') + 1));
    const image = await normalizeRaster(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
    if (!image.ok) throw new Error(image.error.reason);
    return image.value;
  }
  const clean = sanitizeSvg(new TextEncoder().encode(svg));
  if (!clean.ok) throw new Error(clean.error.code);
  const image = await rasterizer.rasterize(clean.value.svg, 512);
  if (!image.ok) throw new Error(image.error.reason);
  return image.value;
}

describe('readInks — the flat inks a tracing can redraw', () => {
  it.each([
    ['j01-monogram.jpg', ['#264653', '#2A9D8F', '#E9C46A']],
    ['p01-hexa-transparent.png', ['#F94144', '#F9C74F', '#43AA8B']],
    ['w01-wave-white.png', ['#1D3557', '#E63946']],
    ['w02-outline-white.png', ['#0F766E', '#F59E0B']],
  ])('%s: flat, its inks are the design colours', async (file, palette) => {
    const read = readInks(await load(file));
    if (!read.ok) throw new Error(read.error);

    expect(read.value.gradient).toBe(false);
    expect(read.value.inks).toHaveLength(palette.length);
    for (const hex of palette)
      expect(Math.min(...read.value.inks.map((ink) => deltaEOk(ink, hex)))).toBeLessThan(0.02);
  });

  it.each([
    'g01-sunset.svg',
    'g02-aurora.svg',
    'g03-flare.svg',
    'g04-depth.svg',
    'j02-flare.jpg',
    'p02-aurora-transparent.png',
  ])('%s: gradient, many intermediate colours, not to be retraced', async (file) => {
    const read = readInks(await load(file));
    if (!read.ok) throw new Error(read.error);

    expect(read.value.gradient).toBe(true);
    expect(read.value.inks.length).toBeLessThanOrEqual(MAX_TRACE_INKS);
  });

  it('reads up to 16 inks, more than the four colour roles', () => {
    // 12 flat bars of distinct colours on white.
    const width = 240;
    const height = 28;
    const rgba = new Uint8Array(width * height * 4).fill(255);
    const bars = [
      '#E6194B',
      '#3CB44B',
      '#FFE119',
      '#4363D8',
      '#F58231',
      '#911EB4',
      '#46F0F0',
      '#F032E6',
      '#BCF60C',
      '#008080',
      '#9A6324',
      '#800000',
    ];
    bars.forEach((hex, bar) => {
      const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) =>
        Number.parseInt(hex.slice(at, at + 2), 16),
      );
      // A white margin all round: the background is read on the border.
      for (let y = 4; y < height - 4; y += 1)
        for (let x = bar * 20 + 2; x < bar * 20 + 18; x += 1)
          rgba.set([r, g, b, 255], (y * width + x) * 4);
    });
    const read = readInks({ width, height, rgba });
    if (!read.ok) throw new Error(read.error);

    expect(read.value.inks).toHaveLength(12);
    expect(read.value.background).toBe('#FFFFFF');
    expect(read.value.gradient).toBe(false);
  });
});
