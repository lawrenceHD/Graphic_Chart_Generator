'use client';

import type { SurfaceChoices } from '@app/mockup-engine';
import { ArrowRight, Braces, FileText, Layers } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { MockupStage } from '../../../studio/mockups/mockup-stage';
import { fileStem } from '../../../studio/workspace/export-files';
import { demoFor } from '../../demo';
import { useBrand } from '../../home/brand-context';
import { LazyMount } from '../../home/lazy-mount';
import { NAV_ANCHORS } from '../nav/anchors';
import './glass-deliverables.css';

// 8 · Deliverables (20.jpg): the brand's name set giant at the top, three frosted-glass cards standing in
// front of a material. The material is the real business-card scene composed by Charta's mockup engine for
// the active example (no generated image); the cards are the three files a client receives. The cards slide
// up in front of the scene as it scrolls into view (CSS scroll-driven animation: the final state is the
// default, shown without script and under reduced motion). The heading's visible text is the brand alone
// (one text node, no duplicate); its sentence is the accessible name.

export const CARDS = ['pdf', 'tokens', 'figma'] as const;
export type CardKey = (typeof CARDS)[number];

const ICON: Readonly<Record<CardKey, typeof FileText>> = {
  pdf: FileText,
  tokens: Braces,
  figma: Layers,
};

/**
 * The template's stone is a real material with grain, light and a silhouette: here a plastered terracotta
 * wall with a tote (a photograph of the studio's pack). The flat PSD card scene it replaces read as two
 * blocks of plain colour once cropped on a wide stage.
 */
export const DELIVERABLES_SCENE = 'tote-terracotta';

/** The tote's cloth takes the brand's primary so that its logo (often light on its own colour) reads on it. */
const BAG_CHOICES: SurfaceChoices = { bag: { paint: 'primary', logo: 'color' } };

export function GlassDeliverables() {
  const t = useTranslations('homeStory.deliverables');
  const { example } = useBrand();
  const demo = demoFor(example.id);
  const detail: Readonly<Record<CardKey, string>> = {
    pdf: t('cards.pdf.detail', { count: demo.document.pages.length }),
    tokens: t('cards.tokens.detail', { file: `${fileStem(example.name)}-tokens.css` }),
    figma: t('cards.figma.detail'),
  };

  return (
    <section
      id={NAV_ANCHORS.deliverables}
      aria-labelledby="deliverables-title"
      className="glass-deliverables relative overflow-x-clip px-4 pt-24 pb-28 sm:px-8 md:pt-32 md:pb-36"
    >
      <div className="mx-auto max-w-[78rem]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="gd-pill m-0">{t('eyebrow')}</p>
          <p className="gd-pill gd-pill-outline m-0">
            <span aria-hidden="true" className="gd-pill-dot" />
            {t('badge')}
          </p>
        </div>

        <h2
          id="deliverables-title"
          aria-label={t('title', { brand: example.name })}
          className="gd-word m-0 mt-10 text-center md:mt-14"
        >
          {example.name}
        </h2>

        <div className="gd-stage relative mt-8 md:mt-12">
          <div className="gd-matter">
            <LazyMount className="size-full" margin="300px">
              <MockupStage
                scene={DELIVERABLES_SCENE}
                view={demo.view}
                label={t('sceneLabel', { brand: example.name })}
                choices={BAG_CHOICES}
                failedLabel={t('sceneFailed')}
                retryLabel={t('sceneRetry')}
              />
            </LazyMount>
          </div>

          <ul className="gd-cards m-0 list-none p-0">
            {CARDS.map((card, index) => {
              const Icon = ICON[card];
              return (
                <li key={card} className="gd-card" data-index={index}>
                  <span className="gd-tag">{t(`cards.${card}.tag`)}</span>
                  <Icon aria-hidden="true" className="gd-icon" strokeWidth={2.4} />
                  <span className="gd-card-text">
                    <h3 className="gd-card-title m-0">{t(`cards.${card}.title`)}</h3>
                    <span className="gd-card-detail">{detail[card]}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative z-10 mt-20 flex flex-col items-center gap-6 text-center md:mt-32">
          <p className="m-0 max-w-[52ch] text-base leading-relaxed text-ink-2">{t('lead')}</p>
          <Link href="/start" className="gd-cta">
            {t('cta')}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
