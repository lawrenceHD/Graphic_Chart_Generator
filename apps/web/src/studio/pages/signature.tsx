'use client';

import type { Landmark } from '@app/contracts';
import { CHAPTER_IDS } from '@app/contracts';
import type { PatternVariant } from '@app/document';
import type { CSSProperties } from 'react';
import type { BrandView } from '../workspace/brand-view';
import type { FramePaint } from './frames';
import { chapterRank, watermarkCorner, type Corner } from './layout';
import { patternCells } from './pattern-cells';
import { useInkedLogo } from './sheet-hooks';

// ADR-049, spec §3: the signature drawn on the pages, from tokens.signature. The logo is never redrawn:
// its own silhouette takes any colour of the palette, tone on tone.

/** A CSS url() of a logo file: our API path or a data: URL, quotes and backslashes escaped. */
const cssUrl = (src: string): string =>
  `url("${src.replace(/["\\\n\r]/gu, (char) => encodeURIComponent(char))}")`;

/**
 * Logo silhouette of the brand in a colour, never a new drawing. The drawing itself is set in that colour:
 * printed, a mask becomes a picture with a line at its edge. The mask stays for a logo that is a picture.
 */
export function LogoMask({
  src,
  color,
  className = '',
  style,
}: {
  readonly src: string;
  readonly color: string;
  readonly className?: string;
  readonly style?: CSSProperties;
}) {
  const inked = useInkedLogo(src, color);
  if (inked !== null)
    return (
      // A data: URL drawn here, not a remote picture: next/image has nothing to optimise.
      <img
        src={inked}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={`block object-contain ${className}`}
        style={style}
      />
    );
  const url = cssUrl(src);
  return (
    <span
      aria-hidden="true"
      className={`block ${className}`}
      style={{
        background: color,
        maskImage: url,
        WebkitMaskImage: url,
        maskSize: 'contain',
        WebkitMaskSize: 'contain',
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskPosition: 'center',
        ...style,
      }}
    />
  );
}

/**
 * The logo file the signature repeats: the symbol (favicon variant) when there is one, else the logo in one
 * colour, whose cut-outs are transparent: the silhouette of a logo on a plain tile would be the tile.
 */
export const signatureSource = (view: BrandView): string => {
  const logo = view.logo['mono-black'] ?? view.logo.color;
  return view.signature?.watermark.source === 'symbol' ? (view.logo.favicon ?? logo) : logo;
};

const CORNER_STYLE: Readonly<Record<Corner, CSSProperties>> = {
  'bottom-right': { right: 0, bottom: 0 },
  'top-right': { right: 0, top: 0 },
  'bottom-left': { left: 0, bottom: 0 },
  'top-left': { left: 0, top: 0 },
};

/**
 * Watermark cut by the edge (spec §3.1): `cut` of the shape outside the page, anchored to the corner of
 * the chapter. Height in page heights: 1.4 on covers and dividers, 0.9 elsewhere.
 */
export function Watermark({
  view,
  paint,
  rank,
  height,
}: {
  readonly view: BrandView;
  readonly paint: FramePaint;
  readonly rank: number;
  readonly height: number;
}) {
  const mark = paint.watermark;
  const signature = view.signature;
  if (mark === null || signature === undefined) return null;
  const corner = watermarkCorner(rank);
  const cut = signature.watermark.cut * 100;
  const dx = corner.endsWith('right') ? cut : -cut;
  const dy = corner.startsWith('bottom') ? cut : -cut;
  const full = view.rules.versions?.full;
  const aspect = full === undefined ? 1 : full.widthPx / full.heightPx;
  return (
    <LogoMask
      src={signatureSource(view)}
      color={mark.color}
      className="pointer-events-none absolute"
      style={{
        ...CORNER_STYLE[corner],
        height: `${String(height * 100)}%`,
        aspectRatio: String(Math.min(3, Math.max(0.5, aspect))),
        opacity: mark.opacity,
        transform: `translate(${String(dx)}%, ${String(dy)}%)`,
      }}
    />
  );
}

/** The landmark shape (spec §3.3) in a box of 100; null for a silhouette the logo kit gave no path for. */
export function LandmarkShape({
  landmark,
  color,
  className = '',
  style,
}: {
  readonly landmark: Landmark;
  readonly color: string;
  readonly className?: string;
  readonly style?: CSSProperties;
}) {
  const shape = shapeOf(landmark, color);
  if (shape === null) return null;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      className={className}
      style={{ display: 'block', overflow: 'visible', ...style }}
    >
      {shape}
    </svg>
  );
}

function shapeOf(landmark: Landmark, color: string) {
  switch (landmark.kind) {
    case 'circle':
      return <circle cx={50} cy={50} r={50} fill={color} />;
    case 'square':
      return <rect width={100} height={100} fill={color} />;
    case 'triangle':
      return <polygon points="50,0 100,100 0,100" fill={color} />;
    case 'half-circle':
      return <path d="M0 75 A50 50 0 0 1 100 75 Z" fill={color} />;
    case 'quarter-circle':
      return <path d="M0 100 L0 0 A100 100 0 0 1 100 100 Z" fill={color} />;
    case 'arc':
      return <path d="M8 92 A84 84 0 0 1 92 8" fill="none" stroke={color} strokeWidth={16} />;
    case 'silhouette':
      return landmark.path === undefined ? null : <path d={landmark.path} fill={color} />;
  }
}

/**
 * Tab band on the outer edge (spec §3.4): 1/48 of the width, one sixth of the height, lower with each
 * chapter, so leafing through the PDF shows the tab going down.
 */
export function TabBand({ paint, rank }: { readonly paint: FramePaint; readonly rank: number }) {
  const share = 100 / CHAPTER_IDS.length;
  return (
    <span
      aria-hidden="true"
      data-tab={rank}
      className="pointer-events-none absolute right-0"
      style={{
        width: `${String(100 / 48)}%`,
        height: `${String(share)}%`,
        top: `${String((rank - 1) * share)}%`,
        background: paint.tab,
      }}
    />
  );
}

/** Rank of the chapter the page belongs to, 1 for pages outside the chapters (cover, contents, end). */
export const rankOf = (chapter: (typeof CHAPTER_IDS)[number] | undefined): number =>
  chapter === undefined ? 1 : chapterRank(chapter);

/**
 * The pattern (spec §3.2): the symbol repeated on a fixed cell, by the tiling, scale and rotations of the
 * signature, in one of its two-colour variants. Rotations never apply to a symbol with letters: compose
 * gives none then.
 */
export function PatternField({
  view,
  variant,
  tones,
  cols,
  aspect,
  className = '',
  style,
}: {
  readonly view: BrandView;
  readonly variant: PatternVariant;
  /** Colours drawn instead of the variant's: a tone-on-tone field of a divider or a back cover. */
  readonly tones?: { readonly ink: string; readonly ground: string };
  readonly cols: number;
  /** Width / height of the field, so the cells stay square. */
  readonly aspect: number;
  readonly className?: string;
  readonly style?: CSSProperties;
}) {
  const signature = view.signature;
  if (signature === undefined) return null;
  const { pattern } = signature;
  const cells = patternCells({
    tiling: pattern.tiling,
    rotations: pattern.rotations,
    cols,
    rows: Math.max(1, Math.ceil(cols / aspect)),
  });
  const ink = tones?.ink ?? view.colors[variant.ink];
  const src = signatureSource(view);
  const size = 100 / cols;
  return (
    <div
      aria-hidden="true"
      className={`overflow-hidden ${className}`}
      style={{
        position: 'relative',
        background: tones?.ground ?? view.colors[variant.ground],
        containerType: 'size',
        ...style,
      }}
    >
      {cells.map((cell) => (
        <LogoMask
          key={`${String(cell.col)}-${String(cell.row)}`}
          src={src}
          color={ink}
          className="absolute"
          style={{
            left: `${String((cell.x - 0.5 + (1 - pattern.scale) / 2) * size)}cqw`,
            top: `${String((cell.y - 0.5 + (1 - pattern.scale) / 2) * size)}cqw`,
            width: `${String(pattern.scale * size)}cqw`,
            height: `${String(pattern.scale * size)}cqw`,
            transform: cell.rotation === 0 ? undefined : `rotate(${String(cell.rotation)}deg)`,
          }}
        />
      ))}
    </div>
  );
}
