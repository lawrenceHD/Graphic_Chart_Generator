'use client';

import { contrastRatio, type WcagLevel } from '@app/color-engine';
import {
  Check,
  FileText,
  Layers,
  LayoutGrid,
  Loader,
  Palette,
  ScanLine,
  Settings2,
  Type,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { demoFor } from '../../demo';
import { useBrand } from '../../home/brand-context';
import { NAV_ANCHORS } from '../nav/anchors';
import { proofData, STEP_IDS, stepStates, type StepId, type StepState } from './proof-data';
import './proof-dashboard.css';

// 7 · Proof (765682374195291456.jpg): a light glass dashboard. Left rail, top bar, a large title with three
// figures, an organic shape, a findings table and an overview card on the right, step cards along the bottom.
// Every value is computed by Charta's engines on the active example (proof-data.ts): nothing typed by hand.
// When the board scrolls into view the four analysis steps replay; the final state (all done) is what the
// server renders and what a visitor who asked for reduced motion sees.

// WCAG levels in the notation designers read, the same in every language.
const LEVEL: Readonly<Record<WcagLevel, string>> = {
  aaa: 'AAA',
  aa: 'AA',
  'large-ui': 'AA 18 pt',
  fail: '< 3:1',
};
const STEP_ICON: Readonly<Record<StepId, typeof ScanLine>> = {
  read: ScanLine,
  palette: Palette,
  write: Type,
  assemble: Layers,
};
const STEP_MS = 1100;

/** Replays the analysis once the board is in view; null cursor = final state (every step done). */
function useReplay(enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  useEffect(() => {
    const node = ref.current;
    if (!enabled || node === null) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const advance = (step: number): void => {
      setCursor(step >= STEP_IDS.length ? null : step);
      if (step < STEP_IDS.length)
        timer = setTimeout(() => {
          advance(step + 1);
        }, STEP_MS);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          advance(0);
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [enabled]);
  return { ref, cursor };
}

export function ProofDashboard() {
  const t = useTranslations('homeStory.proof');
  const { example, view } = useBrand();
  const data = proofData(example, view, demoFor(example.id).document);
  // The replay is a sequence of states (done, running, pending), not a movement: it plays under reduced
  // motion too, only its spinner turns into a pulse (see the stylesheet).
  const { ref, cursor } = useReplay(true);
  const states: readonly StepState[] =
    cursor === null ? STEP_IDS.map(() => 'done') : stepStates(cursor);
  const detail: Readonly<Record<StepId, string>> = {
    read: t('steps.readDetail', { count: data.variants }),
    palette: t('steps.paletteDetail', { count: data.colorCount }),
    write: t('steps.writeDetail'),
    assemble: t('steps.assembleDetail', { count: data.pages }),
  };
  // The card in progress stands up; once the replay is over the last step, the document, keeps the lift.
  const lifted = cursor === null ? STEP_IDS.length - 1 : cursor;
  const sector = example.sector ?? t('overview.sectorNone');

  return (
    <section
      id={NAV_ANCHORS.proof}
      aria-labelledby="proof-title"
      className="proof-dashboard relative overflow-x-clip px-3 py-24 sm:px-6 md:py-36"
    >
      <div ref={ref} className="pd-frame mx-auto max-w-[72rem]">
        <aside aria-hidden="true" className="pd-rail hidden md:flex">
          <Monogram
            name={example.name}
            fill={data.primary}
            logo={view.logo}
            className="pd-rail-logo"
          />
          <span className="pd-rail-btn pd-rail-on">
            <LayoutGrid className="size-4" />
          </span>
          <span className="pd-rail-btn">
            <Palette className="size-4" />
          </span>
          <span className="pd-rail-btn">
            <Type className="size-4" />
          </span>
          <span className="pd-rail-btn">
            <Settings2 className="size-4" />
          </span>
          <span className="pd-rail-btn mt-auto">
            <FileText className="size-4" />
          </span>
        </aside>

        <div className="pd-main">
          <div className="pd-top">
            <div className="flex min-w-0 items-center gap-3">
              <Monogram
                name={example.name}
                fill={data.primary}
                logo={view.logo}
                className="pd-avatar"
              />
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-semibold text-ink">
                  {example.name}
                </span>
                <span className="block truncate text-xs text-ink-3">{sector}</span>
              </span>
            </div>
            <ul
              aria-hidden="true"
              className="m-0 hidden list-none gap-7 p-0 text-[13px] font-medium text-ink-2 lg:flex"
            >
              <li className="text-ink">{t('tabs.contrasts')}</li>
              <li>{t('tabs.palette')}</li>
              <li>{t('tabs.type')}</li>
            </ul>
            <span className="pd-chip">{t('demo')}</span>
          </div>

          <div className="pd-grid">
            <div className="pd-left">
              <div className="pd-head">
                <div>
                  <p className="m-0 text-[11px] font-medium tracking-[0.14em] text-ink-3 uppercase">
                    {t('eyebrow')}
                  </p>
                  <h2
                    id="proof-title"
                    className="pd-title m-0 mt-3 font-display font-medium text-ink"
                  >
                    {t('title', { brand: example.name })}
                  </h2>
                  <p className="mt-4 mb-0 max-w-[44ch] text-sm leading-relaxed text-ink-2">
                    {t('lead')}
                  </p>
                </div>
                <dl className="pd-metrics m-0">
                  <div>
                    <dt>{t('metrics.colors')}</dt>
                    <dd>{data.colorCount}</dd>
                  </div>
                  <div>
                    <dt>{t('metrics.pairs')}</dt>
                    <dd>{data.pairs.length}</dd>
                  </div>
                  <div>
                    <dt>{t('metrics.best')}</dt>
                    <dd>{data.best === null ? '—' : `${data.best.ratio}:1`}</dd>
                  </div>
                </dl>
              </div>

              <figure className="pd-blob m-0">
                <svg viewBox="0 0 640 260" className="block h-auto w-full" aria-hidden="true">
                  <defs>
                    <filter id="pd-soft" x="-20%" y="-40%" width="140%" height="180%">
                      <feGaussianBlur stdDeviation="18" />
                    </filter>
                  </defs>
                  <g filter="url(#pd-soft)" className="pd-breath">
                    {data.palette.map((color, index) => (
                      <ellipse
                        key={color.role}
                        cx={70 + index * (500 / Math.max(1, data.palette.length - 1))}
                        cy={index % 2 === 0 ? 120 : 150}
                        rx={index % 2 === 0 ? 96 : 78}
                        ry={index % 2 === 0 ? 62 : 54}
                        fill={color.hex}
                        opacity={0.62}
                      />
                    ))}
                  </g>
                </svg>
                <ul className="pd-markers m-0 list-none p-0">
                  {data.palette.map((color, index) => (
                    <li
                      key={color.role}
                      style={{
                        left: `${String(((70 + index * (500 / Math.max(1, data.palette.length - 1))) / 640) * 100)}%`,
                        top: `${String(((index % 2 === 0 ? 120 : 150) / 260) * 100)}%`,
                      }}
                    >
                      <span aria-hidden="true" className="pd-dot" />
                      <span className="pd-label">{color.hex.toUpperCase()}</span>
                    </li>
                  ))}
                </ul>
                <figcaption className="sr-only">{t('blob', { brand: example.name })}</figcaption>
              </figure>
            </div>

            <div className="pd-right">
              <div className="pd-card">
                <h3 className="m-0 text-[15px] font-semibold text-ink">{t('table.title')}</h3>
                <table className="pd-table mt-4 w-full border-collapse text-left">
                  <thead>
                    <tr>
                      <th scope="col">{t('table.pair')}</th>
                      <th scope="col">{t('table.ratio')}</th>
                      <th scope="col">{t('table.level')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.pairs.map((pair) => (
                      <tr key={pair.id}>
                        <td>
                          <span className="inline-flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className="grid size-6 place-items-center rounded-md text-[10px] font-bold ring-1 ring-black/10"
                              style={{ background: pair.background, color: pair.foreground }}
                            >
                              Aa
                            </span>
                            <span className="font-mono text-[11px] text-ink-2">
                              {pair.foreground.toUpperCase()}
                              <span className="sr-only"> / </span>
                              <span aria-hidden="true"> · </span>
                              {pair.background.toUpperCase()}
                            </span>
                          </span>
                        </td>
                        <td className="text-[13px] text-ink tabular-nums">{pair.ratio}</td>
                        <td>
                          <span className={`pd-level ${pair.pass ? 'pd-pass' : 'pd-fail'}`}>
                            <span aria-hidden="true" className="pd-level-dot" />
                            {LEVEL[pair.level]}
                            <span className="sr-only">
                              {' '}
                              ({pair.pass ? t('table.pass') : t('table.fail')})
                            </span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Link href="/start" className="pd-button mt-5">
                  {t('table.cta')}
                </Link>
              </div>

              <div className="pd-card">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="m-0 text-[15px] font-semibold text-ink">
                      {t('overview.title')}
                    </h3>
                    <p className="m-0 mt-0.5 text-xs text-ink-3">{t('overview.subtitle')}</p>
                  </div>
                  <span className="pd-badge">{t('overview.badge')}</span>
                </div>
                <dl className="pd-rows m-0 mt-4">
                  <div>
                    <dt>{t('overview.brand')}</dt>
                    <dd>{example.name}</dd>
                  </div>
                  <div>
                    <dt>{t('overview.display')}</dt>
                    <dd>{example.fonts.display}</dd>
                  </div>
                  <div>
                    <dt>{t('overview.text')}</dt>
                    <dd>{example.fonts.text}</dd>
                  </div>
                  <div>
                    <dt>{t('overview.pages')}</dt>
                    <dd>{data.pages}</dd>
                  </div>
                </dl>
                <div className="mt-5 border-t border-line pt-4">
                  <p className="m-0 text-[13px] font-semibold text-ink">{t('scale.title')}</p>
                  <p className="m-0 mt-0.5 text-xs text-ink-3">
                    {t('scale.subtitle', { hex: data.primary.toUpperCase() })}
                  </p>
                  <ol className="pd-scale m-0 mt-3 list-none p-0">
                    {data.scale.map((entry) => (
                      <li key={entry.step}>
                        <span
                          aria-hidden="true"
                          className="pd-swatch"
                          style={{ background: entry.hex }}
                        />
                        <span className="pd-step">{entry.step}</span>
                        <span className="sr-only">{entry.hex}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </div>

          <ol aria-label={t('steps.label')} className="pd-steps m-0 list-none p-0">
            {STEP_IDS.map((step, index) => {
              const state = states[index] ?? 'done';
              const Icon = STEP_ICON[step];
              return (
                <li
                  key={step}
                  className={`pd-step-card pd-${state}${lifted === index ? ' pd-lift' : ''}`}
                  aria-current={state === 'running' ? 'step' : undefined}
                >
                  <span className={`pd-state pd-state-${state}`}>
                    {state === 'done' ? (
                      <Check aria-hidden="true" className="size-3" />
                    ) : state === 'running' ? (
                      <Loader aria-hidden="true" className="pd-spin size-3" />
                    ) : null}
                    {t(`steps.${state}`)}
                  </span>
                  <span className="mt-3 flex items-center gap-2 text-[15px] font-semibold text-ink">
                    <Icon aria-hidden="true" className="size-4 text-ink-3" />
                    {t(`steps.${step}`)}
                  </span>
                  <span className="mt-1.5 block text-xs text-ink-2">{detail[step]}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/**
 * The brand's own logo on its primary colour (the one-colour version that contrasts best, from the example's
 * own files). Only an example with no usable logo file falls back to its initials.
 */
function Monogram({
  name,
  fill,
  logo,
  className,
}: {
  readonly name: string;
  readonly fill: string;
  readonly logo: {
    readonly 'mono-white': string | null;
    readonly 'mono-black': string | null;
    readonly color: string;
  };
  readonly className: string;
}) {
  const light = contrastRatio(fill, '#ffffff') >= contrastRatio(fill, '#111111');
  const ink = light ? '#ffffff' : '#111111';
  const mark = light ? logo['mono-white'] : logo['mono-black'];
  if (mark !== null)
    return (
      <span aria-hidden="true" className={`${className} pd-mark`} style={{ background: fill }}>
        <img src={mark} alt="" decoding="async" />
      </span>
    );
  const initials = name
    .split(/\s+/u)
    .filter((word) => word !== '')
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
  return (
    <span aria-hidden="true" className={className} style={{ background: fill, color: ink }}>
      {initials}
    </span>
  );
}
