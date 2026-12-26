'use client';

import type { ReactNode } from 'react';
import type { OutlineEntry } from '../section';
import { chapterFolio } from '../layout';
import { PageHeading } from '../heading';
import { PatternField, Watermark, rankOf } from '../signature';
import { PlacedSlot } from '../slot-grid';
import { TEXT_FLOOR, layoutOf, paintOf, u, type SheetContext } from '../sheet';
import { BleedSheet, dimsOf, isPortrait, mixed, toneOf } from './shell';
import { pageTitle } from './kind-scenes';

// Chapter opening (spec §3.5 and §5 p. 3): a figure as tall as the page, cut by the edge, the title and the
// pages of the chapter with their folio. Three compositions alternate through the charter.

/** The pages of the chapter after its divider, as the reader finds them. */
function chapterPages(context: SheetContext) {
  const outline: readonly OutlineEntry[] = context.view.outline ?? [];
  const { chapter } = layoutOf(context);
  if (chapter === undefined) return [];
  return outline.flatMap((entry, index) =>
    entry.layout?.chapter === chapter && entry.layout.kind !== 'divider'
      ? [
          {
            folio: chapterFolio(outline, index + 1) ?? '',
            title: pageTitle(context.view, index + 1, entry.title),
          },
        ]
      : [],
  );
}

function ChapterList({ context, ink }: { readonly context: SheetContext; readonly ink: string }) {
  return (
    <ol className="m-0 list-none p-0">
      {chapterPages(context).map((page) => (
        <li
          key={page.folio}
          className="flex items-baseline border-t"
          style={{
            borderColor: mixed(ink, 34),
            gap: u(1.6),
            padding: `${u(0.62)} 0`,
            fontSize: u(TEXT_FLOOR.body + 0.12),
            lineHeight: 1.3,
          }}
        >
          <span className="tabular shrink-0" style={{ width: u(3.4) }}>
            {page.folio}
          </span>
          <span className="min-w-0">{page.title}</span>
        </li>
      ))}
    </ol>
  );
}

export function Divider({ context }: { readonly context: SheetContext }) {
  const { view, blocks } = context;
  const layout = layoutOf(context);
  const paint = paintOf(context);
  const portrait = isPortrait(context);
  const { width, height } = dimsOf(context);
  const rank = rankOf(layout.chapter);
  const composition = layout.composition ?? 'a';
  const { display } = view.pairing;
  // The figure is sized by the height of the page (spec §4.2), less on a narrow page so that both digits stay.
  const figure = Math.min(height * 0.62, width * 0.62);
  const variant = view.signature?.pattern.variants[0];
  const tones = { ink: toneOf(paint), ground: paint.paper };
  const title = (size: number, max: number): ReactNode => (
    <PageHeading
      level={2}
      className="m-0 text-balance"
      style={{
        fontFamily: display.css,
        fontSize: u(size),
        fontWeight: 700,
        letterSpacing: '-0.035em',
        lineHeight: 0.96,
        maxWidth: u(max),
        color: paint.ink,
      }}
    >
      {context.title}
    </PageHeading>
  );
  const digits = (color: string, outlined = false): ReactNode => (
    <span
      aria-hidden="true"
      className="tabular block"
      style={{
        fontFamily: display.css,
        fontSize: u(figure),
        fontWeight: 700,
        letterSpacing: '-0.05em',
        lineHeight: 0.74,
        ...(outlined
          ? {
              color: paint.paper,
              WebkitTextStroke: `${u(0.42)} ${paint.ink}`,
              paintOrder: 'stroke fill',
            }
          : { color }),
      }}
    >
      {String(rank).padStart(2, '0')}
    </span>
  );
  const size = portrait ? 6.4 : 7.6;

  if (composition === 'c' && variant !== undefined) {
    const split = portrait ? { top: '46%', left: 0 } : { top: 0, left: '42%' };
    return (
      <BleedSheet context={context} foot={null}>
        <div className="absolute right-0 bottom-0" style={{ ...split, background: paint.paper }}>
          <PatternField
            view={view}
            variant={variant}
            tones={tones}
            cols={portrait ? 7 : 6}
            aspect={portrait ? width / (height * 0.54) : (width * 0.58) / height}
            className="absolute inset-0"
          />
        </div>
        <PlacedSlot
          blocks={blocks}
          slot="title"
          defaults={{ column: 1, span: 5 }}
          style={{ left: u(5), top: u(6), width: u(portrait ? width - 10 : width * 0.42 - 8) }}
        >
          {title(portrait ? 6.4 : 5.8, portrait ? 52 : 34)}
          <div style={{ marginTop: u(4) }}>
            <ChapterList context={context} ink={paint.ink} />
          </div>
        </PlacedSlot>
        <PlacedSlot
          blocks={blocks}
          slot="number"
          defaults={{ column: 6, span: 7 }}
          style={{ right: u(portrait ? 5 : 6), bottom: u(6) }}
        >
          {digits(paint.ink, true)}
        </PlacedSlot>
      </BleedSheet>
    );
  }

  const mirrored = composition === 'b';
  return (
    <BleedSheet context={context} foot={null}>
      <PlacedSlot
        blocks={blocks}
        slot="watermark"
        defaults={{ column: 1, span: 12 }}
        className="inset-0 overflow-hidden"
        style={{}}
      >
        <Watermark view={view} paint={paint} rank={rank} height={portrait ? 0.8 : 1.2} />
      </PlacedSlot>
      <PlacedSlot
        blocks={blocks}
        slot="number"
        defaults={mirrored ? { column: 6, span: 7 } : { column: 1, span: 7 }}
        style={
          mirrored
            ? { right: u(-figure * 0.13), top: u(portrait ? height * 0.34 : 5) }
            : { left: u(3.4), bottom: u(-figure * 0.11) }
        }
      >
        {digits(paint.ink)}
      </PlacedSlot>
      <PlacedSlot
        blocks={blocks}
        slot="title"
        defaults={{ column: 1, span: 8 }}
        style={
          mirrored
            ? { left: u(5), bottom: u(6), width: u(portrait ? width - 10 : 40) }
            : { left: u(5), right: u(5), top: u(6) }
        }
      >
        {mirrored ? (
          <>
            {title(size, portrait ? 56 : 42)}
            <div style={{ marginTop: u(3), width: u(portrait ? 40 : 34) }}>
              <ChapterList context={context} ink={paint.ink} />
            </div>
          </>
        ) : (
          title(size, portrait ? 56 : 66)
        )}
      </PlacedSlot>
      {mirrored ? null : (
        <div
          className="absolute"
          style={{
            right: u(7),
            width: u(portrait ? width - 14 : 32),
            ...(portrait ? { top: u(22) } : { bottom: u(6) }),
          }}
        >
          <ChapterList context={context} ink={paint.ink} />
        </div>
      )}
    </BleedSheet>
  );
}
