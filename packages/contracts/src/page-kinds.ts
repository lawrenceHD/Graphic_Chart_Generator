import { z } from 'zod';
import type { PageType } from './document-types.js';

// ADR-049: the page kinds of the signature charter (spec 2026-11-22-charte-signature §5). A kind is the
// archetype the page is drawn as; it rides on one of the 11 page types, its base, which a studio that does
// not know the kind yet still draws. Kinds are additive: PageType and every table keyed by it are unchanged.

export const PAGE_KINDS = [
  'divider',
  'logo-on-photo',
  'app-icon',
  'color-proportions',
  'forbidden-combinations',
  'pattern',
  'iconography',
  'photography',
  'brand-in-action',
  'governance',
  'closing',
  'object',
] as const;
export const PageKindSchema = z.enum(PAGE_KINDS);
export type PageKind = z.infer<typeof PageKindSchema>;

export const KIND_BASE_TYPE: Readonly<Record<PageKind, PageType>> = {
  divider: 'manifesto',
  'logo-on-photo': 'logo',
  'app-icon': 'logo',
  'color-proportions': 'palette',
  'forbidden-combinations': 'contrast',
  pattern: 'mockup',
  iconography: 'mockup',
  photography: 'mockup',
  'brand-in-action': 'mockup',
  governance: 'tokens',
  closing: 'cover',
  object: 'mockup',
};

/** The six chapters of the charter, numbered 01 to 06 in this order (spec §3.5). */
export const CHAPTER_IDS = [
  'brand',
  'logo',
  'color',
  'typography',
  'graphic-language',
  'applications',
] as const;
export const ChapterIdSchema = z.enum(CHAPTER_IDS);
export type ChapterId = z.infer<typeof ChapterIdSchema>;

/** One divider per chapter, three to six objects (spec §5.1 rule 4), one page of every other kind. */
export const KIND_CAPACITY: Readonly<Record<PageKind, number>> = {
  divider: CHAPTER_IDS.length,
  'logo-on-photo': 1,
  'app-icon': 1,
  'color-proportions': 1,
  'forbidden-combinations': 1,
  pattern: 1,
  iconography: 1,
  photography: 1,
  'brand-in-action': 1,
  governance: 1,
  closing: 1,
  object: 6,
};

/** Frames of a page (spec §4.1): white is the brand's light neutral, flat the primary, dark the dark neutral. */
export const PAGE_FRAMES = ['white', 'flat', 'dark'] as const;
export const PageFrameSchema = z.enum(PAGE_FRAMES);
export type PageFrame = z.infer<typeof PageFrameSchema>;

/** Compositions a, b, c of each page of the spec §5; the rule that picks one lives in the document. */
export const PAGE_COMPOSITIONS = ['a', 'b', 'c'] as const;
export const PageCompositionSchema = z.enum(PAGE_COMPOSITIONS);
export type PageComposition = z.infer<typeof PageCompositionSchema>;
