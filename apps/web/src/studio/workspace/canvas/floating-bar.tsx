'use client';

import { Columns2, Maximize2, Minus, Plus, RectangleHorizontal } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { PageNavigator } from '../page-navigator';
import { IconButton } from '../top-bar';

/** The bar under the table (a reserved row, never over a sheet): contents navigator, zoom, fit, one or two pages per row. */
export function FloatingBar({
  entries,
  current,
  onGo,
  onMockups,
  zoom,
  cols,
  onNudge,
  onFit,
  onColumns,
}: {
  /** Empty when there is nothing to navigate yet (no navigator, no separator). */
  readonly entries: readonly { readonly id: string; readonly title: string }[];
  readonly current: string | null;
  readonly onGo: (id: string) => void;
  readonly onMockups: () => void;
  readonly zoom: number;
  readonly cols: 1 | 2;
  readonly onNudge: (delta: number) => void;
  readonly onFit: () => void;
  readonly onColumns: (next: 1 | 2) => void;
}) {
  const t = useTranslations('workspace');
  return (
    <div className="flex shrink-0 justify-center px-2 pt-2 pb-3">
      <div className="relative flex w-max max-w-full items-center gap-0.5 rounded-full border border-line bg-surface p-1">
        {entries.length === 0 ? null : (
          <>
            <PageNavigator entries={entries} current={current} onGo={onGo} onMockups={onMockups} />
            <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-line" />
          </>
        )}
        <IconButton
          label={t('zoomOut')}
          onClick={() => {
            onNudge(-0.1);
          }}
        >
          <Minus aria-hidden="true" className="size-4" />
        </IconButton>
        <span className="tabular w-12 text-center font-mono text-xs text-ink-2">
          {Math.round(zoom * 100)} %
        </span>
        <IconButton
          label={t('zoomIn')}
          onClick={() => {
            onNudge(0.1);
          }}
        >
          <Plus aria-hidden="true" className="size-4" />
        </IconButton>
        <IconButton label={t('fit')} className="max-sm:hidden" onClick={onFit}>
          <Maximize2 aria-hidden="true" className="size-4" />
        </IconButton>
        <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-line max-sm:hidden" />
        <IconButton
          label={cols === 2 ? t('oneColumn') : t('twoColumns')}
          className="max-sm:hidden"
          onClick={() => {
            onColumns(cols === 2 ? 1 : 2);
          }}
        >
          {cols === 2 ? (
            <RectangleHorizontal aria-hidden="true" className="size-4" />
          ) : (
            <Columns2 aria-hidden="true" className="size-4" />
          )}
        </IconButton>
      </div>
    </div>
  );
}
