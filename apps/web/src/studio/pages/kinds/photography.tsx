'use client';

import { useId } from 'react';
import { TEXT_FLOOR, inkOf, layoutOf, u, type SheetContext } from '../sheet';
import { percent } from '../common';
import { gradingOf, gradingRamps } from './grading';
import { KIND_WORDS } from './kind-words';
import { brandUniverse } from './kind-scenes';
import { universePhotos, type Photo } from './photo-library';
import { PhotoView, frameAround } from './photo-view';
import { Caption, KindSheet, Lead, Rules, Slot, isPortrait } from './shell';

// Graded photography (spec §5 p. 24 and §5.4): the same picture before and after, the three settings with
// their values, then two more pictures under the same grading. Library pictures, captioned as such.

const LINEAR = 'sRGB';

function GradingFilter({ context, id }: { readonly context: SheetContext; readonly id: string }) {
  const grading = gradingOf(context.view);
  const [r, g, b] = gradingRamps(context.view, grading).map(
    ([low, high]) => `${low.toFixed(3)} ${high.toFixed(3)}`,
  );
  return (
    <svg aria-hidden="true" width={0} height={0} className="absolute">
      <filter id={id} colorInterpolationFilters={LINEAR} x="0" y="0" width="100%" height="100%">
        <feColorMatrix type="saturate" values={String(grading.saturation)} />
        <feComponentTransfer>
          <feFuncR type="table" tableValues={r} />
          <feFuncG type="table" tableValues={g} />
          <feFuncB type="table" tableValues={b} />
        </feComponentTransfer>
      </filter>
    </svg>
  );
}

const around = (photo: Photo, aspect: number) => frameAround(photo.crop, photo.crop, aspect);

export function Photography({ context }: { readonly context: SheetContext }) {
  const { view } = context;
  const words = KIND_WORDS[view.language];
  const id = `grading-${useId().replace(/[^\w-]/gu, '')}`;
  const ink = inkOf(context);
  const portrait = isPortrait(context);
  const [hero, second, third] = universePhotos(brandUniverse(view), 3);
  if (hero === undefined || second === undefined || third === undefined) return null;
  const grading = gradingOf(view);
  const share = (value: number): number => Math.round(value * 100);
  // a: the picture leads on the left, b: on the right, so that two brands do not share the page.
  const mirrored = layoutOf(context).composition === 'b';
  const settings = [
    {
      name: words.photography.saturation,
      value: percent(share(grading.saturation), view.language),
      swatch: null,
    },
    {
      name: words.photography.shadows,
      value: words.photography.towards(share(grading.shadows)),
      swatch: view.colors.neutralDark,
    },
    {
      name: words.photography.highlights,
      value: words.photography.towards(share(grading.highlights)),
      swatch: view.colors.neutralLight,
    },
  ];
  return (
    <KindSheet
      context={context}
      rows="auto minmax(0,1fr) auto"
      stacked="auto minmax(0,1.3fr) minmax(0,1fr) auto"
      gap={2.2}
    >
      <Slot context={context} name="lead" at={mirrored ? [1, 3] : [10, 3]} stack={1}>
        <GradingFilter context={context} id={id} />
        <Lead width={28}>{words.photography.lead}</Lead>
      </Slot>
      <Slot
        context={context}
        name="grading"
        at={mirrored ? [4, 5] : [1, 5]}
        row="1 / 4"
        stack={2}
        className="flex flex-col"
      >
        <div className="grid min-h-0 flex-1 grid-cols-2">
          {/* One picture cut in two at its middle: the left half as shot, the right half graded. */}
          {[undefined, id].map((filter, index) => {
            const whole = around(hero, portrait ? 1.35 : 0.68);
            const half = whole.width / 2;
            return (
              <div key={filter ?? 'raw'} className="relative min-w-0 overflow-hidden">
                <PhotoView
                  photo={hero}
                  frame={{ ...whole, x: whole.x + half * index, width: half }}
                  label={index === 0 ? words.photography.alt : ''}
                  filter={filter}
                />
              </div>
            );
          })}
        </div>
        <div className="grid grid-cols-2" style={{ paddingTop: u(0.7) }}>
          {[words.photography.before, words.photography.after].map((label) => (
            <Caption key={label} style={{ fontSize: u(TEXT_FLOOR.body), fontWeight: 600 }}>
              {label}
            </Caption>
          ))}
        </div>
      </Slot>
      <Slot
        context={context}
        name="photos"
        at={mirrored ? [9, 4] : [6, 4]}
        row="1 / 4"
        stack={3}
        className="grid"
        style={{
          gap: u(2.2),
          ...(portrait
            ? { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }
            : { gridTemplateRows: 'minmax(0, 3fr) minmax(0, 2fr)' }),
        }}
      >
        {[second, third].map((photo, index) => (
          <div key={photo.id} className="min-h-0 min-w-0 overflow-hidden">
            <PhotoView
              photo={photo}
              frame={around(photo, portrait ? 1.1 : index === 0 ? 0.9 : 1.35)}
              label={words.photography.alt}
              filter={id}
            />
          </div>
        ))}
      </Slot>
      <Slot
        context={context}
        name="aside"
        at={mirrored ? [1, 3] : [10, 3]}
        row={3}
        stack={4}
        style={{ alignSelf: 'end' }}
      >
        <dl className="m-0 grid" style={{ gap: u(0.9), marginBottom: u(2) }}>
          {settings.map((setting) => (
            <div
              key={setting.name}
              className="flex items-center justify-between"
              style={{ fontSize: u(TEXT_FLOOR.body), gap: u(1) }}
            >
              <dt style={{ fontWeight: 600 }}>{setting.name}</dt>
              <dd className="tabular m-0 flex items-center" style={{ gap: u(0.6) }}>
                {setting.value}
                {setting.swatch === null ? null : (
                  <span
                    aria-hidden="true"
                    style={{
                      width: u(1.5),
                      height: u(1.5),
                      background: setting.swatch,
                      boxShadow: `inset 0 0 0 1px color-mix(in oklch, ${ink} 30%, transparent)`,
                    }}
                  />
                )}
              </dd>
            </div>
          ))}
        </dl>
        <Rules items={words.photography.rules} ink={ink} />
        <Caption style={{ marginTop: u(1), opacity: 0.75 }}>{words.illustration}</Caption>
      </Slot>
    </KindSheet>
  );
}
