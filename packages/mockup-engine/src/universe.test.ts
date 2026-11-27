import { REFERENCE_SECTORS } from '@app/contracts';
import { describe, expect, it } from 'vitest';
import { finishMoodOf, logoShapeOf, SECTOR_UNIVERSE, universeOf } from './universe.js';

const axes = (formal: number, playful: number) => [
  { id: 'formal-casual', value: formal },
  { id: 'serious-playful', value: playful },
  { id: 'classic-avantgarde', value: 50 },
  { id: 'sober-expressive', value: 50 },
];

describe('universeOf', () => {
  it('maps every research sector, african-brands and other to no universe of their own', () => {
    expect(Object.keys(SECTOR_UNIVERSE).sort()).toEqual([...REFERENCE_SECTORS].sort());
    expect(universeOf({ sector: 'transport-logistics', texts: [] })).toBe('travel');
    expect(universeOf({ sector: 'cafe-bakery', texts: [] })).toBe('restaurant');
    expect(universeOf({ sector: 'african-brands', texts: [] })).toBeNull();
    expect(universeOf({ sector: 'other', texts: [] })).toBeNull();
  });

  it('reads the activity of the brand examples from their words, accents or not', () => {
    expect(universeOf({ texts: ['Voyages et expériences', 'visites guidées'] })).toBe('travel');
    expect(universeOf({ texts: ['Hébergement web'] })).toBe('tech');
    expect(universeOf({ texts: ['Éducation en ligne'] })).toBe('education');
    expect(universeOf({ texts: ['Hospitalité · dîners entre inconnus'] })).toBe('restaurant');
    expect(universeOf({ texts: ['Outils pour boutiques en ligne'] })).toBe('retail');
    expect(universeOf({ texts: ['Guided city tours'] })).toBe('travel');
  });

  it('prefers the sector key, then the first text that names an activity', () => {
    expect(universeOf({ sector: 'finance', texts: ['visites guidées'] })).toBe('finance');
    expect(universeOf({ sector: 'other', texts: [null, 'Restaurant gastronomique'] })).toBe(
      'restaurant',
    );
    expect(universeOf({ texts: ['Atelier', 'parfum et joaillerie'] })).toBe('luxury');
  });

  it('detects nothing in words of no activity', () => {
    expect(universeOf({ texts: ['Bonjour', '', null] })).toBeNull();
    expect(universeOf({ texts: ['hotdog'] })).toBeNull();
    // A short keyword is a whole word: "apprendre" is not an app, "artiste" names no art.
    expect(universeOf({ texts: ['Apprendre à lire'] })).toBe('education');
    expect(universeOf({ texts: ['Appartements'] })).toBeNull();
  });
});

describe('finishMoodOf', () => {
  it('is luxe for a luxury brand or a formal and serious tone', () => {
    expect(finishMoodOf(axes(50, 50), 'luxury')).toBe('luxe');
    expect(finishMoodOf(axes(20, 30), 'finance')).toBe('luxe');
  });

  it('is ludique for a playful tone, sobre otherwise', () => {
    expect(finishMoodOf(axes(80, 75), 'kids')).toBe('ludique');
    expect(finishMoodOf(axes(50, 50), 'tech')).toBe('sobre');
    expect(finishMoodOf([], null)).toBe('sobre');
  });
});

describe('logoShapeOf', () => {
  it('tells a wide wordmark from a square emblem', () => {
    expect(logoShapeOf({ width: 400, height: 100 })).toBe('wide');
    expect(logoShapeOf({ width: 120, height: 110 })).toBe('square');
    expect(logoShapeOf({ width: 150, height: 100 })).toBe('unknown');
    expect(logoShapeOf(null)).toBe('unknown');
  });
});
