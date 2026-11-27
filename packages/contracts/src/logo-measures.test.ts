import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LOGO_MEASURES,
  densityClass,
  LANDMARK_PATH_MAX,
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

describe('landmark.path (spec §3.3)', () => {
  const landmark = (path: string) =>
    LogoMeasuresSchema.safeParse({ landmark: { kind: 'silhouette', closed: true, path } }).success;

  it('accepts an SVG path of commands and numbers, in a box of 100', () => {
    expect(landmark('M10 10L90 10L50 90Z')).toBe(true);
    expect(landmark('m0,0 c1.5-2e-1 3,4 5,6 a10 10 0 1 1 20 0z')).toBe(true);
    expect(landmark('M0 0'.padEnd(LANDMARK_PATH_MAX, ' '))).toBe(true);
  });

  it('refuses an empty path, quotes, url(), markup, letters outside the commands and an overlong path', () => {
    for (const path of [
      '',
      '10 10 L 20 20',
      'M0 0"/><script>',
      "M0 0'",
      'url(#a)',
      'M0 0 <g>',
      'M0 0 X5',
      'M0 0'.padEnd(LANDMARK_PATH_MAX + 1, ' '),
    ]) {
      expect(landmark(path), path).toBe(false);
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

  // Calibrated on 79 real logos (median 0.427, terciles 0.35 / 0.52): the spec's 0.22 / 0.45 put 4 in light.
  it('splits the ink density at 0.30 and 0.55', () => {
    expect(densityClass(0.29)).toBe('light');
    expect(densityClass(0.3)).toBe('medium');
    expect(densityClass(0.55)).toBe('medium');
    expect(densityClass(0.56)).toBe('dense');
  });
});
