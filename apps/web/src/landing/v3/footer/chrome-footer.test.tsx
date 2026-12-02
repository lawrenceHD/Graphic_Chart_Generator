// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { listExamples } from '../../example-source';
import { MESSAGES, renderIn, stubEnvironment } from '../pipeline/test-env';
import { ChromeFooter } from './chrome-footer';

afterEach(cleanup);

const examples = listExamples();

describe('ChromeFooter', () => {
  it.each(['fr', 'en'] as const)('lists four columns of real links in %s', (locale) => {
    stubEnvironment(false);
    renderIn(locale, <ChromeFooter />);
    const copy = MESSAGES[locale];
    const columns = screen.getAllByRole('navigation');
    expect(columns.map((nav) => nav.getAttribute('aria-label'))).toEqual([
      copy.homeClose.footer.page,
      copy.site.footerProduct,
      copy.site.footerAccount,
      copy.homeClose.footer.examples,
    ]);
    const hrefs = screen.getAllByRole('link').map((link) => link.getAttribute('href'));
    for (const href of ['#pipeline', '#tarifs', '#faq', '#commencer', '/start', '/tarifs'])
      expect(hrefs).toContain(href);
    expect(screen.getByText(copy.homeClose.footer.status.replaceAll(' ', ' '))).toBeTruthy();
  });

  it('selects an example brand from its column', () => {
    stubEnvironment(false);
    renderIn('fr', <ChromeFooter />);
    const last = examples.at(-1);
    const button = screen.getByRole('button', { name: `Afficher l’exemple ${last?.name ?? ''}` });
    fireEvent.click(button);
    expect(button.getAttribute('aria-pressed')).toBe('true');
  });

  it('hides the chrome word from assistive tech and keeps it under reduced motion', () => {
    stubEnvironment(true);
    const { container } = renderIn('fr', <ChromeFooter />);
    const words = container.querySelectorAll('.chrome-word');
    expect(words.length).toBeGreaterThan(0);
    expect(words[0]?.closest('[aria-hidden="true"]')).not.toBeNull();
  });
});
