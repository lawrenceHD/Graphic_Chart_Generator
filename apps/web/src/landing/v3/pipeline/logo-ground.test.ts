import { contrastRatio } from '@app/color-engine';
import { describe, expect, it } from 'vitest';
import { logoGround, svgInks } from './logo-ground';

const GROUNDS = { paper: '#FFF5F7', field: '#E3405F', ink: '#1C1518' } as const;

describe('svgInks', () => {
  it('reads the fill and stroke colours of a drawing, once each, upper case', () => {
    const svg =
      '<svg><path fill="#ffffff"/><path fill="#FFFFFF"/><g style="fill:#1f3244;stroke:#3E95BE"/><path fill="none"/></svg>';
    expect(svgInks(svg)).toEqual(['#FFFFFF', '#1F3244', '#3E95BE']);
  });

  it('expands short hex and named white or black', () => {
    expect(
      svgInks('<svg><path fill="#fff"/><path fill="black"/><path fill="white"/></svg>'),
    ).toEqual(['#FFFFFF', '#000000']);
  });

  it('finds nothing in a drawing without colour', () => {
    expect(svgInks('<svg><path d="M0 0"/></svg>')).toEqual([]);
  });
});

describe('logoGround', () => {
  it('keeps the paper when the logo reads on it at 3:1', () => {
    expect(logoGround(['#1F3244'], GROUNDS)).toBe(GROUNDS.paper);
  });

  it('puts a white logo on the brand field when white holds 3:1 there', () => {
    const ground = logoGround(['#FFFFFF'], GROUNDS);
    expect(ground).toBe(GROUNDS.field);
    expect(contrastRatio('#FFFFFF', ground)).toBeGreaterThanOrEqual(3);
  });

  it('falls back to the dark neutral when neither paper nor field reads', () => {
    expect(logoGround(['#FFFFFF'], { ...GROUNDS, field: '#F5D04C' })).toBe(GROUNDS.ink);
  });

  it('ignores white counters inside a coloured mark', () => {
    expect(logoGround(['#FFFFFF', '#5D50C6'], GROUNDS)).toBe(GROUNDS.paper);
  });

  it('keeps the paper when the inks are unknown (raster logo)', () => {
    expect(logoGround([], GROUNDS)).toBe(GROUNDS.paper);
  });

  it('takes the ground with the best contrast when none reaches 3:1', () => {
    const grounds = { paper: '#DDDDDD', field: '#EEEEEE', ink: '#FFFFFF' };
    expect(logoGround(['#CCCCCC'], grounds)).toBe('#FFFFFF');
  });
});
