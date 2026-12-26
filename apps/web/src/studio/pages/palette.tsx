'use client';

import { buildScale, cmykOf, formatOklch, inkOn, rgbOf } from '../../brand/color';
import type { ColorRole } from '../workspace/brand-view';
import { SECTION_WORDS } from './section-words';
import { SheetFrame, TEXT_FLOOR, inkOf, occurrenceOf, u, type SheetContext } from './sheet';
import { hairline } from './common';
import { BeyondPage } from './beyond';
import { PaletteOverview } from './palette-overview';
import { paletteView, type PaletteView } from './variant';
import { sectionOf } from './section';

const CAPTION = { fontSize: u(0.9), letterSpacing: '0.14em', opacity: 0.6 } as const;

function Scale({ hex, height }: { readonly hex: string; readonly height: number }) {
  return (
    <div className="flex overflow-hidden" style={{ borderRadius: 0 }}>
      {buildScale(hex).map((step) => (
        <span
          key={step.step}
          title={`${String(step.step)} ${step.hex}`}
          className="flex-1"
          style={{ background: step.hex, height: u(height) }}
        />
      ))}
    </div>
  );
}

function ColourField({
  context,
  role,
  ink,
}: {
  readonly context: SheetContext;
  readonly role: ColorRole;
  readonly ink: string;
}) {
  const { view, words } = context;
  const names = SECTION_WORDS[view.language].palette;
  const hex = view.colors[role];
  const [c, m, y, k] = cmykOf(hex);
  const share = view.shares?.[role];
  return (
    <div className="flex min-h-0 flex-col" style={{ flex: 1, gap: u(0.8) }}>
      <div
        className="flex min-h-0 flex-1 flex-col justify-between overflow-hidden border"
        style={{
          background: hex,
          color: inkOn(hex),
          borderRadius: 0,
          padding: u(1.4),
          ...hairline(ink),
        }}
      >
        <div>
          <p
            className="m-0"
            style={{ fontFamily: view.pairing.display.css, fontSize: u(1.8), fontWeight: 600 }}
          >
            {words.roles[role]}
          </p>
          <p className="m-0" style={{ fontSize: u(0.95), opacity: 0.8, marginTop: u(0.4) }}>
            {words.usage[role]}
          </p>
          {share === undefined ? null : (
            <p className="tabular m-0" style={{ fontSize: u(TEXT_FLOOR.body), marginTop: u(0.4) }}>
              {names.share(Math.round(share * 100))}
            </p>
          )}
        </div>
        <dl
          className="tabular m-0 grid grid-cols-[auto_1fr]"
          style={{
            fontSize: u(TEXT_FLOOR.caption),
            columnGap: u(0.6),
            rowGap: u(0.2),
            lineHeight: 1.35,
          }}
        >
          <dt style={{ opacity: 0.82 }}>HEX</dt>
          <dd className="m-0">{hex}</dd>
          <dt style={{ opacity: 0.82 }}>{names.rgb}</dt>
          <dd className="m-0">{rgbOf(hex).join(' ')}</dd>
          <dt style={{ opacity: 0.82 }}>OKLCH</dt>
          <dd className="m-0 truncate">{formatOklch(hex)}</dd>
          <dt style={{ opacity: 0.82 }}>{names.cmyk}</dt>
          <dd className="m-0">{[c, m, y, k].join(' ')}</dd>
        </dl>
      </div>
      <div>
        <p className="m-0 uppercase" style={{ ...CAPTION, marginBottom: u(0.6) }}>
          {words.palette.scaleOf(words.roles[role])}
        </p>
        <Scale hex={hex} height={4} />
      </div>
    </div>
  );
}

// One tint scale of one colour, two halves of five steps over two pages: each step is a tall flat band.
function Detail({
  context,
  role,
  half,
}: {
  readonly context: SheetContext;
  readonly role: ColorRole;
  readonly half: 0 | 1;
}) {
  const { view, words } = context;
  const names = SECTION_WORDS[view.language].palette;
  const steps = buildScale(view.colors[role]);
  const middle = Math.ceil(steps.length / 2);
  const shown = half === 0 ? steps.slice(0, middle) : steps.slice(middle);
  return (
    <SheetFrame
      context={context}
      lead={words.lead.palette}
      aside={
        <div>
          <p className="m-0 uppercase" style={CAPTION}>
            {words.palette.scaleOf(words.roles[role])}
          </p>
          <p
            className="m-0"
            style={{ fontSize: u(TEXT_FLOOR.caption), opacity: 0.6, marginTop: u(0.8) }}
          >
            {words.palette.cmykNote}
          </p>
        </div>
      }
    >
      <div className="flex h-full" style={{ gap: u(1) }}>
        {shown.map((step) => {
          const [c, m, y, k] = cmykOf(step.hex);
          return (
            <div
              key={step.step}
              className="tabular flex min-w-0 flex-1 flex-col justify-between"
              style={{ background: step.hex, color: inkOn(step.hex), padding: u(1.2) }}
            >
              <p
                className="m-0"
                style={{ fontFamily: view.pairing.display.css, fontSize: u(2.4), fontWeight: 600 }}
              >
                {step.step}
              </p>
              <dl
                className="m-0 grid grid-cols-[auto_1fr]"
                style={{
                  fontSize: u(TEXT_FLOOR.caption),
                  columnGap: u(0.6),
                  rowGap: u(0.2),
                  lineHeight: 1.35,
                }}
              >
                <dt style={{ opacity: 0.82 }}>HEX</dt>
                <dd className="m-0">{step.hex}</dd>
                <dt style={{ opacity: 0.82 }}>{names.rgb}</dt>
                <dd className="m-0">{rgbOf(step.hex).join(' ')}</dd>
                <dt style={{ opacity: 0.82 }}>{names.cmyk}</dt>
                <dd className="m-0">{[c, m, y, k].join(' ')}</dd>
              </dl>
            </div>
          );
        })}
      </div>
    </SheetFrame>
  );
}

// A charter with one palette page shows every colour in the area of its role. With several, each further
// page is about one colour group (primary, accent, neutrals) with the tint scale of every colour it shows.
export function Palette({ context }: { readonly context: SheetContext }) {
  const { words } = context;
  const shown: PaletteView =
    sectionOf(context, 'palette') === 'palette'
      ? { kind: 'overview' }
      : paletteView(occurrenceOf(context));
  if (shown.kind === 'beyond') return <BeyondPage context={context} />;
  if (shown.kind === 'overview') return <PaletteOverview context={context} />;
  if (shown.kind === 'detail')
    return <Detail context={context} role={shown.role} half={shown.half} />;
  return (
    <SheetFrame
      context={context}
      lead={words.lead.palette}
      aside={
        <p className="m-0" style={{ fontSize: u(TEXT_FLOOR.caption), lineHeight: 1.4 }}>
          {words.palette.cmykNote} {SECTION_WORDS[context.view.language].palette.pantone}
        </p>
      }
    >
      <div className="flex h-full" style={{ gap: u(1) }}>
        {shown.roles.map((role) => (
          <ColourField key={role} context={context} role={role} ink={inkOf(context)} />
        ))}
      </div>
    </SheetFrame>
  );
}
