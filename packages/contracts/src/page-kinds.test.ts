import { describe, expect, it } from 'vitest';
import {
  CHAPTER_IDS,
  ChartPlanSchema,
  KIND_BASE_TYPE,
  KIND_CAPACITY,
  PAGE_CAPACITY,
  PAGE_KINDS,
  PAGE_TYPES,
} from './index.js';

// ADR-049: the page kinds of the signature charter, each drawn by an older studio as its base type.

describe('PAGE_KINDS', () => {
  it('maps every kind on an existing page type and gives it a capacity', () => {
    expect(PAGE_KINDS).toHaveLength(12);
    for (const kind of PAGE_KINDS) {
      expect(PAGE_TYPES, kind).toContain(KIND_BASE_TYPE[kind]);
      expect(KIND_CAPACITY[kind], kind).toBeGreaterThan(0);
    }
    expect(Object.keys(KIND_BASE_TYPE).sort()).toEqual([...PAGE_KINDS].sort());
    expect(KIND_CAPACITY.divider).toBe(CHAPTER_IDS.length);
  });
});

const divider = (chapter: string) => ({
  type: 'manifesto',
  kind: 'divider',
  title: 'Intercalaire',
  evidence: [],
  chapter,
});

describe('ChartPlanSchema with kinds and chapters', () => {
  it('counts a kind section against its kind, not its base type', () => {
    const sections = CHAPTER_IDS.map(divider);
    expect(sections.length).toBeGreaterThan(PAGE_CAPACITY.manifesto);
    expect(ChartPlanSchema.safeParse({ sections }).success).toBe(true);
    expect(ChartPlanSchema.safeParse({ sections: [...sections, divider('logo')] }).success).toBe(
      false,
    );
  });

  it('refuses a kind on another type than its base, an unknown chapter, frame or composition', () => {
    const refused = [
      { ...divider('brand'), type: 'cover' },
      { ...divider('brand'), chapter: 'ending' },
      { ...divider('brand'), frame: 'grey' },
      { ...divider('brand'), composition: 'd' },
    ];
    for (const section of refused) {
      expect(
        ChartPlanSchema.safeParse({ sections: [section] }).success,
        JSON.stringify(section),
      ).toBe(false);
    }
  });

  it('accepts a compact opener, a frame and a composition set by the plan', () => {
    const parsed = ChartPlanSchema.safeParse({
      sections: [
        { type: 'palette', title: 'Palette', evidence: [], chapter: 'color', opener: true },
        { ...divider('logo'), frame: 'flat', composition: 'b' },
      ],
    });
    expect(parsed.success).toBe(true);
  });
});
