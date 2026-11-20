'use client';

import type { GuidelineSection, PageType } from '@app/contracts';
import type { BlockOverrides, PageFormat } from '@app/document';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { contrastRatio, inkOn, isDark } from '../../brand/color';
import { svgDataUrl, tintSvg } from '../../brand/logo-tint';
import { fallbackOn } from '../soft-failure';
import type { BrandView } from '../workspace/brand-view';
import { PageHeading } from './heading';
import { formatAspect, formatUnit, isPortraitFormat } from './page-format';
import { MAIN_SLOT, SlotGrid } from './slot-grid';
import { u } from './units';
import type { SheetWords } from './sheet-words';
import { SINGLE, evidenceLine, type Occurrence } from './variant';

// Frame of a guideline page (DESIGN.md "Guideline Sheet"): an A4 landscape sheet by default, A4 portrait on
// request. Every size is a multiple of --u, one hundredth of the sheet width in landscape and a larger step in
// portrait, so the same page reads at any zoom of the canvas, in print and in the PDF.
export { u } from './units';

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

/** Ink of the sheet: the brand's dark neutral when it reads on the paper, near-black otherwise. */
export function sheetInk(view: BrandView, paper: string): string {
  return contrastRatio(view.colors.neutralDark, paper) >= 7
    ? view.colors.neutralDark
    : inkOn(paper);
}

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
  const paper = context.background ?? PAPER;
  const ink = sheetInk(view, paper);
  const unit = formatUnit(format);
  const style: CSSProperties & Record<'--u' | '--u-page', string> = {
    '--u': unit,
    '--u-page': unit,
    aspectRatio: formatAspect(format),
    background: paper,
    color: ink,
    fontFamily: view.pairing.text.css,
  };
  // The page of a printed guideline (references: État, Data Terra, Slack, Nevers): white paper, a hairline
  // and a small section title at the top, the content set in wide margins, folio at the foot. No boxes.
  return (
    <article
      className={`@container relative w-full overflow-hidden ${className}`}
      data-format={format}
      style={style}
    >
      {bleed ? (
        children
      ) : (
        <div
          className="absolute inset-0 flex flex-col"
          style={{ padding: `${u(4.2)} ${u(portrait ? 5.5 : 5)} ${u(3)}` }}
        >
          <SectionHead context={context} ink={ink} />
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
          <Folio context={context} />
        </div>
      )}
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

function Folio({ context }: { readonly context: SheetContext }) {
  const pad = (value: number): string => String(value).padStart(2, '0');
  const proof = evidenceLine(context.words.evidence, context.evidence ?? []);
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
      <span className="tabular shrink-0">{pad(context.number)}</span>
    </footer>
  );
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
 * The black monochrome variant repainted in a brand colour (a data: URL), or null while it loads, when
 * the project has no monochrome variant or when the file does not load.
 */
export function useTintedLogo(mono: string | null, hex: string): string | null {
  const [tinted, setTinted] = useState<{ readonly key: string; readonly url: string } | null>(null);
  const key = `${mono ?? ''}|${hex}`;
  useEffect(() => {
    if (mono === null) return;
    let alive = true;
    void fetch(mono)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${String(response.status)} for ${mono}`);
        return response.text();
      })
      .then((svg) => {
        const painted = tintSvg(svg, hex);
        if (alive && painted !== null) setTinted({ key, url: svgDataUrl(painted) });
      })
      .catch(fallbackOn('tinted logo load (the untinted logo is kept)', undefined));
    return () => {
      alive = false;
    };
  }, [mono, hex, key]);
  return tinted?.key === key ? tinted.url : null;
}

/** Logo version that reads on a background: white on dark, black on light colour, colour otherwise. */
export function logoOn(view: BrandView, background: string, neutral = false): string {
  // A brand field takes the mark reversed in white as soon as it holds at 2.2:1 (a mark, not body text).
  if (isDark(background) || contrastRatio('#FFFFFF', background) >= 2.2)
    return view.logo['mono-white'] ?? view.logo.color;
  if (!neutral) return view.logo['mono-black'] ?? view.logo.color;
  return view.logo.color;
}

/**
 * Width / height of an image once loaded (the clear-space drawing and the mockups need the logo's real
 * proportions); 'failed' when the file does not load, so callers can say so instead of drawing nothing.
 */
export function useImageAspect(src: string): number | 'failed' | null {
  const [aspect, setAspect] = useState<{
    readonly src: string;
    readonly value: number | 'failed';
  } | null>(null);
  useEffect(() => {
    let alive = true;
    const image = new Image();
    image.onload = () => {
      if (!alive) return;
      setAspect({
        src,
        value:
          image.naturalWidth > 0 && image.naturalHeight > 0
            ? image.naturalWidth / image.naturalHeight
            : 'failed',
      });
    };
    image.onerror = () => {
      if (alive) setAspect({ src, value: 'failed' });
    };
    image.src = src;
    return () => {
      alive = false;
      image.onload = null;
      image.onerror = null;
    };
  }, [src]);
  return aspect !== null && aspect.src === src ? aspect.value : null;
}
