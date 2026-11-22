import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LOGO_MEASURES,
  densityClass,
  LogoMeasuresSchema,
  ratioClass,
  resolveLogoMeasures,
} from './index.js';

// Contract of docs/research/2026-11-22-logo-measures-contract.md (ADR-049): logo-kit produces it, the
// document reads it; a field that could not be measured is omitted and replaced by its stated default.

describe('LogoMeasuresSchema', () => {
  it('accepts a full measure and an empty one', () => {
    expect(
      LogoMeasuresSchema.safeParse({
        ratio: 2.4,
        nature: 'lockup',
        wordmarkLines: 1,
        legibleLetters: false,
        inkDensity: 0.3,
        strokeWeight: 0.06,
        clearSpace: 0.2,
        landmark: {
          kind: 'circle',
          closed: true,
          box: { x: 0, y: 0.1, width: 0.2, height: 0.8 },
        },
        calmZone: { x: 0.6, y: 0.6, width: 0.3, height: 0.3 },
      }).success,
    ).toBe(true);
    expect(LogoMeasuresSchema.safeParse({}).success).toBe(true);
  });

  it('refuses out of range values, a box leaving its frame and unknown keys', () => {
    const refused = [
      { ratio: 0 },
      { ratio: 51 },
      { nature: 'monogram' },
      { wordmarkLines: 0 },
      { inkDensity: 1.2 },
      { strokeWeight: 0 },
      { clearSpace: 2 },
      { landmark: { kind: 'star', closed: true } },
      { calmZone: { x: 0.8, y: 0, width: 0.3, height: 0.5 } },
      { calmZone: { x: 0, y: 0, width: 0, height: 0.5 } },
      { extra: 1 },
    ];
    for (const value of refused) {
      expect(LogoMeasuresSchema.safeParse(value).success, JSON.stringify(value)).toBe(false);
    }
  });
});

describe('resolveLogoMeasures', () => {
  it('fills every missing field with its default and lists them', () => {
    const resolved = resolveLogoMeasures({ ratio: 3, inkDensity: 0.5 });
    expect(resolved.ratio).toBe(3);
    expect(resolved.inkDensity).toBe(0.5);
    expect(resolved.nature).toBe(DEFAULT_LOGO_MEASURES.nature);
    expect(resolved.landmark).toEqual({ kind: 'silhouette', closed: false });
    expect(resolved.calmZone).toBeUndefined();
    expect(resolved.defaulted).toEqual([
      'nature',
      'wordmarkLines',
      'legibleLetters',
      'strokeWeight',
      'clearSpace',
      'landmark',
    ]);
  });

  it('gives the full defaults for an absent or invalid input, never throws', () => {
    for (const input of [undefined, null, 'x', { ratio: -1 }]) {
      const resolved = resolveLogoMeasures(input);
      expect(resolved.ratio).toBe(1);
      expect(resolved.nature).toBe('wordmark');
      expect(resolved.legibleLetters).toBe(true);
      expect(resolved.inkDensity).toBe(0.33);
      expect(resolved.defaulted).toHaveLength(8);
    }
  });
});

describe('ratioClass and densityClass (spec §2)', () => {
  it('splits the ratio at 0.8, 1.6 and 3.5', () => {
    expect(ratioClass(0.79)).toBe('tall');
    expect(ratioClass(0.8)).toBe('square');
    expect(ratioClass(1.59)).toBe('square');
    expect(ratioClass(1.6)).toBe('wide');
    expect(ratioClass(3.5)).toBe('wide');
    expect(ratioClass(3.51)).toBe('banner');
  });

  it('splits the ink density at 0.22 and 0.45', () => {
    expect(densityClass(0.21)).toBe('light');
    expect(densityClass(0.22)).toBe('medium');
    expect(densityClass(0.45)).toBe('medium');
    expect(densityClass(0.46)).toBe('dense');
  });
});
