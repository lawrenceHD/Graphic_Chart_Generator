'use client';

import { SceneDefinition } from '@app/contracts';
import { directScene, type SurfaceDirection } from '@app/mockup-engine';
import type { ReactNode } from 'react';
import { MockupStage } from '../../mockups/mockup-stage';
import { SCENE_CATALOGUE, SCENE_FILES } from '../../mockups/scene-catalogue';
import { availableLogos } from '../../mockups/objects';
import { brandInks } from '../../mockups/stage-assets';
import { COLOR_ROLES, type BrandView } from '../../workspace/brand-view';
import type { PageScene } from '../mockup-plan';
import { PlacedSlot } from '../slot-grid';
import { SheetTitle, TEXT_FLOOR, paintOf, u, type SheetContext } from '../sheet';
import { KIND_WORDS } from './kind-words';
import { isWideScene, objectFacts } from './object-facts';
import { kindScenes } from './kind-scenes';
import { Pattern } from './pattern';
import { BleedSheet, dimsOf, isPortrait, mixed } from './shell';

// One object a page (spec §5.2 and §5.3): the brand on the object at the largest size its photograph
// allows, named by its title, with what the producer needs to make it. The finish, the colour and the logo
// version printed are the ones the art direction applied to the picture beside them.

const COVER = 'h-full [&>div]:h-full [&>div]:!aspect-auto [&_canvas]:object-cover';

/** What the art direction applies to the main surface; null for a Photoshop scene, which has no surfaces. */
export function mainDirection(view: BrandView, scene: PageScene): SurfaceDirection | null {
  const photo = SceneDefinition.safeParse(SCENE_FILES[scene.id]);
  if (!photo.success) return null;
  return (
    directScene(
      photo.data,
      view.colors,
      brandInks(view),
      scene.choices,
      availableLogos(view.logo),
    )[0] ?? null
  );
}

// Foil and relief take the shape of the logo only: its colour version means nothing on them.
const SHAPE_ONLY = new Set(['foil', 'emboss', 'deboss', 'engrave']);

function specOf(
  context: SheetContext,
  scene: PageScene,
): readonly (readonly [string, ReactNode])[] {
  const { view, words: sheet } = context;
  const words = KIND_WORDS[view.language].object;
  const facts = objectFacts(scene.id, view.language);
  const direction = mainDirection(view, scene);
  const rows: (readonly [string, ReactNode])[] = [
    [words.format, facts.format],
    [words.stock, facts.stock],
  ];
  if (direction === null) return [...rows, [words.finish, words.finishes.print]];
  rows.push([words.finish, words.finishes[direction.finish]]);
  if (!SHAPE_ONLY.has(direction.finish)) rows.push([words.logo, words.logos[direction.logo]]);
  const role = COLOR_ROLES.find((entry) => view.colors[entry] === direction.paint);
  rows.push([
    words.colour,
    direction.paint === null
      ? words.stockColour
      : `${role === undefined ? '' : `${sheet.roles[role]}, `}${direction.paint}`,
  ]);
  return rows;
}

function Spec({
  context,
  scene,
  ink,
  columns,
}: {
  readonly context: SheetContext;
  readonly scene: PageScene;
  readonly ink: string;
  readonly columns: number;
}) {
  return (
    <dl
      className="m-0 grid"
      style={{
        gridTemplateColumns: `repeat(${String(columns)}, minmax(0, 1fr))`,
        columnGap: u(2),
        rowGap: u(columns === 1 ? 0 : 1),
      }}
    >
      {specOf(context, scene).map(([term, value]) => (
        <div
          key={term}
          className="border-t"
          style={{ borderColor: mixed(ink, 28), padding: `${u(0.7)} 0` }}
        >
          <dt style={{ fontSize: u(TEXT_FLOOR.caption), opacity: 0.75 }}>{term}</dt>
          <dd
            className="m-0 text-pretty"
            style={{ fontSize: u(1.3), lineHeight: 1.35, marginTop: u(0.15) }}
          >
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ObjectPage({ context }: { readonly context: SheetContext }) {
  const { view, blocks, words: sheet } = context;
  const paint = paintOf(context);
  const [scene] = kindScenes(view, context.number);
  const { width, height } = dimsOf(context);
  // More object pages than the library has scenes: the pattern of the brand, never a blank page.
  if (scene === undefined) return <Pattern context={context} />;
  const facts = objectFacts(scene.id, view.language);
  const category = SCENE_CATALOGUE.find((entry) => entry.id === scene.id)?.category ?? 'generic';
  const rule = KIND_WORDS[view.language].object.rules[category];
  const stage = (
    <MockupStage
      scene={scene.id}
      choices={scene.choices}
      view={view}
      label={`${facts.name}, ${view.name}`}
      failedLabel={sheet.applications.failed}
      retryLabel={sheet.applications.retry}
      className={COVER}
    />
  );
  const titled = { ...context, title: facts.name };
  // The photograph over the whole width (a wide object, or a portrait page), the sheet of the object under it.
  if (isWideScene(scene.id) || isPortrait(context)) {
    const picture = isPortrait(context) ? height * 0.58 : Math.min(width / 1.9, height * 0.7);
    return (
      <BleedSheet context={context} foot={{ ink: paint.ink }}>
        <PlacedSlot
          blocks={blocks}
          slot="object"
          defaults={{ column: 1, span: 12 }}
          style={{ left: 0, right: 0, top: 0, height: u(picture) }}
        >
          {stage}
        </PlacedSlot>
        <PlacedSlot
          blocks={blocks}
          slot="title"
          defaults={{ column: 1, span: 4 }}
          style={{
            left: u(5),
            top: u(picture + 2),
            width: u(isPortrait(context) ? width - 10 : 26),
            color: paint.ink,
          }}
        >
          <SheetTitle context={titled} size={3} />
          <p
            className="m-0 text-pretty"
            style={{ fontSize: u(1.3), lineHeight: 1.4, marginTop: u(0.9), maxWidth: '42ch' }}
          >
            {rule}
          </p>
        </PlacedSlot>
        <PlacedSlot
          blocks={blocks}
          slot="spec"
          defaults={{ column: 5, span: 8 }}
          style={
            isPortrait(context)
              ? { left: u(5), right: u(5), bottom: u(7), color: paint.ink }
              : { left: u(34), right: u(5), top: u(picture + 2), color: paint.ink }
          }
        >
          <Spec
            context={context}
            scene={scene}
            ink={paint.ink}
            columns={isPortrait(context) ? 2 : 5}
          />
        </PlacedSlot>
      </BleedSheet>
    );
  }
  const column = 27;
  return (
    <BleedSheet context={context} foot={{ ink: paint.ink, right: width - column - 5 }}>
      <PlacedSlot
        blocks={blocks}
        slot="object"
        defaults={{ column: 5, span: 8 }}
        style={{ right: 0, top: 0, bottom: 0, left: u(column + 9) }}
      >
        {stage}
      </PlacedSlot>
      <PlacedSlot
        blocks={blocks}
        slot="title"
        defaults={{ column: 1, span: 3 }}
        style={{ left: u(5), top: u(4.2), width: u(column), color: paint.ink }}
      >
        <SheetTitle context={titled} />
        <p
          className="m-0 text-pretty"
          style={{ fontSize: u(1.3), lineHeight: 1.45, marginTop: u(2) }}
        >
          {rule}
        </p>
      </PlacedSlot>
      <PlacedSlot
        blocks={blocks}
        slot="spec"
        defaults={{ column: 1, span: 3 }}
        style={{ left: u(5), bottom: u(8), width: u(column), color: paint.ink }}
      >
        <Spec context={context} scene={scene} ink={paint.ink} columns={1} />
      </PlacedSlot>
    </BleedSheet>
  );
}
