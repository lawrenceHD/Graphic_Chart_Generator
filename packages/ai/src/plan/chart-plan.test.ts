import { ChartPlanSchema, GUIDELINE_SECTIONS, PAGE_KINDS, SECTOR_SECTIONS } from '@app/contracts';
import { STANDARD_PAGE_COUNT, standardChartPlan } from '@app/document';
import { describe, expect, it } from 'vitest';
import { buildArtDirection, type ArtDirection } from '../references/direction.js';
import { direction as axis, reference } from '../references/fixtures.js';
import { rankReferences } from '../references/rank.js';
import { planFromDirection } from './chart-plan.js';

const library = [
  reference('menu-1', 'restaurant', axis(0), { sections: ['menu', 'signage'] }),
  reference('menu-2', 'restaurant', axis(1), { sections: ['menu'] }),
];
const art = buildArtDirection(
  rankReferences({ sector: 'restaurant', styles: ['minimal'], palette: [] }, library, {
    limit: 12,
  }),
);

type Planned = ArtDirection['sections'][number];
const planned = (section: Planned['section'], evidence: string[] = [], support = 1): Planned => ({
  section,
  core: false,
  support,
  evidence,
});
const sectionsOf = (sections: readonly Planned[], language: 'fr' | 'en' = 'en') =>
  planFromDirection({ sections: [...sections] }, language).plan.sections;
const objects = (sections: ReturnType<typeof sectionsOf>) =>
  sections.filter((entry) => entry.kind === 'object');

describe('researched plan on the signature base (ADR-049, ADR-051)', () => {
  it('holds the 32 pages of the standard charter, all twelve kinds included', () => {
    const { plan, degraded } = planFromDirection(art);
    expect(degraded).toBe(false);
    expect(ChartPlanSchema.safeParse(plan).success).toBe(true);
    expect(plan.sections).toHaveLength(STANDARD_PAGE_COUNT);
    expect(new Set(plan.sections.flatMap((entry) => entry.kind ?? []))).toEqual(
      new Set(PAGE_KINDS),
    );
    const shape = (sections: typeof plan.sections) =>
      sections.map(({ type, kind, chapter, title }) => ({ type, kind, chapter, title }));
    expect(shape(plan.sections)).toEqual(shape(standardChartPlan('en').sections));
  });

  it('keeps the evidence of a section on the page that shows it', () => {
    const sections = sectionsOf([
      planned('palette', ['p']),
      planned('minimum-size', ['m']),
      planned('clear-space', ['c', 'm']),
      planned('photography', ['f']),
      planned('grid-layout', ['g']),
      planned('illustration', ['i']),
      planned('values', ['v']),
    ]);
    const evidence = (section: string) =>
      sections.find((entry) => entry.section === section)?.evidence;
    expect(evidence('palette')).toEqual(['p']);
    expect(evidence('clear-space')).toEqual(['m', 'c']);
    expect(evidence('photography')).toEqual(['f']);
    expect(evidence('type-hierarchy')).toEqual(['g']);
    expect(evidence('pattern')).toEqual(['i']);
    expect(evidence('brand-story')).toEqual(['v']);
    expect(evidence('cover')).toEqual([]);
  });

  it('loses the evidence of no guideline section', () => {
    for (const section of GUIDELINE_SECTIONS)
      expect(
        sectionsOf([planned(section, ['ref'])]).filter((entry) => entry.evidence.includes('ref')),
        section,
      ).toHaveLength(1);
  });
});

describe('objects chosen by the references of the sector', () => {
  it('opens with the identity object, then gives an object page to each sector section', () => {
    const pages = objects(planFromDirection(art).plan.sections);
    expect(pages.map((entry) => entry.section)).toEqual([
      'stationery',
      'menu',
      'signage',
      undefined,
    ]);
    expect(pages[1]?.evidence).toEqual(['menu-1', 'menu-2']);
  });

  it('keeps the best supported sections when there are more than pages, and counts the others', () => {
    const { plan, capped } = planFromDirection({
      sections: [
        planned('packaging', ['a'], 0.3),
        planned('signage', ['b'], 0.9),
        planned('website', ['c'], 0.5),
        planned('uniform', ['d'], 0.7),
        planned('menu', ['e'], 0.4),
      ],
    });
    expect(objects(plan.sections).map((entry) => entry.section)).toEqual([
      'stationery',
      'signage',
      'uniform',
      'website',
    ]);
    expect(capped).toBe(2);
    expect(plan.sections).toHaveLength(STANDARD_PAGE_COUNT);
  });

  it('accepts every sector section, alone or all together', () => {
    for (const section of SECTOR_SECTIONS)
      expect(objects(sectionsOf([planned(section)]))[1]?.section).toBe(section);
    const { plan } = planFromDirection({ sections: SECTOR_SECTIONS.map((one) => planned(one)) });
    expect(ChartPlanSchema.safeParse(plan).success).toBe(true);
  });
});

describe('never throws', () => {
  it('truncates and filters evidence so the plan always passes the contract', () => {
    const menu = objects(
      sectionsOf([
        planned('menu', [
          'x'.repeat(100),
          '',
          '<b>tag',
          ...Array.from({ length: 30 }, (_, index) => `ref-${String(index)}`),
        ]),
      ]),
    )[1];
    expect(menu?.evidence).toHaveLength(20);
    expect(menu?.evidence[0]).toBe('x'.repeat(64));
  });

  it('keeps a section given twice once, with the evidence of both', () => {
    const pages = objects(sectionsOf([planned('menu', ['a']), planned('menu', ['b', 'a'])]));
    expect(pages.filter((entry) => entry.section === 'menu')).toHaveLength(1);
    expect(pages[1]?.evidence).toEqual(['a', 'b']);
  });

  it('survives evidence that is entirely invalid', () => {
    const { plan, degraded } = planFromDirection({
      sections: [planned('menu', ['', '<b>x', '<script'])],
    });
    expect(degraded).toBe(false);
    expect(plan.sections.every((entry) => entry.evidence.length === 0)).toBe(true);
  });

  it('gives the standard plan for an empty direction, and says so', () => {
    for (const language of ['fr', 'en'] as const)
      expect(planFromDirection({ sections: [] }, language)).toEqual({
        plan: standardChartPlan(language),
        degraded: true,
        capped: 0,
      });
  });
});

describe('titles in the language of the project', () => {
  it('writes them in French for a French project, in English by default', () => {
    const titles = (language?: 'fr' | 'en') =>
      planFromDirection(art, language).plan.sections.map((entry) => entry.title);
    expect(titles('fr')).toContain('Palette et rôles');
    expect(titles()).toContain('Palette and roles');
    expect(titles('en')).toEqual(titles());
  });
});
