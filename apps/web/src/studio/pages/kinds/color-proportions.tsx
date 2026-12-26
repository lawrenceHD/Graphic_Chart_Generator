'use client';

import { hexToOklch, inkOn } from '../../../brand/color';
import { shorten, type BrandView, type ColorRole } from '../../workspace/brand-view';
import { markOn, readsOn } from '../art/mark';
import { PlacedSlot } from '../slot-grid';
import { LogoImage, SheetTitle, TEXT_FLOOR, layoutOf, u, type SheetContext } from '../sheet';
import { KIND_WORDS } from './kind-words';
import { BleedSheet, Caption, Lead, dimsOf, isPortrait } from './shell';

// 60/30/10 (spec §5 p. 16): the page itself is cut in the proportions it teaches, edge to edge, then the
// same ratio is applied to a poster. A saturated primary is the 30, a quiet one can hold the 60.

const SATURATED = 0.15;
const SHARES = [60, 30, 10] as const;

export function proportionRoles(view: BrandView): readonly [ColorRole, ColorRole, ColorRole] {
  return hexToOklch(view.colors.primary).C > SATURATED
    ? ['neutralLight', 'primary', 'accent']
    : ['primary', 'neutralLight', 'accent'];
}

/** A poster of 100 × 140 whose three areas measure 60, 30 and 10 % of its surface. */
function Poster({
  view,
  roles,
}: {
  readonly view: BrandView;
  readonly roles: readonly [ColorRole, ColorRole, ColorRole];
}) {
  const [field, band, spot] = roles.map((role) => view.colors[role]);
  if (field === undefined || band === undefined || spot === undefined) return null;
  const mission = view.mission.trim();
  const text = mission === '' ? view.name : shorten(mission, 58);
  // The logo leads on the field; a logo in its colours only, lost on it, takes the band and the text the field.
  const led = readsOn(view, field);
  const ground = led ? field : band;
  const logo = (
    <LogoImage
      src={markOn(view, ground)}
      className={led ? 'absolute object-left' : 'size-full object-left'}
      {...(led ? { style: { left: '9%', top: '9%', width: '54%', height: '36%' } } : {})}
    />
  );
  const line = (
    <p
      className="m-0 text-balance"
      style={{
        fontFamily: view.pairing.display.css,
        fontSize: u(led ? 1.7 : 2.1),
        fontWeight: 600,
        lineHeight: 1.15,
      }}
    >
      {text}
    </p>
  );
  return (
    <div
      className="relative size-full overflow-hidden"
      data-ground={ground}
      style={{
        background: field,
        boxShadow: `0 ${u(0.6)} ${u(2.4)} color-mix(in oklch, ${view.colors.neutralDark} 28%, transparent)`,
      }}
    >
      {led ? (
        logo
      ) : (
        <div
          className="absolute"
          style={{ left: '9%', top: '9%', width: '60%', color: inkOn(field) }}
        >
          {line}
        </div>
      )}
      {/* 25 % × 40 % = 10 % of the surface. */}
      <span
        className="absolute"
        style={{ right: 0, top: '30%', width: '25%', height: '40%', background: spot }}
      />
      <div
        className="absolute inset-x-0 bottom-0 flex items-end"
        style={{ height: '30%', background: band, color: inkOn(band), padding: '7% 9%' }}
      >
        {led ? line : logo}
      </div>
    </div>
  );
}

export function ColorProportions({ context }: { readonly context: SheetContext }) {
  const { view, blocks, words: sheet } = context;
  const words = KIND_WORDS[view.language].ratio;
  const portrait = isPortrait(context);
  const { width, height } = dimsOf(context);
  const roles = proportionRoles(view);
  // a: three vertical bands; b (compact logos) and portrait: three horizontal bands.
  const stacked = portrait || layoutOf(context).composition === 'b';
  const first = view.colors[roles[0]];
  const ink = inkOn(first);
  const poster = portrait ? { w: 26, h: 36.4 } : stacked ? { w: 22, h: 30.8 } : { w: 25, h: 35 };
  const inner = { ...context, background: first };
  return (
    <BleedSheet context={inner} foot={null}>
      <PlacedSlot
        blocks={blocks}
        slot="ratio"
        defaults={{ column: 1, span: 12 }}
        className="flex"
        style={{ inset: 0, flexDirection: stacked ? 'column' : 'row' }}
      >
        {roles.map((role, index) => {
          const hex = view.colors[role];
          const share = SHARES[index] ?? 10;
          // The 10 band is narrow: its figure is set to its width, the others to the height of the page.
          const size = stacked ? (share === 10 ? 5 : 11) : share === 10 ? 5.4 : 15;
          return (
            <div
              key={role}
              className={`relative flex ${stacked ? 'items-end' : 'flex-col justify-end'}`}
              style={{
                flex: `${String(share)} 0 0`,
                background: hex,
                color: inkOn(hex),
                ...(stacked ? { gap: u(2) } : {}),
                padding: stacked
                  ? `${u(1)} ${u(5)} ${u(share === 10 ? 1.2 : 2.6)}`
                  : `0 ${u(share === 10 ? 1.4 : 4)} ${u(4)}`,
                ...(index === 0 && !stacked ? { paddingLeft: u(5) } : {}),
              }}
            >
              <span
                className="tabular"
                style={{
                  fontFamily: view.pairing.display.css,
                  fontSize: u(size),
                  fontWeight: 700,
                  letterSpacing: '-0.05em',
                  lineHeight: 0.8,
                }}
              >
                {String(share)}
              </span>
              <div style={stacked ? {} : { marginTop: u(1.8) }}>
                <Caption style={{ fontSize: u(TEXT_FLOOR.body), fontWeight: 600 }}>
                  {words.parts[index]}
                </Caption>
                <Caption>{sheet.roles[role]}</Caption>
              </div>
            </div>
          );
        })}
      </PlacedSlot>
      <PlacedSlot
        blocks={blocks}
        slot="lead"
        defaults={{ column: 1, span: 5 }}
        style={{
          left: u(5),
          top: u(4.2),
          width: u(stacked ? width - 10 - poster.w - 4 : width * 0.6 - 9),
          color: ink,
        }}
      >
        <SheetTitle context={context} />
        <div style={{ marginTop: u(2.4) }}>
          <Lead width={36}>{words.lead}</Lead>
        </div>
      </PlacedSlot>
      <PlacedSlot
        blocks={blocks}
        slot="layout"
        defaults={{ column: 6, span: 4 }}
        style={
          stacked
            ? { right: u(8), top: u(4.2), width: u(poster.w), height: u(poster.h) }
            : {
                left: u(width * 0.6 - poster.w * 0.62),
                top: u((height - poster.h) / 2 - 6),
                width: u(poster.w),
                height: u(poster.h),
              }
        }
      >
        <Poster view={view} roles={roles} />
      </PlacedSlot>
      {view.extra.length === 0 ? null : (
        <PlacedSlot
          blocks={blocks}
          slot="aside"
          defaults={{ column: 1, span: 4 }}
          style={{ left: u(5), top: u(stacked ? 19 : 23), width: u(24), color: ink }}
        >
          <div className="flex" style={{ gap: u(0.5) }}>
            {view.extra.map((hex) => (
              <span key={hex} style={{ width: u(2.2), height: u(2.2), background: hex }} />
            ))}
          </div>
          <Caption style={{ marginTop: u(0.8) }}>{words.extra(view.extra.length)}</Caption>
        </PlacedSlot>
      )}
    </BleedSheet>
  );
}
