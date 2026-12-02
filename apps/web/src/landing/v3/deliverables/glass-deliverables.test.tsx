// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { fileStem } from '../../../studio/workspace/export-files';
import { demoFor } from '../../demo';
import { listExamples } from '../../example-source';
import { stubIntersection, stubMedia } from '../../home/motion/test-media';
import { LOCALES, STORY, movingUnderReduce, readCss, renderStory } from '../nav/story-test-env';
import { CARDS, GlassDeliverables } from './glass-deliverables';

let restore = (): void => undefined;
afterEach(() => {
  cleanup();
  restore();
});

const first = listExamples()[0];
if (first === undefined) throw new Error('no example brand');

describe('GlassDeliverables', () => {
  it.each(LOCALES)('names the brand and its three real files, in %s', (locale) => {
    restore = stubMedia({ reduce: false, wide: true, fine: false });
    stubIntersection(false);
    const { container } = renderStory(locale, <GlassDeliverables />);
    const copy = STORY[locale].homeStory.deliverables;
    expect(container.querySelector('section#livrables')).not.toBeNull();
    const title = screen.getByRole('heading', { level: 2 });
    expect(title.getAttribute('aria-label')).toBe(copy.title.replace('{brand}', first.name));
    expect(title.textContent).toBe(first.name);
    const cards = screen.getAllByRole('heading', { level: 3 });
    expect(cards.map((card) => card.textContent)).toEqual(
      CARDS.map((card) => copy.cards[card].title),
    );
    expect(container.textContent).toContain(`${fileStem(first.name)}-tokens.css`);
    expect(container.textContent).toContain(String(demoFor(first.id).document.pages.length));
    expect(screen.getByRole('link', { name: copy.cta }).getAttribute('href')).toBe('/start');
  });

  it('composes the scene only near the view (no canvas at load)', () => {
    restore = stubMedia({ reduce: false, wide: true, fine: false });
    stubIntersection(false);
    const { container } = renderStory('fr', <GlassDeliverables />);
    expect(container.querySelector('canvas')).toBeNull();
  });

  it('keeps the cards in place under reduced motion', () => {
    restore = stubMedia({ reduce: true, wide: true, fine: false });
    stubIntersection(false);
    const { container } = renderStory('fr', <GlassDeliverables />);
    for (const card of container.querySelectorAll('.gd-card'))
      expect(card.getAttribute('style') ?? '').not.toContain('transform');
    expect(movingUnderReduce(readCss(import.meta.url, './glass-deliverables.css'))).toEqual([]);
  });
});
