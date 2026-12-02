// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it } from 'vitest';
import en from '../../../../messages/home-stage.en.json';
import fr from '../../../../messages/home-stage.fr.json';
import { listExamples } from '../../example-source';
import { BrandProvider } from '../../home/brand-context';
import { stubIntersection, stubMedia } from '../../home/motion/test-media';
import { charterPages } from '../hero/charter-sheet';
import { CurvedCarousel } from './curved-carousel';
import { RING_STEP, angleOf, opacityAt, stepFor, transformAt } from './ring-geometry';

const examples = listExamples();
const [first] = examples;

let restore = (): void => undefined;
afterEach(() => {
  cleanup();
  restore();
});

function show(locale: 'fr' | 'en') {
  stubIntersection(false);
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'fr' ? fr : en}>
      <BrandProvider examples={examples}>
        <CurvedCarousel />
      </BrandProvider>
    </NextIntlClientProvider>,
  );
}

describe('ring geometry', () => {
  it('centres the cards around the front at rest', () => {
    expect(angleOf(0, 3, 0)).toBeCloseTo(-stepFor(3));
    expect(angleOf(1, 3, 0)).toBeCloseTo(0);
    expect(angleOf(2, 3, 0)).toBeCloseTo(stepFor(3));
  });

  it('wraps a card leaving on one side back to the other, every card once', () => {
    const count = 10;
    const span = stepFor(count) * count;
    for (const phase of [0, 37, -200, 1000]) {
      const angles = Array.from({ length: count }, (_value, index) => angleOf(index, count, phase));
      for (const angle of angles) {
        expect(angle).toBeGreaterThanOrEqual(-span / 2);
        expect(angle).toBeLessThan(span / 2);
      }
      expect(new Set(angles.map((angle) => Math.round(angle * 1000))).size).toBe(count);
    }
  });

  it('never packs the cards tighter than the step, and spreads a short guideline wider', () => {
    expect(stepFor(20)).toBe(RING_STEP);
    expect(stepFor(4)).toBeGreaterThan(RING_STEP);
  });

  it('fades a card out beyond the frame', () => {
    expect(opacityAt(0)).toBe(1);
    expect(opacityAt(100)).toBeGreaterThan(0);
    expect(opacityAt(100)).toBeLessThan(1);
    expect(opacityAt(-130)).toBe(0);
  });

  it('writes a transform on the cylinder', () => {
    expect(transformAt(12.3456)).toBe(
      'translateZ(var(--ring-c)) rotateY(12.35deg) translateZ(calc(var(--ring-r) * -1))',
    );
  });
});

describe('CurvedCarousel', () => {
  it('announces as many pages as it shows (FR)', () => {
    show('fr');
    const count = charterPages(first?.id ?? '').length;
    expect(
      screen.getByText(new RegExp(`Les ${String(count)} pages de la charte`, 'u')),
    ).toBeTruthy();
    const ring = screen.getByRole('img', { name: /pages de la charte de/u });
    expect(ring.querySelectorAll('.ring-card')).toHaveLength(count);
    expect(document.querySelector('#charte')).not.toBeNull();
  });

  it('has a title, a call to action and three columns (EN)', () => {
    show('en');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('page after page');
    expect(screen.getByRole('link', { name: /Compose mine/u }).getAttribute('href')).toBe('/start');
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3);
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  });

  it('stands still at its first position under reduced motion', async () => {
    restore = stubMedia({ reduce: true, wide: true, fine: true });
    show('fr');
    const cards = [...document.querySelectorAll<HTMLElement>('.ring-card')];
    const before = cards.map((card) => card.style.transform);
    await new Promise((resolve) => setTimeout(resolve, 120));
    expect(cards.map((card) => card.style.transform)).toEqual(before);
  });
});
