import { universeOf } from '@app/mockup-engine';
import type { PageKind, SceneCategory, SceneUniverse } from '@app/contracts';
import { finishChoices, isSceneId } from '../../mockups/scene-catalogue';
import type { SceneId } from '../../mockups/mockup-stage';
import type { BrandView } from '../../workspace/brand-view';
import { SUBJECT, brandMockups, type PageScene } from '../mockup-plan';
import type { OutlineEntry } from '../section';
import { objectFacts } from './object-facts';

// The scenes of the signature charter (spec §5.1): one object a page, never two of the same family in a
// row, never one twice; "brand in action" gathers the next ones. Chosen from the brand's universe, the
// subject of the page first (its section: the identity object, then what the references of the sector
// show, ADR-051); a scene the document names (`sceneId`) wins.

const NEEDS: Partial<Record<PageKind, number>> = { object: 1, 'brand-in-action': 2 };

export const brandUniverse = (view: BrandView): SceneUniverse | null =>
  universeOf({ texts: [view.sector, view.brief] });

interface Candidate {
  readonly id: SceneId;
  readonly category: SceneCategory;
}

/** Scenes of each page of the outline, in reading order; empty for a page that shows none. */
export function allocateKinds(
  entries: readonly Pick<OutlineEntry, 'layout' | 'section'>[],
  candidates: readonly Candidate[],
): readonly (readonly SceneId[])[] {
  const reserved = entries.flatMap(({ layout }) =>
    layout?.sceneId !== undefined && isSceneId(layout.sceneId) ? [layout.sceneId] : [],
  );
  const free = candidates.filter((scene) => !reserved.includes(scene.id));
  let family: SceneCategory | null = null;
  const take = (subject: readonly SceneCategory[]): SceneId | undefined => {
    const other = (scene: Candidate): boolean => scene.category !== family;
    const wanted = free.findIndex((scene) => other(scene) && subject.includes(scene.category));
    const [scene] = free.splice(wanted < 0 ? Math.max(0, free.findIndex(other)) : wanted, 1);
    family = scene?.category ?? null;
    return scene?.id;
  };
  return entries.map(({ layout, section }) => {
    const count = layout?.kind === undefined ? 0 : (NEEDS[layout.kind] ?? 0);
    const own = layout?.sceneId;
    if (count > 0 && own !== undefined && isSceneId(own)) return [own];
    const subject = section === null ? [] : (SUBJECT[section] ?? []);
    return Array.from({ length: count }, () => take(subject)).filter((id) => id !== undefined);
  });
}

/** The scenes of the page drawn at `number` (from 1), with the finish the brand's mood imposes. */
export function kindScenes(view: BrandView, number: number): readonly PageScene[] {
  const chosen = brandMockups(view).scenes;
  const candidates = chosen.flatMap(({ sceneId, category }) =>
    isSceneId(sceneId) ? [{ id: sceneId, category }] : [],
  );
  const pages = allocateKinds(view.outline ?? [], candidates);
  return (pages[number - 1] ?? []).map((id) => ({
    id,
    choices: finishChoices(id, chosen.find((scene) => scene.sceneId === id)?.finish ?? null),
  }));
}

// The title the standard plan gives an object page until its object is known (document/plans.ts).
const UNNAMED = /^Application \d+$/u;

/** Title of a page as it is read: an object page nobody renamed is named by its object, not by its rank. */
export function pageTitle(view: BrandView, number: number, title: string): string {
  if (view.outline?.[number - 1]?.layout?.kind !== 'object' || !UNNAMED.test(title)) return title;
  const [scene] = kindScenes(view, number);
  return scene === undefined ? title : objectFacts(scene.id, view.language).name;
}
