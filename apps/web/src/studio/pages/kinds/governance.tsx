'use client';

import { PageHeading } from '../heading';
import { TEXT_FLOOR, inkOf, u, type SheetContext } from '../sheet';
import { KIND_WORDS } from './kind-words';
import { KindSheet, Lead, Slot, mixed } from './shell';

// Governance (spec §5 p. 31): the last check before a piece goes out, with this brand's own figures, and the
// files that come with the guideline.

export function Governance({ context }: { readonly context: SheetContext }) {
  const { view, words: sheet, year } = context;
  const words = KIND_WORDS[view.language].governance;
  const ink = inkOf(context);
  const line = { borderColor: mixed(ink, 28) };
  const number = new Intl.NumberFormat(view.language === 'fr' ? 'fr-FR' : 'en-GB');
  const checks = words.checks({
    space: Math.round(view.rules.clearSpaceRatio * 100),
    px: view.rules.minSizePx,
    mm: number.format(view.rules.minSizeMm),
    display: view.pairing.display.name,
    text: view.pairing.text.name,
  });
  const heading = (text: string) => (
    <PageHeading
      level={3}
      className="m-0"
      style={{
        fontFamily: view.pairing.display.css,
        fontSize: u(2.2),
        fontWeight: 600,
        lineHeight: 1.2,
        marginBottom: u(1.4),
      }}
    >
      {text}
    </PageHeading>
  );
  return (
    <KindSheet
      context={context}
      rows="auto minmax(0,1fr)"
      stacked="auto auto auto minmax(0,1fr)"
      gap={3}
    >
      <Slot context={context} name="lead" at={[1, 7]} stack={1}>
        <Lead width={58}>{words.lead(view.name)}</Lead>
      </Slot>
      <Slot context={context} name="owner" at={[1, 6]} row={2} stack={2}>
        {heading(words.check)}
        <ol className="m-0 list-none p-0">
          {checks.map(([name, rule], index) => (
            <li
              key={name}
              className="grid items-baseline border-t"
              style={{
                ...line,
                gridTemplateColumns: `${u(3.4)} ${u(10.5)} minmax(0, 1fr)`,
                padding: `${u(1.9)} 0`,
                fontSize: u(1.55),
                lineHeight: 1.4,
              }}
            >
              <span
                className="tabular"
                style={{ fontFamily: view.pairing.display.css, fontWeight: 600 }}
              >
                {index + 1}
              </span>
              <span style={{ fontWeight: 600 }}>{name}</span>
              <span>{rule}</span>
            </li>
          ))}
        </ol>
      </Slot>
      <Slot context={context} name="deliverables" at={[8, 5]} row={2} stack={3}>
        {heading(words.files)}
        <ul className="m-0 list-none p-0">
          {words.rows.map(([name, formats, use]) => (
            <li
              key={name}
              className="grid grid-cols-[minmax(0,1fr)_auto] border-t"
              style={{ ...line, columnGap: u(1.6), padding: `${u(1.55)} 0`, lineHeight: 1.45 }}
            >
              <span style={{ fontSize: u(1.55), fontWeight: 600 }}>{name}</span>
              <span className="tabular" style={{ fontSize: u(TEXT_FLOOR.body) }}>
                {formats}
              </span>
              <span style={{ fontSize: u(TEXT_FLOOR.body) }}>{use}</span>
            </li>
          ))}
        </ul>
        <p
          className="m-0 border-t"
          style={{ ...line, fontSize: u(TEXT_FLOOR.body), paddingTop: u(1.55) }}
        >
          {sheet.edition(year)}
        </p>
      </Slot>
    </KindSheet>
  );
}
