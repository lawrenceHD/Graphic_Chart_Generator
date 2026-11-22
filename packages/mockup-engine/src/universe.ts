import type { ReferenceSector, SceneUniverse } from '@app/contracts';

// What a brand is, read from what the research already knows of it (docs/research/2026-11-22-scene-universes.md):
// the sector key of the logo reading when there is one, else the activity label and the brief, by keywords.

export const SECTOR_UNIVERSE: Readonly<Record<ReferenceSector, SceneUniverse | null>> = {
  restaurant: 'restaurant',
  'cafe-bakery': 'restaurant',
  'hospitality-events': 'hospitality',
  fashion: 'fashion',
  'beauty-cosmetics': 'beauty',
  'health-clinic': 'health',
  'tech-startup': 'tech',
  finance: 'finance',
  education: 'education',
  'real-estate-construction': 'real-estate',
  'agriculture-food-products': 'craft-food',
  'ngo-community': 'education',
  'sport-fitness': 'sport',
  'retail-ecommerce': 'retail',
  'transport-logistics': 'travel',
  'consulting-legal': 'finance',
  'media-music-creative': 'culture',
  'kids-family': 'kids',
  // A region, not an activity: the words of the brand decide.
  'african-brands': null,
};

// Accent-free, lower case. A keyword of five letters or more matches the start of a word; a shorter one only
// the whole word ("web", "spa", "vin"), so that "apprendre" is not an app nor "hotdog" a hotel.
const KEYWORDS: readonly (readonly [SceneUniverse, readonly string[]])[] = [
  [
    'restaurant',
    [
      'restaurant',
      'resto',
      'cafe',
      'cafes',
      'boulang',
      'patiss',
      'cuisine',
      'diner',
      'dinner',
      'brunch',
      'bistro',
      'traiteur',
    ],
  ],
  [
    'craft-food',
    [
      'brasser',
      'brewer',
      'biere',
      'beer',
      'epicer',
      'grocer',
      'vin',
      'vins',
      'wine',
      'vignob',
      'fromag',
      'agricol',
      'ferme',
      'farm',
      'artisan',
    ],
  ],
  [
    'hospitality',
    ['hotel', 'hotels', 'hospitalit', 'spa', 'resort', 'lodge', 'reception', 'mariage', 'wedding'],
  ],
  [
    'travel',
    [
      'voyag',
      'travel',
      'touris',
      'tour',
      'tours',
      'visite',
      'excursion',
      'guide',
      'trip',
      'vacanc',
      'holiday',
      'croisiere',
      'cruise',
      'transport',
      'logisti',
      'airline',
    ],
  ],
  [
    'tech',
    [
      'web',
      'saas',
      'logiciel',
      'software',
      'cloud',
      'numerique',
      'digital',
      'tech',
      'startup',
      'hosting',
      'serveur',
      'server',
      'app',
      'apps',
      'ia',
      'ai',
      'donnees',
    ],
  ],
  [
    'finance',
    [
      'financ',
      'banque',
      'bank',
      'assur',
      'insur',
      'invest',
      'credit',
      'comptab',
      'account',
      'conseil',
      'consult',
      'avocat',
      'juridi',
      'legal',
      'fintech',
    ],
  ],
  [
    'health',
    ['sante', 'health', 'clinic', 'clinique', 'medic', 'pharma', 'dentist', 'hopital', 'hospital'],
  ],
  [
    'education',
    [
      'educat',
      'ecole',
      'school',
      'cours',
      'formation',
      'universit',
      'learn',
      'apprend',
      'enseign',
      'association',
      'ong',
      'ngo',
      'charity',
      'caritat',
    ],
  ],
  [
    'real-estate',
    ['immobil', 'architect', 'construct', 'batiment', 'btp', 'chantier', 'renov', 'property'],
  ],
  ['fashion', ['mode', 'fashion', 'vetement', 'clothing', 'streetwear', 'couture', 'apparel']],
  ['beauty', ['beaute', 'beauty', 'cosmet', 'coiff', 'maquill', 'makeup', 'skincare', 'wellness']],
  ['luxury', ['luxe', 'luxury', 'joaill', 'jewel', 'parfum', 'perfum', 'horlog']],
  ['sport', ['sport', 'sports', 'fitness', 'gym', 'athlet', 'yoga', 'running']],
  [
    'culture',
    [
      'musique',
      'music',
      'media',
      'medias',
      'cinema',
      'theatre',
      'festival',
      'galerie',
      'gallery',
      'musee',
      'museum',
      'creati',
      'podcast',
      'concert',
      'art',
      'arts',
    ],
  ],
  [
    'kids',
    [
      'enfant',
      'kids',
      'child',
      'jouet',
      'toy',
      'toys',
      'jeux',
      'ludique',
      'bebe',
      'baby',
      'creche',
    ],
  ],
  [
    'retail',
    [
      'boutique',
      'ecommerce',
      'commerce',
      'shop',
      'shops',
      'magasin',
      'store',
      'retail',
      'marchand',
    ],
  ],
];

const PREFIX_LENGTH = 5;

function wordsOf(text: string): readonly string[] {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/u)
    .filter((word) => word !== '');
}

function universeOfText(text: string): SceneUniverse | null {
  const words = wordsOf(text);
  const hits = (keyword: string): number =>
    words.filter((word) =>
      keyword.length >= PREFIX_LENGTH ? word.startsWith(keyword) : word === keyword,
    ).length;
  let best: SceneUniverse | null = null;
  let score = 0;
  for (const [universe, keywords] of KEYWORDS) {
    const found = keywords.reduce((sum, keyword) => sum + hits(keyword), 0);
    if (found > score) [best, score] = [universe, found];
  }
  return best;
}

export function universeOf(input: {
  readonly sector?: ReferenceSector | 'other' | null;
  /** In order of trust: the activity label, then the brief. */
  readonly texts: readonly (string | null)[];
}): SceneUniverse | null {
  const { sector } = input;
  if (sector !== undefined && sector !== null && sector !== 'other') {
    const known = SECTOR_UNIVERSE[sector];
    if (known !== null) return known;
  }
  for (const text of input.texts) {
    const found = text === null ? null : universeOfText(text);
    if (found !== null) return found;
  }
  return null;
}

/** The finish family of a brand: luxe gilds and embosses, ludique and sobre print. */
export type FinishMood = 'luxe' | 'ludique' | 'sobre';

const PLAYFUL = 60;
const FORMAL = 30;
const SERIOUS = 40;

export function finishMoodOf(
  axes: readonly { readonly id: string; readonly value: number }[],
  universe: SceneUniverse | null,
): FinishMood {
  if (universe === 'luxury') return 'luxe';
  const at = (id: string): number => axes.find((axis) => axis.id === id)?.value ?? 50;
  if (at('serious-playful') >= PLAYFUL) return 'ludique';
  return at('formal-casual') <= FORMAL && at('serious-playful') <= SERIOUS ? 'luxe' : 'sobre';
}

export type LogoShape = 'wide' | 'square' | 'unknown';

const WIDE = 1.8;
const SQUARE = 1.25;

/** A wide wordmark wants a band or a sign; a square emblem a label, a badge, an embroidery. */
export function logoShapeOf(
  size: { readonly width: number; readonly height: number } | null,
): LogoShape {
  if (size === null || size.width <= 0 || size.height <= 0) return 'unknown';
  const aspect = size.width / size.height;
  if (aspect >= WIDE) return 'wide';
  return aspect <= SQUARE ? 'square' : 'unknown';
}
