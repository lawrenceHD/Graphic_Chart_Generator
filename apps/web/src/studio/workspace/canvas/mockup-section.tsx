'use client';

import type { SurfaceDirection } from '@app/mockup-engine';
import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import { MockupStage, type SceneId } from '../../mockups/mockup-stage';
import { sectionScenes } from '../../pages/mockup-plan';
import type { BrandView } from '../brand-view';
import type { Directing } from '../mockup-inspector';
import { SheetLabel } from './sheet-label';
import type { Selection } from './selection';

/** The computed mockups, after the guideline sheets; each scene (and each object in it) can be selected. */
export function MockupSection({
  view,
  pageCount,
  cols,
  gridWidth,
  selection,
  onSelect,
  directing,
  onDirected,
}: {
  readonly view: BrandView;
  readonly pageCount: number;
  readonly cols: 1 | 2;
  readonly gridWidth: number;
  readonly selection: Selection | null;
  readonly onSelect: (selection: Selection) => void;
  readonly directing: Directing;
  readonly onDirected: (scene: SceneId, directions: readonly SurfaceDirection[]) => void;
}) {
  const t = useTranslations('workspace');
  return (
    <section aria-labelledby="mockups-title" className="mt-20 scroll-mt-14" data-mockups>
      <h2 id="mockups-title" className="m-0 mb-1 font-display text-3xl font-bold tracking-tight">
        {t('mockups')}
      </h2>
      <p className="m-0 mb-6 max-w-xl text-sm text-ink-2">{t('mockupsLead')}</p>
      <div
        className={`grid gap-x-14 gap-y-10 ${cols === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}
        style={{ width: gridWidth }}
      >
        {sectionScenes(view).map((scene, index) => {
          const selected = selection?.kind === 'mockup' && selection.id === scene;
          const style: CSSProperties & Record<'--d', string> = {
            '--d': `${String(0.7 + index * 0.08)}s`,
          };
          return (
            <div
              key={scene}
              data-mockup={scene}
              className={`sheet-in ${index === 0 && cols === 2 ? 'col-span-2' : ''}`}
              style={style}
            >
              <SheetLabel
                number={pageCount + index + 1}
                title={t(`scenes.${scene}`)}
                selected={selected}
                portrait={false}
                onSelect={() => {
                  onSelect({ kind: 'mockup', id: scene });
                }}
              />
              <div
                role="button"
                tabIndex={-1}
                onPointerDown={() => {
                  onSelect({ kind: 'mockup', id: scene });
                }}
                className={`overflow-hidden rounded-[16px] shadow-[0_1px_2px_oklch(0.2_0.01_60/0.06),0_18px_40px_-18px_oklch(0.2_0.01_60/0.32)] outline-2 outline-offset-[6px] ${selected ? 'outline-ink' : 'outline-transparent'}`}
              >
                <MockupStage
                  proof
                  choices={directing.choices(scene)}
                  onDirected={onDirected}
                  pick={{
                    groupLabel: t('mockup.pickGroup', { scene: t(`scenes.${scene}`) }),
                    selected: selected ? (selection.object ?? null) : null,
                    onSelect: (object) => {
                      onSelect(
                        object === null
                          ? { kind: 'mockup', id: scene }
                          : { kind: 'mockup', id: scene, object },
                      );
                    },
                    labelOf: (kind, number) => t(`mockup.object.${kind}`, { n: number }),
                  }}
                  failedLabel={t('mockupFailed')}
                  retryLabel={t('retry')}
                  scene={scene}
                  view={view}
                  label={t('mockupAlt', {
                    scene: t(`scenes.${scene}`),
                    brand: view.name,
                  })}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
