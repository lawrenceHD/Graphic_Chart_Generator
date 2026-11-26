'use client';

import type { GuidelineSection, PageType } from '@app/contracts';
import type { BlockOverrides, PageFormat } from '@app/document';
import type { CSSProperties, ReactNode } from 'react';
import { contrastRatio, inkOn, isDark } from '../../brand/color';
import type { BrandView } from '../workspace/brand-view';
import { framePaint, type FramePaint } from './frames';
import { PageHeading } from './heading';
import { ChapterFolio } from './chapter-folio';
import { chapterFolio, layoutAt, type PageLayout } from './layout';
import { TabBand, rankOf } from './signature';
import { formatAspect, formatUnit, isPortraitFormat } from './page-format';
import { MAIN_SLOT, SlotGrid } from './slot-grid';
import { u } from './units';
import type { SheetWords } from './sheet-words';
import { SINGLE, evidenceLine, type Occurrence } from './variant';

// Frame of a guideline page (DESIGN.md "Guideline Sheet"): an A4 landscape sheet by default, A4 portrait on
// request. Every size is a multiple of --u, one hundredth of the sheet width in landscape and a larger step in
// portrait, so the same page reads at any zoom of the canvas, in print and in the PDF.
export { u } from './units';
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
  /** Proof references the plan attached to the page. */
  readonly evidence?: readonly string[];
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
  className = '',
}: {
  readonly context: SheetContext;
  readonly children: ReactNode;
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
          <SectionHead context={context} ink={paint.ink} />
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
          <Folio context={context} paint={paint} />
        </div>
      )}
      {bleed ? null : <ChapterTab context={context} paint={paint} />}
      <span className="sr-only">{context.words.guideline}</span>
    </article>
  );
}

const SMALL_CAPS: CSSProperties = {
  fontSize: u(0.82),
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
};

function SectionHead({ context, ink }: { readonly context: SheetContext; readonly ink: string }) {
  return (
    <header style={{ borderTop: `1px solid color-mix(in oklch, ${ink} 30%, transparent)` }}>
      <PageHeading
        level={2}
        className="m-0"
        style={{
          ...SMALL_CAPS,
          fontSize: u(0.95),
          fontWeight: 700,
          paddingTop: u(1.1),
          fontFamily: context.view.pairing.text.css,
        }}
      >
        {context.title}
      </PageHeading>
    </header>
  );
}

function Folio({ context, paint }: { readonly context: SheetContext; readonly paint: FramePaint }) {
  const pad = (value: number): string => String(value).padStart(2, '0');
  const proof = evidenceLine(context.words.evidence, context.evidence ?? []);
  const folio = chapterFolio(context.view.outline, context.number);
  return (
    <footer
      className="flex items-baseline justify-between"
      style={{ ...SMALL_CAPS, fontSize: u(0.72), opacity: 0.55, paddingTop: u(1.4), gap: u(2) }}
    >
      <span className="truncate">
        {context.view.name} · {context.words.guideline}
      </span>
      {proof === null ? null : (
        <span className="min-w-0 flex-1 truncate text-right normal-case">{proof}</span>
      )}
      {folio === null ? (
        <span className="tabular shrink-0">{pad(context.number)}</span>
      ) : (
        <ChapterFolio view={context.view} paint={paint} folio={folio} />
      )}
    </footer>
  );
}

/** The tab of the chapter on the outer edge (spec §3.4); nothing outside the chapters. */
function ChapterTab({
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

/** Logo version that reads on a background: white on dark, black on light colour, colour otherwise. */
export function logoOn(view: BrandView, background: string, neutral = false): string {
  // A brand field takes the mark reversed in white as soon as it holds at 2.2:1 (a mark, not body text).
  if (isDark(background) || contrastRatio('#FFFFFF', background) >= 2.2)
    return view.logo['mono-white'] ?? view.logo.color;
  if (!neutral) return view.logo['mono-black'] ?? view.logo.color;
  return view.logo.color;
}
