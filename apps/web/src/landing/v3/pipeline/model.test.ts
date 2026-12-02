import { describe, expect, it } from 'vitest';
import { cssTokens, dtcgTokens } from '../../../studio/workspace/export-files';
import { demoFor } from '../../demo';
import {
  bezierPoints,
  curvePath,
  highlight,
  segmentColour,
  stepIndex,
  stripPages,
  type Curve,
} from './model';

const CURVE: Curve = [
  { x: 0, y: 0 },
  { x: 10, y: 0 },
  { x: 10, y: 20 },
  { x: 20, y: 20 },
];

describe('bezierPoints', () => {
  it('starts and ends on the curve ends', () => {
    const points = bezierPoints(CURVE, 5);
    expect(points).toHaveLength(5);
    expect(points[0]).toEqual({ x: 0, y: 0 });
    expect(points[4]).toEqual({ x: 20, y: 20 });
  });

  it('passes through the symmetric middle at t = 0.5', () => {
    expect(bezierPoints(CURVE, 3)[1]).toEqual({ x: 10, y: 10 });
  });

  it('never returns fewer than two points', () => {
    expect(bezierPoints(CURVE, 0)).toHaveLength(2);
  });

  it('writes the SVG path of the curve', () => {
    expect(curvePath(CURVE)).toBe('M0 0 C10 0 10 20 20 20');
  });
});

describe('stripPages', () => {
  const { document } = demoFor();
  const pages = stripPages(document);

  it('keeps one page per type, without mockups, in reading order', () => {
    const types = pages.map((page) => page.type);
    expect(new Set(types).size).toBe(types.length);
    expect(types).not.toContain('mockup');
    expect(types[0]).toBe('cover');
  });

  it('carries the page titles of the document', () => {
    expect(pages.every((page) => page.title.length > 0)).toBe(true);
  });
});

describe('stepIndex', () => {
  it('wraps forwards and backwards', () => {
    expect(stepIndex(4, 1, 5)).toBe(0);
    expect(stepIndex(0, -1, 5)).toBe(4);
    expect(stepIndex(2, 1, 5)).toBe(3);
  });

  it('stays at 0 on an empty strip', () => {
    expect(stepIndex(3, 1, 0)).toBe(0);
  });
});

describe('highlight', () => {
  const { view } = demoFor();

  it('splits a CSS declaration and keeps the text exactly', () => {
    const line = '  --color-primary: #1A2B3C;';
    const segments = highlight(line, 'css');
    expect(segments.map((segment) => segment.text).join('')).toBe(line);
    expect(segments.find((segment) => segment.kind === 'name')?.text).toBe('--color-primary');
    const colour = segments.find((segment) => segment.kind === 'colour');
    expect(colour === undefined ? null : segmentColour(colour)).toBe('#1A2B3C');
  });

  it('marks CSS comments and non-colour values', () => {
    expect(highlight('/* tokens */', 'css')[0]?.kind).toBe('comment');
    const font = highlight("  --font-display: 'Inter', sans-serif;", 'css');
    expect(font.some((segment) => segment.kind === 'value')).toBe(true);
    expect(font.some((segment) => segment.kind === 'colour')).toBe(false);
  });

  it('colours DTCG keys and hex values', () => {
    const segments = highlight('    "$value": "#FFFFFF",', 'dtcg');
    expect(segments.find((segment) => segment.kind === 'name')?.text).toBe('"$value"');
    expect(segments.find((segment) => segment.kind === 'colour')?.text).toBe('"#FFFFFF"');
  });

  it('keeps every line of the real export files intact', () => {
    for (const [text, format] of [
      [cssTokens(view), 'css'],
      [dtcgTokens(view), 'dtcg'],
    ] as const) {
      for (const line of text.split('\n')) {
        expect(
          highlight(line, format)
            .map((segment) => segment.text)
            .join(''),
        ).toBe(line);
      }
    }
  });
});
