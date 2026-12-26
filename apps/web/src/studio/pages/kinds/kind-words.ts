import type { MockupFinish, SceneCategory } from '@app/contracts';
import type { LogoVersion } from '@app/mockup-engine';
import type { SheetLanguage } from '../sheet-words';

// Words of the signature pages (ADR-049), in the language of the document like sheet-words.ts. They state
// rules and measures; a text the brand has not written is never announced as missing on its own guideline.

export interface KindWords {
  readonly illustration: string;
  readonly photo: {
    readonly lead: string;
    readonly right: string;
    /** Said when no version of the logo reads on the photograph. */
    readonly beside: string;
    readonly busy: string;
    readonly low: string;
    readonly boxed: string;
    readonly measured: (ratio: string) => string;
    readonly minimum: string;
    readonly alt: (brand: string) => string;
  };
  readonly icon: {
    readonly lead: string;
    readonly uses: Readonly<Record<'16' | '32' | '180' | '512', string>>;
    readonly scale: string;
    readonly margin: string;
    readonly wide: string;
    readonly home: string;
    readonly tab: string;
  };
  readonly ratio: {
    readonly lead: string;
    readonly parts: readonly [string, string, string];
    readonly extra: (count: number) => string;
  };
  readonly pairs: {
    readonly lead: string;
    readonly text: string;
    readonly large: string;
    readonly forbidden: string;
    readonly thresholds: readonly [string, string, string];
    readonly background: string;
  };
  readonly pattern: {
    readonly lead: string;
    readonly cell: string;
    readonly gap: (percent: number) => string;
    readonly variants: string;
    readonly rule: string;
  };
  readonly icons: {
    readonly lead: string;
    readonly rules: (stroke: string, round: boolean) => readonly string[];
    readonly grid: string;
  };
  readonly photography: {
    readonly lead: string;
    readonly before: string;
    readonly after: string;
    readonly saturation: string;
    readonly shadows: string;
    readonly highlights: string;
    readonly towards: (percent: number) => string;
    readonly rules: readonly string[];
    readonly alt: string;
  };
  readonly action: { readonly lead: string };
  readonly governance: {
    readonly lead: (brand: string) => string;
    readonly check: string;
    readonly checks: (values: {
      readonly space: number;
      readonly px: number;
      readonly mm: string;
      readonly display: string;
      readonly text: string;
    }) => readonly (readonly [string, string])[];
    readonly files: string;
    readonly rows: readonly (readonly [string, string, string])[];
  };
  readonly object: {
    readonly format: string;
    readonly stock: string;
    readonly finish: string;
    readonly logo: string;
    readonly colour: string;
    readonly stockColour: string;
    readonly finishes: Readonly<Record<MockupFinish, string>>;
    readonly logos: Readonly<Record<LogoVersion, string>>;
    readonly rules: Readonly<Record<SceneCategory, string>>;
  };
}

const FR: KindWords = {
  illustration: 'Image d’illustration, non fournie par la marque.',
  photo: {
    lead: 'Le logo se pose sur une zone calme de l’image, dans la version qui contraste le plus.',
    right: 'Zone calme, version lisible',
    beside: 'Le logo ne se pose pas sur une photographie : il reste à côté, sur un fond uni.',
    busy: 'Fond chargé : le logo se perd dans les détails',
    low: 'Mauvaise version : elle se confond avec le fond',
    boxed: 'Pas de cartouche ajouté derrière le logo',
    measured: (ratio) => `Contraste mesuré : ${ratio} : 1`,
    minimum: 'Au moins 3 : 1 entre le logo et la zone qui le porte.',
    alt: (brand) => `Logo ${brand} posé sur une photographie`,
  },
  icon: {
    lead: 'Le logo dans un carré, de l’onglet du navigateur à la boutique d’applications.',
    uses: {
      '16': 'Onglet du navigateur',
      '32': 'Favoris, barre des tâches',
      '180': 'Écran d’accueil',
      '512': 'Boutique d’applications',
    },
    scale: '16, 32 et 180 px sont montrés à l’échelle 1 sur une page A4.',
    margin: 'Le logo occupe au plus 70 % du carré. Le système arrondit les angles, pas le fichier.',
    wide: 'Ce logo est plus large que haut : sous 32 px, il perd sa lisibilité. Garder le carré de couleur seul.',
    home: 'Écran d’accueil',
    tab: 'Onglet du navigateur',
  },
  ratio: {
    lead: 'Trois couleurs, trois surfaces. La dominante laisse respirer, l’accent se compte en détails.',
    parts: ['Dominante', 'Secondaire', 'Accent'],
    extra: (count) =>
      count === 1
        ? 'L’autre couleur du logo reste dans le logo et les détails.'
        : `Les ${String(count)} autres couleurs du logo restent dans le logo et les détails.`,
  },
  pairs: {
    lead: 'Texte sur fond : le contraste mesuré décide.',
    text: 'Tout texte',
    large: 'Titres seulement',
    forbidden: 'Interdit',
    thresholds: ['4,5 : 1 et plus', 'de 3 à 4,5 : 1, à partir de 24 px', 'moins de 3 : 1'],
    background: 'Fond',
  },
  pattern: {
    lead: 'Le motif répète le logo sur une trame fixe. Il habille les fonds, jamais le texte.',
    cell: 'Cellule',
    gap: (percent) => `Marge : ${String(percent)} % de la hauteur du logo`,
    variants: 'Variantes autorisées',
    rule: 'Deux couleurs par variante. On recadre le motif, on ne change pas la trame.',
  },
  icons: {
    lead: 'Une seule famille de pictogrammes, au trait, dessinée sur la même grille.',
    rules: (stroke, round) => [
      `Trait de ${stroke} sur une grille de 24.`,
      round ? 'Extrémités et angles arrondis.' : 'Extrémités et angles droits.',
      'Couleur du texte ; un seul pictogramme en couleur principale par page.',
      'Jamais sous 16 px, jamais rempli.',
    ],
    grid: 'Grille de 24',
  },
  photography: {
    lead: 'Un seul étalonnage pour toutes les images : elles semblent venir de la même prise de vue.',
    before: 'Avant',
    after: 'Après',
    saturation: 'Saturation',
    shadows: 'Ombres',
    highlights: 'Hautes lumières',
    towards: (percent) => `${String(percent)} % vers`,
    rules: [
      'Lumière naturelle, une seule source.',
      'Un sujet, un fond simple, de la place pour le texte.',
      'Aucune autre couleur vive que celles de la marque.',
    ],
    alt: 'Photographie d’illustration étalonnée aux couleurs de la marque',
  },
  action: {
    lead: 'Un logo, une couleur dominante, une police : chaque support parle de la même voix.',
  },
  governance: {
    lead: (brand) =>
      `Tout nouveau support est comparé à cette page avant diffusion. En cas de doute, ${brand} tranche.`,
    check: 'Avant de publier',
    checks: ({ space, px, mm, display, text }) => [
      ['Fichier', 'Le logo vient du kit, jamais d’une capture d’écran.'],
      ['Espace', `${String(space)} % de la hauteur du logo, libre de tout élément.`],
      ['Taille', `Au moins ${String(px)} px à l’écran, ${mm} mm imprimé.`],
      ['Contraste', '4,5 : 1 pour le texte, 3 : 1 pour le logo.'],
      [
        'Polices',
        display === text ? display : `${display} pour les titres, ${text} pour le texte.`,
      ],
    ],
    files: 'Fichiers livrés',
    rows: [
      ['Logo, toutes les versions', 'SVG, PNG', 'Impression, écran, enseigne'],
      ['Couleurs et polices', 'CSS, Tailwind', 'Site web, application'],
      ['Jetons de design', 'JSON', 'Figma, outils de design'],
      ['Charte graphique', 'PDF', 'Équipe, agence, imprimeur'],
    ],
  },
  object: {
    format: 'Format',
    stock: 'Support',
    finish: 'Finition',
    logo: 'Logo',
    colour: 'Couleur',
    stockColour: 'Celle du support',
    finishes: {
      flat: 'Aplat',
      emboss: 'Gaufrage',
      deboss: 'Débossage',
      foil: 'Dorure à chaud',
      print: 'Impression',
      embroidery: 'Broderie',
      engrave: 'Gravure',
      screen: 'Affichage écran',
    },
    logos: { color: 'Version couleur', black: 'Version noire', white: 'Version blanche' },
    rules: {
      stationery: 'Le logo y est petit : vérifier la taille minimale avant l’impression.',
      digital: 'Le logo reste seul sur un fond uni, à la même taille sur toutes les pages.',
      signage: 'Lue de loin : le logo seul, sans slogan ni coordonnées.',
      generic: 'Un seul logo par support, dans la zone la plus calme.',
      hospitality: 'Touché et vu de près : le logo une fois, sans motif autour.',
      packaging: 'Vu avant le produit : un logo, une couleur dominante, rien d’autre.',
      apparel: 'Porté et lavé : préférer une version en une seule couleur.',
    },
  },
};

const EN: KindWords = {
  illustration: 'Illustrative image, not supplied by the brand.',
  photo: {
    lead: 'The logo sits on a calm area of the picture, in the version that contrasts most.',
    right: 'Calm area, legible version',
    beside: 'The logo never sits on a photograph: it stays beside it, on a plain background.',
    busy: 'Busy background: the logo gets lost in the detail',
    low: 'Wrong version: it blends into the background',
    boxed: 'No box added behind the logo',
    measured: (ratio) => `Measured contrast: ${ratio}:1`,
    minimum: 'At least 3:1 between the logo and the area under it.',
    alt: (brand) => `${brand} logo set on a photograph`,
  },
  icon: {
    lead: 'The logo in a square, from the browser tab to the app store.',
    uses: {
      '16': 'Browser tab',
      '32': 'Bookmarks, taskbar',
      '180': 'Home screen',
      '512': 'App store',
    },
    scale: '16, 32 and 180 px are shown at actual size on an A4 page.',
    margin:
      'The logo fills at most 70% of the square. The system rounds the corners, not the file.',
    wide: 'This logo is wider than it is tall: under 32 px it stops being legible. Keep the plain colour square.',
    home: 'Home screen',
    tab: 'Browser tab',
  },
  ratio: {
    lead: 'Three colours, three areas. The dominant one gives room, the accent is for details.',
    parts: ['Dominant', 'Secondary', 'Accent'],
    extra: (count) =>
      count === 1
        ? 'The other colour of the logo stays in the logo and in details.'
        : `The ${String(count)} other colours of the logo stay in the logo and in details.`,
  },
  pairs: {
    lead: 'Text on background: the measured contrast decides.',
    text: 'Any text',
    large: 'Headings only',
    forbidden: 'Forbidden',
    thresholds: ['4.5:1 and above', '3 to 4.5:1, from 24 px up', 'below 3:1'],
    background: 'Background',
  },
  pattern: {
    lead: 'The pattern repeats the logo on a fixed grid. It dresses backgrounds, never text.',
    cell: 'Cell',
    gap: (percent) => `Margin: ${String(percent)}% of the logo height`,
    variants: 'Allowed variants',
    rule: 'Two colours per variant. Crop the pattern, never change its grid.',
  },
  icons: {
    lead: 'One family of line pictograms, drawn on the same grid.',
    rules: (stroke, round) => [
      `${stroke} stroke on a 24 grid.`,
      round ? 'Round line ends and corners.' : 'Square line ends and corners.',
      'Text colour; one pictogram in the primary colour per page.',
      'Never under 16 px, never filled.',
    ],
    grid: '24 grid',
  },
  photography: {
    lead: 'One grading for every image: they look as if they came from the same shoot.',
    before: 'Before',
    after: 'After',
    saturation: 'Saturation',
    shadows: 'Shadows',
    highlights: 'Highlights',
    towards: (percent) => `${String(percent)}% towards`,
    rules: [
      'Natural light, a single source.',
      'One subject, a plain background, room for text.',
      'No bright colour other than the brand’s own.',
    ],
    alt: 'Illustrative photograph graded to the brand colours',
  },
  action: {
    lead: 'One logo, one dominant colour, one typeface: every piece speaks with the same voice.',
  },
  governance: {
    lead: (brand) =>
      `Every new piece is checked against this page before release. When in doubt, ${brand} decides.`,
    check: 'Before publishing',
    checks: ({ space, px, mm, display, text }) => [
      ['File', 'The logo comes from the kit, never from a screenshot.'],
      ['Space', `${String(space)}% of the logo height, clear of anything else.`],
      ['Size', `At least ${String(px)} px on screen, ${mm} mm in print.`],
      ['Contrast', '4.5:1 for text, 3:1 for the logo.'],
      ['Typefaces', display === text ? display : `${display} for headings, ${text} for text.`],
    ],
    files: 'Files supplied',
    rows: [
      ['Logo, every version', 'SVG, PNG', 'Print, screen, signage'],
      ['Colours and typefaces', 'CSS, Tailwind', 'Website, app'],
      ['Design tokens', 'JSON', 'Figma, design tools'],
      ['Brand guidelines', 'PDF', 'Team, agency, printer'],
    ],
  },
  object: {
    format: 'Format',
    stock: 'Material',
    finish: 'Finish',
    logo: 'Logo',
    colour: 'Colour',
    stockColour: 'The material’s own',
    finishes: {
      flat: 'Flat colour',
      emboss: 'Embossing',
      deboss: 'Debossing',
      foil: 'Foil stamping',
      print: 'Printing',
      embroidery: 'Embroidery',
      engrave: 'Engraving',
      screen: 'On screen',
    },
    logos: { color: 'Colour version', black: 'Black version', white: 'White version' },
    rules: {
      stationery: 'The logo is small here: check the minimum size before printing.',
      digital: 'The logo stays alone on a plain background, at the same size on every page.',
      signage: 'Read from afar: the logo alone, no tagline, no contact details.',
      generic: 'One logo per item, on its calmest area.',
      hospitality: 'Touched and seen up close: the logo once, no pattern around it.',
      packaging: 'Seen before the product: one logo, one dominant colour, nothing else.',
      apparel: 'Worn and washed: prefer a single-colour version.',
    },
  },
};

export const KIND_WORDS: Readonly<Record<SheetLanguage, KindWords>> = { fr: FR, en: EN };
