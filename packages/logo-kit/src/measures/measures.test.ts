import { sanitizeSvg } from '@app/svg-engine';
import { createNodeRasterizer } from '@app/svg-engine/raster';
import { describe, expect, it } from 'vitest';
import { measureLogo } from '../rules/index.js';
import { measureLogoShape, measureShapeOfRaster } from './index.js';

const rasterizer = createNodeRasterizer();
function svgOf(body: string, viewBox = '0 0 200 100'): string {
  const result = sanitizeSvg(
    new TextEncoder().encode(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${body}</svg>`,
    ),
  );
  if (!result.ok) throw new Error(result.error.code);
  return result.value.svg;
}
async function shapeOf(svg: string) {
  const measured = await measureLogoShape(svg, rasterizer);
  if (!measured.ok) throw new Error(measured.error);
  return measured.value;
}
// Letters differ in width, as real letters do: identical pieces are a repeated shape, not a word.
const letters = (y: number, count: number, height = 40): string =>
  Array.from(
    { length: count },
    (_, index) =>
      `<rect x="${String(10 + index * 30)}" y="${String(y)}" width="${String(12 + (index % 3) * 6)}" height="${String(height)}"/>`,
  ).join('');

describe('measureLogoShape: nature (K)', () => {
  it('reads five letters on one baseline as a wordmark of one line', async () => {
    const shape = await shapeOf(svgOf(letters(30, 5), '0 0 160 100'));
    expect(shape.nature).toBe('wordmark');
    expect(shape.lines).toBe(1);
    expect(shape.aspect).toBeCloseTo(138 / 40, 1);
    expect(shape.legibleLetters).toBe(true);
    expect(shape.aspectClass).toBe('wide');
  });

  it('reads a row of identical dots as an emblem without letters', async () => {
    const dots = svgOf(
      [20, 60, 100, 140].map((cx) => `<circle cx="${String(cx)}" cy="50" r="15"/>`).join(''),
      '0 0 160 100',
    );
    const shape = await shapeOf(dots);
    expect(shape.nature).toBe('emblem');
    expect(shape.legibleLetters).toBe(false);
  });

  it('finds an app icon beside its name as the symbol of a lockup', async () => {
    // A square tile 90 high holding a letter, then a name of five letters 30 high: an icon and its name.
    const icon = svgOf(
      '<path fill-rule="evenodd" d="M5 5h90v90h-90z M40 30h20v40h-20z"/>' +
        '<rect x="110" y="35" width="12" height="30"/><rect x="140" y="35" width="18" height="30"/>' +
        '<rect x="170" y="35" width="24" height="30"/><rect x="210" y="35" width="12" height="30"/>' +
        '<rect x="240" y="35" width="18" height="30"/>',
      '0 0 300 100',
    );
    const shape = await shapeOf(icon);
    expect(shape.nature).toBe('lockup');
    expect(shape.keyShape.source.x).toBeCloseTo(5, 0);
    expect(shape.keyShape.source.width).toBeCloseTo(90, 0);
  });

  it('reads two stacked lines of letters as a wordmark of two lines', async () => {
    const shape = await shapeOf(svgOf(letters(5, 4) + letters(55, 3), '0 0 160 100'));
    expect(shape.nature).toBe('wordmark');
    expect(shape.lines).toBe(2);
  });

  it('reads a lone mark as an emblem', async () => {
    const shape = await shapeOf(svgOf('<circle cx="100" cy="50" r="40"/>'));
    expect(shape.nature).toBe('emblem');
    expect(shape.lines).toBe(0);
  });

  it('reads a ring around letters as an emblem, not a wordmark', async () => {
    const badge = svgOf(
      '<circle cx="100" cy="50" r="46" fill="none" stroke="#000" stroke-width="6"/>' +
        '<rect x="62" y="38" width="14" height="24"/><rect x="82" y="38" width="14" height="24"/>' +
        '<rect x="102" y="38" width="14" height="24"/><rect x="122" y="38" width="14" height="24"/>',
    );
    expect((await shapeOf(badge)).nature).toBe('emblem');
  });

  it('reads a symbol beside its name as a lockup and takes the key shape from the symbol', async () => {
    const lockup = svgOf(
      '<polygon points="10,90 40,10 70,90"/>' +
        '<rect x="90" y="40" width="20" height="30"/><rect x="120" y="40" width="20" height="30"/>' +
        '<rect x="150" y="40" width="40" height="30"/>',
    );
    const measure = await measureLogo(lockup, rasterizer);
    if (!measure.ok) throw new Error(measure.error);
    const measured = await measureLogoShape(lockup, rasterizer, measure.value.symbol);
    if (!measured.ok) throw new Error(measured.error);
    expect(measured.value.nature).toBe('lockup');
    expect(measured.value.keyShape.kind).toBe('triangle');
    expect(measured.value.keyShape.source.x).toBeCloseTo(10, 0);
  });
});

describe('measureLogoShape: density (D) and stroke (T)', () => {
  it('measures a solid square as dense', async () => {
    const shape = await shapeOf(
      svgOf('<rect x="20" y="20" width="60" height="60"/>', '0 0 100 100'),
    );
    expect(shape.density).toBeGreaterThan(0.97);
    expect(shape.densityClass).toBe('dense');
  });

  it('measures a thin ring as light', async () => {
    const ring = svgOf(
      '<circle cx="50" cy="50" r="45" fill="none" stroke="#000" stroke-width="4"/>',
      '0 0 100 100',
    );
    const shape = await shapeOf(ring);
    expect(shape.density).toBeLessThan(0.22);
    expect(shape.densityClass).toBe('light');
  });

  it('measures the median stroke as a share of the logo height', async () => {
    // Three bars 10 thick across a logo 90 high: T = 10 / 90.
    const bars = svgOf(
      '<rect x="0" y="0" width="200" height="10"/><rect x="0" y="40" width="200" height="10"/>' +
        '<rect x="0" y="80" width="200" height="10"/>',
    );
    const shape = await shapeOf(bars);
    expect(shape.stroke).toBeGreaterThan(0.1);
    expect(shape.stroke).toBeLessThan(0.125);
  });
});

describe('measureLogoShape: key shape (S)', () => {
  it('prefers the singular piece to straight letters, and fits it to a circle', async () => {
    const shape = await shapeOf(
      svgOf(letters(30, 4) + '<circle cx="150" cy="50" r="20"/>', '0 0 180 100'),
    );
    expect(shape.keyShape.kind).toBe('circle');
    expect(shape.keyShape.areaError).toBeLessThan(0.08);
    expect(shape.keyShape.source.x).toBeCloseTo(130, 0);
    expect(shape.keyShape.width).toBeCloseTo(100, 0);
    expect(shape.keyShape.height).toBeCloseTo(100, 0);
  });

  it('passes over a larger straight bar for a small curved dot', async () => {
    // Bar 120 × 40 (area 4800, rectangularity 1, score 0) against a dot of radius 15 (score about 150).
    const shape = await shapeOf(
      svgOf('<rect x="10" y="30" width="120" height="40"/><circle cx="165" cy="50" r="15"/>'),
    );
    expect(shape.keyShape.kind).toBe('circle');
    expect(shape.keyShape.source.x).toBeCloseTo(150, 0);
  });

  it('fits a quarter disc and says which corner holds its centre', async () => {
    const quarter = svgOf('<path d="M10 10 L90 10 A80 80 0 0 1 10 90 Z"/>', '0 0 100 100');
    const shape = await shapeOf(quarter);
    expect(shape.keyShape.kind).toBe('quarter-circle');
    expect(shape.keyShape.orientation).toBe('top-left');
  });

  it('keeps the raw silhouette, recut and normalised, when no primitive fits', async () => {
    const star = svgOf(
      '<polygon points="50,2 61,38 98,38 68,60 79,96 50,74 21,96 32,60 2,38 39,38"/>',
      '0 0 100 100',
    );
    const shape = await shapeOf(star);
    const { keyShape } = shape;
    expect(keyShape.kind).toBe('silhouette');
    expect(keyShape.areaError).toBeGreaterThanOrEqual(0.08);
    expect(Math.max(keyShape.width, keyShape.height)).toBeCloseTo(100, 5);
    expect(keyShape.path).toMatch(/^M[\d. ]+(L[\d. ]+)+Z/u);
    // The path, drawn back in its normalised box, covers the star: it is the logo's own outline.
    const drawn = svgOf(
      `<path fill-rule="evenodd" d="${keyShape.path}"/>`,
      `0 0 ${String(keyShape.width)} ${String(keyShape.height)}`,
    );
    const redrawn = await shapeOf(drawn);
    expect(redrawn.density).toBeCloseTo(shape.density, 1);
  });
});

describe('measureShapeOfRaster (no SVG)', () => {
  it('measures a raster logo the same way, in the frame it is given', () => {
    const width = 40;
    const height = 20;
    const rgba = new Uint8Array(width * height * 4);
    for (let y = 5; y < 15; y += 1)
      for (let x = 10; x < 30; x += 1) rgba[(y * width + x) * 4 + 3] = 255;
    const measured = measureShapeOfRaster(
      { width, height, rgba },
      { x: 0, y: 0, width: 400, height: 200 },
    );
    if (!measured.ok) throw new Error(measured.error);
    expect(measured.value.aspect).toBeCloseTo(2, 5);
    expect(measured.value.keyShape.source).toEqual({ x: 100, y: 50, width: 200, height: 100 });
    expect(measured.value.density).toBeCloseTo(1, 5);
  });

  it('refuses an empty raster and an SVG without a viewBox', async () => {
    const empty = measureShapeOfRaster(
      { width: 4, height: 4, rgba: new Uint8Array(64) },
      { x: 0, y: 0, width: 4, height: 4 },
    );
    expect(empty).toEqual({ ok: false, error: 'EMPTY_LOGO' });
    expect(await measureLogoShape('<svg/>', rasterizer)).toEqual({
      ok: false,
      error: 'INVALID_SVG',
    });
  });
});
