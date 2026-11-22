import {
  CHAPTER_IDS,
  type ChapterId,
  type PageComposition,
  type PageFrame,
  type PageKind,
} from '@app/contracts';

// ADR-049: what the document says about the shape of a page (kind, chapter, frame, composition, scene).
// The renderers read it from the brand view's outline, in reading order, as they read the section: the
// canvas and the print view number the pages the same way, so neither needs to pass it.

export interface PageLayout {
  readonly kind?: PageKind;
  readonly chapter?: ChapterId;
  readonly opener?: boolean;
  readonly frame?: PageFrame;
  readonly composition?: PageComposition;
  readonly sceneId?: string;
}

/** The layout fields of a page of the document (absent on an older page). */
export function layoutOfPage(page: {
  readonly kind?: PageKind | undefined;
  readonly chapter?: ChapterId | undefined;
  readonly opener?: true | undefined;
  readonly frame?: PageFrame | undefined;
  readonly composition?: PageComposition | undefined;
  readonly sceneId?: string | undefined;
}): PageLayout | undefined {
  const layout: PageLayout = {
    ...(page.kind === undefined ? {} : { kind: page.kind }),
    ...(page.chapter === undefined ? {} : { chapter: page.chapter }),
    ...(page.opener === true ? { opener: true } : {}),
    ...(page.frame === undefined ? {} : { frame: page.frame }),
    ...(page.composition === undefined ? {} : { composition: page.composition }),
    ...(page.sceneId === undefined ? {} : { sceneId: page.sceneId }),
  };
  return Object.keys(layout).length === 0 ? undefined : layout;
}

interface Entry {
  readonly title: string;
  readonly layout?: PageLayout;
}

/** Layout of the page drawn at `number` (from 1); empty when the outline does not know it. */
export function layoutAt(
  outline: readonly Entry[] | undefined,
  number: number,
  title: string,
): PageLayout {
  const entry = outline?.[number - 1];
  return entry !== undefined && entry.title === title ? (entry.layout ?? {}) : {};
}

/** Rank of a chapter, 1 to 6 (spec §3.5). */
export const chapterRank = (chapter: ChapterId): number => CHAPTER_IDS.indexOf(chapter) + 1;

/**
 * Folio `chapter.page` (spec §3.5): the divider is page 0 of its chapter, its first content page 1; in
 * the compact edition the opener carries the divider and is page 1. null outside the chapters.
 */
export function chapterFolio(outline: readonly Entry[] | undefined, number: number): string | null {
  const own = outline?.[number - 1]?.layout;
  if (outline === undefined || own?.chapter === undefined) return null;
  const chapter = own.chapter;
  const before = outline
    .slice(0, number - 1)
    .filter((entry) => entry.layout?.chapter === chapter && entry.layout.kind !== 'divider').length;
  const page = own.kind === 'divider' ? 0 : before + 1;
  return `${String(chapterRank(chapter)).padStart(2, '0')}.${String(page)}`;
}

export type Corner = 'bottom-right' | 'top-right' | 'bottom-left' | 'top-left';
const CORNERS: readonly Corner[] = ['bottom-right', 'top-right', 'bottom-left', 'top-left'];

/** Corner the watermark is anchored to: it turns with the chapter (spec §3.1). */
export const watermarkCorner = (rank: number): Corner =>
  CORNERS[(((rank - 1) % 4) + 4) % 4] ?? 'bottom-right';
