import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import en from '../../../messages/charter.en.json' with { type: 'json' };
import fr from '../../../messages/charter.fr.json' with { type: 'json' };
import { SCENES } from '../mockups/mockup-stage';
import { charterWords } from './charter-words';

const flatten = (value: unknown, prefix = ''): Map<string, string> => {
  const entries = new Map<string, string>();
  if (typeof value === 'object' && value !== null) {
    for (const [key, child] of Object.entries(value)) {
      for (const [path, leaf] of flatten(child, prefix === '' ? key : `${prefix}.${key}`))
        entries.set(path, leaf);
    }
  } else entries.set(prefix, String(value));
  return entries;
};
const placeholders = (text: string): string[] =>
  [...text.matchAll(/\{(\w+)/gu)].map((match) => match[1] ?? '').sort();
const ems = (text: string): number => [...text.matchAll(/<em>/gu)].length;

describe('charter messages (spec §4.3)', () => {
  const frKeys = flatten(fr);
  const enKeys = flatten(en);

  it('has the same keys and placeholders in French and English', () => {
    expect([...enKeys.keys()].sort()).toEqual([...frKeys.keys()].sort());
    for (const [key, text] of frKeys)
      expect(placeholders(enKeys.get(key) ?? ''), key).toEqual(placeholders(text));
  });

  it('puts exactly one word in italics in every page title, in both languages', () => {
    for (const [key, text] of [...frKeys, ...enKeys]) {
      const isTitle =
        key.startsWith('charter.chapters.') ||
        (key.startsWith('charter.titles.') && !key.endsWith('closing')) ||
        /^charter\.objects\.[^.]+\.name$/u.test(key);
      if (isTitle) expect(ems(text), key).toBe(1);
      else expect(ems(text), key).toBe(0);
    }
  });

  it('names every scene of the library, so an object page always has its title', () => {
    for (const scene of SCENES) {
      expect(frKeys.has(`charter.objects.${scene}.name`), scene).toBe(true);
      expect(frKeys.has(`charter.objects.${scene}.why`), scene).toBe(true);
    }
  });

  it('renders the italic word as an em, never as raw markup', () => {
    const words = charterWords('fr');
    const html = renderToStaticMarkup(<>{words.rich('titles.pattern')}</>);
    expect(html).toContain('<em');
    expect(html).toContain('motif</em>');
    expect(html).not.toContain('&lt;em');
  });

  it('follows the language of the document, not the interface', () => {
    expect(charterWords('en').text('label.illustration')).toBe(
      'Illustration image, not supplied by the brand',
    );
    expect(charterWords('fr').text('closing.edition', { year: 2026 })).toBe('Édition 2026');
  });

  it('gives the plain text of a title, for labels and alternative text', () => {
    expect(charterWords('fr').plain('titles.pattern')).toBe('Le motif');
  });
});
