'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import type { SceneId } from '../../../studio/mockups/mockup-stage';
import { MockupStage, renderKey } from '../../../studio/mockups/mockup-stage';
import { demoFor } from '../../demo';
import { LazyMount } from '../../home/lazy-mount';
import { keepSnapshot, snapshotOf, subscribeSnapshots } from './wall-snapshots';

// One tile of the wall: a real designers' photograph composed with an example brand's logo by the studio's
// compositor. The tile first shows the composition pre-rendered by that same compositor (public/wall/, one
// small image per brand and scene): it is there at first paint, with no script and no WebGL context. Only if
// that file is missing (a new brand or scene) does the tile render the composition live, once, and keep it
// as a small image (wall-snapshots.ts). Never the bare logo on a flat.

/** Where the pre-rendered composition of a brand and a scene lives. */
export const wallImage = (exampleId: string, scene: SceneId): string =>
  `/wall/${exampleId}-${scene}.webp`;

type CardStyle = CSSProperties & {
  readonly '--card-paper': string;
};

const noSnapshot = (): null => null;

export function WallScene({
  scene,
  exampleId,
  label,
  failedLabel,
  retryLabel,
  renders,
}: {
  readonly scene: SceneId;
  readonly exampleId: string;
  readonly label: string;
  readonly failedLabel: string;
  readonly retryLabel: string;
  /** True for the one tile that renders the composition; the others wait for its image. */
  readonly renders: boolean;
}) {
  const { view } = demoFor(exampleId);
  const key = `${scene}|${renderKey(view)}`;
  const image = useSyncExternalStore(subscribeSnapshots, () => snapshotOf(key), noSnapshot);
  const holder = useRef<HTMLDivElement>(null);
  const [missing, setMissing] = useState(false);
  const shot = useRef<HTMLImageElement>(null);
  // The server-sent image may fail before React attaches onError: read its state once mounted.
  useEffect(() => {
    const node = shot.current;
    if (node !== null && node.complete && node.naturalWidth === 0) setMissing(true);
  }, [exampleId, scene]);
  const card: CardStyle = { '--card-paper': view.colors.neutralLight };

  return (
    <div className="wall-scene" data-scene={scene} data-brand={exampleId} style={card}>
      {missing ? null : (
        <img
          ref={shot}
          src={wallImage(exampleId, scene)}
          alt=""
          className="wall-scene__shot"
          decoding="async"
          onError={() => {
            setMissing(true);
          }}
        />
      )}
      {missing && image !== null ? (
        <img src={image} alt="" className="wall-scene__shot" decoding="async" />
      ) : null}
      {missing && renders && image === null ? (
        <div ref={holder} className="wall-scene__source" aria-hidden="true" inert>
          <LazyMount className="size-full" margin="200px">
            <MockupStage
              scene={scene}
              view={view}
              label={label}
              failedLabel={failedLabel}
              retryLabel={retryLabel}
              onDirected={() => {
                const canvas = holder.current?.querySelector('canvas');
                if (canvas !== null && canvas !== undefined) void keepSnapshot(key, canvas);
              }}
            />
          </LazyMount>
        </div>
      ) : null}
    </div>
  );
}
