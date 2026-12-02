// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MESSAGES, renderIn, stubEnvironment } from '../pipeline/test-env';
import { GlassDrop } from './glass-drop';

afterEach(cleanup);

describe('GlassDrop', () => {
  it.each(['fr', 'en'] as const)('leads to the logo drop of /start in %s', (locale) => {
    stubEnvironment(false);
    const { container } = renderIn(locale, <GlassDrop />);
    const copy = MESSAGES[locale].homeClose.final;
    expect(container.querySelector('section#commencer')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(copy.title);
    const cta = screen.getByRole('link', { name: new RegExp(copy.cta, 'u') });
    expect(cta.getAttribute('href')).toBe('/start');
    for (const key of ['pricing', 'login', 'signup'] as const)
      expect(screen.getByRole('link', { name: copy[key] })).toBeTruthy();
  });

  it('keeps the giant word out of the accessibility tree', () => {
    stubEnvironment(false);
    const { container } = renderIn('fr', <GlassDrop />);
    const word = [...container.querySelectorAll('[aria-hidden="true"]')].find(
      (node) => node.textContent === MESSAGES.fr.homeClose.final.word,
    );
    expect(word).toBeDefined();
  });

  it('stops the halo under reduced motion', () => {
    stubEnvironment(true);
    const { container } = renderIn('fr', <GlassDrop />);
    expect(container.querySelector('.drop-halo')?.hasAttribute('data-still')).toBe(true);
  });
});
