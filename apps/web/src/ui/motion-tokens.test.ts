import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CSS_MOTION_TOKENS,
  DURATION,
  EASE,
  SPRING,
  STAGGER,
  cubicBezier,
  seconds,
} from './motion-tokens';

// ADR-039: one motion scale, written in app/globals.css and mirrored here for motion (which needs numbers).
const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');

/** Every `--name: value;` declaration of the stylesheet, last one wins (as in the cascade of :root). */
function declarations(source: string): ReadonlyMap<string, string> {
  const found = new Map<string, string>();
  for (const match of source.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gu)) {
    const [, name, value] = match;
    if (name !== undefined && value !== undefined) found.set(name, value.trim());
  }
  return found;
}

const normalise = (value: string): string =>
  value.replace(/\s+/gu, '').replace(/(?<![\d])0\./gu, '.');

describe('motion tokens (ADR-039)', () => {
  it('holds the scale decided in ADR-039', () => {
    expect(DURATION).toEqual({ instant: 100, fast: 160, base: 240, slow: 480, stage: 800 });
    expect(STAGGER).toEqual({ step: 60, max: 8 });
    expect(EASE.outExpo).toEqual([0.16, 1, 0.3, 1]);
    expect(EASE.inOut).toEqual([0.65, 0, 0.35, 1]);
    expect(SPRING.pointer).toEqual({ type: 'spring', stiffness: 220, damping: 18 });
  });

  it('is the same scale as the CSS variables of globals.css', () => {
    const declared = declarations(css);
    for (const [name, value] of Object.entries(CSS_MOTION_TOKENS)) {
      expect(declared.get(name), name).toBeDefined();
      expect(normalise(declared.get(name) ?? ''), name).toBe(normalise(value));
    }
  });

  it('writes the CSS form of each token from the numbers', () => {
    expect(CSS_MOTION_TOKENS['--dur-stage']).toBe('800ms');
    expect(CSS_MOTION_TOKENS['--ease-out-expo']).toBe('cubic-bezier(0.16, 1, 0.3, 1)');
    expect(cubicBezier(EASE.inOut)).toBe('cubic-bezier(0.65, 0, 0.35, 1)');
  });

  it('converts milliseconds to the seconds motion expects', () => {
    expect(seconds(DURATION.base)).toBe(0.24);
    expect(seconds(DURATION.stage)).toBe(0.8);
  });
});
