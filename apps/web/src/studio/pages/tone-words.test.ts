import { TONE_AXIS_IDS } from '@app/contracts';
import { describe, expect, it } from 'vitest';
import { toneRule } from './tone-words';

describe('what a tone axis means once writing', () => {
  it('changes the rule at 40 and 60, not between', () => {
    const at = (value: number) => toneRule('formal-casual', value, 'fr');
    expect(at(0)).toBe(at(39));
    expect(at(40)).toBe(at(60));
    expect(at(61)).toBe(at(100));
    expect(new Set([at(0), at(50), at(100)]).size).toBe(3);
  });

  it('has three different rules for every axis, in both languages', () => {
    for (const language of ['fr', 'en'] as const)
      for (const axis of TONE_AXIS_IDS)
        expect(new Set([0, 50, 100].map((value) => toneRule(axis, value, language))).size).toBe(3);
  });
});
