'use client';

import { motion } from 'motion/react';
import { ChevronDown, GripVertical, Info, MousePointer2, Plus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState, type ReactNode } from 'react';
import type { LandingExample } from '../../example-source';
import { colorOf } from '../../home/palette-tools';
import type { BrandView } from '../../../studio/workspace/brand-view';
import { bezierPoints, curvePath, type Curve } from './model';
import { flyingSwatch, swatchSlot, type Stage } from './sequence';

// The left pane of the editor: the brief and the logo feed the settings (measured colours, paired faces),
// which feed the contrast check. Cables are drawn on a 600 × 530 board; pulses run along them.

const BRIEF_OUT: Curve = [
  { x: 240, y: 151 },
  { x: 305, y: 151 },
  { x: 300, y: 196 },
  { x: 366, y: 196 },
];
const LOGO_OUT: Curve = [
  { x: 240, y: 363 },
  { x: 308, y: 363 },
  { x: 296, y: 196 },
  { x: 366, y: 196 },
];
const DOWN: Curve = [
  { x: 447, y: 329 },
  { x: 447, y: 340 },
  { x: 447, y: 355 },
  { x: 447, y: 366 },
];
const CABLES: readonly { readonly curve: Curve; readonly stroke: string }[] = [
  { curve: BRIEF_OUT, stroke: 'url(#pipe-a)' },
  { curve: LOGO_OUT, stroke: 'url(#pipe-b)' },
];
const BRIEF_LENGTH = 132;

function shorten(text: string): string {
  if (text.length <= BRIEF_LENGTH) return text;
  const cut = text.slice(0, BRIEF_LENGTH);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

function Pulse({ curve, delay, colour }: { curve: Curve; delay: number; colour: string }) {
  const points = bezierPoints(curve, 28);
  return (
    <motion.circle
      r={3.2}
      cx={0}
      cy={0}
      fill="white"
      style={{ filter: `drop-shadow(0 0 4px ${colour})` }}
      initial={{ opacity: 0 }}
      animate={{
        x: points.map((point) => point.x),
        y: points.map((point) => point.y),
        opacity: points.map((_, index) => (index === 0 || index === points.length - 1 ? 0 : 1)),
      }}
      transition={{ duration: 2.2, ease: 'linear', repeat: Infinity, repeatDelay: 1, delay }}
    />
  );
}

/** The colour travelling from the logo to the settings, at its point along the cable (normal motion only). */
function Travelling({ time, colours }: { time: number; colours: readonly string[] }) {
  const index = flyingSwatch(time, colours.length);
  const colour = index === null ? undefined : colours[index];
  if (index === null || colour === undefined) return null;
  const { start, end } = swatchSlot(index, colours.length);
  const points = bezierPoints(LOGO_OUT, 41);
  const point = points[Math.round(((time - start) / (end - start)) * 40)];
  if (point === undefined) return null;
  return (
    <rect
      x={point.x - 7}
      y={point.y - 7}
      width={14}
      height={14}
      rx={3.5}
      fill={colour}
      stroke="white"
      strokeWidth={1.5}
      style={{ filter: `drop-shadow(0 0 6px ${colour})` }}
    />
  );
}

function Cables({ live, children }: { live: boolean; children?: ReactNode }) {
  return (
    <svg className="pipe-cables" viewBox="0 0 600 530" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="pipe-a" x1="240" x2="366" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--pipe-amber)" />
          <stop offset="1" stopColor="var(--pipe-violet)" />
        </linearGradient>
        <linearGradient id="pipe-b" x1="240" x2="366" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--pipe-cyan)" />
          <stop offset="1" stopColor="var(--pipe-violet)" />
        </linearGradient>
      </defs>
      {CABLES.map(({ curve, stroke }) => (
        <g key={stroke} fill="none" stroke={stroke} strokeLinecap="round">
          <path className="pipe-glow" d={curvePath(curve)} strokeWidth={4} />
          <path d={curvePath(curve)} strokeWidth={1.6} />
        </g>
      ))}
      <path d={curvePath(DOWN)} stroke="var(--pipe-edge)" strokeWidth={1.5} fill="none" />
      <circle cx={240} cy={151} r={4.5} fill="var(--pipe-amber)" />
      <circle cx={240} cy={363} r={4.5} fill="var(--pipe-cyan)" />
      <rect x={361} y={191} width={10} height={10} rx={2.5} fill="var(--pipe-violet)" />
      {children}
      {live ? (
        <>
          <Pulse curve={BRIEF_OUT} delay={0} colour="var(--pipe-amber)" />
          <Pulse curve={LOGO_OUT} delay={1.6} colour="var(--pipe-cyan)" />
          <Pulse curve={DOWN} delay={2.4} colour="var(--pipe-violet)" />
        </>
      ) : null}
    </svg>
  );
}

function NodeHead({ label, aside }: { label: string; aside: ReactNode }) {
  return (
    <div className="flex items-center justify-between px-[1em] pt-[0.9em] pb-[0.6em]">
      <span className="font-sans text-[0.78em] font-medium tracking-[0.12em] text-ink-2 uppercase">
        {label}
      </span>
      {aside}
    </div>
  );
}

function useTyped(text: string, live: boolean): number {
  const [count, setCount] = useState(text.length);
  useEffect(() => {
    if (!live) {
      setCount(text.length);
      return;
    }
    setCount(0);
    // Two characters a tick; the interval stops itself on the tick that reaches the end (the updater stays pure).
    let typed = 0;
    const timer = setInterval(() => {
      typed = Math.min(typed + 2, text.length);
      setCount(typed);
      if (typed >= text.length) clearInterval(timer);
    }, 45);
    return () => {
      clearInterval(timer);
    };
  }, [live, text]);
  return Math.min(count, text.length);
}

export function PipelineCanvas({
  example,
  view,
  live,
  stage,
  time,
  calm,
  ground,
}: {
  readonly example: LandingExample;
  readonly view: BrandView;
  readonly live: boolean;
  readonly stage: Stage;
  readonly time: number;
  readonly calm: boolean;
  /** The ground the colour logo reads on, measured (logo-ground.ts). */
  readonly ground: string;
}) {
  const t = useTranslations('homeClose.pipeline');
  const brief = shorten((view.brief ?? view.mission).trim());
  const typed = useTyped(brief, live);
  const [pair] = example.contrasts;
  const rows = [
    { key: 'primary', swatch: colorOf(example, 'primary'), value: colorOf(example, 'primary') },
    { key: 'accent', swatch: colorOf(example, 'accent'), value: colorOf(example, 'accent') },
    {
      key: 'paper',
      swatch: colorOf(example, 'neutralLight'),
      value: colorOf(example, 'neutralLight'),
    },
    { key: 'display', font: view.pairing.display.css, value: view.pairing.display.name },
    { key: 'text', font: view.pairing.text.css, value: view.pairing.text.name },
  ] as const;
  const colours = rows.flatMap((row) => ('swatch' in row ? [row.swatch] : []));
  return (
    <div className="pipe-canvas rounded-[10px] bg-[var(--pipe-pane)] ring-1 ring-[var(--pipe-edge)] ring-inset">
      <div className="pipe-board">
        <Cables live={live && stage.done}>
          {calm ? null : <Travelling time={time} colours={colours} />}
        </Cables>

        <article className="pipe-node" data-node="brief" aria-label={t('nodes.brief')}>
          <NodeHead
            label={t('nodes.brief')}
            aside={<Info aria-hidden="true" className="size-[1.1em] text-ink-3" />}
          />
          <p className="m-0 overflow-hidden px-[1em] pb-[1em] font-sans text-[0.92em] leading-[1.55] text-ink">
            <span className="sr-only">{brief}</span>
            <span aria-hidden="true">
              {brief.slice(0, typed)}
              <span className="pipe-caret ml-px inline-block h-[1.1em] w-[0.55em] translate-y-[0.18em] bg-[var(--pipe-violet)]" />
            </span>
          </p>
        </article>

        <article
          className="pipe-node"
          data-node="logo"
          data-selected=""
          aria-label={t('nodes.logo')}
        >
          <NodeHead
            label={t('nodes.logo')}
            aside={
              <span
                aria-hidden="true"
                className="size-[0.6em] rounded-full bg-success shadow-[0_0_8px_var(--success)]"
              />
            }
          />
          <div
            className="relative mx-[0.7em] mb-[0.7em] grid min-h-28 flex-1 place-items-center rounded-[9px] p-[12%]"
            style={{ backgroundColor: ground }}
          >
            <img
              data-on={stage.logo ? '' : undefined}
              src={example.logo}
              alt={t('logoAlt', { brand: example.name })}
              width={160}
              height={96}
              loading="lazy"
              decoding="async"
              className="pipe-step max-h-full w-full object-contain"
            />
            <span
              aria-hidden="true"
              className="absolute top-[0.5em] right-[0.5em] grid size-[1.6em] place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm"
            >
              <X className="size-[0.9em]" />
            </span>
          </div>
          <MousePointer2
            aria-hidden="true"
            className="absolute -right-[0.6em] -bottom-[0.9em] size-[1.5em] fill-white text-black"
          />
        </article>

        <article className="pipe-node" data-node="settings" aria-label={t('nodes.settings')}>
          <NodeHead
            label={t('nodes.settings')}
            aside={<Plus aria-hidden="true" className="size-[1.1em] text-ink-3" />}
          />
          <dl className="m-0 flex flex-1 flex-col justify-between gap-[0.35em] px-[0.7em] pb-[0.8em]">
            {rows.map((row, position) => {
              const on = 'swatch' in row ? position < stage.swatches : stage.specimen;
              return (
                <div
                  key={row.key}
                  className="relative flex min-h-[2.1em] items-center gap-[0.6em] rounded-[7px] bg-[var(--pipe-row)] px-[0.6em]"
                >
                  {'swatch' in row ? (
                    <span
                      aria-hidden="true"
                      data-on={on ? '' : undefined}
                      className="pipe-step size-[1.15em] shrink-0 rounded-[4px] ring-1 ring-white/20"
                      style={{ backgroundColor: row.swatch }}
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      data-on={on ? '' : undefined}
                      className="pipe-step w-[1.15em] shrink-0 text-center text-[0.95em] leading-none text-[var(--pipe-amber)]"
                      style={{ fontFamily: row.font }}
                    >
                      Aa
                    </span>
                  )}
                  <dt className="text-[0.85em] text-ink-3">{t(`rows.${row.key}`)}</dt>
                  <dd
                    data-on={on ? '' : undefined}
                    className="pipe-step m-0 ml-auto truncate text-[0.85em] text-ink"
                    style={'font' in row ? { fontFamily: row.font } : undefined}
                  >
                    <span className={'swatch' in row ? 'font-mono uppercase' : ''}>
                      {row.value}
                    </span>
                  </dd>
                  <ChevronDown aria-hidden="true" className="size-[0.9em] shrink-0 text-ink-3" />
                  <GripVertical
                    aria-hidden="true"
                    className="absolute -right-[1.4em] hidden size-[1em] text-ink-3 md:block"
                  />
                </div>
              );
            })}
          </dl>
        </article>

        <span
          aria-hidden="true"
          className="pipe-plus hidden size-[18px] place-items-center rounded-full bg-[var(--pipe-row)] text-ink-2 ring-1 ring-[var(--pipe-edge)] md:grid"
        >
          <Plus className="size-3" />
        </span>

        <article className="pipe-node" data-node="contrast" aria-label={t('nodes.contrast')}>
          <NodeHead
            label={t('nodes.contrast')}
            aside={<Plus aria-hidden="true" className="size-[1.1em] text-ink-3" />}
          />
          {pair === undefined ? null : (
            <div
              data-on={stage.specimen ? '' : undefined}
              className="pipe-step flex flex-1 items-center gap-[0.7em] px-[0.8em] pb-[0.8em]"
            >
              <span
                aria-hidden="true"
                className="grid aspect-square h-full max-h-[2.6em] min-h-9 place-items-center rounded-[8px] text-[1.05em] font-semibold ring-1 ring-white/15"
                style={{
                  backgroundColor: colorOf(example, pair.background),
                  color: colorOf(example, pair.foreground),
                  fontFamily: view.pairing.display.css,
                }}
              >
                Aa
              </span>
              <span className="inline-flex min-h-[2em] min-w-0 flex-wrap items-center gap-x-[0.4em] rounded-[1.1em] px-[0.9em] py-[0.25em] text-[0.85em] leading-tight text-ink ring-1 ring-[var(--pipe-cyan)]/70">
                <span className="font-mono tabular">{pair.ratio}:1</span>
                <span className="min-w-0 text-ink-2">
                  {t('contrastPair', { level: pair.level.toUpperCase() })}
                </span>
              </span>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
