'use client';

import { ArrowRight } from 'lucide-react';
import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useScroll,
  useTransform,
  useVelocity,
  type MotionValue,
} from 'motion/react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRef, type CSSProperties } from 'react';
import { useBrand } from '../../home/brand-context';
import { useMotionMode } from '../../home/motion/mode';
import { CharterSheet, charterPages, type CharterPage } from '../hero/charter-sheet';
import { angleOf, opacityAt, transformAt } from './ring-geometry';
import './curved-carousel.css';

// Accueil v3, section 5, source 15.jpg (docs/team/redesign/home-v3/PLAN.md): centred title on two lines,
// lead, pill button, a curved carousel of tilted cards around a central glow, three columns of text below.
// The cards are every printed page of the active example's guideline, each once: the count in the lead is the
// count on screen. Motion: the ring turns slowly while it is in view and faster while the page scrolls.
// The pages appear one after the other by opacity in both modes. Reduced motion, server render and no
// script: the ring stands still at its first position (no turn), the fades and the glow remain.

/** Degrees per second at rest, and per pixel per second of scroll on top of it. */
const DRIFT = 4;
const SCROLL_BOOST = 0.012;
const MAX_SPEED = 40;

const COLUMNS = ['measure', 'compose', 'export'] as const;

type AppearStyle = CSSProperties & { readonly '--i': string };

function RingCard({
  page,
  index,
  count,
  exampleId,
  phase,
}: {
  readonly page: CharterPage;
  readonly index: number;
  readonly count: number;
  readonly exampleId: string;
  readonly phase: MotionValue<number>;
}) {
  const transform = useTransform(phase, (value) => transformAt(angleOf(index, count, value)));
  const opacity = useTransform(phase, (value) => opacityAt(angleOf(index, count, value)));
  const visibility = useTransform(opacity, (value) => (value <= 0 ? 'hidden' : 'visible'));
  const appear: AppearStyle = { '--i': String(index) };
  return (
    <motion.div
      className="ring-card"
      data-page={page.type}
      // As in 15.jpg, one card in colour, the next in greys: the alternation reads at rest and while turning.
      data-tone={index % 2 === 0 ? 'colour' : 'mono'}
      style={{ transform, opacity, visibility }}
    >
      <div className="ring-card__face" style={appear}>
        <CharterSheet exampleId={exampleId} pageId={page.id} format="landscape" />
      </div>
    </motion.div>
  );
}

export function CurvedCarousel() {
  const t = useTranslations('homeStage.inside');
  const { example } = useBrand();
  const { still, hydrated } = useMotionMode();
  const pages = charterPages(example.id);
  const count = pages.length;
  const stage = useRef<HTMLDivElement>(null);
  const inView = useInView(stage, { margin: '120px 0px' });
  // The pages appear one after the other the first time the ring comes into view, in both motion modes
  // (opacity only). Before hydration the attribute is absent and the pages are simply there.
  const seen = useInView(stage, { once: true, amount: 0.25 });
  const phase = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);

  useAnimationFrame((_time, delta) => {
    if (still || !hydrated || !inView) return;
    // A long frame (tab in the background) never throws the ring around.
    const step = Math.min(delta, 64) / 1000;
    const speed = Math.min(DRIFT + Math.abs(velocity.get()) * SCROLL_BOOST, MAX_SPEED);
    phase.set(phase.get() - speed * step);
  });

  return (
    <section id="charte" aria-labelledby="curved-title" className="curved theme-night">
      <div className="curved__head">
        <h2 id="curved-title" className="curved__title">
          <span className="block">{t('titleLine1')}</span>
          <span className="block">{t('titleLine2')}</span>
        </h2>
        <p className="curved__lead">{t('lead', { pages: count, brand: example.name })}</p>
        <Link href="/start" className="curved__cta">
          {t('cta')}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>

      <div
        ref={stage}
        className="curved__stage"
        data-seen={hydrated ? String(seen) : undefined}
        role="img"
        aria-label={t('carousel', { pages: count, brand: example.name })}
      >
        <div aria-hidden="true" className="curved__glow" />
        <div className="curved__ring">
          {pages.map((page, index) => (
            <RingCard
              key={`${example.id}-${page.id}`}
              page={page}
              index={index}
              count={count}
              exampleId={example.id}
              phase={phase}
            />
          ))}
        </div>
      </div>

      <ul className="curved__columns">
        {COLUMNS.map((column) => (
          <li key={column} className="curved__column">
            <h3 className="curved__column-title">{t(`columns.${column}.title`)}</h3>
            <p className="curved__column-body">{t(`columns.${column}.body`)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
