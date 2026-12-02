'use client';

import { useRef, useSyncExternalStore, type CSSProperties } from 'react';
import type { SceneId } from '../../../studio/mockups/mockup-stage';
import { MockupStage, renderKey } from '../../../studio/mockups/mockup-stage';
import { demoFor } from '../../demo';
import { LazyMount } from '../../home/lazy-mount';
import { keepSnapshot, snapshotOf, subscribeSnapshots } from './wall-snapshots';

// One tile of the wall: a real designers' photograph composed with an example brand's logo by the studio's
// compositor. Until the picture is there (no script, first paint, a failed render), the tile is the brand's
// card: its paper colour and its real logo file, never an empty grey. Only the first tile showing a
// composition renders it; the others read the same small image (wall-snapshots.ts).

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
  const card: CardStyle = { '--card-paper': view.colors.neutralLight };

  return (
    <div className="wall-scene" data-scene={scene} style={card}>
      <div className="wall-scene__card">
        <img src={view.logo.color} alt="" className="wall-scene__logo" decoding="async" />
      </div>
      {image === null ? null : (
        <img src={image} alt="" className="wall-scene__shot" decoding="async" />
      )}
      {renders && image === null ? (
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
