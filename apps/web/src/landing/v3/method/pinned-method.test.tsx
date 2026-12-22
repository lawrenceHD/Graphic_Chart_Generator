// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react';
import { createTranslator } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  LOCALES,
  STORY,
  movingUnderReduce,
  readCss,
  renderStory,
  type StoryLocale,
} from '../nav/story-test-env';
import { PinnedMethod, STEPS } from './pinned-method';

// The section is a server component: getTranslations answers from the real messages of the locale under test.
const state: { locale: StoryLocale } = { locale: 'fr' };
vi.mock('next-intl/server', () => ({
  getTranslations: (namespace: 'homeStory.method') =>
    Promise.resolve(
      createTranslator({ locale: state.locale, messages: STORY[state.locale], namespace }),
    ),
}));

afterEach(cleanup);

async function show(locale: StoryLocale) {
  state.locale = locale;
  return renderStory(locale, await PinnedMethod());
}

describe('PinnedMethod', () => {
  it.each(LOCALES)('pins the five real steps in order, in %s', async (locale) => {
    const { container } = await show(locale);
    const copy = STORY[locale].homeStory.method;
    expect(container.querySelector('section#methode')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(copy.title);
    const titles = screen.getAllByRole('heading', { level: 3 }).map((title) => title.textContent);
    expect(titles).toEqual(STEPS.map((step) => copy.steps[step].title));
    expect(container.querySelectorAll('.pm-pin')).toHaveLength(STEPS.length);
    expect(screen.getByRole('link', { name: copy.cta }).getAttribute('href')).toBe('/start');
  });

  it('numbers the cards 01 to 05', async () => {
    const { container } = await show('fr');
    const numbers = [...container.querySelectorAll('.pm-number')].map((n) =>
      n.getAttribute('data-number'),
    );
    expect(numbers).toEqual(['01', '02', '03', '04', '05']);
  });

  it('keeps pins, cards and path still under reduced motion (final state by default)', async () => {
    const { container } = await show('en');
    for (const card of container.querySelectorAll('.pm-card'))
      expect(card.getAttribute('style') ?? '').not.toMatch(/opacity|transform/u);
    expect(movingUnderReduce(readCss(import.meta.url, './pinned-method.css'))).toEqual([]);
  });
});

describe('MethodFragment', () => {
  it('gives every card one fragment read from the active example', async () => {
    const { container } = await show('fr');
    expect(container.querySelectorAll('.pm-frag')).toHaveLength(STEPS.length);
    expect(container.querySelectorAll('.pm-frag-swatch').length).toBeGreaterThanOrEqual(2);
    expect(container.querySelector('.pm-frag-aa')?.textContent).toBe('Aa');
    expect(container.querySelectorAll('.pm-frag-doc')).toHaveLength(3);
    expect(container.querySelector('.pm-frag-logo img')?.getAttribute('src')).toMatch(
      /^\/|^data:/u,
    );
  });

  it('keeps the page to one display and one text voice, mono only for code values', () => {
    const css = readCss(import.meta.url, './pinned-method.css');
    expect(css).not.toMatch(/Montserrat/u);
    const mono = css.split('}').filter((rule) => /--font-mono/u.test(rule));
    for (const rule of mono) expect(rule).toMatch(/pm-frag-(file|hex|ext)/u);
  });
});
