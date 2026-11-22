import { PAGE_FRAMES, resolveLogoMeasures, type PageFrame } from '@app/contracts';
import { describe, expect, it } from 'vitest';
import {
  assignFrames,
  compositionOf,
  framePreferences,
  moodOfTone,
  rhythmIssues,
  type RuleContext,
} from './charter-rules.js';

// ADR-049, spec 2026-11-22-charte-signature §4.1 and §5: frames follow a rhythm the tests can check, and
// each page picks its composition a, b or c by a rule on the logo measures, the mood and the texts.

const context = (measures: unknown, more: Partial<RuleContext> = {}): RuleContext => ({
  measures: resolveLogoMeasures(measures),
  mood: 'strict',
  missionLength: 0,
  hasToneExamples: false,
  nameLength: 12,
  hasUniverseObject: false,
  ...more,
});

describe('rhythmIssues', () => {
  it('flags two flats in a row and more than three whites in a row', () => {
    expect(rhythmIssues(['flat', 'white', 'flat', 'dark', 'flat'])).toEqual([]);
    expect(rhythmIssues(['white', 'flat', 'flat'])).toEqual(['flat-after-flat at 2']);
    expect(rhythmIssues(['white', 'white', 'white', 'white'])).toEqual(['fourth-white at 3']);
    expect(rhythmIssues(['white', 'white', 'white', 'dark', 'white'])).toEqual([]);
  });
});

describe('assignFrames', () => {
  it('keeps the first preference when the rhythm allows it', () => {
    expect(assignFrames([['flat'], ['white'], ['flat'], ['white', 'flat']])).toEqual([
      'flat',
      'white',
      'flat',
      'white',
    ]);
  });

  it('turns a second flat dark, a fourth white to its next preference, and never breaks the rhythm', () => {
    expect(assignFrames([['flat'], ['flat', 'white']])).toEqual(['flat', 'white']);
    expect(assignFrames([['flat'], ['flat']])).toEqual(['flat', 'dark']);
    expect(assignFrames([['white'], ['white'], ['white'], ['white', 'flat']])).toEqual([
      'white',
      'white',
      'white',
      'flat',
    ]);
    expect(assignFrames([['white'], ['white'], ['white'], ['white']])).toEqual([
      'white',
      'white',
      'white',
      'dark',
    ]);
  });

  it('does not put a flat right before a page that can only be flat', () => {
    expect(assignFrames([['white'], ['flat', 'white'], ['flat']])).toEqual([
      'white',
      'white',
      'flat',
    ]);
  });

  it('never breaks the rhythm, whatever the preferences', () => {
    let seed = 7;
    const next = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    for (let round = 0; round < 300; round += 1) {
      const length = 1 + Math.floor(next() * 40);
      const preferences = Array.from({ length }, () => {
        const count = 1 + Math.floor(next() * 3);
        return Array.from(
          { length: count },
          (): PageFrame => PAGE_FRAMES[Math.floor(next() * 3)] ?? 'white',
        );
      });
      expect(rhythmIssues(assignFrames(preferences))).toEqual([]);
    }
  });
});

describe('compositionOf (spec §5)', () => {
  const page = (role: Parameters<typeof compositionOf>[0]['role']) => ({ role, order: 0 });

  it('picks the cover by the mood, editorial needing an object of the universe', () => {
    expect(compositionOf(page('cover'), context({}, { mood: 'warm' }))).toBe('a');
    expect(compositionOf(page('cover'), context({}, { mood: 'strict' }))).toBe('b');
    expect(compositionOf(page('cover'), context({}, { mood: 'editorial' }))).toBe('a');
    expect(
      compositionOf(page('cover'), context({}, { mood: 'editorial', hasUniverseObject: true })),
    ).toBe('c');
  });

  it('alternates the dividers, c replacing b for a light logo', () => {
    const dividers = (measures: unknown) =>
      [0, 1, 2, 3].map((order) => compositionOf({ role: 'divider', order }, context(measures)));
    expect(dividers({ inkDensity: 0.3 })).toEqual(['a', 'b', 'a', 'b']);
    expect(dividers({ inkDensity: 0.1 })).toEqual(['a', 'c', 'a', 'c']);
  });

  it('reads the logo for the logo, construction, versions, app icon, proportions and pattern', () => {
    expect(compositionOf(page('logo'), context({ inkDensity: 0.6 }))).toBe('a');
    expect(compositionOf(page('logo'), context({ inkDensity: 0.1 }))).toBe('b');
    expect(compositionOf(page('logo'), context({ ratio: 5, inkDensity: 0.6 }))).toBe('c');
    expect(compositionOf(page('construction'), context({ nature: 'lockup' }))).toBe('a');
    expect(compositionOf(page('construction'), context({ nature: 'wordmark' }))).toBe('b');
    expect(compositionOf(page('construction'), context({ nature: 'emblem' }))).toBe('c');
    expect(compositionOf(page('versions'), context({ ratio: 2 }))).toBe('b');
    expect(compositionOf(page('versions'), context({ ratio: 1 }))).toBe('a');
    expect(compositionOf(page('app-icon'), context({ nature: 'wordmark' }))).toBe('b');
    expect(compositionOf(page('app-icon'), context({ nature: 'emblem' }))).toBe('a');
    expect(compositionOf(page('color-proportions'), context({ ratio: 1 }))).toBe('b');
    expect(compositionOf(page('color-proportions'), context({ ratio: 3, nature: 'emblem' }))).toBe(
      'b',
    );
    expect(compositionOf(page('color-proportions'), context({ ratio: 3 }))).toBe('a');
    expect(compositionOf(page('pattern'), context({ inkDensity: 0.6 }))).toBe('a');
    expect(compositionOf(page('pattern'), context({ inkDensity: 0.3 }))).toBe('b');
    expect(
      compositionOf(page('photography'), context({ landmark: { kind: 'circle', closed: true } })),
    ).toBe('a');
    expect(compositionOf(page('photography'), context({}))).toBe('b');
  });

  it('reads the texts for the manifesto, the tone and the specimen', () => {
    expect(compositionOf(page('manifesto'), context({}, { missionLength: 90 }))).toBe('a');
    expect(compositionOf(page('manifesto'), context({}, { missionLength: 91 }))).toBe('b');
    expect(compositionOf(page('tone'), context({}, { hasToneExamples: true }))).toBe('b');
    expect(compositionOf(page('tone'), context({}))).toBe('a');
    expect(compositionOf(page('specimen'), context({}, { nameLength: 8 }))).toBe('b');
    expect(compositionOf(page('specimen'), context({}, { nameLength: 9 }))).toBe('a');
    expect(compositionOf(page('contents'), context({ ratio: 2 }))).toBe('a');
    expect(compositionOf(page('contents'), context({ ratio: 1 }))).toBe('b');
    expect(compositionOf(page('palette'), context({}, { mood: 'strict' }))).toBe('a');
    expect(compositionOf(page('palette'), context({}, { mood: 'warm' }))).toBe('b');
  });

  it('mirrors the cover on the closing page', () => {
    expect(compositionOf({ role: 'closing', order: 0, cover: 'a' }, context({}))).toBe('b');
    expect(compositionOf({ role: 'closing', order: 0, cover: 'b' }, context({}))).toBe('a');
    expect(compositionOf({ role: 'closing', order: 0, cover: 'c' }, context({}))).toBe('a');
  });
});

describe('framePreferences', () => {
  it('follows the frames of the spec and keeps one neutral object in four', () => {
    expect(framePreferences({ role: 'divider', order: 0 }, 'a')).toEqual(['flat']);
    expect(framePreferences({ role: 'specimen', order: 0 }, 'a')).toEqual(['dark']);
    expect(framePreferences({ role: 'logo', order: 0 }, 'a')[0]).toBe('flat');
    expect(framePreferences({ role: 'logo', order: 0 }, 'b')[0]).toBe('white');
    const objects = [0, 1, 2, 3].map(
      (order) => framePreferences({ role: 'object', order }, 'a')[0],
    );
    expect(objects).toEqual(['white', 'flat', 'white', 'white']);
  });
});

describe('moodOfTone', () => {
  it('reads warm, editorial and strict from the tone axes', () => {
    const axes = (playful: number, avantgarde: number, expressive: number) => [
      { id: 'serious-playful', value: playful },
      { id: 'classic-avantgarde', value: avantgarde },
      { id: 'sober-expressive', value: expressive },
    ];
    expect(moodOfTone(axes(80, 50, 70))).toBe('warm');
    expect(moodOfTone(axes(40, 80, 75))).toBe('editorial');
    expect(moodOfTone(axes(20, 25, 20))).toBe('strict');
    expect(moodOfTone([])).toBe('strict');
  });
});
