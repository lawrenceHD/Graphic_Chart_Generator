import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import { NAV_ANCHORS } from '../nav/anchors';
import { MethodFragment } from './method-fragment';
import './pinned-method.css';

// 3 · Method (7.jpg): ruled paper, five pinned cards in a zigzag, hand-drawn numbers, a dotted path from one
// card to the next. The five real steps of the product. Where the template ends on an avatar, the path ends
// on the product's own action: upload a logo. Pins drop and the path draws as the section scrolls (CSS
// scroll-driven animation: the final state is the default, shown without script and under reduced motion).

export const STEPS = ['drop', 'analyse', 'colors', 'type', 'export'] as const;
export type StepKey = (typeof STEPS)[number];

/** The template's alternation: warm, cool, violet, warm, cool. */
const TONE = ['warm', 'cool', 'violet', 'warm', 'cool'] as const;
/** Each card leans a little, the way it was pinned (degrees, read from 7.jpg). */
const TILT = [-3, 4, -4, 3, -2];

export async function PinnedMethod() {
  const t = await getTranslations('homeStory.method');
  return (
    <section
      id={NAV_ANCHORS.method}
      aria-labelledby="method-title"
      className="pinned-method relative overflow-x-clip"
    >
      <div className="relative mx-auto max-w-[68rem] px-5 pt-24 pb-24 sm:px-10 md:pt-28 md:pb-28">
        <header className="mx-auto max-w-3xl text-center">
          <p className="pm-eyebrow m-0 inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-[-0.02em] text-ink">
            <span
              aria-hidden="true"
              className="pm-logo grid size-9 place-items-center rounded-[11px]"
            >
              <svg viewBox="0 0 20 20" className="size-5" fill="none">
                <path
                  d="M5 2.5h7l3.5 3.5v11.5H5z"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
                <path
                  d="M8 10.5h4.5M8 13.5h3"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            {t('eyebrow')}
          </p>
          <h2 id="method-title" className="pm-title mt-5 mb-0">
            {t('title')}
          </h2>
          <p className="mx-auto mt-6 mb-0 max-w-[52ch] text-base leading-relaxed text-ink-2">
            {t('lead')}
          </p>
        </header>

        <ol className="m-0 mt-14 list-none p-0 md:mt-16">
          {STEPS.map((step, index) => {
            const right = index % 2 === 1;
            const tone = TONE[index] ?? 'warm';
            return (
              <li key={step} className={`relative${index > 0 ? ' md:-mt-36' : ''}`}>
                {index > 0 ? <Connector fromRight={!right} index={index} /> : null}
                <article
                  className={`pm-card pm-${tone} relative w-full max-w-[22rem] md:w-[40%] md:max-w-[27rem] ${
                    right ? 'ml-auto md:mr-[6%]' : 'mr-auto md:ml-[6%]'
                  }`}
                  style={{ rotate: `${String(TILT[index] ?? 0)}deg` }}
                >
                  <span aria-hidden="true" className="pm-pin" />
                  <div className="pm-panel">
                    <Numeral value={index + 1} />
                    <h3 className="mt-3 mb-0 font-display text-[1.55rem] leading-tight font-semibold tracking-[-0.02em] text-ink md:text-[1.75rem]">
                      {t(`steps.${step}.title`)}
                    </h3>
                    <p className="mt-2 mb-0 text-[0.95rem] leading-snug text-ink-2">
                      {t(`steps.${step}.body`)}
                    </p>
                    <MethodFragment step={step} />
                  </div>
                </article>
              </li>
            );
          })}
        </ol>

        <div className="relative mt-10 flex items-center gap-4 md:mt-4 md:ml-[50%]">
          <span aria-hidden="true" className="pm-tail hidden h-px w-16 md:block" />
          <div className="flex flex-col items-start gap-2">
            <Link
              href="/start"
              className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-ink px-6 text-[0.95rem] font-semibold text-canvas no-underline shadow-[0_10px_30px_-12px_rgb(0_0_0/0.45)] transition-transform hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              {t('cta')}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <span className="text-sm text-ink-2">{t('ctaNote')}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/** The dotted curve from the previous card to this one, drawn across the gap between them. */
function Connector({ fromRight, index }: { readonly fromRight: boolean; readonly index: number }) {
  const id = `pm-reveal-${String(index)}`;
  // An arc, not a diagonal: it leaves the lower edge of the previous card, swings out over the gap and
  // lands on the upper edge of the next one (7.jpg).
  const d = fromRight ? 'M 76 4 Q 22 0 26 96' : 'M 24 4 Q 78 0 74 96';
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="pm-connector pointer-events-none block h-10 w-full md:-my-10 md:h-24"
    >
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse">
          <path
            className="pm-reveal"
            d={d}
            pathLength={1}
            fill="none"
            stroke="white"
            strokeWidth="12"
            vectorEffect="non-scaling-stroke"
          />
        </mask>
      </defs>
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeDasharray="2 7"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        mask={`url(#${id})`}
      />
    </svg>
  );
}

/**
 * The hand-drawn number of 7.jpg: two pen strokes per digit, a little off true, drawn as paths because no
 * handwriting face is installed (the interface ships Bricolage, Geist and the guideline catalogue only).
 */
const PEN: Readonly<Record<string, string>> = {
  '0': 'M6 2 C2 2 1 8 1.5 12 C2 17 4 19 6.5 19 C10 19 11.5 13 11 9 C10.5 4 8.5 1.5 6 2',
  '1': 'M3 6.5 C5 5.5 6.5 3.5 7.6 1.5 C7.9 7 7.7 13 7.2 19',
  '2': 'M2 6 C2.5 2.5 6 1 8.5 2.5 C11 4.5 9.5 8 6.5 11 C4.5 13 3 15.5 2 18.5 C5 17.5 8 18.5 11 18',
  '3': 'M2.5 3 C5 1 9.5 1.5 10 5 C10.3 8 7 9.5 5 9.5 C8 9.5 11.5 11 11 14.5 C10.5 18.5 5 20 2 17',
  '4': 'M9 1.5 C7 6 4.5 11 1.5 13.5 C5 14 8 14 11.5 13.8 M9 1.5 C9.2 7 9 13 8.6 19',
  '5': 'M10 2 C7.5 2.3 5 2.6 3 3 C2.7 5.5 2.3 8 2.2 9.5 C5 8 9.5 8.5 10.5 12.5 C11.3 16.5 6 19.5 1.5 16.5',
};

function Numeral({ value }: { readonly value: number }) {
  const digits = String(value).padStart(2, '0').split('');
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 28 22"
      className="pm-number"
      data-number={String(value).padStart(2, '0')}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {digits.map((digit, position) => (
        <path
          key={position}
          d={PEN[digit]}
          transform={`translate(${String(position * 14.5)} ${String(position === 1 ? 0.6 : 0)})`}
        />
      ))}
    </svg>
  );
}
