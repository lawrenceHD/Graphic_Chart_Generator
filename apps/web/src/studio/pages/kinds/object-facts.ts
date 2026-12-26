import type { SceneId } from '../../mockups/mockup-stage';
import type { SheetLanguage } from '../sheet-words';

// The sheet of each object of the mockup library (spec 2026-11-22-charte-signature §5.3): its name, the
// format and the stock the guideline advises. Advice for the producer, not a measure of the photograph.

export interface ObjectFacts {
  readonly name: string;
  readonly format: string;
  readonly stock: string;
}

interface Entry {
  /** The object fills the width of its photograph: the page shows it in full width, never cropped. */
  readonly wide?: true;
  readonly fr: readonly [name: string, format: string, stock: string];
  readonly en: readonly [name: string, format: string, stock: string];
}

const card: Entry = {
  fr: ['Carte de visite', '85 × 55 mm', 'Papier de création mat, 350 g/m²'],
  en: ['Business card', '85 × 55 mm', 'Uncoated art paper, 350 gsm'],
};
const poster: Entry = {
  fr: ['Affiche', '400 × 600 mm', 'Papier couché mat, 170 g/m²'],
  en: ['Poster', '400 × 600 mm', 'Matt coated paper, 170 gsm'],
};
const mug: Entry = {
  fr: ['Tasse', '33 cl', 'Céramique émaillée, marquage cuit au four'],
  en: ['Mug', '330 ml', 'Glazed ceramic, kiln-fired marking'],
};

const OBJECTS: Readonly<Record<SceneId, Entry>> = {
  'a4-sheet': {
    fr: ['Papier à en-tête', 'A4, 210 × 297 mm', 'Papier offset blanc, 90 g/m²'],
    en: ['Letterhead', 'A4, 210 × 297 mm', 'White offset paper, 90 gsm'],
  },
  apron: {
    fr: ['Tablier', '70 × 85 cm', 'Coton épais, 280 g/m²'],
    en: ['Apron', '70 × 85 cm', 'Heavy cotton, 280 gsm'],
  },
  'bank-card': {
    fr: ['Carte de paiement', '85,6 × 54 mm (ISO ID-1)', 'PVC mat'],
    en: ['Payment card', '85.6 × 54 mm (ISO ID-1)', 'Matt PVC'],
  },
  'blade-sign-street': {
    fr: ['Enseigne drapeau', '80 × 65 cm', 'Tôle laquée, potence en acier'],
    en: ['Blade sign', '80 × 65 cm', 'Lacquered sheet metal, steel bracket'],
  },
  'brochure-grey': {
    fr: ['Brochure', 'A4, 210 × 297 mm', 'Papier couché mat, 200 g/m²'],
    en: ['Brochure', 'A4, 210 × 297 mm', 'Matt coated paper, 200 gsm'],
  },
  'business-cards-sage': { ...card, wide: true },
  'cards-floating': { ...card, wide: true },
  'cards-stack': { ...card, wide: true },
  'conference-badge': {
    fr: ['Badge', '86 × 140 mm', 'Carte rigide recyclable, cordon tissé'],
    en: ['Badge', '86 × 140 mm', 'Recyclable rigid card, woven lanyard'],
  },
  'cosmetic-tube': {
    fr: ['Tube et étui', '50 ml', 'Tube mat, étui carton 300 g/m²'],
    en: ['Tube and box', '50 ml', 'Matt tube, 300 gsm folding carton'],
  },
  'event-ticket': {
    fr: ['Billet', '140 × 80 mm', 'Carte mate, 300 g/m²'],
    en: ['Ticket', '140 × 80 mm', 'Matt card, 300 gsm'],
  },
  'for-sale-sign': {
    fr: ['Panneau de vente', '80 × 60 cm', 'Panneau composite, poteau bois'],
    en: ['Sale board', '80 × 60 cm', 'Composite panel, timber post'],
  },
  'gift-box': {
    wide: true,
    fr: ['Coffret', '30 × 22 × 8 cm', 'Carton rigide gainé'],
    en: ['Gift box', '30 × 22 × 8 cm', 'Wrapped rigid board'],
  },
  'gym-bag': {
    fr: ['Sac de sport', '50 × 28 × 25 cm', 'Toile polyester recyclée'],
    en: ['Gym bag', '50 × 28 × 25 cm', 'Recycled polyester canvas'],
  },
  'hang-tag-knit': {
    fr: ['Étiquette suspendue', '50 × 90 mm', 'Carte teintée masse, 600 g/m²'],
    en: ['Hang tag', '50 × 90 mm', 'Through-dyed card, 600 gsm'],
  },
  'hoodie-hanger': {
    fr: ['Sweat à capuche', 'Marquage de 10 cm au cœur', 'Molleton de coton, 320 g/m²'],
    en: ['Hoodie', '10 cm mark on the chest', 'Cotton fleece, 320 gsm'],
  },
  invitation: {
    fr: ['Invitation', '148 × 148 mm', 'Papier coton à bords frangés, 300 g/m²'],
    en: ['Invitation', '148 × 148 mm', 'Deckle-edged cotton paper, 300 gsm'],
  },
  'kids-backpack': {
    fr: ['Sac à dos enfant', '25 × 33 × 12 cm', 'Toile enduite lavable'],
    en: ['Children’s backpack', '25 × 33 × 12 cm', 'Wipeable coated canvas'],
  },
  'laptop-desk': {
    wide: true,
    fr: ['Site web', 'À partir de 1 280 px de large', 'Écran, couleurs sRVB'],
    en: ['Website', 'From 1,280 px wide', 'Screen, sRGB colours'],
  },
  'luggage-tag': {
    fr: ['Étiquette de bagage', '60 × 110 mm', 'Carte plastifiée, lien en cuir'],
    en: ['Luggage tag', '60 × 110 mm', 'Laminated card, leather strap'],
  },
  'mailer-box-blue': {
    wide: true,
    fr: ['Boîte d’expédition', '25 × 20 × 8 cm', 'Carton ondulé, impression une couleur'],
    en: ['Mailer box', '25 × 20 × 8 cm', 'Corrugated board, one-colour print'],
  },
  'menu-table': {
    wide: true,
    fr: ['Menu', 'A4, 210 × 297 mm', 'Carte texturée, 350 g/m²'],
    en: ['Menu', 'A4, 210 × 297 mm', 'Textured card, 350 gsm'],
  },
  'mug-stripes': mug,
  'mug-white': mug,
  'napkin-plate': {
    fr: ['Serviette de table', '45 × 45 cm', 'Lin lavé'],
    en: ['Table napkin', '45 × 45 cm', 'Washed linen'],
  },
  'notebook-flatlay': {
    fr: ['Carnet', '190 × 210 mm', 'Couverture rigide toilée'],
    en: ['Notebook', '190 × 210 mm', 'Cloth-bound hard cover'],
  },
  'paper-bag': {
    fr: ['Sac en papier', '26 × 32 × 12 cm', 'Kraft, 120 g/m², poignées torsadées'],
    en: ['Paper bag', '26 × 32 × 12 cm', 'Kraft, 120 gsm, twisted handles'],
  },
  'perfume-bottle': {
    fr: ['Flacon', '50 ml', 'Verre laqué mat'],
    en: ['Bottle', '50 ml', 'Matt lacquered glass'],
  },
  'pharmacy-bag': {
    fr: ['Sachet d’officine', '18 × 28 × 8 cm', 'Papier blanc, 80 g/m²'],
    en: ['Pharmacy bag', '18 × 28 × 8 cm', 'White paper, 80 gsm'],
  },
  'phone-table': {
    wide: true,
    fr: ['Application mobile', '390 × 844 px', 'Écran, couleurs sRVB'],
    en: ['Mobile app', '390 × 844 px', 'Screen, sRGB colours'],
  },
  'place-cards': {
    wide: true,
    fr: ['Marque-place', '90 × 55 mm, plié', 'Carte mate, 300 g/m²'],
    en: ['Place card', '90 × 55 mm, folded', 'Matt card, 300 gsm'],
  },
  'poster-frame-console': poster,
  'poster-hanging': poster,
  'poster-held': poster,
  'poster-living': poster,
  'rope-bag-tissue': {
    fr: ['Sac de boutique', '24 × 30 × 11 cm', 'Papier pelliculé mat, cordon coton'],
    en: ['Boutique bag', '24 × 30 × 11 cm', 'Matt laminated paper, cotton rope'],
  },
  'stationery-dark': {
    wide: true,
    fr: ['Papeterie', 'A4, enveloppe DL, carte 85 × 55 mm', 'Même papier pour les trois pièces'],
    en: ['Stationery', 'A4, DL envelope, 85 × 55 mm card', 'One paper for all three pieces'],
  },
  'stationery-flatlay': {
    wide: true,
    fr: ['Papeterie', 'A4, enveloppe C6, cartes 85 × 55 mm', 'Même papier pour toutes les pièces'],
    en: ['Stationery', 'A4, C6 envelope, 85 × 55 mm cards', 'One paper for every piece'],
  },
  'storefront-sign': {
    fr: ['Enseigne de façade', '90 × 90 cm', 'Panneau aluminium laqué'],
    en: ['Shopfront sign', '90 × 90 cm', 'Lacquered aluminium panel'],
  },
  'tote-terracotta': {
    fr: ['Sac en toile', '38 × 42 cm', 'Coton biologique, 220 g/m²'],
    en: ['Tote bag', '38 × 42 cm', 'Organic cotton, 220 gsm'],
  },
  'tshirt-back': {
    fr: ['Tee-shirt', 'Marquage de 28 cm au dos', 'Coton peigné, 200 g/m²'],
    en: ['T-shirt', '28 cm mark on the back', 'Combed cotton, 200 gsm'],
  },
  'water-bottle': {
    fr: ['Gourde', '50 cl', 'Acier inoxydable laqué mat'],
    en: ['Water bottle', '500 ml', 'Matt lacquered stainless steel'],
  },
};

export function objectFacts(scene: SceneId, language: SheetLanguage): ObjectFacts {
  const [name, format, stock] = OBJECTS[scene][language];
  return { name, format, stock };
}

/** Whether the page shows the photograph in full width (its object would be cut in a tall frame). */
export const isWideScene = (scene: SceneId): boolean => OBJECTS[scene].wide === true;
