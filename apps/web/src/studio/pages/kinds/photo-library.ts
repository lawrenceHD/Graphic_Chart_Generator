import type { SceneUniverse } from '@app/contracts';
import type { SceneId } from '../../mockups/mockup-stage';

// Photographs without a blank object, cropped in the scene library (same licences, stated beside each scene):
// matter, light and details of a universe. They illustrate rules (logo on photography, grading) and are
// captioned as illustrations, never as pictures of the brand. Rectangles are pixels of the scene's base.webp;
// `mean` is the mean colour of the zone in linear light, measured once, so a printed ratio is a real one.

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
/** A zone of the photograph with its measured mean colour. */
export interface Zone extends Rect {
  readonly mean: string;
}
export interface Photo {
  readonly id: string;
  readonly scene: SceneId;
  readonly image: { readonly width: number; readonly height: number };
  readonly crop: Rect;
  /** A JPEG of the whole photograph, lighter than its base: a PDF keeps it as it is, and grows by 1 MB, not 15. */
  readonly file?: string;
  readonly universes: readonly (SceneUniverse | 'any')[];
  /** A bare material: it follows the pictures that show a subject. */
  readonly texture?: true;
  /** Where a logo reads, and where it does not: only on the photographs that carry the logo rule. */
  readonly calm?: Zone;
  readonly busy?: Zone;
}

export const PHOTOS: readonly Photo[] = [
  {
    id: 'room',
    scene: 'poster-hanging',
    image: { width: 2400, height: 3217 },
    crop: { x: 0, y: 611, width: 2400, height: 1802 },
    file: '/photos/room.jpg',
    universes: ['restaurant', 'hospitality', 'culture', 'craft-food', 'real-estate', 'any'],
    calm: { x: 240, y: 791, width: 1920, height: 757, mean: '#B3B4B8' },
    busy: { x: 192, y: 1620, width: 2016, height: 721, mean: '#868285' },
  },
  {
    id: 'desk',
    scene: 'laptop-desk',
    image: { width: 1920, height: 1088 },
    crop: { x: 1421, y: 54, width: 499, height: 816 },
    universes: ['tech', 'finance', 'education', 'health', 'kids', 'any'],
    calm: { x: 1461, y: 78, width: 419, height: 196, mean: '#918C80' },
    busy: { x: 1446, y: 315, width: 449, height: 343, mean: '#AEA595' },
  },
  {
    id: 'dried',
    scene: 'perfume-bottle',
    image: { width: 1920, height: 1088 },
    crop: { x: 1190, y: 54, width: 730, height: 675 },
    universes: ['beauty', 'luxury', 'fashion', 'retail', 'travel', 'any'],
    calm: { x: 1511, y: 176, width: 380, height: 297, mean: '#BBA995' },
    busy: { x: 1190, y: 68, width: 336, height: 351, mean: '#BCA891' },
  },
  {
    id: 'terracotta',
    texture: true,
    scene: 'tote-terracotta',
    image: { width: 1920, height: 1088 },
    crop: { x: 1229, y: 0, width: 691, height: 783 },
    universes: ['fashion', 'retail', 'travel', 'craft-food', 'culture', 'any'],
  },
  {
    id: 'plaster',
    texture: true,
    scene: 'apron',
    image: { width: 1920, height: 1088 },
    crop: { x: 1248, y: 0, width: 672, height: 783 },
    universes: [
      'restaurant',
      'craft-food',
      'hospitality',
      'beauty',
      'luxury',
      'travel',
      'real-estate',
      'any',
    ],
  },
  {
    id: 'eucalyptus',
    scene: 'gift-box',
    image: { width: 1920, height: 1088 },
    crop: { x: 1306, y: 0, width: 614, height: 675 },
    universes: ['beauty', 'hospitality', 'luxury', 'health', 'craft-food'],
  },
  {
    id: 'knit',
    texture: true,
    scene: 'hang-tag-knit',
    image: { width: 1920, height: 1088 },
    crop: { x: 0, y: 218, width: 710, height: 870 },
    universes: ['fashion', 'retail', 'kids'],
  },
  {
    id: 'plate',
    scene: 'phone-table',
    image: { width: 1920, height: 1088 },
    crop: { x: 1152, y: 131, width: 768, height: 675 },
    universes: ['restaurant', 'craft-food', 'hospitality'],
  },
  {
    id: 'olive',
    scene: 'storefront-sign',
    image: { width: 1920, height: 1088 },
    crop: { x: 0, y: 131, width: 557, height: 957 },
    universes: ['restaurant', 'travel', 'hospitality', 'real-estate', 'craft-food'],
  },
  {
    id: 'street',
    scene: 'blade-sign-street',
    image: { width: 1920, height: 1088 },
    crop: { x: 0, y: 54, width: 557, height: 1034 },
    universes: ['travel', 'retail', 'culture', 'real-estate', 'hospitality'],
  },
  {
    id: 'cutlery',
    scene: 'menu-table',
    image: { width: 1920, height: 1088 },
    crop: { x: 1267, y: 0, width: 653, height: 1088 },
    universes: ['restaurant'],
  },
  {
    id: 'candles',
    scene: 'place-cards',
    image: { width: 1920, height: 1088 },
    crop: { x: 384, y: 0, width: 1152, height: 413 },
    universes: ['restaurant', 'hospitality', 'culture'],
  },
  {
    id: 'brass',
    scene: 'invitation',
    image: { width: 1920, height: 1088 },
    crop: { x: 1248, y: 0, width: 672, height: 1088 },
    universes: ['luxury', 'culture', 'hospitality', 'beauty'],
  },
  {
    id: 'concrete',
    texture: true,
    scene: 'hoodie-hanger',
    image: { width: 1920, height: 1088 },
    crop: { x: 1344, y: 0, width: 576, height: 762 },
    universes: ['sport', 'tech', 'fashion', 'real-estate', 'finance', 'culture', 'any'],
  },
  {
    id: 'mug',
    scene: 'laptop-desk',
    image: { width: 1920, height: 1088 },
    crop: { x: 0, y: 457, width: 518, height: 631 },
    universes: ['tech', 'finance', 'education', 'health', 'kids', 'any'],
  },
  {
    id: 'window',
    scene: 'water-bottle',
    image: { width: 1920, height: 1088 },
    crop: { x: 1152, y: 0, width: 768, height: 598 },
    universes: ['health', 'sport', 'tech', 'finance', 'education', 'any'],
  },
  {
    id: 'lockers',
    scene: 'gym-bag',
    image: { width: 1920, height: 1088 },
    crop: { x: 0, y: 0, width: 422, height: 870 },
    universes: ['sport', 'education'],
  },
];

export type RulePhoto = Photo & { readonly calm: Zone; readonly busy: Zone };
const carriesRule = (photo: Photo): photo is RulePhoto =>
  photo.calm !== undefined && photo.busy !== undefined;

const fitting = (photos: readonly Photo[], universe: SceneUniverse | null): readonly Photo[] => {
  const own = photos.filter((photo) => universe !== null && photo.universes.includes(universe));
  const neutral = photos.filter((photo) => photo.universes.includes('any') && !own.includes(photo));
  const subjectsFirst = (list: readonly Photo[]): readonly Photo[] => [
    ...list.filter((photo) => photo.texture !== true),
    ...list.filter((photo) => photo.texture === true),
  ];
  return [...subjectsFirst(own), ...subjectsFirst(neutral)];
};

/** The photograph that shows where the logo goes on a picture, from the brand's universe. */
export function rulePhoto(universe: SceneUniverse | null): RulePhoto | null {
  return fitting(PHOTOS, universe).find(carriesRule) ?? null;
}

/** `count` photographs of the brand's universe, then neutral ones, never the one of the logo rule. */
export function universePhotos(universe: SceneUniverse | null, count: number): readonly Photo[] {
  const rule = rulePhoto(universe);
  return fitting(PHOTOS, universe)
    .filter((photo) => photo.id !== rule?.id)
    .slice(0, count);
}
