import type { Locale, SyncWarning } from './protocol.js';

// Interface texts of the plugin window (French by default, English when Figma runs in English).
export interface UiText {
  readonly title: string;
  readonly intro: string;
  readonly tokens: string;
  readonly logo: string;
  readonly submit: string;
  readonly working: string;
  readonly done: (created: number, updated: number) => string;
  readonly warning: (warning: SyncWarning) => string;
  readonly error: (code: string) => string;
}

const ERRORS: Readonly<Record<Locale, Readonly<Record<string, string>>>> = {
  fr: {
    TOKENS_REQUIRED: 'Choisissez le fichier de tokens exporté depuis Charta.',
    TOKENS_TOO_LARGE: 'Le fichier de tokens est trop lourd (1 Mo au plus).',
    TOKENS_NOT_JSON: "Le fichier de tokens n'est pas un JSON lisible.",
    TOKENS_NOT_CHARTA: "Ce JSON n'est pas un export de tokens Charta.",
    COLOR_INVALID: 'Une couleur du fichier est invalide.',
    FONT_MISSING: 'Les polices de titre et de texte manquent dans le fichier.',
    LOGO_TOO_LARGE: 'Le logo est trop lourd (500 Ko au plus).',
    LOGO_UNSAFE: 'Le logo contient du code ou des liens externes : réexportez-le depuis Charta.',
    LOGO_NOT_SVG: "Le logo choisi n'est pas un fichier SVG.",
    SYNC_FAILED: "Figma a refusé une étape de l'import :",
  },
  en: {
    TOKENS_REQUIRED: 'Choose the tokens file exported from Charta.',
    TOKENS_TOO_LARGE: 'The tokens file is too large (1 MB at most).',
    TOKENS_NOT_JSON: 'The tokens file is not readable JSON.',
    TOKENS_NOT_CHARTA: 'This JSON is not a Charta tokens export.',
    COLOR_INVALID: 'A colour in the file is invalid.',
    FONT_MISSING: 'The heading and body fonts are missing from the file.',
    LOGO_TOO_LARGE: 'The logo is too large (500 kB at most).',
    LOGO_UNSAFE: 'The logo contains code or external links: export it again from Charta.',
    LOGO_NOT_SVG: 'The chosen logo is not an SVG file.',
    SYNC_FAILED: 'Figma refused a step of the import:',
  },
};

const UNKNOWN: Readonly<Record<Locale, string>> = {
  fr: "L'import a échoué. Réessayez.",
  en: 'The import failed. Try again.',
};

const TEXT: Readonly<Record<Locale, UiText>> = {
  fr: {
    title: 'Charta vers Figma',
    intro:
      'Exportez la charte depuis le studio Charta (tokens JSON et logo SVG), puis choisissez les fichiers.',
    tokens: 'Tokens de la charte (.json)',
    logo: 'Logo (.svg, facultatif)',
    submit: 'Créer la charte dans Figma',
    working: 'Création en cours…',
    done: (created, updated) =>
      `Charte prête : ${String(created)} éléments créés, ${String(updated)} mis à jour.`,
    warning: (warning) =>
      warning.code === 'FONT_FALLBACK'
        ? `Police ${warning.detail} absente de votre poste : Inter la remplace.`
        : warning.code === 'LOGO_MISSING'
          ? 'Aucun logo choisi : la page Logo le signale.'
          : `Figma n'a pas pu lire le SVG du logo. ${warning.detail}`.trim(),
    error: (code) => ERRORS.fr[code] ?? UNKNOWN.fr,
  },
  en: {
    title: 'Charta to Figma',
    intro:
      'Export the guidelines from the Charta studio (JSON tokens and SVG logo), then pick the files.',
    tokens: 'Guideline tokens (.json)',
    logo: 'Logo (.svg, optional)',
    submit: 'Create the guidelines in Figma',
    working: 'Creating…',
    done: (created, updated) =>
      `Guidelines ready: ${String(created)} items created, ${String(updated)} updated.`,
    warning: (warning) =>
      warning.code === 'FONT_FALLBACK'
        ? `Font ${warning.detail} is not installed: Inter replaces it.`
        : warning.code === 'LOGO_MISSING'
          ? 'No logo chosen: the Logo page says so.'
          : `Figma could not read the logo SVG. ${warning.detail}`.trim(),
    error: (code) => ERRORS.en[code] ?? UNKNOWN.en,
  },
};

export const uiTextFor = (locale: Locale): UiText => TEXT[locale];
