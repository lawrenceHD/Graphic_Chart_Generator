import {
  densityClass,
  ratioClass,
  type GuidelineSection,
  type Mood,
  type PageComposition,
  type PageFrame,
  type PageKind,
  type PageType,
  type ResolvedLogoMeasures,
} from '@app/contracts';

// ADR-049, spec 2026-11-22-charte-signature §4.1 and §5: the composition of each page is chosen by a rule
// on the logo measures, the mood and the texts; its frame follows a rhythm (never two flats in a row, never
// more than three whites in a row). Pure and deterministic: the same brand always gets the same charter.

export interface RuleContext {
  readonly measures: ResolvedLogoMeasures;
  readonly mood: Mood;
  readonly missionLength: number;
  readonly hasToneExamples: boolean;
  readonly nameLength: number;
  /** The universe of the brand has an object scene (cover c); false until the scene choice tells. */
  readonly hasUniverseObject: boolean;
}

/** What a page shows, read from its kind, else its section, else its type. */
export type PageRole =
  | PageKind
  | 'cover'
  | 'contents'
  | 'manifesto'
  | 'tone'
  | 'logo'
  | 'construction'
  | 'clear-space'
  | 'versions'
  | 'misuse'
  | 'palette'
  | 'contrast'
  | 'specimen'
  | 'hierarchy'
  | 'mockup'
  | 'tokens';

const ROLE_OF_SECTION: Partial<Record<GuidelineSection, PageRole>> = {
  cover: 'cover',
  contents: 'contents',
  'brand-story': 'manifesto',
  values: 'manifesto',
  'tone-of-voice': 'tone',
  logo: 'logo',
  'logo-construction': 'construction',
  'logo-variants': 'versions',
  'clear-space': 'clear-space',
  'minimum-size': 'clear-space',
  misuse: 'misuse',
  palette: 'palette',
  'color-ratio': 'contrast',
  typography: 'specimen',
  'type-hierarchy': 'hierarchy',
  'grid-layout': 'hierarchy',
};

const ROLE_OF_TYPE: Readonly<Record<PageType, PageRole>> = {
  cover: 'cover',
  manifesto: 'manifesto',
  logo: 'logo',
  'clear-space': 'clear-space',
  'do-dont': 'misuse',
  palette: 'palette',
  contrast: 'contrast',
  typography: 'specimen',
  'tone-of-voice': 'tone',
  mockup: 'mockup',
  tokens: 'tokens',
};

export function roleOf(type: PageType, kind?: PageKind, section?: GuidelineSection): PageRole {
  if (kind !== undefined) return kind;
  const bySection = section === undefined ? undefined : ROLE_OF_SECTION[section];
  return bySection ?? ROLE_OF_TYPE[type];
}

export interface RulePage {
  readonly role: PageRole;
  /** Rank of the page among the pages of its role (dividers alternate, one object in four is neutral). */
  readonly order: number;
  /** Composition of the cover, mirrored by the closing page. */
  readonly cover?: PageComposition;
}

export function compositionOf(page: RulePage, context: RuleContext): PageComposition {
  const { measures, mood } = context;
  const ratio = ratioClass(measures.ratio);
  const density = densityClass(measures.inkDensity);
  const wide = ratio === 'wide' || ratio === 'banner';
  switch (page.role) {
    case 'cover':
      if (mood === 'warm') return 'a';
      if (mood === 'strict') return 'b';
      return context.hasUniverseObject ? 'c' : 'a';
    case 'contents':
    case 'versions':
      return wide ? (page.role === 'contents' ? 'a' : 'b') : page.role === 'contents' ? 'b' : 'a';
    case 'divider':
      if (page.order % 2 === 0) return 'a';
      return density === 'light' ? 'c' : 'b';
    case 'manifesto':
      return context.missionLength <= 90 ? 'a' : 'b';
    case 'tone':
      return context.hasToneExamples ? 'b' : 'a';
    case 'logo':
      if (ratio === 'banner') return 'c';
      return density === 'dense' ? 'a' : 'b';
    case 'construction':
      return measures.nature === 'lockup' ? 'a' : measures.nature === 'wordmark' ? 'b' : 'c';
    case 'app-icon':
      return measures.nature === 'wordmark' ? 'b' : 'a';
    case 'palette':
      return mood === 'strict' ? 'a' : 'b';
    case 'color-proportions':
      return ratio === 'square' || measures.nature === 'emblem' ? 'b' : 'a';
    case 'specimen':
      return context.nameLength <= 8 ? 'b' : 'a';
    case 'pattern':
      return density === 'dense' ? 'a' : 'b';
    case 'photography':
      return measures.landmark.closed && measures.landmark.kind !== 'silhouette' ? 'a' : 'b';
    case 'closing':
      return page.cover === 'a' ? 'b' : 'a';
    default:
      return 'a';
  }
}

const FRAMES: Readonly<Record<PageRole, readonly PageFrame[]>> = {
  cover: ['flat'],
  contents: ['white'],
  divider: ['flat'],
  manifesto: ['flat', 'white'],
  tone: ['white'],
  logo: ['white', 'dark'],
  construction: ['white'],
  'clear-space': ['white'],
  versions: ['white'],
  'logo-on-photo': ['dark'],
  'app-icon': ['white', 'flat'],
  misuse: ['white'],
  palette: ['white'],
  'color-proportions': ['flat', 'white'],
  contrast: ['white'],
  'forbidden-combinations': ['white'],
  specimen: ['dark'],
  hierarchy: ['white'],
  pattern: ['flat', 'dark'],
  iconography: ['white'],
  photography: ['white'],
  object: ['white'],
  mockup: ['white'],
  'brand-in-action': ['dark', 'flat'],
  governance: ['white'],
  tokens: ['white'],
  closing: ['flat', 'dark'],
};

/** Frames a page accepts, in order of preference (spec §4.1 and §5). */
export function framePreferences(
  page: RulePage,
  composition: PageComposition,
): readonly PageFrame[] {
  if (page.role === 'logo') {
    // a: the mass of a dense logo holds the flat; b and c: on white, over the watermark or the pattern.
    return composition === 'a' ? ['flat', 'dark', 'white'] : ['white', 'dark'];
  }
  // §5.2: one object in four is neutral, set on the primary flat; the others are primary, on white.
  if (page.role === 'object' && page.order % 4 === 1) return ['flat', 'white'];
  return FRAMES[page.role];
}

const MAX_WHITES = 3;

/**
 * Frames of the pages in reading order: the first preference the rhythm allows. A page with a choice does
 * not take the flat right before a page that can only be flat; dark, which no rule limits, is the last
 * resort, so the result always keeps the rhythm.
 */
export function assignFrames(preferences: readonly (readonly PageFrame[])[]): PageFrame[] {
  const frames: PageFrame[] = [];
  let whites = 0;
  preferences.forEach((wanted, index) => {
    const previous = frames[index - 1];
    const next = preferences[index + 1];
    const nextOnlyFlat = next !== undefined && next.every((frame) => frame === 'flat');
    const fits = (frame: PageFrame, ahead: boolean): boolean =>
      !(frame === 'flat' && (previous === 'flat' || (ahead && nextOnlyFlat))) &&
      !(frame === 'white' && whites >= MAX_WHITES);
    // Looking ahead only steers a page that has another choice; the next page turns dark otherwise.
    const frame =
      wanted.find((entry) => fits(entry, true)) ??
      wanted.find((entry) => fits(entry, false)) ??
      'dark';
    whites = frame === 'white' ? whites + 1 : 0;
    frames.push(frame);
  });
  return frames;
}

/** Breaks of the rhythm of §4.1, empty when the sequence keeps it. */
export function rhythmIssues(frames: readonly PageFrame[]): string[] {
  const issues: string[] = [];
  let whites = 0;
  frames.forEach((frame, index) => {
    if (frame === 'flat' && frames[index - 1] === 'flat') {
      issues.push(`flat-after-flat at ${String(index)}`);
    }
    whites = frame === 'white' ? whites + 1 : 0;
    if (whites > MAX_WHITES) issues.push(`fourth-white at ${String(index)}`);
  });
  return issues;
}

const AXIS_HIGH = 60;
const AXIS_LOW = 35;

/** Same reading as the studio's moodOf (apps/web/src/studio/pages/art/mood.ts), so both agree. */
export function moodOfTone(axes: readonly { readonly id: string; readonly value: number }[]): Mood {
  const at = (id: string): number => axes.find((axis) => axis.id === id)?.value ?? 50;
  const playful = at('serious-playful');
  const avantgarde = at('classic-avantgarde');
  const expressive = at('sober-expressive');
  if (playful >= AXIS_HIGH) return 'warm';
  if (avantgarde >= AXIS_HIGH && expressive >= AXIS_HIGH) return 'editorial';
  if (avantgarde < AXIS_LOW || expressive < AXIS_LOW || playful < AXIS_LOW) return 'strict';
  return expressive > 55 ? 'editorial' : 'strict';
}
