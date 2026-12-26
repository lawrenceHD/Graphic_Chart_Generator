'use client';

import type { GuidelineSection, PageType } from '@app/contracts';
import type { BlockOverrides, PageFormat } from '@app/document';
import type { CSSProperties, ReactNode } from 'react';
import { contrastRatio, inkOn, isDark } from '../../brand/color';
import { isLightMark, type BrandView } from '../workspace/brand-view';
import { framePaint, type FramePaint } from './frames';
import { PageHeading } from './heading';
import { ChapterFolio } from './chapter-folio';
import { chapterFolio, layoutAt, type PageLayout } from './layout';
import { TabBand, rankOf } from './signature';
import { formatAspect, formatUnit, isPortraitFormat } from './page-format';
import { MAIN_SLOT, SlotGrid } from './slot-grid';
import { TEXT_FLOOR, u } from './units';
import type { SheetWords } from './sheet-words';
import { SINGLE, type Occurrence } from './variant';

// Frame of a guideline page (DESIGN.md "Guideline Sheet"): an A4 landscape sheet by default, A4 portrait on
// request. Every size is a multiple of --u, one hundredth of the sheet width in landscape and a larger step in
// portrait, so the same page reads at any zoom of the canvas, in print and in the PDF.
export { TEXT_FLOOR, u } from './units';
export { useImageAspect, useTintedLogo } from './sheet-hooks';

/** Pure white: the field of a logo version shown "on white", never the paper of a page (frames.ts). */
export const PAPER = '#FFFFFF';

export interface SheetContext {
  readonly view: BrandView;
  readonly words: SheetWords;
  readonly number: number;
  readonly total: number;
  /** A4 portrait: legacy flag, read only when `format` is absent. */
  readonly portrait: boolean;
  /** Format of the page (ADR-046); absent: A4, portrait or landscape by `portrait`. */
  readonly format?: PageFormat;
  /** Page type and block overrides (ADR-045); absent: every slot where the archetype puts it. */
  readonly type?: PageType;
  readonly blocks?: BlockOverrides | undefined;
  readonly title: string;
  readonly background: string | undefined;
  readonly year: number;
  /** Place among the pages of the same type (absent: the only one). */
  readonly occurrence?: Occurrence;
  /** Guideline section of the page (`page.data.section`, ADR-035); null for an older page. */
  readonly section?: GuidelineSection | null;
}

export const formatOf = (context: SheetContext): PageFormat =>
  context.format ?? (context.portrait ? 'portrait' : 'landscape');

export const occurrenceOf = (context: SheetContext): Occurrence => context.occurrence ?? SINGLE;

/** Kind, chapter, frame and composition of the page (ADR-049); empty for an older page. */
export const layoutOf = (context: SheetContext): PageLayout =>
  layoutAt(context.view.outline, context.number, context.title);

/** Ink of the sheet: the brand's dark neutral when it reads on the paper, near-black otherwise. */
export function sheetInk(view: BrandView, paper: string): string {
  return contrastRatio(view.colors.neutralDark, paper) >= 7
    ? view.colors.neutralDark
    : inkOn(paper);
}

/**
 * Paper, ink, tab and watermark of the page: its frame (white by default), unless the user painted the
 * page, in which case the paint is theirs and the watermark goes.
 */
export function paintOf(context: SheetContext): FramePaint {
  const paint = framePaint(context.view, layoutOf(context).frame ?? 'white');
  const painted = context.background;
  if (painted === undefined) return paint;
  return { ...paint, paper: painted, ink: sheetInk(context.view, painted), watermark: null };
}

export const paperOf = (context: SheetContext): string => paintOf(context).paper;
export const inkOf = (context: SheetContext): string => paintOf(context).ink;

export function SheetFrame({
  context,
  children,
  lead,
  aside,
  bleed = false,
  wide = false,
  slot,
  own = false,
  className = '',
}: {
  readonly context: SheetContext;
  readonly children: ReactNode;
  /** The page lays out its own blocks under the title (kinds/shell.tsx) instead of lead, content and aside. */
  readonly own?: boolean;
  /** One sentence beside the content: what the page is for. */
  readonly lead?: string;
  readonly aside?: ReactNode;
  /** Full-bleed pages (cover, dividers) draw their own layout inside the frame. */
  readonly bleed?: boolean;
  /** Narrower text column (2 of 12) for pages whose content needs the width. */
  readonly wide?: boolean;
  /** Slot (ADR-045) the content stands for; the default is the main slot of the page type. */
  readonly slot?: string;
  readonly className?: string;
}) {
  const { view } = context;
  const format = formatOf(context);
  const portrait = isPortraitFormat(format);
  const paint = paintOf(context);
  const unit = formatUnit(format);
  const style: CSSProperties & Record<'--u' | '--u-page', string> = {
    '--u': unit,
    '--u-page': unit,
    aspectRatio: formatAspect(format),
    background: paint.paper,
    color: paint.ink,
    fontFamily: view.pairing.text.css,
  };
  // The page of a printed guideline (references: État, Data Terra, Slack, Nevers): the brand's paper, a
  // hairline and a small section title at the top, the content set in wide margins, folio at the foot.
  return (
    <article
      className={`@container relative w-full overflow-hidden ${className}`}
      data-format={format}
      data-frame={paint.frame}
      style={style}
    >
      {bleed ? (
        children
      ) : (
        <div
          className="absolute inset-0 flex flex-col"
          style={{ padding: `${u(4.2)} ${u(portrait ? 5.5 : 5)} ${u(3)}` }}
        >
          <SheetTitle context={context} />
          {own ? (
            children
          ) : (
            <SlotGrid
              context={context}
              portrait={portrait}
              lead={lead}
              aside={aside}
              wide={wide}
              slot={slot ?? (context.type === undefined ? 'content' : MAIN_SLOT[context.type])}
            >
              {children}
            </SlotGrid>
          )}
          <Folio context={context} paint={paint} />
        </div>
      )}
      {bleed ? null : <ChapterTab context={context} paint={paint} />}
      <span className="sr-only">{context.words.guideline}</span>
    </article>
  );
}

const SMALL_CAPS: CSSProperties = {
  fontSize: u(0.9),
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
};

/** Size of a page title, in sheet units: about three times the running text (spec §4.2). */
export const TITLE_SIZE = 3.4;

/**
 * Title of the page, in the heading face of the brand. The first page of a chapter without a divider (the
 * compact edition) carries the number of its chapter beside it.
 */
export function SheetTitle({
  context,
  size = TITLE_SIZE,
  style,
}: {
  readonly context: SheetContext;
  readonly size?: number;
  readonly style?: CSSProperties;
}) {
  const { chapter, opener } = layoutOf(context);
  const { display } = context.view.pairing;
  return (
    <header className="flex items-start justify-between" style={{ gap: u(3), ...style }}>
      <PageHeading
        level={2}
        className="m-0 min-w-0 text-balance"
        style={{
          fontFamily: display.css,
          fontSize: u(size),
          fontWeight: 600,
          letterSpacing: '-0.02em',
          lineHeight: 1.05,
        }}
      >
        {context.title}
      </PageHeading>
      {opener === true && chapter !== undefined ? (
        <span
          aria-hidden="true"
          className="tabular shrink-0"
          style={{
            fontFamily: display.css,
            fontSize: u(size * 2),
            fontWeight: 700,
            letterSpacing: '-0.04em',
            lineHeight: 0.8,
            color: paintOf(context).tab,
          }}
        >
          {String(rankOf(chapter)).padStart(2, '0')}
        </span>
      ) : null}
    </header>
  );
}

/** Foot of the page: the brand on the left, the folio on the right. */
export function Folio({
  context,
  paint,
  style,
  nameInk,
}: {
  readonly context: SheetContext;
  readonly paint: FramePaint;
  readonly style?: CSSProperties;
  /** Ink of the name when it stands on another colour than the folio. */
  readonly nameInk?: string;
}) {
  const folio = chapterFolio(context.view.outline, context.number);
  return (
    <footer
      className="flex items-center justify-between"
      style={{ fontSize: u(TEXT_FLOOR.caption), paddingTop: u(1.4), gap: u(2), ...style }}
    >
      <span
        className="truncate"
        style={nameInk === undefined ? { opacity: 0.75 } : { color: nameInk }}
      >
        {context.view.name} · {context.words.guideline}
      </span>
      {folio === null ? (
        <span className="tabular shrink-0">{String(context.number).padStart(2, '0')}</span>
      ) : (
        <ChapterFolio view={context.view} paint={paint} folio={folio} />
      )}
    </footer>
  );
}

/** The tab of the chapter on the outer edge (spec §3.4); nothing outside the chapters. */
export function ChapterTab({
  context,
  paint,
}: {
  readonly context: SheetContext;
  readonly paint: FramePaint;
}) {
  const { chapter } = layoutOf(context);
  if (chapter === undefined || context.view.signature === undefined) return null;
  return <TabBand paint={paint} rank={rankOf(chapter)} />;
}

/** Small uppercase label above a block (the printed guideline's "SUR FOND FONCÉ"). */
export function Label({
  children,
  style,
}: {
  readonly children: ReactNode;
  readonly style?: CSSProperties;
}) {
  return <span style={{ ...SMALL_CAPS, fontWeight: 600, ...style }}>{children}</span>;
}

/** Small label of a measured value, tabular figures in the brand's text face (as printed guidelines do). */
export function Measure({
  children,
  style,
}: {
  readonly children: ReactNode;
  readonly style?: CSSProperties;
}) {
  return (
    <span className="tabular" style={{ fontSize: u(0.9), letterSpacing: '0.02em', ...style }}>
      {children}
    </span>
  );
}

/** Logo image of the brand; empty alt when the page already names it. */
export function LogoImage({
  src,
  alt = '',
  className = '',
  style,
}: {
  readonly src: string;
  readonly alt?: string;
  readonly className?: string;
  readonly style?: CSSProperties | undefined;
}) {
  return (
    // Stored, sanitised logo files served by our own API: next/image would re-encode the logo.
    <img
      src={src}
      alt={alt}
      draggable={false}
      decoding="async"
      className={`block object-contain select-none ${className}`}
      style={style}
    />
  );
}

/**
 * Logo version that reads on a background: white on dark, black on light colour, colour otherwise. A logo
 * drawn in white takes its black version on any light ground.
 */
export function logoOn(view: BrandView, background: string, neutral = false): string {
  // A brand field takes the mark reversed in white as soon as it holds at 2.2:1 (a mark, not body text).
  if (isDark(background) || contrastRatio('#FFFFFF', background) >= 2.2)
    return view.logo['mono-white'] ?? view.logo.color;
  if (!neutral || isLightMark(view)) return view.logo['mono-black'] ?? view.logo.color;
  return view.logo.color;
}
