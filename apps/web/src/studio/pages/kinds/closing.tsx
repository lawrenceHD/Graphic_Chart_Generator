'use client';

import { PatternField, Watermark } from '../signature';
import { PlacedSlot } from '../slot-grid';
import { groundFor, markOn } from '../art/mark';
import { LogoImage, TEXT_FLOOR, layoutOf, paintOf, u, type SheetContext } from '../sheet';
import { BleedSheet, dimsOf, isPortrait, toneOf } from './shell';

// Back cover (spec §5 p. 32), the mirror of the cover: the watermark with a small logo, or the pattern edge
// to edge with the logo on a plain block.

export function Closing({ context: given }: { readonly context: SheetContext }) {
  const { view, blocks, words, year } = given;
  const { paper } = paintOf(given);
  const ground = groundFor(view, paper);
  const context = ground === paper ? given : { ...given, background: ground };
  const paint = paintOf(context);
  const portrait = isPortrait(context);
  const { width, height } = dimsOf(context);
  const variant = view.signature?.pattern.variants[0];
  const patterned = layoutOf(context).composition === 'b' && variant !== undefined;
  const block = { w: portrait ? 44 : 42, h: 26 };
  const meta = (
    <div style={{ color: paint.ink, fontSize: u(TEXT_FLOOR.body + 0.1), lineHeight: 1.45 }}>
      <p className="m-0" style={{ fontWeight: 600 }}>
        {view.name}
      </p>
      <p className="m-0">
        {words.guideline}, {words.edition(year).toLocaleLowerCase(view.language)}
      </p>
    </div>
  );
  return (
    <BleedSheet context={context} foot={null}>
      <span hidden data-ground={ground} />
      <PlacedSlot
        blocks={blocks}
        slot="pattern"
        defaults={{ column: 1, span: 12 }}
        className="overflow-hidden"
        style={{ inset: 0 }}
      >
        {patterned ? (
          <PatternField
            view={view}
            variant={variant}
            tones={{ ink: toneOf(paint), ground: paint.paper }}
            cols={portrait ? 6 : 8}
            aspect={width / height}
            className="size-full"
          />
        ) : (
          <Watermark view={view} paint={paint} rank={1} height={1.3} />
        )}
      </PlacedSlot>
      {patterned ? (
        <div
          className="absolute"
          style={{
            left: 0,
            bottom: 0,
            width: u(block.w),
            height: u(block.h),
            background: paint.paper,
          }}
        />
      ) : null}
      <PlacedSlot
        blocks={blocks}
        slot="logo"
        defaults={{ column: 1, span: 4 }}
        style={
          patterned
            ? { left: u(5), bottom: u(12), width: u(28), height: u(9.5) }
            : { left: u(5), top: u(6), width: u(34), height: u(14) }
        }
      >
        <LogoImage
          src={markOn(view, ground)}
          alt={view.name}
          className="size-full object-left-top"
        />
      </PlacedSlot>
      <PlacedSlot
        blocks={blocks}
        slot="meta"
        defaults={{ column: 1, span: 5 }}
        style={{ left: u(5), bottom: u(5) }}
      >
        {meta}
      </PlacedSlot>
    </BleedSheet>
  );
}
