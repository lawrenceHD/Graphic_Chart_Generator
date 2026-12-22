'use client';

import { AnimatePresence, motion } from 'motion/react';
import { Check, Download, LayoutGrid, MousePointer2, Palette, RotateCcw, Type } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useLayoutEffect, useRef } from 'react';
import type { LandingExample } from '../../example-source';
import { DemoSheet } from '../../demo-sheet';
import { HeadingScope } from '../../../studio/pages/heading';
import { DURATION, EASE, seconds } from '../../../ui/motion-tokens';
import type { BrandView } from '../../../studio/workspace/brand-view';
import type { StripPage } from './model';
import { MARK, type Stage } from './sequence';

/** Page blocks of the sequence (sequence.ts counts): the renderer's slots are spread over them. */
export const PAGE_BLOCKS = 6;

/** Marks the slots of the mounted page in or out: slot i of n is in once its share of the blocks has begun. */
function useBlockReveal(blocks: number) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const slots = ref.current?.querySelectorAll<HTMLElement>('[data-slot]') ?? [];
    slots.forEach((slot, position) => {
      const due = Math.floor((position * PAGE_BLOCKS) / slots.length) + 1;
      slot.dataset.mount = blocks >= due ? 'in' : 'out';
    });
  });
  return ref;
}

const STEPS = ['logo', 'swatches', 'specimen', 'page', 'strip', 'export'] as const;

/** The step under way at `time`, for the caption. */
function stepAt(time: number): (typeof STEPS)[number] {
  if (time >= MARK.export) return 'export';
  if (time >= MARK.strip) return 'strip';
  if (time >= MARK.page) return 'page';
  if (time >= MARK.specimen) return 'specimen';
  if (time >= MARK.swatches) return 'swatches';
  return 'logo';
}

// The right pane: the page under the strip's cursor, drawn by the studio's renderer, then the strip itself
// (one segment per page type) and the share of each colour in the logo, the shot's audio track.

// Frozen by the page's pause: no transition. Calm (reduced motion): a fade only. Otherwise a short rise and settle.
function enter(
  still: boolean,
  calm: boolean,
): false | { opacity: number; scale?: number; y?: number } {
  if (still) return false;
  return calm ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 };
}

const TOOLS = [MousePointer2, Type, Palette, LayoutGrid, Download] as const;

export function PipelinePreview({
  example,
  pages,
  index,
  still,
  calm,
  stage,
  time,
  onReplay,
  count,
}: {
  readonly example: LandingExample;
  readonly pages: readonly StripPage[];
  readonly index: number;
  readonly still: boolean;
  readonly calm: boolean;
  readonly stage: Stage;
  readonly time: number;
  readonly onReplay: () => void;
  /** Pages of the guideline (page-count.ts). */
  readonly count: number;
}) {
  const t = useTranslations('homeClose.pipeline');
  // The sequence mounts the cover; the strip walks the pages once it is done.
  const page = pages[stage.done ? index : 0];
  const mount = useBlockReveal(stage.blocks);
  const step = stepAt(time);
  const progress = Math.min(1, Math.max(0, (time - MARK.export) / (MARK.end - MARK.export)));
  return (
    <div className="pipe-preview relative grid min-h-0 place-items-center overflow-hidden rounded-[10px] bg-[var(--pipe-pane)] px-4 py-8 ring-1 ring-[var(--pipe-edge)] ring-inset sm:px-14">
      <ul
        aria-hidden="true"
        className="absolute top-4 right-3 m-0 hidden list-none flex-col gap-4 p-0 text-ink-2 sm:flex"
      >
        {TOOLS.map((Icon, position) => (
          <li key={Icon.displayName ?? String(position)}>
            <Icon className={`size-4 ${position === 0 ? 'text-ink' : ''}`} />
          </li>
        ))}
      </ul>
      <div className="absolute top-3 left-3 flex items-center gap-2">
        {stage.done ? (
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs text-ink-2 ring-1 ring-[var(--pipe-edge)] transition-colors hover:bg-[var(--pipe-row)] hover:text-ink"
          >
            <RotateCcw aria-hidden="true" className="size-3.5" />
            {t('replay')}
          </button>
        ) : (
          <p className="m-0 inline-flex min-h-8 items-center gap-2 font-sans text-[11px] tracking-[0.08em] text-ink-2 uppercase tabular">
            <span className="text-ink">
              {`${String(STEPS.indexOf(step) + 1).padStart(2, '0')}/${String(STEPS.length).padStart(2, '0')}`}
            </span>
            {t(`steps.${step}`)}
          </p>
        )}
      </div>
      <figure className="m-0 w-full max-w-[560px]">
        <div className="pipe-frame relative aspect-[297/210] w-full rounded-[6px]">
          <span
            aria-hidden="true"
            className="absolute inset-0 grid place-items-center font-sans text-[11px] tracking-[0.08em] text-ink-3 uppercase"
          >
            {t('frame')}
          </span>
          <AnimatePresence initial={false} mode="popLayout">
            {page === undefined ? null : (
              <motion.div
                key={`${example.id}-${page.type}`}
                className="absolute inset-0"
                initial={enter(still, calm)}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={calm || still ? { opacity: 0 } : { opacity: 0, scale: 1.01 }}
                transition={{
                  duration: seconds(still ? DURATION.instant : DURATION.slow),
                  ease: EASE.outExpo,
                }}
              >
                <div
                  ref={mount}
                  data-on={stage.blocks > 0 ? '' : undefined}
                  className="pipe-mount pipe-step absolute inset-0 overflow-hidden rounded-[6px] shadow-[0_30px_60px_-24px_oklch(0_0_0/0.95)] ring-1 ring-white/10"
                >
                  <HeadingScope value="none">
                    <DemoSheet type={page.type} exampleId={example.id} />
                  </HeadingScope>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <p
          data-on={stage.exported ? '' : undefined}
          className="pipe-step m-0 mt-4 flex items-center gap-3 rounded-full bg-[var(--pipe-row)] py-1.5 pr-4 pl-1.5 text-xs text-ink ring-1 ring-[var(--pipe-edge)]"
        >
          <span className="relative grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--pipe-node)] ring-1 ring-[var(--pipe-edge)]">
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 bg-[var(--pipe-violet)]"
              style={{ height: `${String(Math.round(progress * 100))}%` }}
            />
            {stage.done ? (
              <Check aria-hidden="true" className="relative size-3.5" />
            ) : (
              <Download aria-hidden="true" className="relative size-3.5" />
            )}
          </span>
          <span className="min-w-0 truncate">
            {stage.done ? t('exported', { count }) : t('exporting')}
          </span>
        </p>
        <figcaption className="sr-only" aria-live="polite">
          {page === undefined
            ? ''
            : t('preview', { page: page.title, n: index + 1, total: pages.length })}
        </figcaption>
      </figure>
    </div>
  );
}

export function PipelineStrip({
  example,
  view,
  pages,
  index,
  thumbs,
}: {
  readonly example: LandingExample;
  readonly view: BrandView;
  readonly pages: readonly StripPage[];
  readonly index: number;
  /** Real page thumbnails in place (sequence.ts). */
  readonly thumbs: number;
}) {
  const t = useTranslations('homeClose.pipeline');
  const total = Math.max(1, pages.length);
  const shares = example.colors.map((color) => ({
    ...color,
    share: view.shares?.[color.role] ?? 1 / example.colors.length,
  }));
  const sum = shares.reduce((acc, entry) => acc + entry.share, 0) || 1;
  const list = shares
    .map((entry) => `${entry.hex} ${String(Math.round((entry.share / sum) * 100))} %`)
    .join(', ');
  return (
    <div
      className="pipe-strip rounded-[10px] bg-[var(--pipe-pane)] px-3 pt-2 pb-3 ring-1 ring-[var(--pipe-edge)] ring-inset"
      role="group"
      aria-label={t('timeline')}
    >
      <div className="relative">
        <ol
          aria-hidden="true"
          className="m-0 flex list-none p-0 font-sans text-[10px] text-ink-3 tabular"
        >
          {pages.map((page, position) => (
            <li
              key={page.type}
              className="flex flex-1 flex-col items-center gap-1 overflow-hidden"
              data-current={position === index ? '' : undefined}
            >
              <span className={position === index ? 'text-ink' : ''}>
                {String(position + 1).padStart(2, '0')}
              </span>
              <span className="h-1.5 w-px bg-current" />
            </li>
          ))}
        </ol>
        <div aria-hidden="true" className="mt-1.5 flex items-start gap-[3px]">
          {pages.map((page, position) => (
            <span key={page.type} className="pipe-clip min-w-0 flex-1 rounded-[3px] p-px">
              <span
                data-on={position < thumbs ? '' : undefined}
                className={`pipe-step pipe-thumb block overflow-hidden rounded-[2px] bg-white ${position === index ? '' : 'opacity-75'}`}
              >
                <HeadingScope value="none">
                  <DemoSheet type={page.type} exampleId={example.id} />
                </HeadingScope>
              </span>
            </span>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-x-0 -top-1 bottom-0 overflow-hidden">
          <motion.div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-full"
            initial={false}
            animate={{ x: `${String(((index + 0.5) / total) * 100)}%` }}
            transition={{ duration: seconds(DURATION.slow), ease: EASE.outExpo }}
          >
            <span className="absolute top-0 -left-[5px] h-2.5 w-2.5 rounded-[2px] bg-white" />
            <span className="absolute top-1 bottom-0 left-0 w-px bg-white shadow-[0_0_6px_white]" />
          </motion.div>
        </div>
      </div>
      <div
        role="img"
        aria-label={t('shares', { list })}
        className="mt-2 flex h-7 items-center rounded-[7px] bg-[var(--pipe-row)] px-[22%]"
      >
        <span className="h-full w-1 rounded-l-[3px] bg-ink-3" />
        <span className="flex h-4 flex-1 overflow-hidden">
          {shares.map((entry) => (
            <span
              key={entry.role}
              style={{ flexGrow: entry.share, backgroundColor: entry.hex }}
              className="h-full"
            />
          ))}
        </span>
        <span className="h-full w-1 rounded-r-[3px] bg-ink-3" />
      </div>
    </div>
  );
}
