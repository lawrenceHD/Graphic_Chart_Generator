'use client';

import { useInView } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  CodeXml,
  Crosshair,
  Diamond,
  Layers,
  PanelLeft,
  Paperclip,
  Pause,
  PenTool,
  Play,
  Plus,
  Share,
  Sun,
  Type,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotionSafe } from '../../../ui/reduced-motion';
import { usePagePaused } from './use-page-paused';
import { demoFor } from '../../demo';
import { useBrand } from '../../home/brand-context';
import { stepIndex, stripPages } from './model';
import { guidelinePageCount } from './page-count';
import { PipelineCanvas } from './pipeline-canvas';
import { PipelineCode } from './pipeline-code';
import { PAGE_BLOCKS, PipelinePreview, PipelineStrip } from './pipeline-preview';
import { stageAt } from './sequence';
import { useLogoGround } from './use-logo-ground';
import { useSequence } from './use-sequence';
import './pipeline.css';

// Section 4 of the home (PLAN.md): the node editor of the inspiration shot, wired to the example brand. The
// tabs are the example brands; the strip walks the guideline's pages (pause button, WCAG 2.2.2); under
// reduced motion it keeps walking and typing, without the large movements (fades and colour only).

const STEP_MS = 2800;
const RAIL = [Type, Layers, PenTool, Crosshair, Paperclip] as const;
const ICON_BUTTON =
  'grid size-8 cursor-pointer place-items-center rounded-[8px] text-ink-2 ring-1 ring-[var(--pipe-edge)] transition-colors hover:bg-[var(--pipe-row)] hover:text-ink';

export function NodePipeline() {
  const t = useTranslations('homeClose.pipeline');
  const { examples, example, view, select } = useBrand();
  // Only the page's pause button (WCAG 2.2.2) freezes the strip. Reduced motion keeps it walking, with fades only.
  const reduce = usePagePaused();
  const calm = useReducedMotionSafe();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.1 });
  const [seen, setSeen] = useState(false);
  // The strip position belongs to one brand: another brand starts again at its first page, on the same render.
  const [cursor, setCursor] = useState({ id: example.id, index: 0 });
  const index = cursor.id === example.id ? cursor.index : 0;
  const [paused, setPaused] = useState(false);
  const pages = useMemo(() => stripPages(demoFor(example.id).document), [example.id]);
  const count = useMemo(() => guidelinePageCount(demoFor(example.id).document), [example.id]);
  const playing = !reduce && !paused;
  // The 8 s sequence: starts once the editor's top passes 60 % of the viewport (an amount would never be
  // reached by the tall phone layout), again on each brand and each replay.
  const ready = useInView(ref, { margin: '0px 0px -40% 0px' });
  const [replays, setReplays] = useState(0);
  const time = useSequence(ready, `${example.id}:${String(replays)}`, reduce);
  const stage = stageAt(time, { swatches: 3, blocks: PAGE_BLOCKS, thumbs: pages.length });
  const ground = useLogoGround(example);

  useEffect(() => {
    if (inView) setSeen(true);
  }, [inView]);

  const step = useCallback(
    (delta: number): void => {
      setCursor((current) => ({
        id: example.id,
        index: stepIndex(current.id === example.id ? current.index : 0, delta, pages.length),
      }));
    },
    [example.id, pages.length],
  );

  useEffect(() => {
    if (!playing || !inView || !stage.done) return;
    const timer = setInterval(() => {
      step(1);
    }, STEP_MS);
    return () => {
      clearInterval(timer);
    };
  }, [playing, inView, step, stage.done]);

  const live = seen && !reduce;
  const move = (delta: number): void => {
    setPaused(true);
    step(delta);
  };

  return (
    <section
      id="pipeline"
      aria-labelledby="pipeline-title"
      data-calm={calm ? '' : undefined}
      className="pipe theme-night relative scroll-mt-24 overflow-hidden bg-black px-3 py-24 text-ink sm:px-6 lg:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-40 mx-auto h-[70%] max-w-6xl rounded-full bg-[radial-gradient(closest-side,oklch(0.4_0_0/0.35),transparent)] blur-2xl"
      />
      <div className="relative mx-auto flex max-w-[1240px] flex-col gap-12">
        <header className="mx-auto flex max-w-3xl flex-col items-center gap-5 text-center">
          <h2
            id="pipeline-title"
            className="m-0 font-display text-[clamp(2.25rem,5vw,4rem)] leading-[0.98] font-extrabold tracking-[-0.035em] text-balance"
          >
            {t('title')}
          </h2>
          <p className="m-0 max-w-[62ch] text-base text-pretty text-ink-2 sm:text-lg">
            {t('lead')}
          </p>
        </header>

        <div
          ref={ref}
          className="pipe-window"
          role="group"
          aria-label={t('editorLabel', { brand: example.name })}
        >
          <div className="pipe-bar flex min-w-0 items-center gap-2 px-1 py-1">
            <span aria-hidden="true" className={`${ICON_BUTTON} hidden md:grid`}>
              <PanelLeft className="size-4" />
            </span>
            <span aria-hidden="true" className="hidden size-8 place-items-center text-ink md:grid">
              <span className="grid grid-cols-2 gap-[3px]">
                {[0, 1, 2, 3].map((dot) => (
                  <span key={dot} className="size-[5px] rounded-full bg-current" />
                ))}
              </span>
            </span>
            <div
              role="group"
              aria-label={t('tabsLabel')}
              className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto"
            >
              {examples.map((entry) => {
                const active = entry.id === example.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    aria-pressed={active}
                    aria-label={t('tabSelect', { brand: entry.name })}
                    onClick={() => {
                      select(entry.id);
                    }}
                    className="inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-2 rounded-[8px] px-3 text-[12px] whitespace-nowrap text-ink-2 transition-colors hover:text-ink aria-pressed:bg-[var(--pipe-row)] aria-pressed:text-ink"
                  >
                    <Diamond aria-hidden="true" className="size-3" />
                    {entry.name}
                    {active ? <X aria-hidden="true" className="size-3 text-ink-3" /> : null}
                  </button>
                );
              })}
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center text-ink-3"
              >
                <Plus className="size-4" />
              </span>
            </div>
            <div className="hidden items-center gap-1.5 lg:flex">
              <button
                type="button"
                aria-label={t('prev')}
                className={ICON_BUTTON}
                onClick={() => {
                  move(-1);
                }}
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                aria-label={t('next')}
                className={ICON_BUTTON}
                onClick={() => {
                  move(1);
                }}
              >
                <ChevronRight aria-hidden="true" className="size-4" />
              </button>
              <span className="inline-flex h-8 items-center rounded-[8px] px-3 font-sans text-[12px] text-ink-2 ring-1 ring-[var(--pipe-edge)] tabular">
                {t('pages', { count })}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span aria-hidden="true" className={`${ICON_BUTTON} hidden sm:grid`}>
                <CodeXml className="size-4" />
              </span>
              <button
                type="button"
                aria-label={playing ? t('pause') : t('play')}
                disabled={reduce}
                className={`${ICON_BUTTON} disabled:cursor-default disabled:opacity-60`}
                onClick={() => {
                  setPaused(playing);
                }}
              >
                {playing ? (
                  <Pause aria-hidden="true" className="size-4" />
                ) : (
                  <Play aria-hidden="true" className="size-4" />
                )}
              </button>
              <span aria-hidden="true" className={`${ICON_BUTTON} hidden sm:grid`}>
                <Share className="size-4" />
              </span>
              <Link
                href="/start"
                className="inline-flex min-h-8 items-center rounded-[8px] bg-[var(--brand)] px-3.5 text-[13px] font-semibold text-[var(--on-brand)] no-underline transition-opacity hover:opacity-90"
              >
                {t('export')}
              </Link>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pipe-rail flex-col items-center gap-4 pt-3 pb-1 text-ink-2"
          >
            {RAIL.map((Icon, position) => (
              <Icon
                key={Icon.displayName ?? String(position)}
                className={`size-4 ${position === 1 ? 'text-ink' : ''}`}
              />
            ))}
            <span className="mt-auto flex flex-col items-center gap-4">
              <Sun className="size-4" />
              <span className="grid size-8 place-items-center rounded-full bg-[var(--brand)] text-[var(--on-brand)]">
                <Plus className="size-4" />
              </span>
            </span>
          </div>

          <PipelineCanvas
            example={example}
            view={view}
            live={live && inView}
            stage={stage}
            time={time}
            calm={calm}
            ground={ground}
          />
          <PipelinePreview
            example={example}
            pages={pages}
            index={index}
            still={reduce}
            calm={calm}
            stage={stage}
            time={time}
            count={count}
            onReplay={() => {
              setCursor({ id: example.id, index: 0 });
              setReplays((value) => value + 1);
            }}
          />
          <PipelineStrip
            example={example}
            view={view}
            pages={pages}
            index={index}
            thumbs={stage.thumbs}
          />
          <PipelineCode view={view} live={live} />
        </div>

        <p className="m-0 text-center text-sm text-ink-3">{t('note')}</p>
      </div>
    </section>
  );
}
