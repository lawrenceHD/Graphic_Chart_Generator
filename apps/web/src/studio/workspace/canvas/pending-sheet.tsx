'use client';

import type { PageType } from '@app/contracts';
import { useTranslations } from 'next-intl';
import type { Timeline } from '../../timeline';
import { PAGE_STEP } from '../brand-view';

// While the analysis runs, each page waits for its step, then is "composed" (sweep) and laid down.
export const INITIAL_PAGES: readonly PageType[] = [
  'cover',
  'manifesto',
  'logo',
  'clear-space',
  'do-dont',
  'palette',
  'contrast',
  'typography',
  'tone-of-voice',
  'tokens',
];

export function stepState(timeline: Timeline, type: PageType): 'waiting' | 'composing' {
  const step = timeline.steps[PAGE_STEP[type] - 1];
  return step?.state === 'running' || step?.state === 'done' ? 'composing' : 'waiting';
}

export function PendingSheet({
  type,
  state,
}: {
  readonly type: PageType;
  readonly state: 'waiting' | 'composing';
}) {
  const t = useTranslations('workspace');
  return (
    <div
      className={`relative aspect-[297/210] w-full overflow-hidden rounded-[14px] border border-line bg-surface ${state === 'composing' ? 'sweep' : ''}`}
    >
      <div className="absolute inset-0 flex flex-col gap-4 p-8" aria-hidden="true">
        <div className="skeleton h-3 w-1/3 rounded-full" />
        <div className="mt-4 grid flex-1 grid-cols-12 gap-5">
          <div className="col-span-4 flex flex-col gap-3">
            <div className="skeleton h-9 w-4/5 rounded-lg" />
            <div className="skeleton h-3 w-full rounded-full" />
            <div className="skeleton h-3 w-2/3 rounded-full" />
          </div>
          <div className="skeleton col-span-8 rounded-xl" />
        </div>
      </div>
      <p className="absolute right-4 bottom-3 m-0 font-mono text-[11px] text-ink-3">
        {state === 'composing' ? t('composing') : t('waitingStep', { step: PAGE_STEP[type] })}
      </p>
    </div>
  );
}
