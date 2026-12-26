import type { SheetLanguage } from './sheet-words';
import type { ChapterId } from '@app/contracts';
import type { TypeLevel } from './section';

// Words of the pages drawn by section (ADR-035), in the language of the document like sheet-words.ts.
export interface SectionWords {
  readonly contents: {
    readonly audience: (brand: string) => string;
    readonly filesText: string;
    readonly chapters: Readonly<Record<ChapterId, string>>;
  };
  readonly families: {
    readonly lead: string;
    readonly role: Readonly<Record<'display' | 'text', string>>;
    readonly source: string;
    readonly fallback: string;
    readonly office: string;
    readonly web: string;
    readonly google: (name: string) => string;
    readonly weights: Readonly<Record<'display' | 'text', string>>;
  };
  readonly hierarchy: {
    readonly lead: string;
    readonly levels: Readonly<Record<TypeLevel, string>>;
    readonly columns: {
      readonly level: string;
      readonly size: string;
      readonly leading: string;
      readonly tracking: string;
    };
    readonly scale: string;
    readonly rules: string;
    readonly donts: readonly string[];
    readonly sample: string;
  };
  readonly pattern: {
    readonly lead: string;
    readonly fixed: string;
    readonly fixedText: string;
    readonly free: string;
    readonly freeText: string;
  };
  readonly logo: {
    readonly primaryLead: string;
    /** Where the colour logo goes, with or without one-colour versions to replace it. */
    readonly use: string;
    readonly useAlone: string;
    /** The same two rules for a logo drawn in white. */
    readonly useLight: string;
    readonly useLightAlone: string;
    readonly constructionLead: string;
    readonly landmark: string;
    readonly shape: string;
    readonly shapeFolio: string;
    readonly silhouette: string;
  };
  readonly clearSpace: {
    readonly element: string;
    readonly convention: string;
    readonly full: string;
    readonly symbol: string;
    readonly symbolNone: string;
    readonly size: (width: string, height: string) => string;
  };
  readonly palette: {
    readonly share: (percent: number) => string;
    readonly pantone: string;
    readonly others: string;
    readonly rgb: string;
    readonly cmyk: string;
  };
  readonly applications: { readonly formats: string };
}

const FR: SectionWords = {
  contents: {
    audience: (brand) =>
      `Pour toute personne qui produit un support de ${brand} : équipe, agence, imprimeur, développeur.`,
    filesText: 'Les logos (SVG, PNG), les couleurs et les polices accompagnent cette charte.',
    chapters: {
      brand: 'La marque',
      logo: 'Le logo',
      color: 'La couleur',
      typography: 'La typographie',
      'graphic-language': 'Le langage graphique',
      applications: 'Les applications',
    },
  },
  families: {
    lead: 'Deux familles, leur rôle et leur remplaçante quand elles manquent.',
    role: { display: 'Titres', text: 'Textes' },
    source: 'Google Fonts · licence SIL Open Font License',
    fallback: 'Police de repli',
    office: 'Bureautique',
    web: 'Web',
    google: (name) => `Google Docs et Slides : ${name}, disponible`,
    weights: {
      display: 'Graisses : Semi-gras (600) et Gras (700)',
      text: 'Graisses : Normal (400), Moyen (500) pour la légende',
    },
  },
  hierarchy: {
    lead: 'Chaque niveau de texte, chiffré pour l’imprimé et l’écran.',
    levels: {
      h1: 'Titre 1',
      h2: 'Titre 2',
      h3: 'Titre 3',
      lead: 'Chapô',
      body: 'Texte courant',
      caption: 'Légende',
    },
    columns: { level: 'Niveau', size: 'Corps', leading: 'Interligne', tracking: 'Approche' },
    scale: 'Échelle de rapport 1,25 sur un texte de 10 pt (16 px à l’écran).',
    rules: 'Texte calé à gauche, en casse de phrase.',
    donts: [
      'Ne pas déformer les lettres (étirer, condenser)',
      'Pas de faux gras ni de faux italique',
      'Pas de texte courant en capitales',
      'Pas d’ombre, de contour ni de dégradé',
      'Pas d’autre police que celles de la charte et leurs replis',
    ],
    sample: 'Une identité tient dans les détails',
  },
  pattern: {
    lead: 'Le motif de la marque, tiré du logo lui-même.',
    fixed: 'Figé',
    fixedText:
      'Le dessin du logo, sans retouche ; deux aplats de la palette ; des cellules sans espace.',
    free: 'Libre',
    freeText:
      'Le cadrage et le nombre de cellules. Le logo reste droit : jamais pivoté, retourné ni déformé.',
  },
  logo: {
    primaryLead: 'Le logo dans ses couleurs. C’est la version à utiliser en premier.',
    use: 'Sur un fond clair et uni. Ailleurs, prendre la version blanche ou noire.',
    useAlone: 'Toujours sur un fond clair et uni, jamais sur une de ses couleurs.',
    useLight: 'Sur un fond sombre et uni. Sur un fond clair, prendre la version noire.',
    useLightAlone: 'Toujours sur un fond sombre et uni, jamais sur un fond clair.',
    constructionLead:
      'Les proportions du dessin sont fixes : le logo s’agrandit et se réduit d’un seul bloc.',
    landmark: 'Forme-repère',
    shape: 'La forme la plus simple du logo.',
    shapeFolio: 'La forme la plus simple du logo. Elle porte le numéro de chaque page.',
    silhouette: 'La silhouette du logo, d’un seul ton. Elle sert de filigrane.',
  },
  clearSpace: {
    element: 'x est la hauteur d’un élément du logo, mesurée sur son dessin.',
    convention: 'Aucun élément mesurable : x suit la convention de 0,25 × la hauteur du logo.',
    full: 'Logo complet',
    symbol: 'Symbole seul',
    symbolNone: 'Pas de symbole séparable : le logo ne descend pas sous sa taille minimale.',
    size: (width, height) => `${width} de large · ${height} de haut`,
  },
  palette: {
    share: (percent) => `${String(percent)} % des couleurs du logo`,
    pantone: 'Pantone : à faire vérifier par l’imprimeur.',
    others: 'Autres couleurs du logo',
    rgb: 'RVB',
    cmyk: 'CMJN',
  },
  applications: {
    formats: 'Carte de visite 85 × 55 mm · papier à en-tête A4 210 × 297 mm',
  },
};

const EN: SectionWords = {
  contents: {
    audience: (brand) =>
      `For anyone who produces material for ${brand}: staff, agencies, printers, developers.`,
    filesText: 'The logos (SVG, PNG), the colours and the typefaces come with this guideline.',
    chapters: {
      brand: 'The brand',
      logo: 'The logo',
      color: 'Colour',
      typography: 'Typography',
      'graphic-language': 'Graphic language',
      applications: 'Applications',
    },
  },
  families: {
    lead: 'Two families, their role and their stand-in when they are missing.',
    role: { display: 'Headings', text: 'Text' },
    source: 'Google Fonts · SIL Open Font License',
    fallback: 'Fallback',
    office: 'Office',
    web: 'Web',
    google: (name) => `Google Docs and Slides: ${name}, available`,
    weights: {
      display: 'Weights: Semibold (600) and Bold (700)',
      text: 'Weights: Regular (400), Medium (500) for captions',
    },
  },
  hierarchy: {
    lead: 'Every level of text, sized for print and screen.',
    levels: {
      h1: 'Heading 1',
      h2: 'Heading 2',
      h3: 'Heading 3',
      lead: 'Standfirst',
      body: 'Body text',
      caption: 'Caption',
    },
    columns: { level: 'Level', size: 'Size', leading: 'Leading', tracking: 'Tracking' },
    scale: 'Scale of ratio 1.25 on a 10 pt body (16 px on screen).',
    rules: 'Text ranged left, in sentence case.',
    donts: [
      'Do not distort the letters (stretch, condense)',
      'No fake bold or fake italic',
      'No body text in capitals',
      'No shadow, outline or gradient',
      'No typeface other than the guideline’s and their fallbacks',
    ],
    sample: 'An identity lives in the details',
  },
  pattern: {
    lead: 'The brand pattern, drawn from the logo itself.',
    fixed: 'Fixed',
    fixedText: 'The logo drawing, untouched; two fields of the palette; cells without gaps.',
    free: 'Free',
    freeText:
      'The crop and the number of cells. The logo stays upright: never turned, flipped or distorted.',
  },
  logo: {
    primaryLead: 'The logo in its colours. This is the version to use first.',
    use: 'On a light, plain background. Elsewhere, take the white or the black version.',
    useAlone: 'Always on a light, plain background, never on one of its own colours.',
    useLight: 'On a dark, plain background. On a light one, take the black version.',
    useLightAlone: 'Always on a dark, plain background, never on a light one.',
    constructionLead:
      'The proportions of the drawing are fixed: the logo grows and shrinks as one piece.',
    landmark: 'Key shape',
    shape: 'The simplest shape of the logo.',
    shapeFolio: 'The simplest shape of the logo. It carries the number of each page.',
    silhouette: 'The outline of the logo in one tone. It serves as the watermark.',
  },
  clearSpace: {
    element: 'x is the height of an element of the logo, measured on its drawing.',
    convention: 'No measurable element: x follows the convention of 0.25 × the logo height.',
    full: 'Full logo',
    symbol: 'Symbol alone',
    symbolNone: 'No separable symbol: the logo never goes below its minimum size.',
    size: (width, height) => `${width} wide · ${height} high`,
  },
  palette: {
    share: (percent) => `${String(percent)}% of the logo’s colours`,
    pantone: 'Pantone: to be checked by the printer.',
    others: 'Other colours of the logo',
    rgb: 'RGB',
    cmyk: 'CMYK',
  },
  applications: {
    formats: 'Business card 85 × 55 mm · A4 letterhead 210 × 297 mm',
  },
};

export const SECTION_WORDS: Readonly<Record<SheetLanguage, SectionWords>> = { fr: FR, en: EN };
