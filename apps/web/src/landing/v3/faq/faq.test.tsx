// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { HOME_FAQ_KEYS } from '../../../lib/seo';
import { MESSAGES, renderIn, stubEnvironment } from '../pipeline/test-env';
import { Faq } from './faq';

afterEach(cleanup);

describe('Faq', () => {
  it.each(['fr', 'en'] as const)('renders every JSON-LD question and answer in %s', (locale) => {
    stubEnvironment(false);
    const { container } = renderIn(locale, <Faq />);
    const items = MESSAGES[locale].homePage.faq.items;
    expect(container.querySelector('section#faq')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
      MESSAGES[locale].homePage.faq.title,
    );
    const plain = (text: string | null): string => (text ?? '').replaceAll(' ', ' ');
    const summaries = [...container.querySelectorAll('summary')].map((node) =>
      plain(node.textContent),
    );
    expect(summaries).toEqual(HOME_FAQ_KEYS.map((key) => items[key].q));
    for (const key of HOME_FAQ_KEYS) expect(plain(container.textContent)).toContain(items[key].a);
  });

  it('puts no heading inside a summary and opens the first question only', () => {
    stubEnvironment(false);
    const { container } = renderIn('fr', <Faq />);
    expect(container.querySelector('summary h1, summary h2, summary h3, summary h4')).toBeNull();
    const open = [...container.querySelectorAll('details')].map((node) => node.open);
    expect(open).toEqual(HOME_FAQ_KEYS.map((_, index) => index === 0));
  });

  it('is complete under reduced motion (pure CSS disclosure, same markup)', () => {
    stubEnvironment(true);
    const { container } = renderIn('fr', <Faq />);
    expect(container.querySelectorAll('details')).toHaveLength(HOME_FAQ_KEYS.length);
  });
});
