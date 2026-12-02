import type { GuidelineSection } from '@app/contracts';
import type { ChosenScene } from '@app/mockup-engine';
import { describe, expect, it } from 'vitest';
import { builtExample } from '../../landing/examples/build';
import { SCENE_CATALOGUE } from '../mockups/scene-catalogue';
import type { BrandView } from '../workspace/brand-view';
import {
  MAX_SECTION_SCENES,
  allocatePages,
  brandMockups,
  mockupPageScenes,
  sectionScenes,
} from './mockup-plan';
import type { OutlineEntry } from './section';

const TABLE = new Set(
  SCENE_CATALOGUE.filter((scene) => scene.category === 'hospitality').map((scene) => scene.id),
);
const SECTOR_PAGES: readonly GuidelineSection[] = [
  'stationery',
  'pattern',
  'menu',
  'packaging',
  'signage',
  'merchandise',
];
const outlineOf = (sections: readonly GuidelineSection[]): readonly OutlineEntry[] =>
  sections.map((section) => ({ type: 'mockup', title: section, section }));

const pagesOf = (view: BrandView, sections: readonly GuidelineSection[]) => {
  const outlined: BrandView = { ...view, outline: outlineOf(sections) };
  return sections.map((section, at) =>
    mockupPageScenes(outlined, { number: at + 1, title: section, section }),
  );
};

describe('mockups chosen by brand universe', () => {
  const travel = builtExample('getyourguide').view;
  const restaurant = builtExample('la-meza').view;

  it('never shows a travel brand a menu, a napkin or a place card', () => {
    const shown = pagesOf(travel, SECTOR_PAGES).flatMap((page) => page ?? []);
    expect(shown.length).toBeGreaterThan(0);
    for (const scene of shown) expect(TABLE.has(scene.id)).toBe(false);
  });

  it('gives a restaurant its menu on the menu page', () => {
    const [, , menu] = pagesOf(restaurant, SECTOR_PAGES);
    expect(menu?.map((scene) => scene.id)).toContain('menu-table');
  });

  it('never repeats a scene from one mockup page to the next', () => {
    for (const view of [travel, restaurant]) {
      const ids = pagesOf(view, SECTOR_PAGES).flatMap((page) => page?.map((s) => s.id) ?? []);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('leads each page with the scenes of its subject when the brand has them', () => {
    const [stationery, , , packaging] = pagesOf(restaurant, SECTOR_PAGES);
    expect(stationery?.[0]?.id).toMatch(/cards|stationery|a4|brochure|notebook|invitation/u);
    expect(['paper-bag', 'gift-box', 'mailer-box-blue']).toContain(packaging?.[0]?.id);
  });

  it('leaves the pattern page to the visual language', () => {
    expect(pagesOf(travel, SECTOR_PAGES)[1]).toBeNull();
  });

  it('falls back to the neutral scenes when no universe is found, and says so', () => {
    const unknown: BrandView = { ...travel, sector: null, brief: null };
    const chosen = brandMockups(unknown);
    expect(chosen.fallback).toBe(true);
    const neutral = new Set(
      SCENE_CATALOGUE.filter((scene) => scene.universes.includes('any')).map((scene) => scene.id),
    );
    for (const scene of chosen.scenes) expect(neutral.has(scene.sceneId)).toBe(true);
  });

  it('works by rank when the view has no outline', () => {
    const page = mockupPageScenes(travel, {
      number: 9,
      title: 'Applications',
      section: null,
      occurrence: { index: 0, count: 1 },
    });
    expect(page).toHaveLength(3);
  });
});

describe('allocatePages', () => {
  const chosen: readonly ChosenScene[] = [
    { sceneId: 'a', category: 'stationery', finish: null },
    { sceneId: 'b', category: 'packaging', finish: null },
    { sceneId: 'c', category: 'stationery', finish: null },
    { sceneId: 'd', category: 'digital', finish: null },
  ];

  it('takes the subject first, then the best of the rest, and says when supply runs out', () => {
    const pages = allocatePages(['packaging', 'stationery'], chosen, 3);
    expect(pages[0]?.map((scene) => scene.sceneId)).toEqual(['b', 'a', 'c']);
    expect(pages[1]).toBeNull();
  });
});

describe('mockups of the studio section (a ceiling and the brand universe)', () => {
  const travel = builtExample('getyourguide').view;
  const restaurant = builtExample('la-meza').view;

  it('shows at most eight scenes, never the whole library', () => {
    expect(sectionScenes(restaurant).length).toBeLessThanOrEqual(MAX_SECTION_SCENES);
    expect(MAX_SECTION_SCENES).toBe(8);
    expect(sectionScenes(restaurant).length).toBeGreaterThan(0);
  });

  it('keeps a travel brand away from the table scenes', () => {
    for (const id of sectionScenes(travel)) expect(TABLE.has(id)).toBe(false);
  });

  it('leads a restaurant with the scenes of its own universe', () => {
    const chosen = brandMockups(restaurant).scenes.map((scene) => scene.sceneId);
    expect(sectionScenes(restaurant)).toEqual(chosen.slice(0, MAX_SECTION_SCENES));
  });
});
