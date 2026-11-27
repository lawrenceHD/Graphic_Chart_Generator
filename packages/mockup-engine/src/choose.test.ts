import { describe, expect, it } from 'vitest';
import { chooseMockups, finishFor, type CatalogueScene } from './choose.js';

const scene = (
  id: string,
  universes: CatalogueScene['universes'],
  affinity: number,
  rest: Partial<CatalogueScene> = {},
): CatalogueScene => ({
  id,
  category: 'stationery',
  universes,
  affinity,
  finishes: ['print'],
  materials: ['paper'],
  logoAspect: null,
  ...rest,
});

const CATALOGUE: readonly CatalogueScene[] = [
  scene('menu', ['restaurant', 'hospitality'], 1, {
    category: 'hospitality',
    finishes: ['foil', 'print'],
    materials: ['card'],
  }),
  scene('cards', ['any'], 0.8, { finishes: ['emboss', 'foil', 'print'], materials: ['card'] }),
  scene('phone', ['tech', 'travel', 'any'], 0.7, {
    category: 'digital',
    finishes: ['screen'],
    materials: ['screen'],
  }),
  scene('tote', ['fashion', 'travel'], 0.7, {
    category: 'apparel',
    finishes: ['embroidery', 'print'],
    materials: ['fabric'],
  }),
  scene('banner', ['any'], 0.6, { category: 'generic', logoAspect: 3 }),
  scene('badge', ['any'], 0.6, { category: 'generic', logoAspect: 1 }),
];

const ids = (list: readonly { readonly sceneId: string }[]) => list.map((entry) => entry.sceneId);

describe('chooseMockups', () => {
  it('never gives a travel brand a table object, and puts its own scenes first', () => {
    const chosen = chooseMockups({ universe: 'travel', mood: 'sobre', logo: 'unknown' }, CATALOGUE);
    expect(chosen.fallback).toBe(false);
    expect(ids(chosen.scenes)).not.toContain('menu');
    expect(ids(chosen.scenes).slice(0, 2)).toEqual(['phone', 'tote']);
    expect(new Set(ids(chosen.scenes)).size).toBe(chosen.scenes.length);
  });

  it('leaves out a scene that names neither the universe nor any', () => {
    const chosen = chooseMockups({ universe: 'tech', mood: 'sobre', logo: 'unknown' }, CATALOGUE);
    expect(ids(chosen.scenes)).toEqual(['phone', 'cards', 'banner', 'badge']);
  });

  it('leads a restaurant with its menu', () => {
    const chosen = chooseMockups(
      { universe: 'restaurant', mood: 'sobre', logo: 'unknown' },
      CATALOGUE,
    );
    expect(ids(chosen.scenes)[0]).toBe('menu');
  });

  it('falls back to the neutral scenes, and says so, when no universe is known', () => {
    const chosen = chooseMockups({ universe: null, mood: 'sobre', logo: 'unknown' }, CATALOGUE);
    expect(chosen.fallback).toBe(true);
    expect(ids(chosen.scenes)).toEqual(['cards', 'phone', 'banner', 'badge']);
  });

  it('moves the frame that suits the logo shape ahead of an equal one', () => {
    const wide = chooseMockups({ universe: null, mood: 'sobre', logo: 'wide' }, CATALOGUE);
    const square = chooseMockups({ universe: null, mood: 'sobre', logo: 'square' }, CATALOGUE);
    expect(ids(wide.scenes).indexOf('banner')).toBeLessThan(ids(wide.scenes).indexOf('badge'));
    expect(ids(square.scenes).indexOf('badge')).toBeLessThan(ids(square.scenes).indexOf('banner'));
  });
});

describe('finishFor', () => {
  const cards = CATALOGUE[1];
  const tote = CATALOGUE[3];
  const phone = CATALOGUE[2];
  it('gilds or embosses for luxe, prints for ludique, imposes nothing for sobre', () => {
    if (cards === undefined) throw new Error('fixture');
    expect(finishFor(cards, 'luxe')).toBe('foil');
    expect(finishFor({ ...cards, finishes: ['emboss', 'print'] }, 'luxe')).toBe('emboss');
    expect(finishFor(cards, 'ludique')).toBe('print');
    expect(finishFor(cards, 'sobre')).toBeNull();
  });

  it('embroiders textile and keeps a screen lit, whatever the mood', () => {
    if (tote === undefined || phone === undefined) throw new Error('fixture');
    expect(finishFor(tote, 'luxe')).toBe('embroidery');
    expect(finishFor(tote, 'ludique')).toBe('embroidery');
    expect(finishFor(phone, 'luxe')).toBe('screen');
  });

  it('only ever imposes a finish the scene declares', () => {
    expect(finishFor(scene('sheet', ['any'], 0.5, { finishes: ['deboss'] }), 'ludique')).toBeNull();
    expect(finishFor(scene('sheet', ['any'], 0.5, { finishes: ['print'] }), 'luxe')).toBeNull();
  });
});
