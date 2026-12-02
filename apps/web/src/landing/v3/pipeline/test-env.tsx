// Test helpers shared by the closing sections (pipeline, pricing, questions, drop, footer): media queries and
// observers jsdom lacks, and a render inside the real merged messages of one locale.
import { render, type RenderResult } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import homeCloseEn from '../../../../messages/home-close.en.json' with { type: 'json' };
import homeCloseFr from '../../../../messages/home-close.fr.json' with { type: 'json' };
import productEn from '../../../../messages/product.en.json' with { type: 'json' };
import productFr from '../../../../messages/product.fr.json' with { type: 'json' };
import { listExamples } from '../../example-source';
import { BrandProvider } from '../../home/brand-context';

export const MESSAGES = {
  fr: { ...productFr, ...homeCloseFr },
  en: { ...productEn, ...homeCloseEn },
} as const;

export type Locale = keyof typeof MESSAGES;

/** matchMedia answering `reduce` to the reduced-motion query and false to every other one. */
export function stubEnvironment(reduce: boolean): void {
  window.matchMedia = (query: string): MediaQueryList =>
    Object.assign(new EventTarget(), {
      matches: query.includes('prefers-reduced-motion') ? reduce : false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
    });
  class Observer implements IntersectionObserver {
    readonly root = null;
    readonly rootMargin = '';
    readonly scrollMargin = '';
    readonly thresholds: readonly number[] = [];
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
  }
  Reflect.set(globalThis, 'IntersectionObserver', Observer);
  Reflect.set(window, 'scrollTo', () => undefined);
  Element.prototype.scrollIntoView = () => undefined;
}

export function renderIn(locale: Locale, node: ReactNode): RenderResult {
  return render(
    <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]}>
      <BrandProvider examples={listExamples()}>{node}</BrandProvider>
    </NextIntlClientProvider>,
  );
}
