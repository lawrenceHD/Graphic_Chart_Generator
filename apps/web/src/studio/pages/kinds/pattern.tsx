'use client';

import type { PatternVariant } from '@app/document';
import { PatternField, signatureSource, LogoMask } from '../signature';
import { PlacedSlot } from '../slot-grid';
import { SheetTitle, TEXT_FLOOR, layoutOf, paintOf, u, type SheetContext } from '../sheet';
import { KIND_WORDS } from './kind-words';
import { BleedSheet, Caption, Lead, dimsOf, isPortrait, mixed } from './shell';

// The pattern (spec §3.2 and §5 p. 22): shown at the scale it is used, edge to edge, then its cell with its
// margin and the colour pairs it may take.

function Cell({ context, ink }: { readonly context: SheetContext; readonly ink: string }) {
  const { view } = context;
  const words = KIND_WORDS[view.language].pattern;
  const pattern = view.signature?.pattern;
  if (pattern === undefined) return null;
  const guide = mixed(ink, 60);
  const inset = `${String(((1 - pattern.scale) / 2) * 100)}%`;
  return (
    <div className="flex items-end" style={{ gap: u(1.4) }}>
      <div
        className="relative shrink-0"
        style={{ width: u(11), height: u(11), border: `1px solid ${guide}` }}
      >
        <span className="absolute" style={{ inset, border: `1px dashed ${guide}` }} />
        <LogoMask src={signatureSource(view)} color={ink} className="absolute" style={{ inset }} />
      </div>
      <div>
        <Caption style={{ fontSize: u(TEXT_FLOOR.body), fontWeight: 600 }}>{words.cell}</Caption>
        <Caption>{words.gap(Math.round(pattern.gap * 100))}</Caption>
      </div>
    </div>
  );
}

function Variants({
  context,
  variants,
}: {
  readonly context: SheetContext;
  readonly variants: readonly PatternVariant[];
}) {
  const { view, words: sheet } = context;
  const words = KIND_WORDS[view.language].pattern;
  return (
    <div>
      <Caption style={{ fontSize: u(TEXT_FLOOR.body), fontWeight: 600, marginBottom: u(0.8) }}>
        {words.variants}
      </Caption>
      <div className="flex" style={{ gap: u(1) }}>
        {variants.map((variant) => (
          <div key={`${variant.ink}-${variant.ground}`} style={{ width: u(9.4) }}>
            <PatternField
              view={view}
              variant={variant}
              cols={3}
              aspect={1}
              className="w-full"
              style={{ height: u(9.4) }}
            />
            <Caption style={{ marginTop: u(0.5) }}>
              {sheet.roles[variant.ink]} / {sheet.roles[variant.ground]}
            </Caption>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Pattern({ context }: { readonly context: SheetContext }) {
  const { view, blocks } = context;
  const words = KIND_WORDS[view.language].pattern;
  const paint = paintOf(context);
  const portrait = isPortrait(context);
  const { width, height } = dimsOf(context);
  const variants = view.signature?.pattern.variants ?? [];
  // The field takes a pair whose ground is not the paper of the page, so that the cut shows.
  const main =
    variants.find((variant) => view.colors[variant.ground] !== paint.paper) ?? variants[0];
  if (main === undefined) return null;
  const diagonal = layoutOf(context).composition === 'b' && !portrait;
  const share = portrait ? 1 : 0.6;
  return (
    <BleedSheet
      context={context}
      foot={{ ink: paint.ink, right: portrait ? 5 : width * share + 4 }}
    >
      <PlacedSlot
        blocks={blocks}
        slot="pattern"
        defaults={{ column: 6, span: 7 }}
        style={
          portrait
            ? { left: 0, right: 0, top: 0, height: '48%' }
            : { right: 0, top: 0, bottom: 0, width: `${String(share * 100)}%` }
        }
      >
        <div
          className="size-full"
          style={diagonal ? { clipPath: 'polygon(17% 0, 100% 0, 100% 100%, 0 100%)' } : undefined}
        >
          <PatternField
            view={view}
            variant={main}
            cols={portrait ? 6 : 5}
            aspect={portrait ? width / (height * 0.48) : (width * share) / height}
            className="size-full"
          />
        </div>
      </PlacedSlot>
      <PlacedSlot
        blocks={blocks}
        slot="lead"
        defaults={{ column: 1, span: 5 }}
        style={{
          left: u(5),
          top: u(portrait ? height * 0.48 + 5 : 4.2),
          width: u(portrait ? width - 10 : 32),
          color: paint.ink,
        }}
      >
        <SheetTitle context={context} />
        <div style={{ marginTop: u(2.4) }}>
          <Lead width={30}>{words.lead}</Lead>
          <Caption style={{ marginTop: u(1), maxWidth: '38ch' }}>{words.rule}</Caption>
        </div>
      </PlacedSlot>
      <PlacedSlot
        blocks={blocks}
        slot="cell"
        defaults={{ column: 1, span: 4 }}
        style={
          portrait
            ? { right: u(5), bottom: u(8), color: paint.ink }
            : { left: u(5), bottom: u(26), color: paint.ink }
        }
      >
        <Cell context={context} ink={paint.ink} />
      </PlacedSlot>
      <PlacedSlot
        blocks={blocks}
        slot="variants"
        defaults={{ column: 1, span: 4 }}
        style={{ left: u(5), bottom: u(8), color: paint.ink }}
      >
        <Variants context={context} variants={variants} />
      </PlacedSlot>
    </BleedSheet>
  );
}
