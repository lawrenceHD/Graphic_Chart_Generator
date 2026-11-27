import { describe, expect, it } from 'vitest';
import { composeCharter } from './charter.fixture';
import { chapterFolio, chapterRank, layoutAt, watermarkCorner } from './layout';

const charter = (compact = false) => composeCharter({ compact }).outline;

describe('layout of a page, read from the outline (ADR-049)', () => {
  it('carries the kind, chapter, frame and composition of each page of the signature charter', () => {
    const outline = charter();
    expect(outline).toHaveLength(32);
    const divider = outline.findIndex((entry) => entry.layout?.kind === 'divider');
    const layout = layoutAt(outline, divider + 1, outline[divider]?.title ?? '');
    expect(layout.kind).toBe('divider');
    expect(layout.chapter).toBe('brand');
    expect(['flat', 'dark']).toContain(layout.frame);
    expect(['a', 'b', 'c']).toContain(layout.composition);
  });

  it('returns no layout when the title does not agree (a stale outline never mislabels a page)', () => {
    const outline = charter();
    expect(layoutAt(outline, 3, 'Autre titre')).toEqual({});
    expect(layoutAt(undefined, 3, 'Page')).toEqual({});
  });

  it('marks the first page of each chapter as its opener in the compact edition', () => {
    const outline = charter(true);
    expect(outline).toHaveLength(24);
    const openers = outline.filter((entry) => entry.layout?.opener === true);
    expect(openers.map((entry) => entry.layout?.chapter)).toEqual([
      'brand',
      'logo',
      'color',
      'typography',
      'graphic-language',
      'applications',
    ]);
  });
});

describe('numbering (spec §3.5)', () => {
  it('ranks the chapters 1 to 6', () => {
    expect(chapterRank('brand')).toBe(1);
    expect(chapterRank('applications')).toBe(6);
  });

  it('numbers a page chapter.page, the divider being page 0 of its chapter', () => {
    const outline = charter();
    const logoDivider = outline.findIndex(
      (entry) => entry.layout?.kind === 'divider' && entry.layout.chapter === 'logo',
    );
    expect(chapterFolio(outline, logoDivider + 1)).toBe('02.0');
    expect(chapterFolio(outline, logoDivider + 2)).toBe('02.1');
    expect(chapterFolio(outline, logoDivider + 4)).toBe('02.3');
    expect(chapterFolio(outline, 1)).toBeNull();
  });

  it('numbers the compact opener as the first page of its chapter', () => {
    const outline = charter(true);
    const opener = outline.findIndex((entry) => entry.layout?.opener === true);
    expect(chapterFolio(outline, opener + 1)).toBe('01.1');
  });

  it('turns the watermark corner with the chapter (index mod 4)', () => {
    expect(watermarkCorner(1)).toBe('bottom-right');
    expect(watermarkCorner(2)).toBe('top-right');
    expect(watermarkCorner(3)).toBe('bottom-left');
    expect(watermarkCorner(4)).toBe('top-left');
    expect(watermarkCorner(5)).toBe('bottom-right');
  });
});
