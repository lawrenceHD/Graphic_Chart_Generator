'use client';

import { Check, X } from 'lucide-react';
import { contrastRatio } from '../../../brand/color';
import { isLightMark, type BrandView } from '../../workspace/brand-view';
import { groundFor, markOn } from '../art/mark';
import { LogoImage, inkOf, paperOf, u, type SheetContext } from '../sheet';
import { KIND_WORDS } from './kind-words';
import { brandUniverse } from './kind-scenes';
import { rulePhoto, type RulePhoto, type Zone } from './photo-library';
import { PhotoView, frameAround } from './photo-view';
import { Caption, KindSheet, Lead, Slot, isPortrait, mixed } from './shell';

// The logo on a photograph (spec §5 p. 11): one placement that works, the ones that fail, on the same
// picture. The zones and their mean colour were measured on the photograph; the printed ratio is the one
// between that colour and the ink of the version shown.

interface Version {
  readonly src: string;
  readonly ratio: number;
}

/** The versions of the logo, best contrast on the zone first. The colour logo counts by its main colour. */
export function versionsOn(view: BrandView, zone: Zone): readonly Version[] {
  const candidates = [
    { src: view.logo.color, ink: isLightMark(view) ? '#FFFFFF' : view.colors.primary },
    { src: view.logo['mono-black'], ink: '#000000' },
    { src: view.logo['mono-white'], ink: '#FFFFFF' },
  ];
  return candidates
    .flatMap(({ src, ink }) =>
      src === null ? [] : [{ src, ratio: contrastRatio(ink, zone.mean) }],
    )
    .sort((a, b) => b.ratio - a.ratio);
}

const MIN_RATIO = 3;

interface Shot {
  readonly key: string;
  readonly ok: boolean;
  readonly caption: string;
  readonly zone: Zone;
  readonly src: string;
  readonly box: boolean;
}

function shotsOf(view: BrandView, photo: RulePhoto): readonly Shot[] {
  const words = KIND_WORDS[view.language].photo;
  const [best, ...others] = versionsOn(view, photo.calm);
  const worst = others.at(-1);
  const busy = versionsOn(view, photo.busy)[0];
  const src = best?.src ?? view.logo.color;
  const fails = worst !== undefined && worst.ratio < MIN_RATIO;
  return [
    { key: 'right', ok: true, caption: words.right, zone: photo.calm, src, box: false },
    {
      key: 'busy',
      ok: false,
      caption: words.busy,
      zone: photo.busy,
      src: busy?.src ?? src,
      box: false,
    },
    fails
      ? { key: 'low', ok: false, caption: words.low, zone: photo.calm, src: worst.src, box: false }
      : {
          key: 'boxed',
          ok: false,
          caption: words.boxed,
          zone: photo.calm,
          src: view.logo.color,
          box: true,
        },
  ];
}

function Tile({
  context,
  photo,
  shot,
  aspect,
  large,
}: {
  readonly context: SheetContext;
  readonly photo: RulePhoto;
  readonly shot: Shot;
  readonly aspect: number;
  readonly large: boolean;
}) {
  const { view } = context;
  const words = KIND_WORDS[view.language].photo;
  const { zone } = shot;
  const frame = frameAround(photo.crop, zone, aspect);
  // The logo keeps to the middle of its zone, and inside the frame when the zone is wider than it.
  const width = Math.min(zone.width, frame.width) * (large ? 0.5 : 0.62);
  const height = Math.min(zone.height, frame.height) * 0.62;
  const x =
    Math.min(
      Math.max(zone.x + zone.width / 2, frame.x + width / 2),
      frame.x + frame.width - width / 2,
    ) -
    width / 2;
  const y = zone.y + (zone.height - height) / 2;
  const Mark = shot.ok ? Check : X;
  const pad = width * 0.06;
  return (
    <figure className="m-0 flex min-h-0 min-w-0 flex-col" style={{ gap: u(0.9) }}>
      <div className="min-h-0 flex-1 overflow-hidden">
        <PhotoView photo={photo} frame={frame} label={large ? words.alt(view.name) : ''}>
          {shot.box ? (
            <rect
              x={x - pad}
              y={y - pad}
              width={width + pad * 2}
              height={height + pad * 2}
              fill="#FFFFFF"
            />
          ) : null}
          <image href={shot.src} x={x} y={y} width={width} height={height} />
        </PhotoView>
      </div>
      <figcaption className="flex items-start" style={{ gap: u(0.7) }}>
        <Mark
          aria-hidden="true"
          className="shrink-0"
          strokeWidth={2.6}
          style={{ width: u(1.5), height: u(1.5) }}
        />
        <Caption style={{ fontSize: u(1.13), paddingTop: u(0.05) }}>{shot.caption}</Caption>
      </figcaption>
    </figure>
  );
}

/** A logo no version of which reads on a photograph: the picture and the logo side by side, never one on the other. */
function Beside({ context, photo }: { readonly context: SheetContext; readonly photo: RulePhoto }) {
  const { view } = context;
  const words = KIND_WORDS[view.language];
  const portrait = isPortrait(context);
  const ground = groundFor(view, view.colors.neutralLight);
  const wide = photo.crop.width / photo.crop.height > 1.2;
  return (
    <KindSheet
      context={context}
      rows="minmax(0,1fr) auto"
      stacked="auto minmax(0,1.4fr) minmax(0,1fr) auto"
      gap={2}
    >
      <Slot context={context} name="photos" at={wide ? [1, 7] : [1, 5]} stack={2}>
        <PhotoView
          photo={photo}
          frame={frameAround(photo.crop, photo.calm, portrait || wide ? 1.3 : 0.86)}
          label=""
        />
      </Slot>
      <Slot
        context={context}
        name="refused"
        at={wide ? [8, 5] : [6, 7]}
        stack={3}
        className="grid place-items-center"
        style={{
          background: ground,
          ...(ground === paperOf(context)
            ? { boxShadow: `inset 0 0 0 1px ${mixed(inkOf(context), 18)}` }
            : {}),
        }}
      >
        <LogoImage src={markOn(view, ground)} alt={view.name} className="h-[46%] w-[72%]" />
      </Slot>
      <Slot context={context} name="lead" at={[1, 7]} row={2} stack={1}>
        <Lead width={58}>{words.photo.beside}</Lead>
      </Slot>
      <Slot context={context} name="aside" at={[9, 4]} row={2} stack={4}>
        <Caption style={{ opacity: 0.75 }}>{words.illustration}</Caption>
      </Slot>
    </KindSheet>
  );
}

export function LogoOnPhoto({ context }: { readonly context: SheetContext }) {
  const { view } = context;
  const words = KIND_WORDS[view.language];
  const photo = rulePhoto(brandUniverse(view));
  if (photo === null) return null;
  const portrait = isPortrait(context);
  const [right, ...refused] = shotsOf(view, photo);
  const best = versionsOn(view, photo.calm)[0];
  // No version of the logo holds on the photograph: the page shows none as right.
  if (right === undefined || best === undefined || best.ratio < MIN_RATIO)
    return <Beside context={context} photo={photo} />;
  const number = new Intl.NumberFormat(view.language === 'fr' ? 'fr-FR' : 'en-GB', {
    maximumFractionDigits: 1,
  });
  // A wide photograph leads the page; a narrow one is shown three times at the size its pixels allow.
  const wide = photo.crop.width / photo.crop.height > 1.2;
  return (
    <KindSheet
      context={context}
      rows="minmax(0,1fr) auto"
      stacked="auto minmax(0,1.5fr) minmax(0,1fr) auto"
      gap={2}
    >
      <Slot context={context} name="photos" at={wide ? [1, 8] : [1, 4]} stack={2} className="grid">
        <Tile
          context={context}
          photo={photo}
          shot={right}
          aspect={portrait || wide ? 1.4 : 0.68}
          large
        />
      </Slot>
      <Slot
        context={context}
        name="refused"
        at={wide ? [9, 4] : [5, 8]}
        stack={3}
        className="grid"
        style={{
          gap: u(portrait || !wide ? 2.6 : 1.6),
          ...(portrait || !wide
            ? {
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gridTemplateRows: 'minmax(0, 1fr)',
              }
            : { gridTemplateRows: 'repeat(2, minmax(0, 1fr))' }),
        }}
      >
        {refused.map((shot) => (
          <Tile
            key={shot.key}
            context={context}
            photo={photo}
            shot={shot}
            aspect={portrait ? 1.1 : wide ? 1.6 : 0.68}
            large={false}
          />
        ))}
      </Slot>
      <Slot context={context} name="lead" at={[1, 6]} row={2} stack={1}>
        <Lead width={52}>{words.photo.lead}</Lead>
      </Slot>
      <Slot
        context={context}
        name="aside"
        at={[8, 5]}
        row={2}
        stack={4}
        style={{ color: inkOf(context) }}
      >
        <Caption style={{ fontSize: u(1.13), fontWeight: 600 }}>
          {words.photo.measured(number.format(best.ratio))}
        </Caption>
        <Caption style={{ marginTop: u(0.3) }}>{words.photo.minimum}</Caption>
        <Caption style={{ marginTop: u(0.3), opacity: 0.75 }}>{words.illustration}</Caption>
      </Slot>
    </KindSheet>
  );
}
