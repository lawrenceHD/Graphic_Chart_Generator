'use client';

import { motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { DURATION, EASE, seconds } from '../../../ui/motion-tokens';
import { demoFor } from '../../demo';
import { useBrand } from '../../home/brand-context';
import { useMotionMode } from '../../home/motion/mode';
import { CharterSheet, pickPages } from './charter-sheet';
import { FAN_SLOTS, slotOrder } from './fan-geometry';
import { fanTints, tintAt } from './fan-tints';
import './fan-hero.css';

// Accueil v3, section 1, source 18.jpg (docs/team/redesign/home-v3/PLAN.md): a small mark and the name,
// centred title on two lines, a filled and an outlined button, a fan of seven cards rising to the
// centre and cut by the bottom of the section. Each card is a real page of the example's guideline, in A4
// landscape edge to edge (the owner's rule for every guideline page on the home); the brand's colours show
// under a page while it turns over.
// Motion: the fan deploys from under the centre card, the cards float slightly, and turn over when the example
// brand changes. Reduced motion: the cards appear one after the other by opacity and cross-fade on a brand
// change; no travel, no float, no turn.

type SlotStyle = CSSProperties & {
  readonly '--x': string;
  readonly '--y': string;
  readonly '--w': string;
  readonly '--i': string;
  readonly '--z': string;
  readonly '--ground': string;
};

const slotStyle = (x: number, y: number, w: number, k: number, ground: string): SlotStyle => ({
  '--x': String(x),
  '--y': String(y),
  '--w': String(w),
  '--i': String(Math.abs(k)),
  '--z': String(10 - Math.abs(k)),
  '--ground': ground,
});

/** Charta's mark (the sheet with a folded corner of the navigation), in the current colour. */
function ChartaMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="fan-hero__mark" fill="none">
      <path
        d="M5 2.5h7l3.5 3.5v11.5H5z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M12 2.5V6h3.5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path
        d="M8 10.5h4.5M8 13.5h3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function FanHero() {
  const t = useTranslations('homeStage.hero');
  const { example } = useBrand();
  const { still } = useMotionMode();
  // The brand shown at first paint: its cards appear with the fan; a later brand turns the cards over.
  const [first] = useState(example.id);
  const changed = first !== example.id;
  const pages = pickPages(example.id, FAN_SLOTS.length);
  const order = slotOrder(pages.length);
  const { view } = demoFor(example.id);
  const tints = fanTints({ ...view.colors, extra: view.extra });

  return (
    <section id="haut" aria-labelledby="fan-hero-title" className="fan-hero">
      <div className="fan-hero__head">
        <p className="fan-hero__brand">
          <ChartaMark />
          {t('brand')}
        </p>
        <h1 id="fan-hero-title" className="fan-hero__title">
          <span className="block">{t('titleLine1')}</span>
          <span className="block">{t('titleLine2')}</span>
        </h1>
        <div className="fan-hero__actions">
          <Link href="/start" className="fan-hero__cta fan-hero__cta--solid">
            {t('cta')}
          </Link>
          <a href="#charte" className="fan-hero__cta fan-hero__cta--outline">
            {t('ctaSecondary')}
          </a>
        </div>
      </div>

      <div className="fan-hero__fan" role="img" aria-label={t('fan', { brand: example.name })}>
        {pages.map((page, index) => {
          const slot = FAN_SLOTS[order[index] ?? 3];
          if (slot === undefined) return null;
          const ground = tintAt(tints, slot.k) ?? view.colors.primary;
          return (
            <div
              key={slot.k}
              className="fan-card"
              data-slot={slot.k}
              style={slotStyle(slot.x, slot.y, slot.w, slot.k, ground)}
            >
              <div className="fan-card__deploy">
                <div className="fan-card__float">
                  <motion.div
                    key={example.id}
                    className="fan-card__face"
                    initial={
                      !changed ? false : still ? { opacity: 0 } : { rotateY: -90, opacity: 0.4 }
                    }
                    animate={still ? { opacity: 1 } : { rotateY: 0, opacity: 1 }}
                    transition={{
                      duration: seconds(DURATION.slow),
                      ease: EASE.outExpo,
                      delay: seconds(Math.abs(slot.k) * 60),
                    }}
                  >
                    <div className="fan-card__page">
                      <CharterSheet exampleId={example.id} pageId={page.id} format="landscape" />
                    </div>
                  </motion.div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
