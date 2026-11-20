import { PAGE_FORMATS } from '@app/document';
import { describe, expect, it } from 'vitest';
import { formatAspect, formatUnit, isPortraitFormat } from './page-format';

describe('page format', () => {
  it('keeps the A4 landscape sheet unit and ratio of the existing pages', () => {
    expect(formatUnit('landscape')).toBe('1cqw');
    expect(formatAspect('landscape')).toBe('297 / 210');
    expect(formatAspect('portrait')).toBe('210 / 297');
    // Portrait: the same physical unit (long side / 100), not the width's.
    expect(formatUnit('portrait')).toBe('1.4143cqw');
    expect(formatUnit('letter-portrait')).toBe('1.2941cqw');
  });

  it('is portrait exactly when the page is taller than wide', () => {
    expect(PAGE_FORMATS.filter(isPortraitFormat)).toEqual([
      'portrait',
      'a3-portrait',
      'letter-portrait',
    ]);
  });

  it('draws A3 like A4 (same ratio, same unit) and shrinks the unit on the shorter 16:9', () => {
    expect(formatUnit('a3-landscape')).toBe('1cqw');
    expect(Number.parseFloat(formatUnit('screen-16-9'))).toBeLessThan(0.85);
  });

  it('keeps a page unit that fits the content area (100 x 70.7 units) in every format', () => {
    for (const format of PAGE_FORMATS) {
      const [w, h] = formatAspect(format).split(' / ').map(Number);
      if (w === undefined || h === undefined) throw new Error('aspect');
      const unit = Number.parseFloat(formatUnit(format)); // cqw
      const widthUnits = 100 / unit;
      const heightUnits = (100 * h) / w / unit;
      const long = Math.max(widthUnits, heightUnits);
      const short = Math.min(widthUnits, heightUnits);
      expect(long).toBeGreaterThanOrEqual(99.9);
      expect(short).toBeGreaterThanOrEqual(70.6);
    }
  });
});
