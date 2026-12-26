'use client';

import { Check, X } from 'lucide-react';
import { contrastRatio } from '../../../brand/color';
import { COLOR_ROLES, type BrandView } from '../../workspace/brand-view';
import { TEXT_FLOOR, inkOf, u, type SheetContext } from '../sheet';
import { KIND_WORDS } from './kind-words';
import { KindSheet, Lead, Slot, isPortrait, mixed } from './shell';

// Allowed and forbidden combinations (spec §5 p. 17): every brand colour as a background, the text colours
// on it, the measured ratio and its verdict in words, a crossed sample for what is never set.

const TEXT = 4.5;
const LARGE = 3;
/** Backgrounds a page can show at a readable size: the four roles, then the logo's other colours. */
const MAX_GROUNDS = 7;

interface Colour {
  readonly name: string;
  readonly hex: string;
}

function coloursOf(context: SheetContext): readonly Colour[] {
  const { view, words } = context;
  return [
    ...COLOR_ROLES.map((role) => ({ name: words.roles[role], hex: view.colors[role] })),
    ...view.extra.map((hex) => ({ name: hex, hex })),
  ];
}

type Verdict = 'text' | 'large' | 'forbidden';
export const verdictOf = (ratio: number): Verdict =>
  ratio >= TEXT ? 'text' : ratio >= LARGE ? 'large' : 'forbidden';

function Cell({
  view,
  text,
  ground,
  ink,
}: {
  readonly view: BrandView;
  readonly text: Colour;
  readonly ground: Colour;
  readonly ink: string;
}) {
  const words = KIND_WORDS[view.language].pairs;
  const ratio = contrastRatio(text.hex, ground.hex);
  const verdict = verdictOf(ratio);
  const number = new Intl.NumberFormat(view.language === 'fr' ? 'fr-FR' : 'en-GB', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const forbidden = verdict === 'forbidden';
  return (
    <td className="p-0" style={{ height: '1px' }}>
      <div className="flex h-full flex-col">
        <div
          className="relative grid min-h-0 flex-1 place-items-center overflow-hidden"
          style={{
            background: ground.hex,
            color: text.hex,
            boxShadow: `inset 0 0 0 1px ${mixed(ink, 12)}`,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              fontFamily: view.pairing.display.css,
              fontSize: u(2.9),
              fontWeight: 600,
              lineHeight: 1,
            }}
          >
            Aa
          </span>
          {forbidden ? (
            <svg
              aria-hidden="true"
              className="absolute inset-0 size-full"
              preserveAspectRatio="none"
              viewBox="0 0 10 10"
            >
              <line
                x1="0"
                y1="10"
                x2="10"
                y2="0"
                stroke={contrastRatio(ink, ground.hex) >= LARGE ? ink : text.hex}
                strokeWidth={1.4}
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          ) : null}
        </div>
        <div
          className="flex items-center"
          style={{
            gap: u(0.4),
            padding: `${u(0.4)} 0 ${u(0.9)}`,
            fontSize: u(TEXT_FLOOR.caption),
            lineHeight: 1.2,
          }}
        >
          {forbidden ? (
            <X
              aria-hidden="true"
              className="shrink-0"
              strokeWidth={3}
              style={{ width: u(1), height: u(1) }}
            />
          ) : (
            <Check
              aria-hidden="true"
              className="shrink-0"
              strokeWidth={3}
              style={{ width: u(1), height: u(1) }}
            />
          )}
          <span className="tabular">{number.format(ratio)}</span>
          <span className="sr-only">{words[verdict]}</span>
        </div>
      </div>
    </td>
  );
}

export function ColorPairs({ context }: { readonly context: SheetContext }) {
  const { view } = context;
  const words = KIND_WORDS[view.language].pairs;
  const ink = inkOf(context);
  const portrait = isPortrait(context);
  const all = coloursOf(context);
  const grounds = all.slice(0, portrait ? 5 : MAX_GROUNDS);
  const texts = all.slice(0, COLOR_ROLES.length);
  const legend = [
    { key: 'text' as const, icon: Check },
    { key: 'large' as const, icon: Check },
    { key: 'forbidden' as const, icon: X },
  ];
  return (
    <KindSheet context={context} rows="auto minmax(0,1fr)" stacked="auto minmax(0,1fr) auto">
      <Slot context={context} name="lead" at={[1, 3]} stack={1}>
        <Lead width={26}>{words.lead}</Lead>
      </Slot>
      <Slot
        context={context}
        name="aside"
        at={[1, 3]}
        row={2}
        stack={3}
        style={{ alignSelf: 'end' }}
      >
        <dl className="m-0 grid" style={{ gap: u(1.1) }}>
          {legend.map(({ key, icon: Mark }, index) => (
            <div key={key} className="grid grid-cols-[auto_1fr]" style={{ columnGap: u(0.8) }}>
              <Mark
                aria-hidden="true"
                strokeWidth={2.6}
                style={{ width: u(1.4), height: u(1.4), marginTop: u(0.1) }}
              />
              <div>
                <dt style={{ fontSize: u(TEXT_FLOOR.body), fontWeight: 600, lineHeight: 1.3 }}>
                  {words[key]}
                </dt>
                <dd
                  className="m-0"
                  style={{ fontSize: u(TEXT_FLOOR.caption + 0.05), lineHeight: 1.35 }}
                >
                  {words.thresholds[index]}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </Slot>
      <Slot context={context} name="matrix" at={[4, 9]} row="1 / 3" stack={2}>
        <table
          className="h-full w-full table-fixed border-separate"
          style={{ borderSpacing: `${u(0.7)} 0` }}
        >
          <thead>
            <tr>
              <td className="p-0" style={{ width: u(8.6) }} />
              {grounds.map((ground) => (
                <th
                  key={ground.name}
                  scope="col"
                  className="p-0 text-left align-bottom font-medium"
                  style={{
                    fontSize: u(TEXT_FLOOR.caption + 0.05),
                    paddingBottom: u(0.7),
                    lineHeight: 1.2,
                  }}
                >
                  <span className="sr-only">{words.background} </span>
                  {ground.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {texts.map((text) => (
              <tr key={text.name}>
                <th
                  scope="row"
                  className="p-0 text-left align-top font-medium"
                  style={{
                    fontSize: u(TEXT_FLOOR.caption + 0.05),
                    lineHeight: 1.25,
                    paddingTop: u(0.4),
                  }}
                >
                  {text.name}
                </th>
                {grounds.map((ground) =>
                  ground.hex === text.hex ? (
                    <td key={ground.name} className="p-0" />
                  ) : (
                    <Cell key={ground.name} view={view} text={text} ground={ground} ink={ink} />
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </Slot>
    </KindSheet>
  );
}
