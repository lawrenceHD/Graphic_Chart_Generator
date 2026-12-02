// Test helpers shared by the story sections (nav, manifesto, method, proof, deliverables): a render inside the
// real merged messages of one locale (app shell + homeStory), and a reader for a section's stylesheet.
import { render, type RenderResult } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import en from '../../../../messages/en.json' with { type: 'json' };
import fr from '../../../../messages/fr.json' with { type: 'json' };
import storyEn from '../../../../messages/home-story.en.json' with { type: 'json' };
import storyFr from '../../../../messages/home-story.fr.json' with { type: 'json' };
import { listExamples } from '../../example-source';
import { BrandProvider } from '../../home/brand-context';

export const STORY = { fr: { ...fr, ...storyFr }, en: { ...en, ...storyEn } } as const;
export type StoryLocale = keyof typeof STORY;
export const LOCALES: readonly StoryLocale[] = ['fr', 'en'];

export function renderStory(locale: StoryLocale, node: ReactNode): RenderResult {
  return render(
    <NextIntlClientProvider locale={locale} messages={STORY[locale]}>
      <BrandProvider examples={listExamples()}>{node}</BrandProvider>
    </NextIntlClientProvider>,
  );
}

/** A section stylesheet, read from disk (jsdom does not apply CSS). `url` is the test's import.meta.url. */
export function readCss(url: string, name: string): string {
  return readFileSync(new URL(name, url), 'utf8');
}

/** The whole `{…}` block opened right after `marker` (braces matched), or '' when the marker is absent. */
function blockAfter(css: string, marker: string): string {
  const start = css.indexOf(marker);
  if (start < 0) return '';
  const open = css.indexOf('{', start);
  let depth = 0;
  for (let index = open; index < css.length; index += 1) {
    if (css[index] === '{') depth += 1;
    if (css[index] === '}') depth -= 1;
    if (depth === 0) return css.slice(start, index + 1);
  }
  return css.slice(start);
}

/**
 * Selectors that would still animate for a visitor who asked for reduced motion: an `animation` (other than
 * `none`) declared outside a `prefers-reduced-motion: no-preference` block and not cancelled in the
 * `prefers-reduced-motion: reduce` block. Empty = the section stands still in its final state.
 */
export function movingUnderReduce(css: string): readonly string[] {
  const allowed = blockAfter(css, 'prefers-reduced-motion: no-preference');
  const reduce = blockAfter(css, 'prefers-reduced-motion: reduce');
  const outside = css
    .replace(allowed, '')
    .replace(reduce, '')
    .replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/gu, '');
  const moving: string[] = [];
  for (const rule of outside.matchAll(/([^{}]+)\{([^{}]*)\}/gu)) {
    const selector = (rule[1] ?? '').replace(/\/\*[\s\S]*?\*\//gu, '').trim();
    if (/animation:\s*(?!none)/u.test(rule[2] ?? '') && !reduce.includes(selector))
      moving.push(selector);
  }
  return moving;
}
