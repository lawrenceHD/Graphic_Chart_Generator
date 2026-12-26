import { Rail } from './tone-rail';
import { SheetFrame, TEXT_FLOOR, inkOf, u, type SheetContext } from './sheet';
import { hairline } from './common';
import { PageHeading } from './heading';
import { toneRule } from './tone-words';

// The tone of voice: where the brand stands on each axis, what that means when writing, then its own
// sentences when it gave some.
export function Tone({ context }: { readonly context: SheetContext }) {
  const { view, words } = context;
  const ink = inkOf(context);
  const examples = view.tone.examples.filter((example) => example.trim() !== '').slice(0, 3);
  return (
    <SheetFrame context={context} lead={words.lead.tone}>
      <div className="flex h-full flex-col justify-between" style={{ gap: u(2.4) }}>
        <ul className="m-0 grid list-none p-0" style={{ gap: u(examples.length > 0 ? 1.6 : 3) }}>
          {view.tone.axes.map((axis) => {
            const [left, right] = words.tone.axes[axis.id];
            return (
              <li key={axis.id} className="grid grid-cols-2" style={{ columnGap: u(4) }}>
                <div>
                  <div
                    className="flex justify-between"
                    style={{ fontSize: u(1.3), fontWeight: 600 }}
                  >
                    <span>{left}</span>
                    <span>{right}</span>
                  </div>
                  <Rail value={axis.value} ink={ink} mark={view.colors.primary} />
                </div>
                <p
                  className="m-0 text-pretty"
                  style={{ fontSize: u(1.3), lineHeight: 1.45, maxWidth: '44ch' }}
                >
                  {toneRule(axis.id, axis.value, view.language)}
                </p>
              </li>
            );
          })}
        </ul>
        {examples.length === 0 ? null : (
          <section className="min-h-0">
            <PageHeading
              level={3}
              className="m-0"
              style={{ fontSize: u(TEXT_FLOOR.body), fontWeight: 600 }}
            >
              {words.tone.examples}
            </PageHeading>
            <div className="grid grid-cols-3" style={{ gap: u(2.4), marginTop: u(1) }}>
              {examples.map((example) => (
                <blockquote
                  key={example}
                  className="m-0 border-t text-pretty"
                  style={{
                    ...hairline(ink),
                    paddingTop: u(1.2),
                    fontSize: u(example.length > 60 ? 2 : 2.6),
                    fontWeight: 600,
                    lineHeight: 1.2,
                    fontFamily: view.pairing.display.css,
                  }}
                >
                  {example}
                </blockquote>
              ))}
            </div>
          </section>
        )}
      </div>
    </SheetFrame>
  );
}
