'use client';

import type { ReactNode, CSSProperties } from 'react';
import { SlotBlock } from '../slot-grid';
import { resolveBlock } from '../slot-layout';
import {
  ChapterTab,
  Folio,
  SheetFrame,
  TEXT_FLOOR,
  formatOf,
  paintOf,
  u,
  type SheetContext,
} from '../sheet';
import { formatDims, isPortraitFormat } from '../page-format';
import type { FramePaint } from '../frames';

// The two ways a signature page (ADR-049) is laid out: blocks on the 12 columns under the title, stacked in
// portrait, or a page drawn edge to edge. Each block carries the name of its slot, so `overrides.blocks`
// moves, scales or hides it like any other.

export const isPortrait = (context: SheetContext): boolean => isPortraitFormat(formatOf(context));

/** Width and height of the page in sheet units. */
export const dimsOf = (context: SheetContext) => formatDims(formatOf(context));

export function KindSheet({
  context,
  rows,
  stacked,
  gap = 2.6,
  children,
}: {
  readonly context: SheetContext;
  /** Row template in landscape, and in portrait where the blocks stack in reading order. */
  readonly rows: string;
  readonly stacked: string;
  readonly gap?: number;
  readonly children: ReactNode;
}) {
  return (
    <SheetFrame context={context} own>
      <div
        className="grid min-h-0 flex-1 grid-cols-12"
        style={{
          gridTemplateRows: isPortrait(context) ? stacked : rows,
          gap: u(gap),
          paddingTop: u(3),
        }}
      >
        {children}
      </div>
    </SheetFrame>
  );
}

/** One block: columns `[first, span]` and row in landscape; full width at `stack` in portrait. */
export function Slot({
  context,
  name,
  at: [column, span],
  row = 1,
  stack,
  className,
  style,
  children,
}: {
  readonly context: SheetContext;
  readonly name: string;
  readonly at: readonly [column: number, span: number];
  /** A row, or a CSS span of rows (`1 / 3`). */
  readonly row?: number | string;
  readonly stack: number;
  readonly className?: string;
  readonly style?: CSSProperties;
  readonly children: ReactNode;
}) {
  const portrait = isPortrait(context);
  const block = resolveBlock(
    portrait ? { column: 1, span: 12 } : { column, span },
    context.blocks?.[name],
  );
  if (block === null) return null;
  return (
    <SlotBlock
      slot={name}
      block={block}
      row={portrait ? stack : row}
      {...(className === undefined ? {} : { className })}
      {...(style === undefined ? {} : { style })}
    >
      {children}
    </SlotBlock>
  );
}

/** A page drawn edge to edge, with its folio over it where the page says it reads. */
export function BleedSheet({
  context,
  foot,
  children,
}: {
  readonly context: SheetContext;
  /** Ink and horizontal run of the foot, in u from each edge; null: no foot (dividers, back cover). */
  readonly foot: { readonly ink: string; readonly left?: number; readonly right?: number } | null;
  readonly children: ReactNode;
}) {
  const paint = paintOf(context);
  return (
    <SheetFrame context={context} bleed>
      <div className="absolute inset-0">{children}</div>
      {foot === null ? null : (
        <Folio
          context={context}
          paint={paint}
          style={{
            position: 'absolute',
            left: u(foot.left ?? 5),
            right: u(foot.right ?? 5),
            bottom: u(3),
            paddingTop: 0,
            color: foot.ink,
          }}
        />
      )}
      <ChapterTab context={context} paint={paint} />
    </SheetFrame>
  );
}

export function Lead({
  children,
  width = 34,
}: {
  readonly children: ReactNode;
  readonly width?: number;
}) {
  return (
    <p
      className="m-0 text-pretty"
      style={{ fontSize: u(1.3), lineHeight: 1.45, maxWidth: `${String(width)}ch` }}
    >
      {children}
    </p>
  );
}

export function Caption({
  children,
  style,
}: {
  readonly children: ReactNode;
  readonly style?: CSSProperties;
}) {
  return (
    <span
      className="block text-pretty"
      style={{ fontSize: u(TEXT_FLOOR.caption + 0.05), lineHeight: 1.35, ...style }}
    >
      {children}
    </span>
  );
}

/** Rules of the page, one a line, separated by hairlines. */
export function Rules({ items, ink }: { readonly items: readonly string[]; readonly ink: string }) {
  return (
    <ul className="m-0 list-none p-0">
      {items.map((item) => (
        <li
          key={item}
          className="border-t text-pretty"
          style={{
            borderColor: `color-mix(in oklch, ${ink} 22%, transparent)`,
            fontSize: u(TEXT_FLOOR.body),
            lineHeight: 1.4,
            padding: `${u(0.7)} 0`,
          }}
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

export const mixed = (ink: string, percent: number, over = 'transparent'): string =>
  `color-mix(in oklch, ${ink} ${String(percent)}%, ${over})`;

/** Tone-on-tone pair of a frame: its watermark colour over its paper. */
export const toneOf = (paint: FramePaint): string =>
  paint.watermark === null
    ? mixed(paint.ink, 12, paint.paper)
    : mixed(paint.watermark.color, paint.watermark.opacity * 100, paint.paper);
