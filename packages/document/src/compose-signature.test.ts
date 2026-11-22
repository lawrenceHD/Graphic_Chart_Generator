import { CHAPTER_IDS, ChartPlanSchema, type PageFrame } from '@app/contracts';
import { describe, expect, it } from 'vitest';
import { rhythmIssues } from './charter-rules.js';
import { composeInitialDocument, type ComposeInput } from './compose.js';
import { COMPACT_PAGE_COUNT, STANDARD_PAGE_COUNT, standardChartPlan } from './plans.js';
import { BrandDocumentSchema, type BrandDocument } from './schema.js';

// ADR-049: the standard charter is the signature charter of 32 pages (24 in compact), its frames keep the
// rhythm of spec §4.1 and its compositions follow the logo measures.

const input: ComposeInput = {
  brandName: 'Ombre & Grain',
  language: 'fr',
  logoSanitizedId: 'logo-1',
  colors: {
    primary: { hex: '#1F4BFF', source: 'extracted' },
    accent: { hex: '#FF7A00', source: 'extracted' },
    neutralLight: { hex: '#F4F4FC', source: 'derived' },
    neutralDark: { hex: '#15151F', source: 'derived' },
    extra: [],
  },
  variants: [{ assetId: 'logo-1', kind: 'color', needsReview: false }],
};

function compose(more: Partial<ComposeInput> = {}, compact = false): BrandDocument {
  const result = composeInitialDocument(
    { ...input, ...more },
    standardChartPlan('fr', { compact }),
  );
  if (!result.ok) throw new Error(result.error.code);
  return result.value;
}

const framesOf = (document: BrandDocument): PageFrame[] =>
  document.pages.map((page) => page.frame ?? 'white');

describe('standard plan (ADR-049, ends the gap of ADR-038)', () => {
  it('has 32 sections in six chapters, 24 in compact, and both pass the plan schema', () => {
    expect(STANDARD_PAGE_COUNT).toBe(32);
    expect(COMPACT_PAGE_COUNT).toBe(24);
    const standard = standardChartPlan('en');
    const compact = standardChartPlan('en', { compact: true });
    expect(standard.sections).toHaveLength(STANDARD_PAGE_COUNT);
    expect(compact.sections).toHaveLength(COMPACT_PAGE_COUNT);
    expect(ChartPlanSchema.safeParse(standard).success).toBe(true);
    expect(ChartPlanSchema.safeParse(compact).success).toBe(true);
    const chapters = standard.sections.flatMap((section) =>
      section.kind === 'divider' && section.chapter !== undefined ? [section.chapter] : [],
    );
    expect(chapters).toEqual([...CHAPTER_IDS]);
  });

  it('bounds the object pages between 3 and 6', () => {
    const objects = (count: number) =>
      standardChartPlan('fr', { objects: count }).sections.filter(
        (section) => section.kind === 'object',
      ).length;
    expect(objects(1)).toBe(3);
    expect(objects(5)).toBe(5);
    expect(objects(9)).toBe(6);
  });
});

describe('composeInitialDocument with the standard plan', () => {
  it('composes a valid charter of 32 pages with unique ids, sorted positions and the signature', () => {
    const document = compose();
    expect(BrandDocumentSchema.safeParse(document).success).toBe(true);
    expect(document.pages).toHaveLength(STANDARD_PAGE_COUNT);
    expect(new Set(document.pages.map((page) => page.id)).size).toBe(STANDARD_PAGE_COUNT);
    const positions = document.pages.map((page) => page.position);
    expect([...positions].sort()).toEqual(positions);
    expect(document.tokens.signature?.defaulted).toHaveLength(8);
    expect(document.pages.every((page) => page.frame !== undefined)).toBe(true);
    expect(document.pages.every((page) => page.composition !== undefined)).toBe(true);
    expect(document.pages.some((page) => page.sceneId !== undefined)).toBe(false);
  });

  it('keeps the rhythm of frames for every kind of logo and palette, in both editions', () => {
    const logos = [
      {},
      { ratio: 5, inkDensity: 0.6 },
      { ratio: 0.5, inkDensity: 0.1, nature: 'emblem' },
    ];
    const primaries = ['#1F4BFF', '#F2F0E6', '#111111'];
    for (const logoMeasures of logos) {
      for (const hex of primaries) {
        for (const compact of [false, true]) {
          const document = compose(
            { logoMeasures, colors: { ...input.colors, primary: { hex, source: 'extracted' } } },
            compact,
          );
          expect(rhythmIssues(framesOf(document))).toEqual([]);
        }
      }
    }
  });

  it('opens each chapter with a divider, or with its first page in compact', () => {
    const standard = compose();
    expect(
      standard.pages.filter((page) => page.kind === 'divider').map((page) => page.frame),
    ).toEqual(Array.from({ length: 6 }, () => 'flat'));
    const compact = compose({}, true);
    expect(compact.pages).toHaveLength(COMPACT_PAGE_COUNT);
    expect(compact.pages.some((page) => page.kind === 'divider')).toBe(false);
    const openers = compact.pages.filter((page) => page.opener === true);
    expect(openers.map((page) => page.chapter)).toEqual([...CHAPTER_IDS]);
    for (const opener of openers) {
      const first = compact.pages.find((page) => page.chapter === opener.chapter);
      expect(first?.id).toBe(opener.id);
    }
  });

  it('chooses compositions from the logo measures', () => {
    const construction = (logoMeasures: unknown) =>
      compose({ logoMeasures }).pages.find((page) => page.data.section === 'logo-construction')
        ?.composition;
    expect(construction({ nature: 'lockup' })).toBe('a');
    expect(construction({ nature: 'wordmark' })).toBe('b');
    expect(construction({ nature: 'emblem' })).toBe('c');
    const logo = compose({ logoMeasures: { ratio: 5 } }).pages.find(
      (page) => page.data.section === 'logo',
    );
    expect(logo?.composition).toBe('c');
  });

  it('takes the defaults for invalid measures and never draws a flat page on a very light primary', () => {
    const document = compose({
      logoMeasures: { ratio: -1 },
      colors: { ...input.colors, primary: { hex: '#F2F0E6', source: 'extracted' } },
    });
    expect(document.tokens.signature?.defaulted).toHaveLength(8);
    expect(document.tokens.signature?.flatFrame).toBe('dark');
    expect(framesOf(document)).not.toContain('flat');
  });

  it('lets the plan set a composition and a frame, the rhythm still applying', () => {
    const result = composeInitialDocument(input, {
      sections: [
        { type: 'cover', title: 'C', evidence: [], frame: 'flat', composition: 'c' },
        { type: 'palette', title: 'P', evidence: [], frame: 'flat' },
      ],
    });
    if (!result.ok) throw new Error(result.error.code);
    expect(result.value.pages.map((page) => page.composition)[0]).toBe('c');
    expect(result.value.pages.map((page) => page.frame)).toEqual(['flat', 'dark']);
  });

  it('leaves the pages of a document composed without plan as they were', () => {
    const result = composeInitialDocument(input);
    if (!result.ok) throw new Error(result.error.code);
    expect(result.value.pages).toHaveLength(11);
    expect(result.value.pages.every((page) => page.frame === undefined)).toBe(true);
    expect(result.value.tokens.signature).toBeDefined();
  });
});
