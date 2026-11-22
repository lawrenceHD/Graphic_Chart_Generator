import type {
  MockupFinish,
  SceneCategory,
  SceneUniverse,
  SceneUniverses,
  SurfaceMaterial,
} from '@app/contracts';
import type { FinishMood, LogoShape } from './universe.js';

// The mockups a brand is shown on (docs/research/2026-11-22-scene-universes.md §3): the scenes of its universe
// first, then the neutral ones; a scene of another universe only (a menu for a travel agency) never. Pure.

export interface CatalogueScene {
  readonly id: string;
  readonly category: SceneCategory;
  readonly universes: SceneUniverses;
  readonly affinity: number;
  /** Every finish any surface of the scene declares (print for a Photoshop scene). */
  readonly finishes: readonly MockupFinish[];
  readonly materials: readonly SurfaceMaterial[];
  /** Aspect of the frame the logo is placed in, or null when the scene has none (Photoshop artwork). */
  readonly logoAspect: number | null;
}

export interface BrandProfile {
  readonly universe: SceneUniverse | null;
  readonly mood: FinishMood;
  readonly logo: LogoShape;
}

export interface ChosenScene {
  readonly sceneId: string;
  readonly category: SceneCategory;
  /** null: no finish is imposed, the art direction picks one by the stock (directScene). */
  readonly finish: MockupFinish | null;
}

export interface MockupChoice {
  readonly scenes: readonly ChosenScene[];
  /** No universe was detected: only the neutral scenes (stationery, screens, posters) are offered. */
  readonly fallback: boolean;
}

const NAMED_BONUS = 0.15;
const SHAPE_BONUS = 0.1;
const WIDE_FRAME = 1.6;
const SQUARE_FRAME = 1.3;

// A sober brand imposes nothing: the art direction keeps the finish that reads on each stock.
const PREFERRED: Readonly<Record<FinishMood, readonly MockupFinish[]>> = {
  luxe: ['foil', 'emboss', 'deboss'],
  ludique: ['print', 'flat'],
  sobre: [],
};

/** A finish the scene declares: textile is embroidered, a screen stays lit, then the mood decides. */
export function finishFor(scene: CatalogueScene, mood: FinishMood): MockupFinish | null {
  const has = (finish: MockupFinish): boolean => scene.finishes.includes(finish);
  if (scene.materials.includes('fabric') && has('embroidery')) return 'embroidery';
  if (has('screen')) return 'screen';
  return PREFERRED[mood].find(has) ?? null;
}

function shapeFits(scene: CatalogueScene, logo: LogoShape): boolean {
  if (scene.logoAspect === null) return false;
  if (logo === 'wide') return scene.logoAspect >= WIDE_FRAME;
  return logo === 'square' && scene.logoAspect <= SQUARE_FRAME;
}

export function chooseMockups(
  brand: BrandProfile,
  catalogue: readonly CatalogueScene[],
): MockupChoice {
  const { universe } = brand;
  const named = (scene: CatalogueScene): boolean =>
    universe !== null && scene.universes.some((entry) => entry === universe);
  const scored = catalogue
    .map((scene, index) => ({
      scene,
      index,
      score:
        scene.affinity +
        (named(scene) ? NAMED_BONUS : 0) +
        (shapeFits(scene, brand.logo) ? SHAPE_BONUS : 0),
    }))
    .filter(({ scene }) => named(scene) || scene.universes.includes('any'))
    .sort((a, b) => b.score - a.score || a.index - b.index);
  return {
    fallback: universe === null,
    scenes: scored.map(({ scene }) => ({
      sceneId: scene.id,
      category: scene.category,
      finish: finishFor(scene, brand.mood),
    })),
  };
}
