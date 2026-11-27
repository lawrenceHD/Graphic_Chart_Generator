import type { Locale } from './protocol.js';

// Texts written into the Figma document, in the language of the designer's Figma interface.
export interface Labels {
  readonly subtitle: string;
  readonly logo: string;
  readonly colours: string;
  readonly scale: string;
  readonly typography: string;
  readonly display: string;
  readonly text: string;
  readonly sample: string;
  readonly paragraph: string;
  readonly noLogo: string;
  readonly clearSpace: (ratio: number) => string;
  readonly minSize: (px: number) => string;
}

const LABELS: Readonly<Record<Locale, Labels>> = {
  fr: {
    subtitle: 'Charte graphique',
    logo: 'Logo',
    colours: 'Couleurs',
    scale: 'Nuancier du primaire',
    typography: 'Typographie',
    display: 'Titres',
    text: 'Texte courant',
    sample: 'Aa Bb Cc 0123',
    paragraph: 'Une charte claire fait gagner du temps à chaque nouvelle création.',
    noLogo: 'Logo absent : ajoutez le SVG exporté depuis Charta.',
    clearSpace: (ratio) => `Zone de protection : ${String(ratio)} × la hauteur du logo`,
    minSize: (px) => `Taille minimale : ${String(px)} px`,
  },
  en: {
    subtitle: 'Brand guidelines',
    logo: 'Logo',
    colours: 'Colours',
    scale: 'Primary scale',
    typography: 'Typography',
    display: 'Headings',
    text: 'Body text',
    sample: 'Aa Bb Cc 0123',
    paragraph: 'Clear guidelines save time on every new design.',
    noLogo: 'No logo: add the SVG exported from Charta.',
    clearSpace: (ratio) => `Clear space: ${String(ratio)} × the logo height`,
    minSize: (px) => `Minimum size: ${String(px)} px`,
  },
};

export const labelsFor = (locale: Locale): Labels => LABELS[locale];
