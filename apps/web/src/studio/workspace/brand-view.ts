import type { PageType, VariantKind } from '@app/contracts';
import type { BrandDocument, Page, Signature } from '@app/document';
import { contrastRatio } from '../../brand/color';
import { PAIRINGS, type Pairing } from '../../brand/pairings';
import { outlineOf, type OutlineEntry } from '../pages/section';
import { assetUrl, type ProjectSummary } from './document-client';

// What every page renderer reads: the document, flattened into the values a guideline prints. Pure, so the
// canvas, the print view and the tests draw from the same source.
export type ColorRole = 'primary' | 'accent' | 'neutralLight' | 'neutralDark';
export const COLOR_ROLES: readonly ColorRole[] = [
  'primary',
  'accent',
  'neutralLight',
  'neutralDark',
];

export interface BrandView {
  readonly name: string;
  /** Language of the guideline pages: the project's, not the interface's. */
  readonly language: 'fr' | 'en';
  readonly sector: string | null;
  readonly brief: string | null;
  readonly colors: Readonly<Record<ColorRole, string>>;
  readonly extra: readonly string[];
  readonly sources: Readonly<Record<ColorRole, 'extracted' | 'derived' | 'user'>>;
  readonly pairing: Pairing;
  /**
   * Logo files by kind. The colour logo is always there: the drawing made from an image upload when it is
   * faithful, since it stays sharp at every size (ADR-052), else the upload itself, kept in `upload`.
   */
  // horizontal and vertical exist only when the user supplied them (optional: older views omit them).
  readonly logo: Readonly<Record<Exclude<VariantKind, 'horizontal' | 'vertical'>, string | null>> &
    Readonly<Partial<Record<'horizontal' | 'vertical', string | null>>> & {
      readonly color: string;
      readonly upload?: string;
    };
  readonly needsReview: readonly VariantKind[];
  readonly rules: BrandDocument['tokens']['logo'];
  readonly mission: string;
  readonly vision: string;
  readonly values: BrandDocument['brand']['values'];
  readonly tone: BrandDocument['brand']['tone'];
  readonly archetype: BrandDocument['brand']['archetype'];
  /** Pages in reading order with their section (ADR-035); absent for views built without a document. */
  readonly outline?: readonly OutlineEntry[];
  /** Share of the logo in each role colour, when measured at extraction (absent: not measured). */
  readonly shares?: Readonly<Partial<Record<ColorRole, number>>>;
  /** The signature derived from the logo (ADR-049), drawn on every page; absent on an older document. */
  readonly signature?: Signature;
}

export function brandView(document: BrandDocument, project: ProjectSummary): BrandView {
  const { colors } = document.tokens;
  const variant = (kind: VariantKind): string | null => {
    const found = document.assets.variants.find((entry) => entry.kind === kind);
    return found === undefined ? null : assetUrl(found.assetId);
  };
  const upload = assetUrl(document.assets.logoSanitizedId);
  const faithful = document.assets.variants.some(
    (entry) => entry.kind === 'vector' && !entry.needsReview,
  );
  const brief = project.briefText?.trim() ?? '';
  const { brand } = document;
  return {
    name: brand.name,
    language: project.language,
    sector: project.industryLabel,
    brief: brief === '' ? null : brief,
    colors: {
      primary: colors.primary.hex,
      accent: colors.accent.hex,
      neutralLight: colors.neutralLight.hex,
      neutralDark: colors.neutralDark.hex,
    },
    extra: colors.extra.map((entry) => entry.hex),
    sources: {
      primary: colors.primary.source,
      accent: colors.accent.source,
      neutralLight: colors.neutralLight.source,
      neutralDark: colors.neutralDark.source,
    },
    pairing: PAIRINGS[document.tokens.typography.pairingId],
    logo: {
      color: (faithful ? variant('vector') : null) ?? variant('color') ?? upload,
      upload,
      vector: variant('vector'),
      'mono-black': variant('mono-black'),
      'mono-white': variant('mono-white'),
      favicon: variant('favicon'),
      horizontal: variant('horizontal'),
      vertical: variant('vertical'),
    },
    needsReview: document.assets.variants
      .filter((entry) => entry.needsReview)
      .map((entry) => entry.kind),
    rules: document.tokens.logo,
    mission: brand.mission,
    vision: brand.vision,
    values: brand.values,
    tone: brand.tone,
    archetype: brand.archetype,
    outline: outlineOf(orderedPages(document)),
    shares: Object.fromEntries(
      COLOR_ROLES.flatMap((role) => {
        const share = colors[role].share;
        return share === undefined ? [] : [[role, share]];
      }),
    ),
    ...(document.tokens.signature === undefined ? {} : { signature: document.tokens.signature }),
  };
}

/** Pages in reading order (fractional positions compare as strings, ADR-018). */
export function orderedPages(document: BrandDocument): readonly Page[] {
  return [...document.pages].sort((a, b) => (a.position < b.position ? -1 : 1));
}

/** First sentence of the brief, for the cover and the empty manifesto (never invented text). */
const plain = (text: string): string =>
  text
    .replace(/\*\*|__|`/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();

/** The colours that come from the logo itself: the measured roles and the colours without a role. */
export const logoColours = (view: BrandView): readonly string[] => [
  ...COLOR_ROLES.filter((role) => view.sources[role] === 'extracted').map(
    (role) => view.colors[role],
  ),
  ...view.extra,
];

/**
 * True when the logo file is drawn in light colours only (a white logo): it reads on a dark ground, never on
 * paper. Once the person has replaced every measured colour, the charter still knows it was composed from a
 * very light logo (signature.flatFrame).
 */
export function isLightMark(view: BrandView): boolean {
  const measured = logoColours(view);
  if (measured.length === 0) return view.signature?.flatFrame === 'dark';
  return measured.every((hex) => contrastRatio(hex, '#FFFFFF') < 1.3);
}

/** The text, or its first whole words followed by an ellipsis: never a word or a number cut in two. */
export const shorten = (text: string, max: number): string => {
  if (text.length <= max) return text;
  const start = text.slice(0, max);
  const words = start.replace(/[\s,;:–-]+\S*$/u, '');
  return `${words === '' ? start.slice(0, max - 1) : words}…`;
};

/**
 * First sentence of the brief's prose: headings, quotes, rules and list items are skipped, so a Markdown
 * brief gives its opening paragraph, not its title.
 */
export function briefLead(brief: string | null, max = 180): string | null {
  if (brief === null) return null;
  const firstLine = brief
    .split(/\n+/u)
    .map((line) => line.trim())
    .filter((line) => !/^(#|>|-{3,}|[-*+]\s|\d+[.)]\s|\|)/u.test(line))
    .map(plain)
    .find((line) => line.length > 40);
  if (firstLine === undefined) return null;
  const sentence = /^(.+?[.!?])(\s|$)/u.exec(firstLine)?.[1] ?? firstLine;
  return shorten(sentence, max);
}

/** A labelled statement of the brief ("**Mission** : …", "Vision: …"), quoted as written. */
export function briefStatement(
  brief: string | null,
  labels: readonly string[],
  max = 400,
): string | null {
  if (brief === null) return null;
  for (const line of brief.split(/\n+/u)) {
    const text = plain(line.replace(/^[\s>*+-]+/u, ''));
    for (const label of labels) {
      const match = new RegExp(`^${label}\\s*:\\s*(.+)$`, 'iu').exec(text);
      if (match?.[1] !== undefined && match[1].length > 12) return shorten(match[1], max);
    }
  }
  return null;
}

/** Analysis step after which a page of this type can be drawn (09 §7 timeline). */
export const PAGE_STEP: Readonly<Record<PageType, 1 | 2 | 3 | 4>> = {
  cover: 1,
  logo: 1,
  'clear-space': 1,
  'do-dont': 1,
  palette: 2,
  contrast: 2,
  manifesto: 3,
  typography: 3,
  'tone-of-voice': 3,
  mockup: 4,
  tokens: 4,
};
