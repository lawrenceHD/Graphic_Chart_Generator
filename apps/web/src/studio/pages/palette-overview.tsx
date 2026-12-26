'use client';

import type { CSSProperties, ReactNode } from 'react';
import { buildScale, cmykOf, contrastRatio, inkOn, rgbOf } from '../../brand/color';
import type { BrandView, ColorRole } from '../workspace/brand-view';
import { SECTION_WORDS } from './section-words';
import { PlacedSlot } from './slot-grid';
import {
  ChapterTab,
  Folio,
  SheetFrame,
  SheetTitle,
  TEXT_FLOOR,
  formatOf,
  layoutOf,
  paintOf,
  u,
  type SheetContext,
} from './sheet';
import { formatDims, isPortraitFormat } from './page-format';
import { moodOf } from './art/mood';

// The palette (spec §5 p. 15): the colours set edge to edge, each with the area of its role, the primary
// first and by far. Every colour of the logo is here with its values, the ones without a role included.

/** The values a producer copies: one line each, tabular. */
export function ColourValues({
  hex,
  language,
}: {
  readonly hex: string;
  readonly language: BrandView['language'];
}) {
  const words = SECTION_WORDS[language].palette;
  const rows = [
    ['HEX', hex],
    [words.rgb, rgbOf(hex).join(' ')],
    [words.cmyk, cmykOf(hex).join(' ')],
  ] as const;
  return (
    <dl
      className="tabular m-0 grid"
      style={{
        gridTemplateColumns: 'auto 1fr',
        columnGap: u(0.8),
        rowGap: u(0.15),
        fontSize: u(TEXT_FLOOR.caption + 0.05),
        lineHeight: 1.4,
      }}
    >
      {rows.map(([name, value]) => (
        <div key={name} className="contents">
          <dt>{name}</dt>
          <dd className="m-0 whitespace-nowrap">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const shareNote = (view: BrandView, role: ColorRole): string | null => {
  const share = view.shares?.[role];
  return share === undefined
    ? null
    : SECTION_WORDS[view.language].palette.share(Math.round(share * 100));
};

function Field({
  context,
  role,
  style,
  children,
}: {
  readonly context: SheetContext;
  readonly role: ColorRole;
  readonly style?: CSSProperties;
  readonly children?: ReactNode;
}) {
  const { view, words } = context;
  const hex = view.colors[role];
  const ink = inkOn(hex);
  const note = shareNote(view, role);
  // A neutral as light as the paper keeps its outline.
  const edge = contrastRatio(hex, paintOf(context).paper) < 1.1;
  return (
    <div
      className="flex min-h-0 min-w-0 flex-col justify-between overflow-hidden"
      style={{
        background: hex,
        color: ink,
        padding: `${u(2)} ${u(2.2)}`,
        gap: u(1),
        ...(edge
          ? { boxShadow: `inset 0 0 0 1px color-mix(in oklch, ${ink} 16%, transparent)` }
          : {}),
        ...style,
      }}
    >
      {children}
      <div>
        <p
          className="m-0"
          style={{
            fontFamily: view.pairing.display.css,
            fontSize: u(2),
            fontWeight: 600,
            lineHeight: 1.15,
          }}
        >
          {words.roles[role]}
        </p>
        <p
          className="m-0 text-pretty"
          style={{ fontSize: u(TEXT_FLOOR.body), lineHeight: 1.35, marginTop: u(0.3) }}
        >
          {words.usage[role]}
        </p>
        {note === null ? null : (
          <p
            className="m-0"
            style={{ fontSize: u(TEXT_FLOOR.caption + 0.05), lineHeight: 1.35, marginTop: u(0.2) }}
          >
            {note}
          </p>
        )}
      </div>
      <ColourValues hex={hex} language={view.language} />
    </div>
  );
}

function Scale({ hex }: { readonly hex: string }) {
  return (
    <div className="flex">
      {buildScale(hex).map((step) => (
        <span
          key={step.step}
          className="tabular flex-1"
          style={{
            background: step.hex,
            color: inkOn(step.hex),
            height: u(4),
            padding: `${u(0.4)} ${u(0.4)}`,
            fontSize: u(TEXT_FLOOR.caption),
            lineHeight: 1,
          }}
        >
          {step.step}
        </span>
      ))}
    </div>
  );
}

const GAP = 1.2;
/** Width the three lines of values need, alone and with their colour beside them. */
const CELL = 9.5;
const CELL_BESIDE = 13;

/** How the other colours are set in `room` units of width: one row, or several with the values beside. */
export function othersIn(
  count: number,
  room: number,
): { readonly across: number; readonly beside: boolean; readonly height: number } {
  const fitting = (cell: number) => Math.max(1, Math.floor((room + GAP) / (cell + GAP)));
  if (count <= fitting(CELL)) {
    // A few colours keep the measure of a swatch instead of stretching over the page.
    return { across: Math.max(count, Math.min(5, fitting(CELL))), beside: false, height: 13.5 };
  }
  const across = Math.min(fitting(CELL_BESIDE), Math.ceil(count / 2));
  const rows = Math.ceil(count / across);
  return { across, beside: true, height: 4.4 + rows * 4.8 + (rows - 1) * GAP };
}

/** The other colours of the logo: smaller, equal, with the same values. */
function Others({
  context,
  across,
  beside,
}: {
  readonly context: SheetContext;
  readonly across: number;
  readonly beside: boolean;
}) {
  const { view } = context;
  return (
    <div className="flex h-full flex-col" style={{ gap: u(0.9) }}>
      <p className="m-0" style={{ fontSize: u(TEXT_FLOOR.body), fontWeight: 600 }}>
        {SECTION_WORDS[view.language].palette.others}
      </p>
      <ul
        className="m-0 grid min-h-0 flex-1 list-none p-0"
        style={{ gridTemplateColumns: `repeat(${String(across)}, minmax(0, 1fr))`, gap: u(GAP) }}
      >
        {view.extra.map((hex) => (
          <li
            key={hex}
            className={beside ? 'flex min-h-0 items-start' : 'flex min-h-0 flex-col'}
            style={{ gap: u(beside ? 0.8 : 0.6) }}
          >
            <span
              className={beside ? 'shrink-0' : 'min-h-0 flex-1'}
              style={{
                background: hex,
                ...(beside ? { width: u(2.8), height: u(4.6) } : { minHeight: u(3) }),
              }}
            />
            <ColourValues hex={hex} language={view.language} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PaletteOverview({ context }: { readonly context: SheetContext }) {
  const { view, words, blocks } = context;
  const format = formatOf(context);
  const portrait = isPortraitFormat(format);
  const { width, height } = formatDims(format);
  const paint = paintOf(context);
  const primary = view.colors.primary;
  const onPrimary = inkOn(primary);
  const composition =
    layoutOf(context).composition ?? (moodOf(view.tone.axes) === 'strict' ? 'a' : 'b');
  // a: the primary holds the left of the page from top to bottom; b (and portrait): its upper half.
  const vertical = composition === 'a' && !portrait;
  const main = vertical ? { width: width * 0.46, height } : { width, height: height * 0.46 };
  const foot = 8;
  const side = { w: width - main.width, h: height - foot };
  const extras = view.extra.length;
  const others = othersIn(extras, vertical ? side.w - 7.2 : width - 10);
  // The page of the vertical composition is narrower and taller: its strip breathes a little more.
  const strip = extras === 0 ? 0 : others.height + (vertical ? 1.6 : 0);
  const rest = vertical
    ? { left: main.width, top: 0, width: side.w, height: side.h }
    : { left: 0, top: main.height, width, height: height - main.height - foot };
  return (
    <SheetFrame context={context} bleed>
      <PlacedSlot
        blocks={blocks}
        slot="swatches"
        defaults={{ column: 1, span: 12 }}
        style={{ inset: 0 }}
      >
        <div
          className="absolute left-0 top-0 flex flex-col justify-end"
          style={{
            width: u(main.width),
            height: u(main.height),
            background: primary,
            color: onPrimary,
            padding: `${u(4.2)} ${u(5)} ${u(vertical ? 8 : 2.6)}`,
          }}
        >
          <div className="flex items-end justify-between" style={{ gap: u(3) }}>
            <div>
              <p
                className="m-0"
                style={{
                  fontFamily: view.pairing.display.css,
                  fontSize: u(3),
                  fontWeight: 600,
                  lineHeight: 1.1,
                }}
              >
                {words.roles.primary}
              </p>
              <p className="m-0" style={{ fontSize: u(TEXT_FLOOR.body), lineHeight: 1.4 }}>
                {words.usage.primary}
              </p>
              {shareNote(view, 'primary') === null ? null : (
                <p
                  className="m-0"
                  style={{ fontSize: u(TEXT_FLOOR.caption + 0.05), lineHeight: 1.4 }}
                >
                  {shareNote(view, 'primary')}
                </p>
              )}
            </div>
            <ColourValues hex={primary} language={view.language} />
          </div>
          <div style={{ marginTop: u(1.6) }}>
            <Scale hex={primary} />
          </div>
        </div>
        <div
          className="absolute grid"
          style={{
            left: u(rest.left),
            top: u(rest.top),
            width: u(rest.width),
            height: u(rest.height),
            gridTemplateRows: `minmax(0, 1fr)${strip === 0 ? '' : ` ${u(strip)}`}`,
          }}
        >
          <div
            className="grid min-h-0"
            style={
              vertical
                ? {
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gridTemplateRows: 'minmax(0, 1.05fr) minmax(0, 1fr)',
                  }
                : { gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1.1fr) minmax(0, 1.1fr)' }
            }
          >
            <Field
              context={context}
              role="accent"
              style={vertical ? { gridColumn: '1 / -1' } : { paddingLeft: u(5) }}
            />
            <Field context={context} role="neutralLight" />
            <Field context={context} role="neutralDark" />
          </div>
          {strip === 0 ? null : (
            <div
              style={{
                padding: vertical ? `${u(1.6)} ${u(5)} 0 ${u(2.2)}` : `${u(1.4)} ${u(5)} 0`,
                color: paint.ink,
              }}
            >
              <Others context={context} across={others.across} beside={others.beside} />
            </div>
          )}
        </div>
      </PlacedSlot>
      <PlacedSlot
        blocks={blocks}
        slot="lead"
        defaults={{ column: 1, span: 5 }}
        style={{
          left: u(5),
          top: u(4.2),
          width: u(vertical ? main.width - 9 : portrait ? width - 10 : 60),
          color: onPrimary,
        }}
      >
        <SheetTitle context={context} />
        <p
          className="m-0 text-pretty"
          style={{ fontSize: u(1.3), lineHeight: 1.45, marginTop: u(1.6), maxWidth: '40ch' }}
        >
          {words.lead.palette}
        </p>
      </PlacedSlot>
      <PlacedSlot
        blocks={blocks}
        slot="aside"
        defaults={{ column: 7, span: 5 }}
        style={{
          left: u(vertical ? main.width + 2.2 : 34),
          bottom: u(3),
          color: paint.ink,
          fontSize: u(TEXT_FLOOR.caption),
        }}
      >
        {words.palette.cmykNote} {portrait ? '' : SECTION_WORDS[view.language].palette.pantone}
      </PlacedSlot>
      <Folio
        context={context}
        paint={paint}
        {...(vertical ? { nameInk: onPrimary } : {})}
        style={{
          position: 'absolute',
          left: u(5),
          right: u(5),
          bottom: u(3),
          paddingTop: 0,
          color: paint.ink,
        }}
      />
      <ChapterTab context={context} paint={paint} />
    </SheetFrame>
  );
}
