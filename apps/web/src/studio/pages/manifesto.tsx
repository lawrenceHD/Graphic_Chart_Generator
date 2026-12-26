'use client';

import { briefLead } from '../workspace/brand-view';
import { SheetFrame, TEXT_FLOOR, inkOf, occurrenceOf, u, type SheetContext } from './sheet';
import { hairline } from './common';
import { BeyondPage } from './beyond';
import { manifestoView, type ManifestoView } from './variant';
import { Contents } from './contents';
import { manifestoBySection, sectionOf } from './section';

// The manifesto prints what the brand wrote: its mission, its vision, its values. Without them, the opening
// sentence of its brief, set as a statement; without a brief, its name. Never a note about a missing text:
// the studio's copilot says it to the person, the guideline does not say it to the client.

/** The statement of the page and its size: long texts are set smaller so that they stay on the page. */
export function statementOf(context: SheetContext): {
  readonly text: string;
  readonly size: number;
} {
  const { view } = context;
  const text =
    [view.mission, view.vision].map((entry) => entry.trim()).find((entry) => entry !== '') ??
    briefLead(view.brief, 320) ??
    view.name;
  if (text === view.name) return { text, size: 11 };
  return { text, size: text.length <= 90 ? 5.4 : text.length <= 180 ? 4 : 2.9 };
}

// A new document names its four values "Valeur 1" to "Valeur 4", without a description (compose.ts): a
// number is not a value of the brand.
const writtenValues = (context: SheetContext) =>
  context.view.values.filter(
    ({ label, description }) =>
      label.trim() !== '' && !(description.trim() === '' && /^(valeur|value) \d$/iu.test(label)),
  );

function Values({ context }: { readonly context: SheetContext }) {
  const { view } = context;
  const values = writtenValues(context);
  if (values.length === 0) return null;
  return (
    <ul
      className="m-0 grid list-none p-0"
      style={{ gridTemplateColumns: `repeat(${String(values.length)}, minmax(0, 1fr))`, gap: u(2) }}
    >
      {values.map((value) => (
        <li
          key={value.label}
          className="border-t"
          style={{ ...hairline(inkOf(context)), paddingTop: u(1) }}
        >
          <p
            className="m-0"
            style={{ fontFamily: view.pairing.display.css, fontSize: u(1.9), fontWeight: 600 }}
          >
            {value.label}
          </p>
          <p
            className="m-0 text-pretty"
            style={{ fontSize: u(TEXT_FLOOR.body), lineHeight: 1.45, marginTop: u(0.5) }}
          >
            {value.description}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Statement({
  context,
  text,
  size,
}: {
  readonly context: SheetContext;
  readonly text: string;
  readonly size: number;
}) {
  return (
    <p
      className="m-0 text-balance"
      style={{
        fontFamily: context.view.pairing.display.css,
        fontSize: u(size),
        fontWeight: 600,
        lineHeight: 1.08,
        letterSpacing: '-0.02em',
      }}
    >
      {text}
    </p>
  );
}

function Overview({ context }: { readonly context: SheetContext }) {
  const { view, words } = context;
  const main = statementOf(context);
  const vision = view.vision.trim();
  return (
    <SheetFrame context={context}>
      <div className="flex h-full flex-col justify-between" style={{ gap: u(3) }}>
        <div style={{ maxWidth: u(78) }}>
          <Statement context={context} text={main.text} size={main.size} />
        </div>
        <div className="grid" style={{ gap: u(3) }}>
          {vision === '' || vision === main.text ? null : (
            <div className="grid grid-cols-[auto_1fr]" style={{ columnGap: u(3) }}>
              <p className="m-0" style={{ fontSize: u(1.3), fontWeight: 600, lineHeight: 1.5 }}>
                {words.manifesto.vision}
              </p>
              <p
                className="m-0 text-pretty"
                style={{ fontSize: u(1.5), lineHeight: 1.45, maxWidth: '72ch' }}
              >
                {vision}
              </p>
            </div>
          )}
          <Values context={context} />
        </div>
      </div>
    </SheetFrame>
  );
}

// A page for the mission, the vision or the values alone (a charter that has several manifesto pages).
function Focus({
  context,
  kind,
}: {
  readonly context: SheetContext;
  readonly kind: 'mission' | 'vision' | 'values';
}) {
  const { view } = context;
  const values = writtenValues(context);
  if (kind === 'values' && values.length > 0)
    return (
      <SheetFrame context={context}>
        <ul
          className="m-0 grid h-full list-none grid-cols-2 p-0"
          style={{ gridAutoRows: 'minmax(0, 1fr)', gap: u(3) }}
        >
          {values.map((value) => (
            <li
              key={value.label}
              className="flex flex-col justify-end border-t"
              style={{ ...hairline(inkOf(context)), paddingTop: u(1.4) }}
            >
              <p
                className="m-0"
                style={{ fontFamily: view.pairing.display.css, fontSize: u(3.6), fontWeight: 600 }}
              >
                {value.label}
              </p>
              <p className="m-0" style={{ fontSize: u(1.5), lineHeight: 1.4, marginTop: u(0.8) }}>
                {value.description}
              </p>
            </li>
          ))}
        </ul>
      </SheetFrame>
    );
  const own =
    kind === 'mission' ? view.mission.trim() : kind === 'vision' ? view.vision.trim() : '';
  const shown = own === '' ? statementOf(context) : { text: own, size: own.length <= 90 ? 5.4 : 4 };
  return (
    <SheetFrame context={context}>
      <div className="flex h-full flex-col justify-center" style={{ maxWidth: u(80) }}>
        <Statement context={context} text={shown.text} size={shown.size} />
      </div>
    </SheetFrame>
  );
}

export function Manifesto({ context }: { readonly context: SheetContext }) {
  const bySection = manifestoBySection(sectionOf(context, 'manifesto'));
  if (bySection === 'contents') return <Contents context={context} />;
  const shown: ManifestoView =
    bySection === 'overview' ? { kind: 'overview' } : manifestoView(occurrenceOf(context));
  if (shown.kind === 'beyond') return <BeyondPage context={context} />;
  if (shown.kind !== 'overview') return <Focus context={context} kind={shown.kind} />;
  return <Overview context={context} />;
}
