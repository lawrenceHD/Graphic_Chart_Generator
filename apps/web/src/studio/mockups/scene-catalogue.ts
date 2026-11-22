import {
  PsdSceneSchema,
  SceneDefinition,
  type MockupFinish,
  type SurfaceMaterial,
} from '@app/contracts';
import type { CatalogueScene, SurfaceChoices } from '@app/mockup-engine';
import { SCENES, type SceneId } from './mockup-stage';
import a4Sheet from '../../../public/scenes/a4-sheet/scene.json';
import apron from '../../../public/scenes/apron/scene.json';
import bladeSignStreet from '../../../public/scenes/blade-sign-street/scene.json';
import brochureGrey from '../../../public/scenes/brochure-grey/scene.json';
import businessCardsSage from '../../../public/scenes/business-cards-sage/scene.json';
import cardsFloating from '../../../public/scenes/cards-floating/scene.json';
import cardsStack from '../../../public/scenes/cards-stack/scene.json';
import giftBox from '../../../public/scenes/gift-box/scene.json';
import invitation from '../../../public/scenes/invitation/scene.json';
import laptopDesk from '../../../public/scenes/laptop-desk/scene.json';
import mailerBoxBlue from '../../../public/scenes/mailer-box-blue/scene.json';
import menuTable from '../../../public/scenes/menu-table/scene.json';
import mugStripes from '../../../public/scenes/mug-stripes/scene.json';
import mugWhite from '../../../public/scenes/mug-white/scene.json';
import napkinPlate from '../../../public/scenes/napkin-plate/scene.json';
import notebookFlatlay from '../../../public/scenes/notebook-flatlay/scene.json';
import paperBag from '../../../public/scenes/paper-bag/scene.json';
import phoneTable from '../../../public/scenes/phone-table/scene.json';
import placeCards from '../../../public/scenes/place-cards/scene.json';
import posterFrameConsole from '../../../public/scenes/poster-frame-console/scene.json';
import posterHanging from '../../../public/scenes/poster-hanging/scene.json';
import posterHeld from '../../../public/scenes/poster-held/scene.json';
import posterLiving from '../../../public/scenes/poster-living/scene.json';
import stationeryDark from '../../../public/scenes/stationery-dark/scene.json';
import stationeryFlatlay from '../../../public/scenes/stationery-flatlay/scene.json';
import storefrontSign from '../../../public/scenes/storefront-sign/scene.json';
import toteTerracotta from '../../../public/scenes/tote-terracotta/scene.json';
import bankCard from '../../../public/scenes/bank-card/scene.json';
import conferenceBadge from '../../../public/scenes/conference-badge/scene.json';
import cosmeticTube from '../../../public/scenes/cosmetic-tube/scene.json';
import eventTicket from '../../../public/scenes/event-ticket/scene.json';
import forSaleSign from '../../../public/scenes/for-sale-sign/scene.json';
import gymBag from '../../../public/scenes/gym-bag/scene.json';
import hangTagKnit from '../../../public/scenes/hang-tag-knit/scene.json';
import hoodieHanger from '../../../public/scenes/hoodie-hanger/scene.json';
import kidsBackpack from '../../../public/scenes/kids-backpack/scene.json';
import luggageTag from '../../../public/scenes/luggage-tag/scene.json';
import perfumeBottle from '../../../public/scenes/perfume-bottle/scene.json';
import pharmacyBag from '../../../public/scenes/pharmacy-bag/scene.json';
import ropeBagTissue from '../../../public/scenes/rope-bag-tissue/scene.json';
import tshirtBack from '../../../public/scenes/tshirt-back/scene.json';
import waterBottle from '../../../public/scenes/water-bottle/scene.json';

// What the mockup chooser knows of each scene (docs/research/2026-11-22-scene-universes.md), read from the
// scene files themselves so the pages never need to fetch them to pick. Typed by SceneId: a scene added to
// SCENES without its file does not compile, and a test keeps this list equal to the folder.
export const SCENE_FILES: Readonly<Record<SceneId, unknown>> = {
  'a4-sheet': a4Sheet,
  apron,
  'blade-sign-street': bladeSignStreet,
  'brochure-grey': brochureGrey,
  'business-cards-sage': businessCardsSage,
  'cards-floating': cardsFloating,
  'cards-stack': cardsStack,
  'gift-box': giftBox,
  invitation,
  'laptop-desk': laptopDesk,
  'mailer-box-blue': mailerBoxBlue,
  'menu-table': menuTable,
  'mug-stripes': mugStripes,
  'mug-white': mugWhite,
  'napkin-plate': napkinPlate,
  'notebook-flatlay': notebookFlatlay,
  'paper-bag': paperBag,
  'phone-table': phoneTable,
  'place-cards': placeCards,
  'poster-frame-console': posterFrameConsole,
  'poster-hanging': posterHanging,
  'poster-held': posterHeld,
  'poster-living': posterLiving,
  'stationery-dark': stationeryDark,
  'stationery-flatlay': stationeryFlatlay,
  'storefront-sign': storefrontSign,
  'tote-terracotta': toteTerracotta,
  'bank-card': bankCard,
  'conference-badge': conferenceBadge,
  'cosmetic-tube': cosmeticTube,
  'event-ticket': eventTicket,
  'for-sale-sign': forSaleSign,
  'gym-bag': gymBag,
  'hang-tag-knit': hangTagKnit,
  'hoodie-hanger': hoodieHanger,
  'kids-backpack': kidsBackpack,
  'luggage-tag': luggageTag,
  'perfume-bottle': perfumeBottle,
  'pharmacy-bag': pharmacyBag,
  'rope-bag-tissue': ropeBagTissue,
  'tshirt-back': tshirtBack,
  'water-bottle': waterBottle,
};

interface SurfaceFinishes {
  readonly id: string;
  readonly finishes: readonly MockupFinish[];
}

const unique = <T>(items: readonly T[]): readonly T[] => [...new Set(items)];

function entryOf(
  id: SceneId,
  json: unknown,
): { readonly scene: CatalogueScene; readonly surfaces: readonly SurfaceFinishes[] } | null {
  const psd = PsdSceneSchema.safeParse(json);
  if (psd.success) {
    const { universes, affinity, category } = psd.data;
    if (universes === undefined) return null;
    // A Photoshop scene prints the brand's artwork in its slots: no surface takes a finish.
    return {
      scene: {
        id,
        category: category ?? 'generic',
        universes,
        affinity: affinity ?? 0.5,
        finishes: ['print'],
        materials: ['paper'],
        logoAspect: null,
      },
      surfaces: [],
    };
  }
  const photo = SceneDefinition.safeParse(json);
  if (!photo.success || photo.data.universes === undefined) return null;
  const { surfaces, universes, affinity, category } = photo.data;
  const materials: SurfaceMaterial[] = surfaces.flatMap(({ material }) =>
    material === undefined ? [] : [material],
  );
  return {
    scene: {
      id,
      category,
      universes,
      affinity: affinity ?? 0.5,
      finishes: unique(surfaces.flatMap((surface) => surface.finishes)),
      materials: unique(materials),
      logoAspect: surfaces[0]?.logoBox.aspect ?? null,
    },
    surfaces: surfaces.map((surface) => ({ id: surface.id, finishes: surface.finishes })),
  };
}

// A scene whose file is refused or has no universes is left out; the catalogue test names it.
type Entry = NonNullable<ReturnType<typeof entryOf>>;
const ENTRIES = new Map<SceneId, Entry>(
  SCENES.flatMap((id): [SceneId, Entry][] => {
    const entry = entryOf(id, SCENE_FILES[id]);
    return entry === null ? [] : [[id, entry]];
  }),
);

/** The scenes the chooser picks from: those in use (SCENES), never the retired ones. */
export const SCENE_CATALOGUE: readonly CatalogueScene[] = [...ENTRIES.values()].map(
  (entry) => entry.scene,
);

export function isSceneId(id: string): id is SceneId {
  return Object.hasOwn(SCENE_FILES, id);
}

/** The finish the chooser imposed, on every surface of the scene that declares it (none for null). */
export function finishChoices(id: SceneId, finish: MockupFinish | null): SurfaceChoices {
  if (finish === null) return {};
  const surfaces = ENTRIES.get(id)?.surfaces ?? [];
  return Object.fromEntries(
    surfaces
      .filter((surface) => surface.finishes.includes(finish))
      .map((surface) => [surface.id, { finish }]),
  );
}
