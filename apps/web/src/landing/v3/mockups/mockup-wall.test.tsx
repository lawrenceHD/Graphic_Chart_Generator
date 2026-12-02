// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it } from 'vitest';
import en from '../../../../messages/home-stage.en.json';
import fr from '../../../../messages/home-stage.fr.json';
import { listExamples } from '../../example-source';
import { BrandProvider } from '../../home/brand-context';
import { stubIntersection, stubMedia } from '../../home/motion/test-media';
import { MockupWall } from './mockup-wall';
import {
  PHOTO_SCENES,
  WALL_COMPOSITIONS,
  charterWallSource,
  wallGrid,
  type WallSource,
} from './wall-tiles';

const examples = listExamples();

let restore = (): void => undefined;
afterEach(() => {
  cleanup();
  restore();
});

const WORDS = { scene: (brand: string) => brand, failed: 'x', retry: 'y' };

function show(locale: 'fr' | 'en', source?: WallSource) {
  stubIntersection(false);
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'fr' ? fr : en}>
      <BrandProvider examples={examples}>
        {source === undefined ? <MockupWall /> : <MockupWall source={source} />}
      </BrandProvider>
    </NextIntlClientProvider>,
  );
}

describe('wallGrid', () => {
  it('never puts the same tile next to itself, across or down', () => {
    for (const length of [8, 9, 14, 21]) {
      const tiles = Array.from({ length }, (_value, index) => index);
      const grid = wallGrid(tiles, 4, 7);
      grid.forEach((row, r) => {
        row.forEach((tile, c) => {
          if (c > 0) expect(row[c - 1]).not.toBe(tile);
          if (r > 0) expect(grid[r - 1]?.[c]).not.toBe(tile);
        });
      });
    }
  });

  it('is empty without tiles', () => {
    expect(wallGrid([], 4, 7)).toEqual([]);
  });
});

describe('charterWallSource', () => {
  const tiles = charterWallSource(examples, WORDS);

  it('shows only real photographed mockups, each composition once, no generated scene', () => {
    expect(tiles).toHaveLength(Math.min(WALL_COMPOSITIONS, PHOTO_SCENES.length * examples.length));
    expect(new Set(tiles.map((tile) => tile.key)).size).toBe(tiles.length);
    for (const tile of tiles) {
      expect(tile.kind).toBe('scene');
      expect(PHOTO_SCENES.some((id) => tile.key.endsWith(id))).toBe(true);
    }
  });

  it('never gives two neighbours the same object nor the same brand', () => {
    tiles.forEach((tile, index) => {
      const next = tiles[index + 1];
      if (next === undefined) return;
      expect(next.key.split('-').at(-1)).not.toBe(tile.key.split('-').at(-1));
      if (examples.length > 1) expect(next.brand).not.toBe(tile.brand);
    });
  });

  it('shows several example brands', () => {
    expect(new Set(tiles.map((tile) => tile.brand)).size).toBe(Math.min(examples.length, 6));
  });
});

describe('MockupWall', () => {
  it('lays 28 tiles under a centred title, a bar to /start and one pill per brand (FR)', () => {
    show('fr');
    expect(document.querySelectorAll('.wall__tile')).toHaveLength(28);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('partout où elle vit');
    expect(screen.getByRole('link', { name: /Déposez votre logo/u }).getAttribute('href')).toBe(
      '/start',
    );
    expect(screen.getAllByRole('button')).toHaveLength(examples.length);
    expect(document.querySelector('#mockups')).not.toBeNull();
  });

  it('speaks English', () => {
    show('en');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('wherever it lives');
  });

  it('takes its tiles from the source it is given', () => {
    const source: WallSource = () => [
      { key: 'a', kind: 'page', brand: 'A', render: () => <span>tile A</span> },
      { key: 'b', kind: 'page', brand: 'B', render: () => <span>tile B</span> },
    ];
    show('fr', source);
    expect(screen.getAllByText('tile A').length).toBeGreaterThan(0);
    expect(screen.getAllByText('tile B').length).toBeGreaterThan(0);
  });

  it('repaints with the brand of a pill', () => {
    const second = examples[1];
    if (second === undefined) return;
    show('fr');
    const pill = screen.getByRole('button', { name: second.name });
    fireEvent.click(pill);
    expect(pill.getAttribute('aria-pressed')).toBe('true');
  });

  it('does not tilt under reduced motion', () => {
    restore = stubMedia({ reduce: true, wide: true, fine: true });
    show('fr');
    const tilt = document.querySelector<HTMLElement>('.wall__tilt');
    fireEvent.pointerMove(document.querySelector('#mockups') ?? document.body, {
      pointerType: 'mouse',
      clientX: 10,
      clientY: 10,
    });
    expect(tilt?.style.transform ?? '').not.toContain('rotate');
  });
});
