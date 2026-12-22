'use client';

import { ArrowUpRight } from 'lucide-react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { PointerEvent } from 'react';
import { SPRING } from '../../../ui/motion-tokens';
import { useBrand } from '../../home/brand-context';
import { useMotionMode } from '../../home/motion/mode';
import { charterWallSource, wallGrid, type WallSource } from './wall-tiles';
import './mockup-wall.css';

// Accueil v3, section 6, source 13.jpg (docs/team/redesign/home-v3/PLAN.md): a curved wall of thumbnails on
// black, a centred title, a glass input bar and pills under it. The thumbnails come from a source function
// (wall-tiles.tsx): real guideline pages and real photographs composed with the brand's logo. The pills are the
// example brands: choosing one repaints the page. Motion: the wall drifts slowly (CSS) and tilts a little with a
// fine pointer (spring). Reduced motion: the wall stands still. No WebGL at load: a photograph is composed only
// when its tile comes near the view, and every page tile is plain HTML.

const ROWS = 4;
const COLS = 7;
/** Degrees between two columns and two rows on the sphere; tile size and radius in the stylesheet match. */
const COLUMN_STEP = 24;
const ROW_STEP = 18.5;
/** The row the title sits on, as in the image: one row above it, cut by the top, two below, fading. */
const HORIZON_ROW = 1.15;
/** Largest tilt with the pointer, in degrees. */
const TILT = 2.5;

/**
 * A tile's place on the inside of a sphere around the viewer: turned by its column, raised or lowered by its
 * row, so the rows bow and the edges wrap as in 13.jpg. Radius and centre come from the stylesheet.
 */
export function sphereAt(col: number, row: number): string {
  const yaw = Math.round((col - (COLS - 1) / 2) * COLUMN_STEP * 100) / 100;
  const pitch = Math.round((HORIZON_ROW - row) * ROW_STEP * 100) / 100;
  return `translateZ(var(--ring-c)) rotateY(${String(yaw)}deg) rotateX(${String(pitch)}deg) translateZ(calc(var(--ring-r) * -1))`;
}

export function MockupWall({ source = charterWallSource }: { readonly source?: WallSource }) {
  const t = useTranslations('homeStage.wall');
  const { examples, example, select } = useBrand();
  const { still, finePointer, hydrated } = useMotionMode();
  // Only the active brand: the wall shows what the rest of the page shows.
  const tiles = source([example], {
    scene: (brand) => t('label', { brands: brand }),
    failed: t('failed'),
    retry: t('retry'),
  });
  const grid = wallGrid(tiles, ROWS, COLS);
  // The first place of each tile renders its picture; the later places reuse it.
  const seen = new Set<string>();
  const firstPlace = (key: string): boolean => {
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  };
  const brands = [...new Set(tiles.map((tile) => tile.brand))].join(', ');

  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const rotateX = useSpring(tiltX, SPRING.pointer);
  const rotateY = useSpring(tiltY, SPRING.pointer);
  const active = hydrated && finePointer && !still;
  const follow = (event: PointerEvent<HTMLElement>): void => {
    if (!active || event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    tiltY.set(((event.clientX - box.left) / box.width - 0.5) * 2 * TILT);
    tiltX.set(-((event.clientY - box.top) / box.height - 0.5) * 2 * TILT);
  };

  return (
    <section
      id="mockups"
      aria-labelledby="wall-title"
      className="wall"
      onPointerMove={follow}
      onPointerLeave={() => {
        tiltX.set(0);
        tiltY.set(0);
      }}
    >
      <div className="wall__stage" role="img" aria-label={t('label', { brands })}>
        <motion.div className="wall__tilt" style={active ? { rotateX, rotateY } : {}}>
          <div className="wall__drift">
            {grid.map((row, rowIndex) => (
              <div key={rowIndex} className="wall__row" data-row={rowIndex}>
                {row.map((tile, col) => (
                  <div
                    key={`${String(col)}-${tile.key}`}
                    className="wall__tile"
                    data-kind={tile.kind}
                    style={{ transform: sphereAt(col, rowIndex) }}
                  >
                    {tile.render(firstPlace(tile.key))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </motion.div>
        <div aria-hidden="true" className="wall__shade" />
      </div>

      <div className="wall__content">
        <h2 id="wall-title" className="wall__title">
          <span className="block">{t('titleLine1')}</span>
          <span className="block">{t('titleLine2')}</span>
        </h2>
        <p className="wall__lead">{t('lead')}</p>
        <Link href="/start" className="wall__bar">
          <span className="wall__placeholder">{t('placeholder')}</span>
          <span className="wall__create">
            {t('cta')}
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </span>
        </Link>
        <ul className="wall__pills" aria-label={t('brands')}>
          {examples.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                className="wall__pill"
                aria-pressed={entry.id === example.id}
                onClick={() => {
                  select(entry.id);
                }}
              >
                {entry.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
