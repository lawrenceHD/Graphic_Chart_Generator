'use client';

import type { PageType } from '@app/contracts';
import type { BlockOverrides } from '@app/document';
import type { CSSProperties, ReactNode } from 'react';
import { GRID_COLUMNS } from '@app/document';
import type { SheetContext } from './sheet';
import {
  gridColumn,
  rankRows,
  resolveBlock,
  type Placement,
  type ResolvedBlock,
} from './slot-layout';
import { TEXT_FLOOR, u } from './units';

// The slot of each type that the content of a sheet (what SheetFrame receives as children) stands for;
// the sheet's `lead` and `aside` are the slots of those names. A page with several content blocks names
// the right one (`slot` of SheetFrame), e.g. the glyph pages of typography.
export const MAIN_SLOT: Readonly<Record<PageType, string>> = {
  cover: 'title',
  manifesto: 'statement',
  logo: 'logo',
  'clear-space': 'diagram',
  'do-dont': 'do',
  palette: 'swatches',
  contrast: 'pairs',
  typography: 'scale',
  'tone-of-voice': 'axes',
  mockup: 'scene',
  tokens: 'code',
};

type UnitStyle = CSSProperties & Record<'--u', string>;

/**
 * Sizes are multiples of --u (sheet.tsx): the block's scale redefines --u from the page's own unit
 * (--u-page, since a custom property cannot refer to itself), so everything inside resizes together.
 */
export function scaleStyle(scale: number): CSSProperties {
  if (scale === 1) return {};
  const style: UnitStyle = { '--u': `calc(var(--u-page) * ${String(scale)})` };
  return style;
}

/** A block of the 12-column grid of a sheet. */
export function SlotBlock({
  slot,
  block,
  row,
  className = '',
  style,
  children,
}: {
  readonly slot: string;
  readonly block: ResolvedBlock;
  /** Grid row: 1 in a single-row grid, the stacking rank in portrait. */
  readonly row: number | string;
  readonly className?: string;
  readonly style?: CSSProperties;
  readonly children: ReactNode;
}) {
  return (
    <div
      data-slot={slot}
      className={`min-h-0 min-w-0 ${className}`}
      style={{
        gridColumn: gridColumn(block),
        gridRow: String(row),
        ...(block.order === null ? {} : { order: block.order }),
        ...scaleStyle(block.scale),
        ...style,
      }}
    >
      {children}
    </div>
  );
}

const percent = (columns: number): string => `${String((columns / GRID_COLUMNS) * 100)}%`;

/**
 * A block laid out in absolute coordinates (full-bleed pages: the cover, the logo pages). Without an
 * override it keeps `style` as drawn; an override moves it onto the grid columns (left and width), reads
 * its order as z-index, hides it, and scales it from the corner it is anchored to.
 */
export function PlacedSlot({
  blocks,
  slot,
  defaults,
  style,
  className = '',
  children,
}: {
  readonly blocks: BlockOverrides | undefined;
  readonly slot: string;
  /** Where the archetype puts the block, in grid columns. */
  readonly defaults: Placement;
  readonly style: CSSProperties;
  readonly className?: string;
  readonly children: ReactNode;
}) {
  const override = blocks?.[slot];
  const block = resolveBlock(defaults, override);
  if (block === null) return null;
  const moved = override?.column !== undefined || override?.span !== undefined;
  const origin = `${style.right === undefined ? 'left' : 'right'} ${style.bottom === undefined ? 'top' : 'bottom'}`;
  return (
    <div
      data-slot={slot}
      className={`absolute ${className}`}
      style={{
        ...style,
        ...(moved
          ? { left: percent(block.column - 1), width: percent(block.span), right: 'auto' }
          : {}),
        ...(block.order === null ? {} : { zIndex: block.order + 1 }),
        ...(block.scale === 1
          ? {}
          : { transform: `scale(${String(block.scale)})`, transformOrigin: origin }),
      }}
    >
      {children}
    </div>
  );
}

/**
 * A block in the flow of its parent (a flex column of the cover): hidden, scaled and reordered by its
 * override. Its column and span do not apply: the parent decides the width.
 */
export function InlineSlot({
  blocks,
  slot,
  className = '',
  style,
  children,
}: {
  readonly blocks: BlockOverrides | undefined;
  readonly slot: string;
  readonly className?: string;
  readonly style?: CSSProperties;
  readonly children: ReactNode;
}) {
  const block = resolveBlock({ column: 1, span: GRID_COLUMNS }, blocks?.[slot]);
  if (block === null) return null;
  return (
    <div
      data-slot={slot}
      className={className}
      style={{
        ...(block.order === null ? {} : { order: block.order }),
        ...scaleStyle(block.scale),
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function Lead({ children }: { readonly children: ReactNode }) {
  return (
    <p
      className="m-0 text-pretty"
      style={{ fontSize: u(TEXT_FLOOR.body), lineHeight: 1.55, opacity: 0.78, maxWidth: '30ch' }}
    >
      {children}
    </p>
  );
}

/**
 * The 12-column grid of a sheet and its three blocks: the lead sentence, the content and the aside. The
 * archetype puts the lead and the aside in the left 3 columns (2 when `wide`) and the content in the rest
 * (all 12 when neither is visible); in portrait the blocks stack, the overridden order giving the rows.
 * `overrides.blocks` moves, stretches, scales or hides each of them within the grid.
 */
export function SlotGrid({
  context,
  portrait,
  lead,
  aside,
  wide,
  slot,
  children,
}: {
  readonly context: SheetContext;
  readonly portrait: boolean;
  readonly lead: string | undefined;
  readonly aside: ReactNode;
  readonly wide: boolean;
  readonly slot: string;
  readonly children: ReactNode;
}) {
  const overrides = context.blocks;
  const side = wide ? 2 : 3;
  const sidePlace: Placement = { column: 1, span: portrait ? GRID_COLUMNS : side };
  const leadBlock = lead === undefined ? null : resolveBlock(sidePlace, overrides?.lead);
  const asideBlock = aside === undefined ? null : resolveBlock(sidePlace, overrides?.aside);
  const beside = leadBlock !== null || asideBlock !== null;
  const mainPlace: Placement =
    portrait || !beside
      ? { column: 1, span: GRID_COLUMNS }
      : { column: side + 1, span: GRID_COLUMNS - side };
  const mainBlock = resolveBlock(mainPlace, overrides?.[slot]);
  const rows = rankRows(
    [
      leadBlock === null ? null : { slot: 'lead', order: leadBlock.order },
      asideBlock === null ? null : { slot: 'aside', order: asideBlock.order },
      mainBlock === null ? null : { slot, order: mainBlock.order },
    ].filter((entry) => entry !== null),
  );
  const row = (name: string): number => (portrait ? (rows.get(name) ?? 1) : 1);
  const template = portrait
    ? [...rows.entries()]
        .sort((a, b) => a[1] - b[1])
        .map(([name]) => (name === slot ? 'minmax(0,1fr)' : 'auto'))
        .join(' ')
    : 'minmax(0,1fr)';
  return (
    <div
      className="grid min-h-0 flex-1 grid-cols-12"
      style={{
        gridTemplateRows: template,
        gap: u(portrait ? 2.4 : 2.6),
        paddingTop: u(portrait ? 2.6 : 3.2),
      }}
    >
      {leadBlock === null ? null : (
        <SlotBlock slot="lead" block={leadBlock} row={row('lead')} style={{ alignSelf: 'start' }}>
          <Lead>{lead}</Lead>
        </SlotBlock>
      )}
      {asideBlock === null ? null : (
        <SlotBlock
          slot="aside"
          block={asideBlock}
          row={row('aside')}
          style={{ alignSelf: portrait ? 'start' : 'end', paddingTop: u(portrait ? 0 : 2) }}
        >
          {aside}
        </SlotBlock>
      )}
      {mainBlock === null ? null : (
        <SlotBlock slot={slot} block={mainBlock} row={row(slot)} className="relative">
          {children}
        </SlotBlock>
      )}
    </div>
  );
}
