import {
  LANDMARK_PATH_MAX,
  LandmarkPathSchema,
  LogoMeasuresSchema,
  resolveLogoMeasures,
} from '@app/contracts';
import { sanitizeSvg } from '@app/svg-engine';
import { createNodeRasterizer } from '@app/svg-engine/raster';
import { describe, expect, it } from 'vitest';
import { logoMeasures, measureLogoShape, toLogoMeasures } from './index.js';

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

describe('logoMeasures (contract LogoMeasures, ADR-049)', () => {
  // A triangle 80 high beside three letters 30 high: a lockup whose symbol holds no letter.
  const lockup = svgOf(
    '<polygon points="10,90 40,10 70,90"/>' +
      '<rect x="90" y="40" width="20" height="30"/><rect x="120" y="40" width="20" height="30"/>' +
      '<rect x="150" y="40" width="40" height="30"/>',
  );

  it('gives a value the contract schema accepts, every field measured', async () => {
    const measured = await logoMeasures(lockup, rasterizer);
    if (!measured.ok) throw new Error(measured.error);
    const value = LogoMeasuresSchema.parse(measured.value);
    expect(value.nature).toBe('lockup');
    expect(value.ratio).toBeCloseTo(180 / 80, 1);
    expect(value.clearSpace).toBeCloseTo(30 / 80, 2);
    expect(value.legibleLetters).toBe(false);
    expect(value.wordmarkLines).toBeUndefined();
    expect(value.landmark?.kind).toBe('triangle');
    expect(value.landmark?.closed).toBe(true);
    // The triangle spans x 10..70 of a logo 10..190: its box starts at 0 and is a third of the width.
    expect(value.landmark?.box?.x).toBeCloseTo(0, 2);
    expect(value.landmark?.box?.width).toBeCloseTo(60 / 180, 2);
    // A lockup has no lines of name to count: the only field left to its default.
    expect(resolveLogoMeasures(value).defaulted).toEqual(['wordmarkLines']);
  });

  it('marks a wordmark as letters with its lines, and omits x when it is the convention', async () => {
    const word = svgOf(
      Array.from(
        { length: 5 },
        (_, index) =>
          `<rect x="${String(10 + index * 30)}" y="30" width="${String(12 + (index % 3) * 6)}" height="40"/>`,
      ).join(''),
      '0 0 160 100',
    );
    const measured = await logoMeasures(word, rasterizer);
    if (!measured.ok) throw new Error(measured.error);
    expect(measured.value).toMatchObject({
      nature: 'wordmark',
      wordmarkLines: 1,
      legibleLetters: true,
    });
    const ring = svgOf('<circle cx="100" cy="50" r="40"/>');
    const mark = await logoMeasures(ring, rasterizer);
    if (!mark.ok) throw new Error(mark.error);
    expect(mark.value.clearSpace).toBeUndefined();
    expect(mark.value.legibleLetters).toBe(false);
    // A solid disc has no stroke (its only middle point is its centre): omitted, not set to 1.
    expect(resolveLogoMeasures(mark.value).defaulted).toEqual([
      'wordmarkLines',
      'strokeWeight',
      'clearSpace',
    ]);
  });

  it('omits a stroke the contract cannot hold instead of clamping it', async () => {
    const shape = await measureLogoShape(svgOf('<circle cx="100" cy="50" r="40"/>'), rasterizer);
    if (!shape.ok) throw new Error(shape.error);
    const bbox = { x: 60, y: 10, width: 80, height: 80 };
    const fat = toLogoMeasures({ ...shape.value, stroke: 0.9 }, bbox, undefined);
    if (!fat.ok) throw new Error(fat.error);
    expect(fat.value.strokeWeight).toBeUndefined();
    expect(fat.value.landmark?.box).toEqual({ x: 0, y: 0, width: 1, height: 1 });
  });

  it('carries the SVG path of the key shape into landmark.path (spec §3.3)', async () => {
    const shape = await measureLogoShape(lockup, rasterizer);
    if (!shape.ok) throw new Error(shape.error);
    const measured = await logoMeasures(lockup, rasterizer);
    if (!measured.ok) throw new Error(measured.error);
    expect(measured.value.landmark?.path).toBe(shape.value.keyShape.path);
    expect(LandmarkPathSchema.safeParse(measured.value.landmark?.path).success).toBe(true);
  });

  it('omits a key shape path the contract cannot hold, keeping every other measure', async () => {
    const shape = await measureLogoShape(svgOf('<circle cx="100" cy="50" r="40"/>'), rasterizer);
    if (!shape.ok) throw new Error(shape.error);
    const bbox = { x: 60, y: 10, width: 80, height: 80 };
    const long = 'M0 0'.padEnd(LANDMARK_PATH_MAX + 1, ' ');
    for (const path of [long, 'M0 0 url(#a)']) {
      const result = toLogoMeasures(
        { ...shape.value, keyShape: { ...shape.value.keyShape, path } },
        bbox,
        undefined,
      );
      if (!result.ok) throw new Error(result.error);
      expect(result.value.landmark?.path).toBeUndefined();
      expect(result.value.landmark?.kind).toBe(shape.value.keyShape.kind);
    }
  });

  it('passes the measure errors through', async () => {
    expect(await logoMeasures('<svg/>', rasterizer)).toEqual({ ok: false, error: 'INVALID_SVG' });
  });
});
