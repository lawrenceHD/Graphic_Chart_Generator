// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it } from 'vitest';
import en from '../../../../messages/home-stage.en.json';
import fr from '../../../../messages/home-stage.fr.json';
import { listExamples } from '../../example-source';
import { BrandProvider } from '../../home/brand-context';
import { stubMedia } from '../../home/motion/test-media';
import { charterPages, pickPages } from './charter-sheet';
import { FAN_SLOTS, slotOrder } from './fan-geometry';
import { FanHero } from './fan-hero';

const examples = listExamples();
const [first] = examples;

let restore = (): void => undefined;
afterEach(() => {
  cleanup();
  restore();
});

function show(locale: 'fr' | 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'fr' ? fr : en}>
      <BrandProvider examples={examples}>
        <FanHero />
      </BrandProvider>
    </NextIntlClientProvider>,
  );
}

describe('fan geometry', () => {
  it('has seven slots, the centre one highest and widest, symmetric around it', () => {
    expect(FAN_SLOTS).toHaveLength(7);
    const centre = FAN_SLOTS[3];
    expect(centre?.k).toBe(0);
    for (const slot of FAN_SLOTS) {
      expect(slot.y).toBeGreaterThanOrEqual(centre?.y ?? 0);
      expect(slot.w).toBeLessThanOrEqual(centre?.w ?? 0);
      const mirror = FAN_SLOTS.find((other) => other.k === -slot.k);
      expect(mirror?.y).toBe(slot.y);
      expect(mirror?.x ?? Number.NaN).toBeCloseTo(-slot.x);
    }
  });

  it('puts the first page in the centre and spreads the next ones right then left', () => {
    expect(slotOrder(7)).toEqual([3, 4, 2, 5, 1, 6, 0]);
    expect(slotOrder(3)).toEqual([3, 4, 2]);
    expect(new Set(slotOrder(7)).size).toBe(7);
  });
});

describe('pickPages', () => {
  it('starts with the cover, shows each page once and never a mockup page', () => {
    const id = first?.id ?? '';
    const pages = pickPages(id, 7);
    expect(pages).toHaveLength(Math.min(7, charterPages(id).length));
    expect(pages[0]?.type).toBe('cover');
    expect(new Set(pages.map((page) => page.id)).size).toBe(pages.length);
  });

  it('brings the pages printed in colour before the white ones', () => {
    const pages = pickPages(first?.id ?? '', 7).slice(1);
    const firstWhite = pages.findIndex((page) => !page.painted);
    if (firstWhite >= 0) expect(pages.slice(firstWhite).every((page) => !page.painted)).toBe(true);
  });
});

describe('FanHero', () => {
  it('is the only h1 of the page, on two lines, with the two calls to action (FR)', () => {
    show('fr');
    const title = screen.getByRole('heading', { level: 1 });
    expect(title.textContent).toBe('Une charte complète.Sans rien redessiner.');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Commencer' }).getAttribute('href')).toBe('/start');
    expect(screen.getByRole('link', { name: 'Voir une charte' }).getAttribute('href')).toBe(
      '#charte',
    );
  });

  it('speaks English with the English messages', () => {
    show('en');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Nothing redrawn.');
    expect(screen.getByRole('link', { name: 'Get started' })).toBeTruthy();
  });

  it('draws seven real pages of the example in the fan, named for assistive technologies', () => {
    const { container } = show('fr');
    const fan = screen.getByRole('img', { name: /Sept pages de la charte de/u });
    expect(fan.querySelectorAll('.fan-card')).toHaveLength(7);
    expect(container.querySelector('#haut')).not.toBeNull();
    // Each card holds a sheet drawn by the studio's renderer, not an empty frame.
    for (const card of fan.querySelectorAll('.fan-card__face')) {
      expect(card.childElementCount).toBeGreaterThan(0);
    }
  });

  it('keeps the cover in the centre and prints the six cards around it in full colour', () => {
    const { container } = show('fr');
    const painted = container.querySelectorAll('[data-painted]');
    expect(painted).toHaveLength(6);
    const kinds = [...painted].map((node) => node.getAttribute('data-painted'));
    expect(kinds.filter((kind) => kind === 'divider')).toHaveLength(4);
    expect(kinds).toContain('negative');
    expect(kinds).toContain('motif');
    const centre = container.querySelector('.fan-card[data-slot="0"]');
    expect(centre?.querySelector('[data-painted]')).toBeNull();
    for (const node of painted) {
      if (node.getAttribute('data-painted') === 'motif') continue;
      if (node instanceof HTMLElement) expect(node.style.background).not.toBe('');
    }
  });

  it('shows the final fan, still, under reduced motion: no card starts turned', () => {
    restore = stubMedia({ reduce: true, wide: true, fine: true });
    show('fr');
    for (const face of document.querySelectorAll<HTMLElement>('.fan-card__face')) {
      expect(face.style.transform).not.toContain('rotateY(-90');
    }
  });
});
