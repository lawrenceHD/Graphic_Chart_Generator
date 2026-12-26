import type { GuidelineSection, SceneCategory } from '@app/contracts';
import {
  chooseMockups,
  finishMoodOf,
  logoShapeOf,
  universeOf,
  type ChosenScene,
  type MockupChoice,
  type SurfaceChoices,
} from '@app/mockup-engine';
import type { SceneId } from '../mockups/mockup-stage';
import { SCENE_CATALOGUE, finishChoices, isSceneId } from '../mockups/scene-catalogue';
import type { BrandView } from '../workspace/brand-view';
import type { Occurrence } from './variant';

// The scenes of each mockup page (docs/research/2026-11-22-scene-universes.md §3): chosen by what the brand
// is, then shared out over the pages so that no scene shows twice, each page leading with its own subject.

const PER_PAGE = 3;

/** The pages drawn without scenes: the visual language, and the vehicle the library has no photograph of. */
const NO_SCENES: ReadonlySet<GuidelineSection> = new Set(['pattern', 'vehicle']);

/** Families of scenes that show the subject of a section. */
export const SUBJECT: Partial<Record<GuidelineSection, readonly SceneCategory[]>> = {
  stationery: ['stationery'],
  menu: ['hospitality', 'stationery'],
  packaging: ['packaging'],
  signage: ['signage', 'generic'],
  'social-media': ['digital'],
  website: ['digital'],
  merchandise: ['apparel', 'generic', 'packaging'],
  uniform: ['apparel'],
};

export function brandMockups(view: BrandView): MockupChoice {
  const universe = universeOf({ texts: [view.sector, view.brief] });
  const full = view.rules.versions?.full;
  return chooseMockups(
    {
      universe,
      mood: finishMoodOf(view.tone.axes, universe),
      logo: logoShapeOf(full === undefined ? null : { width: full.widthPx, height: full.heightPx }),
    },
    SCENE_CATALOGUE,
  );
}

/**
 * The scenes of each page, in reading order: the scenes of the page's subject first, then the best of the
 * rest, never one an earlier page showed. null: a page without scenes, or one the library cannot fill.
 */
export function allocatePages(
  sections: readonly (GuidelineSection | null)[],
  chosen: readonly ChosenScene[],
  perPage: number = PER_PAGE,
): readonly (readonly ChosenScene[] | null)[] {
  const used = new Set<string>();
  return sections.map((section) => {
    if (section !== null && NO_SCENES.has(section)) return null;
    const subject = section === null ? [] : (SUBJECT[section] ?? []);
    const free = chosen.filter((scene) => !used.has(scene.sceneId));
    const fits = (scene: ChosenScene): boolean => subject.includes(scene.category);
    const picked = [...free.filter(fits), ...free.filter((scene) => !fits(scene))].slice(
      0,
      perPage,
    );
    if (picked.length < perPage) return null;
    for (const scene of picked) used.add(scene.sceneId);
    return picked;
  });
}

export interface PageScene {
  readonly id: SceneId;
  /** The finish the brand's mood imposes, per surface (empty: the art direction decides). */
  readonly choices: SurfaceChoices;
}

/** Where this page sits among the mockup pages: from the outline, else from its rank among its type. */
function placeOf(
  view: BrandView,
  page: {
    readonly number: number;
    readonly title: string;
    readonly section: GuidelineSection | null;
    readonly occurrence?: Occurrence;
  },
): { readonly sections: readonly (GuidelineSection | null)[]; readonly index: number } {
  const outline = view.outline;
  const own = outline?.[page.number - 1];
  if (outline !== undefined && own?.type === 'mockup' && own.title === page.title) {
    const before = outline.slice(0, page.number - 1).filter((entry) => entry.type === 'mockup');
    const sections = outline.filter((entry) => entry.type === 'mockup').map((e) => e.section);
    return { sections, index: before.length };
  }
  const { index, count } = page.occurrence ?? { index: 0, count: 1 };
  const sections = Array.from({ length: Math.max(count, index + 1) }, (_, at) =>
    at === index ? page.section : null,
  );
  return { sections, index };
}

export function mockupPageScenes(
  view: BrandView,
  page: Parameters<typeof placeOf>[1],
): readonly PageScene[] | null {
  const { sections, index } = placeOf(view, page);
  const scenes = allocatePages(sections, brandMockups(view).scenes)[index] ?? null;
  if (scenes === null) return null;
  return scenes.flatMap((scene) =>
    isSceneId(scene.sceneId)
      ? [{ id: scene.sceneId, choices: finishChoices(scene.sceneId, scene.finish) }]
      : [],
  );
}

/** What the studio's mockup section shows: a handful of scenes, not the whole library. */
export const MAX_SECTION_SCENES = 8;

/** The scenes of the brand's universe (then the neutral ones), best first, capped. */
export function sectionScenes(view: BrandView): readonly SceneId[] {
  return brandMockups(view)
    .scenes.flatMap((scene) => (isSceneId(scene.sceneId) ? [scene.sceneId] : []))
    .slice(0, MAX_SECTION_SCENES);
}
