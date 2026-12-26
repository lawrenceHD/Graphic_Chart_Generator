'use client';

import { MockupStage } from '../../mockups/mockup-stage';
import type { PageScene } from '../mockup-plan';
import { PatternField } from '../signature';
import { PlacedSlot } from '../slot-grid';
import { SheetTitle, paintOf, u, type SheetContext } from '../sheet';
import { KIND_WORDS } from './kind-words';
import { objectFacts } from './object-facts';
import { kindScenes } from './kind-scenes';
import { BleedSheet, Lead, dimsOf, isPortrait } from './shell';

// The brand on several pieces at once (spec §5 p. 30): two scenes no other page shows and a band of the
// pattern, cut 7/5, flush with the edges of the page.

const COVER = 'h-full [&>div]:h-full [&>div]:!aspect-auto [&_canvas]:object-cover';

export function BrandInAction({ context }: { readonly context: SheetContext }) {
  const { view, blocks, words: sheet } = context;
  const words = KIND_WORDS[view.language].action;
  const paint = paintOf(context);
  const portrait = isPortrait(context);
  const { width, height } = dimsOf(context);
  const [first, second] = kindScenes(view, context.number);
  const variants = view.signature?.pattern.variants ?? [];
  const variant =
    variants.find((entry) => view.colors[entry.ground] !== paint.paper) ?? variants[0];
  const stage = (scene: PageScene) => (
    <MockupStage
      scene={scene.id}
      choices={scene.choices}
      view={view}
      label={`${objectFacts(scene.id, view.language).name}, ${view.name}`}
      failedLabel={sheet.applications.failed}
      retryLabel={sheet.applications.retry}
      className={COVER}
    />
  );
  const cut = portrait ? 1 : 7 / 12;
  const patternHeight = portrait ? 0 : 20;
  return (
    <BleedSheet context={context} foot={{ ink: paint.ink, left: portrait ? 5 : width * cut + 4 }}>
      <PlacedSlot
        blocks={blocks}
        slot="scene"
        defaults={{ column: 1, span: 12 }}
        style={{ inset: 0 }}
      >
        {first === undefined ? null : (
          <div
            className="absolute left-0 top-0"
            style={
              portrait ? { right: 0, height: '38%' } : { bottom: 0, width: `${String(cut * 100)}%` }
            }
          >
            {stage(first)}
          </div>
        )}
        {second === undefined ? null : (
          <div
            className="absolute right-0"
            style={
              portrait
                ? { left: 0, top: '38%', height: '32%' }
                : { left: `${String(cut * 100)}%`, top: 0, height: u(height - patternHeight - 24) }
            }
          >
            {stage(second)}
          </div>
        )}
        {variant === undefined || portrait ? null : (
          <div
            className="absolute right-0"
            style={{
              left: `${String(cut * 100)}%`,
              top: u(height - patternHeight - 24),
              height: u(patternHeight),
            }}
          >
            <PatternField
              view={view}
              variant={variant}
              cols={6}
              aspect={(width * (1 - cut)) / patternHeight}
              className="size-full"
            />
          </div>
        )}
      </PlacedSlot>
      <PlacedSlot
        blocks={blocks}
        slot="title"
        defaults={{ column: 8, span: 5 }}
        style={
          portrait
            ? { left: u(5), right: u(5), top: '74%', color: paint.ink }
            : { left: u(width * cut + 4), right: u(5), top: u(height - 20.5), color: paint.ink }
        }
      >
        <SheetTitle context={context} />
        <div style={{ marginTop: u(1.4) }}>
          <Lead width={44}>{words.lead}</Lead>
        </div>
      </PlacedSlot>
    </BleedSheet>
  );
}
