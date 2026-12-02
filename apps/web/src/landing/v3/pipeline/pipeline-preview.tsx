'use client';

import { AnimatePresence, motion } from 'motion/react';
import { Download, LayoutGrid, MousePointer2, Palette, Type } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { LandingExample } from '../../example-source';
import { DemoSheet } from '../../demo-sheet';
import { HeadingScope } from '../../../studio/pages/heading';
import { DURATION, EASE, seconds } from '../../../ui/motion-tokens';
import type { BrandView } from '../../../studio/workspace/brand-view';
import type { StripPage } from './model';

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
}: {
  readonly example: LandingExample;
  readonly pages: readonly StripPage[];
  readonly index: number;
  readonly still: boolean;
  readonly calm: boolean;
}) {
  const t = useTranslations('homeClose.pipeline');
  const page = pages[index];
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
      <figure className="m-0 w-full max-w-[560px]">
        <div className="relative aspect-[297/210] w-full">
          <AnimatePresence initial={false} mode="popLayout">
            {page === undefined ? null : (
              <motion.div
                key={`${example.id}-${page.type}`}
                className="absolute inset-0 overflow-hidden rounded-[6px] shadow-[0_30px_60px_-24px_oklch(0_0_0/0.95)] ring-1 ring-white/10"
                initial={enter(still, calm)}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={calm || still ? { opacity: 0 } : { opacity: 0, scale: 1.01 }}
                transition={{
                  duration: seconds(still ? DURATION.instant : DURATION.slow),
                  ease: EASE.outExpo,
                }}
              >
                <HeadingScope value="none">
                  <DemoSheet type={page.type} exampleId={example.id} />
                </HeadingScope>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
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
}: {
  readonly example: LandingExample;
  readonly view: BrandView;
  readonly pages: readonly StripPage[];
  readonly index: number;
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
          className="m-0 flex list-none p-0 font-mono text-[10px] text-ink-3 tabular"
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
        <div
          aria-hidden="true"
          className="mt-1.5 flex h-11 gap-[3px] overflow-hidden rounded-[7px]"
        >
          {pages.map((page, position) => (
            <span
              key={page.type}
              className={`pipe-clip flex-1 first:rounded-l-[7px] last:rounded-r-[7px] ${position === index ? '' : 'opacity-70'}`}
            />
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
