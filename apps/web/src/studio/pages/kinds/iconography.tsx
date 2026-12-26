'use client';

import { contrastRatio } from '../../../brand/color';
import { moodOf, type Mood } from '../art/mood';
import { TEXT_FLOOR, inkOf, paperOf, u, type SheetContext } from '../sheet';
import { pictograms, type Pictogram } from './icon-set';
import { KIND_WORDS } from './kind-words';
import { brandUniverse } from './kind-scenes';
import { Caption, KindSheet, Lead, Rules, Slot, isPortrait, mixed } from './shell';

// Iconography (spec §5 p. 23): eight pictograms of the brand's universe, one stroke, one kind of line end.
// The stroke follows the tone, the line ends follow the shape of the logo.

const STROKE: Readonly<Record<Mood, number>> = { warm: 2, strict: 1.5, editorial: 1.25 };
const ROUND = new Set(['circle', 'half-circle', 'quarter-circle', 'arc']);

function Glyph({
  item,
  stroke,
  round,
  size,
}: {
  readonly item: Pictogram;
  readonly stroke: number;
  readonly round: boolean;
  readonly size: number;
}) {
  return (
    <item.Icon
      aria-hidden="true"
      strokeWidth={stroke}
      strokeLinecap={round ? 'round' : 'square'}
      strokeLinejoin={round ? 'round' : 'miter'}
      style={{ width: u(size), height: u(size), display: 'block' }}
    />
  );
}

export function Iconography({ context }: { readonly context: SheetContext }) {
  const { view } = context;
  const words = KIND_WORDS[view.language].icons;
  const ink = inkOf(context);
  const portrait = isPortrait(context);
  const stroke = STROKE[moodOf(view.tone.axes)];
  const landmark = view.signature?.landmark.kind;
  const round = landmark === undefined || ROUND.has(landmark);
  const items = pictograms(brandUniverse(view), view.language);
  const [first] = items;
  // A pictogram is a graphic: 3:1 (WCAG 1.4.11), else it stays in the text colour.
  const colour =
    contrastRatio(view.colors.primary, paperOf(context)) >= 3 ? view.colors.primary : ink;
  const number = new Intl.NumberFormat(view.language === 'fr' ? 'fr-FR' : 'en-GB');
  const grid = mixed(ink, 16);
  const side = 17;
  return (
    <KindSheet
      context={context}
      rows="auto minmax(0,1fr) auto"
      stacked="auto minmax(0,1fr) auto auto"
    >
      <Slot context={context} name="lead" at={[1, 3]} stack={1}>
        <Lead width={28}>{words.lead}</Lead>
      </Slot>
      <Slot context={context} name="icons" at={[5, 8]} row="1 / 4" stack={2}>
        <ul
          className="m-0 grid h-full list-none grid-cols-4 p-0"
          style={{
            gridTemplateRows: 'repeat(2, minmax(0, 1fr))',
            columnGap: u(2),
          }}
        >
          {items.map((item, index) => (
            <li
              key={item.label}
              className="flex flex-col border-t"
              style={{
                borderColor: mixed(ink, 34),
                paddingTop: u(1),
                gap: u(2.4),
                color: index === 0 ? colour : ink,
              }}
            >
              <Caption style={{ fontSize: u(TEXT_FLOOR.body), color: ink }}>{item.label}</Caption>
              <Glyph item={item} stroke={stroke} round={round} size={portrait ? 10 : 13} />
            </li>
          ))}
        </ul>
      </Slot>
      <Slot
        context={context}
        name="grid"
        at={[1, 3]}
        row={2}
        stack={3}
        style={{ alignSelf: 'end' }}
      >
        {first === undefined ? null : (
          <div
            className="grid place-items-center"
            style={{
              width: u(side),
              height: u(side),
              boxShadow: `inset 0 0 0 1px ${mixed(ink, 34)}`,
              backgroundImage: `linear-gradient(to right, ${grid} 1px, transparent 1px), linear-gradient(to bottom, ${grid} 1px, transparent 1px)`,
              backgroundSize: `${u(side / 24)} ${u(side / 24)}`,
            }}
          >
            <Glyph item={first} stroke={stroke} round={round} size={side} />
          </div>
        )}
        <Caption style={{ marginTop: u(0.6) }}>{words.grid}</Caption>
      </Slot>
      <Slot
        context={context}
        name="aside"
        at={[1, 3]}
        row={3}
        stack={4}
        style={{ alignSelf: 'end' }}
      >
        <Rules items={words.rules(number.format(stroke), round)} ink={ink} />
      </Slot>
    </KindSheet>
  );
}
