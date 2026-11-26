import { DENSE_PAGES, SECTOR_SECTIONS } from '@app/contracts';
import { describe, expect, it } from 'vitest';
import productEn from '../../messages/product.en.json' with { type: 'json' };
import productFr from '../../messages/product.fr.json' with { type: 'json' };

// The frozen interface of the home page texts (docs/team/redesign/home/00-arbitrage.md §4).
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
const variables = (text: string): string[] =>
  [...new Set([...text.matchAll(/\{(\w+)[,}]/gu)].map((match) => match[1] ?? ''))].sort();

const SECTIONS = ['cover', 'problem', 'method', 'demo', 'inside', 'inSitu', 'proof'] as const;
const HEADED = [...SECTIONS, 'deliverables', 'faq', 'final'] as const;
const ALLOWED_VARIABLES = new Set(['pages', 'scenes', 'n', 'count', 'brand', 'scene', 'fonts']);
// Keys of the new home page: a section of the arbitrage plus a frozen field or list.
const NEW_SECTIONS = new Set([
  'nav',
  'brand',
  'cover',
  'problem',
  'method',
  'demo',
  'inside',
  'inSitu',
  'proof',
  'deliverables',
  'faq',
  'final',
  'colophon',
]);
const OLD_SUBTREES =
  /^(faq\.q\d|method\.(drop|watch|adjust)|inside\.(palette|contrast|variants|tokens|pick))/u;
const isNew = (key: string): boolean =>
  NEW_SECTIONS.has(key.split('.')[0] ?? '') && !OLD_SUBTREES.test(key);

describe.each([
  ['fr', productFr.homePage],
  ['en', productEn.homePage],
] as const)('home page texts (%s)', (_language, home) => {
  const keys = flatten(home);

  it('gives every section its eyebrow and title, and the cover its full hero', () => {
    for (const section of HEADED) expect(keys.has(`${section}.title`), section).toBe(true);
    for (const section of SECTIONS) expect(keys.has(`${section}.eyebrow`), section).toBe(true);
    for (const field of ['lead', 'cta', 'ctaSecondary', 'micro', 'examplesNotice'])
      expect(keys.has(`cover.${field}`), field).toBe(true);
  });

  it('holds its lists under numbered keys, never in arrays', () => {
    for (const id of ['designers', 'studios', 'founders'])
      for (const field of ['title', 'body'])
        expect(keys.has(`problem.audience.${id}.${field}`)).toBe(true);
    for (const id of ['drop', 'watch', 'sign'])
      expect(keys.has(`method.steps.${id}.body`), id).toBe(true);
    for (const id of ['p1', 'p2', 'p3', 'p4']) expect(keys.has(`proof.pledges.${id}`)).toBe(true);
    for (let index = 1; index <= 7; index += 1)
      expect(keys.has(`faq.items.q${String(index)}.a`), String(index)).toBe(true);
    for (const key of keys.keys()) if (isNew(key)) expect(key).not.toMatch(/\.\d+$/u);
  });

  it('labels every page a charter can hold', () => {
    for (const { section } of DENSE_PAGES)
      expect(keys.has(`inside.blocks.${section}.label`), section).toBe(true);
    for (const section of [...SECTOR_SECTIONS, 'tokens'])
      expect(keys.has(`inside.blocks.${section}.label`), section).toBe(true);
  });

  it('never writes a count: pages, scenes and projects come from the code', () => {
    for (const [key, text] of keys) {
      if (!isNew(key)) continue;
      expect(text.replace('WCAG 2.2', ''), key).not.toMatch(/\d/u);
      for (const variable of variables(text))
        expect(ALLOWED_VARIABLES.has(variable), `${key}: ${variable}`).toBe(true);
    }
    expect(variables(home.inside.title)).toEqual(['pages']);
    expect(variables(home.demo.counter)).toEqual(['n', 'pages']);
    expect(variables(home.inSitu.micro)).toEqual(['scenes']);
    expect(variables(home.deliverables.pricing)).toEqual(['count']);
  });

  it('avoids the claims 02-seo §1 forbids; print readiness only ever denied', () => {
    for (const [key, text] of keys) {
      if (!isNew(key)) continue;
      expect(text, key).not.toMatch(
        /quelques minutes|few minutes|niveau agence|agency-grade|en un clic|one click|secondes|seconds/iu,
      );
      const denied = text.replace(/pas présenté comme prêt|not presented as print-ready/giu, '');
      expect(denied, key).not.toMatch(/prêt pour l’impression|print-ready/iu);
    }
  });
});
