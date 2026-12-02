// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { listExamples } from '../../example-source';
import { colorOf } from '../../home/palette-tools';
import { LOCALES, STORY, movingUnderReduce, readCss, renderStory } from '../nav/story-test-env';
import { LINES, VerbManifesto, groupLine, shapeColors } from './verb-manifesto';

afterEach(cleanup);

const first = listExamples()[0];
if (first === undefined) throw new Error('no example brand');

describe('VerbManifesto', () => {
  it.each(LOCALES)('writes the ten verbs on five lines, in %s', (locale) => {
    const { container } = renderStory(locale, <VerbManifesto />);
    const copy = STORY[locale].homeStory.manifesto;
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(copy.title);
    expect(container.querySelectorAll('.verb-line')).toHaveLength(LINES.length);
    const words = [...container.querySelectorAll('.verb-word')].map((word) => word.textContent);
    expect(words).toHaveLength(10);
    for (const verb of Object.values(copy.verbs)) expect(words).toContain(verb);
    expect(container.textContent).toContain(copy.caption.replace('{brand}', first.name));
  });

  it("paints the shapes with the example's own colours", () => {
    const { container } = renderStory('fr', <VerbManifesto />);
    const fills = [...container.querySelectorAll('.verb-shape')].map((shape) =>
      shape.getAttribute('data-fill'),
    );
    expect(fills.length).toBeGreaterThan(0);
    expect(fills[0]).toBe(colorOf(first, 'primary'));
  });

  it('drops duplicates and empty colours from the shape palette', () => {
    const colors = shapeColors('#e3405f', '#e3405f', ['', '#775de2']);
    expect(colors.slice(0, 2)).toEqual(['#e3405f', '#775de2']);
    expect(new Set(colors.map((hex) => hex.toLowerCase())).size).toBe(colors.length);
  });

  it('keeps near-black and near-white out of the shape palette', () => {
    const colors = shapeColors('#e3405f', '#1c1518', ['#fff5f7', '#05b89b']);
    expect(colors).not.toContain('#1c1518');
    expect(colors).not.toContain('#fff5f7');
    expect(colors).toContain('#05b89b');
  });

  it('never leaves a shape alone on its line: each shape shares a group with a word', () => {
    for (const line of LINES)
      for (const group of groupLine(line)) expect(group.some((item) => 'verb' in item)).toBe(true);
  });

  it('shows every word in place under reduced motion (animation only under no-preference)', () => {
    const { container } = renderStory('en', <VerbManifesto />);
    for (const word of container.querySelectorAll('.verb-word'))
      expect(word.getAttribute('style') ?? '').not.toMatch(/opacity|transform/u);
    expect(movingUnderReduce(readCss(import.meta.url, './verb-manifesto.css'))).toEqual([]);
  });
});
