import { resolveLogoMeasures } from '@app/contracts';
import { describe, expect, it } from 'vitest';
import { contrast } from './collateral/ink.js';
import { SignatureSchema } from './signature-schema.js';
import { deriveSignature, oklabLightness, type SignatureColors } from './signature.js';

// ADR-049, spec 2026-11-22-charte-signature §3: one signature per brand, derived from the logo measures and
// the palette, seeded by the brand name (no Math.random): the same brand always gets the same signature.

const colors: SignatureColors = {
  primary: '#1F4BFF',
  accent: '#FF7A00',
  neutralLight: '#F4F4FC',
  neutralDark: '#15151F',
};

const sign = (measures: unknown, name = 'Ombre & Grain', palette = colors) =>
  deriveSignature(resolveLogoMeasures(measures), palette, name);

describe('deriveSignature', () => {
  it('is valid, deterministic for a name and changes with it', () => {
    const first = sign({ ratio: 1, nature: 'emblem', legibleLetters: false });
    expect(SignatureSchema.safeParse(first).success).toBe(true);
    expect(sign({ ratio: 1, nature: 'emblem', legibleLetters: false })).toEqual(first);
    const names = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo'];
    const cuts = new Set(names.map((name) => sign({}, name).watermark.cut));
    expect(cuts.size).toBeGreaterThan(1);
  });

  it('takes the watermark from the symbol, the full logo or its first line (§3.1)', () => {
    expect(sign({ nature: 'lockup' }).watermark.source).toBe('symbol');
    expect(sign({ nature: 'emblem' }).watermark.source).toBe('symbol');
    expect(sign({ nature: 'wordmark', wordmarkLines: 2 }).watermark.source).toBe('full-logo');
    expect(sign({ nature: 'wordmark', wordmarkLines: 3 }).watermark.source).toBe('first-line');
  });

  it('tiles the pattern by the ratio and scales it by the density (§3.2)', () => {
    expect(sign({ ratio: 1 }).pattern.tiling).toBe('checker');
    expect(sign({ ratio: 2 }).pattern.tiling).toBe('brick');
    expect(sign({ ratio: 0.5 }).pattern.tiling).toBe('column');
    expect(sign({ ratio: 5 }).pattern.tiling).toBe('ribbon');
    expect(sign({ inkDensity: 0.6 }).pattern.scale).toBe(0.45);
    expect(sign({ inkDensity: 0.3 }).pattern.scale).toBe(0.6);
    expect(sign({ inkDensity: 0.1 }).pattern.scale).toBe(0.8);
    expect(sign({ clearSpace: 0.3 }).pattern.gap).toBeCloseTo(0.15);
  });

  it('rotates a checker only when the symbol holds no legible letter', () => {
    const free = sign({ ratio: 1, nature: 'emblem', legibleLetters: false }).pattern.rotations;
    expect(free).toHaveLength(16);
    expect(free.every((angle) => [0, 90, 180, 270].includes(angle))).toBe(true);
    expect(sign({ ratio: 1, nature: 'emblem', legibleLetters: true }).pattern.rotations).toEqual(
      [],
    );
    expect(sign({ ratio: 1, nature: 'wordmark', legibleLetters: false }).pattern.rotations).toEqual(
      [],
    );
    expect(sign({ ratio: 2, nature: 'emblem', legibleLetters: false }).pattern.rotations).toEqual(
      [],
    );
  });

  it('keeps only pattern variants of two colours that pass 3:1 (WCAG 1.4.11)', () => {
    const palette = { ...colors, primary: '#E9E9F0' };
    const { variants } = sign({}, 'x', palette).pattern;
    for (const { ink, ground } of variants) {
      expect(contrast(palette[ink], palette[ground])).toBeGreaterThanOrEqual(3);
    }
    expect(variants.some((variant) => variant.ink === 'primary')).toBe(false);
  });

  it('picks the tab colour of each frame and moves flats to dark for a very light primary (§3.4, §4.1)', () => {
    const navy = { ...colors, primary: '#2A2A6E' };
    expect(sign({}, 'x', navy).tab).toEqual({
      onWhite: 'primary',
      onFlat: 'neutralLight',
      onDark: 'accent',
    });
    expect(sign({}, 'x', { ...colors, primary: '#FF5A5F' }).tab.onDark).toBe('primary');
    expect(sign({}).flatFrame).toBe('flat');
    expect(sign({}, 'x', { ...colors, primary: '#F2F0E6' }).flatFrame).toBe('dark');
  });

  it('puts the folio in the landmark only when it is a closed primitive and lists the defaults', () => {
    expect(sign({ landmark: { kind: 'circle', closed: true } }).numbering.inLandmark).toBe(true);
    expect(sign({ landmark: { kind: 'silhouette', closed: true } }).numbering.inLandmark).toBe(
      false,
    );
    expect(sign({}).numbering.inLandmark).toBe(false);
    expect(sign({ ratio: 2 }).defaulted).not.toContain('ratio');
    expect(sign({}).defaulted).toHaveLength(8);
  });
});

describe('oklabLightness', () => {
  it('is 0 for black, 1 for white and about 0.45 for a saturated blue', () => {
    expect(oklabLightness('#000000')).toBeCloseTo(0, 5);
    expect(oklabLightness('#FFFFFF')).toBeCloseTo(1, 3);
    expect(oklabLightness('#0000FF')).toBeCloseTo(0.452, 2);
  });
});
