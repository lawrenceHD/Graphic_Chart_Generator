// @vitest-environment jsdom
import { contrastRatio } from '@app/color-engine';
import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PLANS } from '../../pricing-plans';
import { MESSAGES, renderIn, stubEnvironment } from '../pipeline/test-env';
import { FrostedPricing } from './frosted-pricing';

afterEach(cleanup);

describe('FrostedPricing', () => {
  it.each(['fr', 'en'] as const)('shows the three plans of pricing-plans.ts in %s', (locale) => {
    stubEnvironment(false);
    const { container } = renderIn(locale, <FrostedPricing />);
    const copy = MESSAGES[locale];
    expect(container.querySelector('section#tarifs')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(copy.homeClose.pricing.word);
    const cards = screen.getAllByRole('heading', { level: 3 });
    expect(cards.map((card) => card.textContent)).toEqual(
      PLANS.map((plan) => copy.pricing.plans[plan.id].name),
    );
    for (const plan of PLANS) {
      if (plan.price !== null) expect(container.textContent).toContain(String(plan.price));
    }
  });

  it('says once, under the cards, that prices are indicative; no caption or switch per card', () => {
    stubEnvironment(false);
    const { container } = renderIn('fr', <FrostedPricing />);
    const copy = MESSAGES.fr;
    const text = container.textContent;
    expect(text).not.toContain(copy.pricing.toValidate);
    expect(text).not.toContain(`/${copy.pricing.perMonthUnit}`);
    expect(text.split(copy.pricing.hypothesis)).toHaveLength(2);
    expect(text).not.toContain(copy.pricing.feature.unlimited);
    expect(text.split(copy.pricing.projects.unlimited)).toHaveLength(3);
    expect(container.querySelector('[role="switch"], input[type="checkbox"]')).toBeNull();
  });

  it('puts the white button on the highlighted plan only, and only the free plan signs up', () => {
    stubEnvironment(false);
    const { container } = renderIn('fr', <FrostedPricing />);
    const primary = container.querySelectorAll('[data-primary]');
    expect(primary).toHaveLength(PLANS.filter((plan) => plan.highlighted).length);
    const list = container.querySelector('ul');
    const links = within(list instanceof HTMLElement ? list : document.body).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      PLANS.map((plan) => (plan.available ? '/inscription' : '/tarifs')),
    );
  });

  it('keeps the final layout under reduced motion (no transform on the cards)', () => {
    stubEnvironment(true);
    const { container } = renderIn('fr', <FrostedPricing />);
    const rise = container.querySelector('ul')?.parentElement;
    expect(rise?.getAttribute('style') ?? '').not.toContain('transform');
  });

  it('reads at AA on the glass even over the white word behind it', () => {
    // The card veil (oklch 0.2 = #161616, its lighter stop, at 0.78) over pure white, the lightest case; the
    // secondary text (oklch 0.8) is checked too.
    const veil = compositeOver('#161616', 0.78, '#ffffff');
    expect(contrastRatio('#ffffff', veil)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#c6c6c6', veil)).toBeGreaterThanOrEqual(4.5);
  });
});

/** An sRGB colour at `alpha` over an opaque one, per channel (the browser's own compositing). */
function compositeOver(top: string, alpha: number, bottom: string): string {
  const channels = (hex: string): number[] =>
    [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
  const below = channels(bottom);
  return `#${channels(top)
    .map((value, index) => Math.round(value * alpha + (below[index] ?? 0) * (1 - alpha)))
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')}`;
}
