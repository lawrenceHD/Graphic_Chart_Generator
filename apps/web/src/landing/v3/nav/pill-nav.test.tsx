// @vitest-environment jsdom
import { act, cleanup, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubIntersection, stubMedia } from '../../home/motion/test-media';
import { NAV_LINKS } from './anchors';
import { PillNav } from './pill-nav';
import { LOCALES, STORY, movingUnderReduce, readCss, renderStory } from './story-test-env';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: () => undefined, push: () => undefined }),
}));

let restore = (): void => undefined;
afterEach(() => {
  cleanup();
  restore();
});

describe('PillNav', () => {
  it.each(LOCALES)('links every section and starts on /start, in %s', (locale) => {
    restore = stubMedia({ reduce: false, wide: true, fine: true });
    stubIntersection(false);
    renderStory(locale, <PillNav />);
    const copy = STORY[locale].homeStory.nav;
    const [desktop] = screen.getAllByRole('navigation', { name: copy.label, hidden: true });
    if (desktop === undefined) throw new Error('no navigation');
    const links = within(desktop).getAllByRole('link', { hidden: true });
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      NAV_LINKS.map((link) => `#${link.anchor}`),
    );
    expect(links.map((link) => link.textContent)).toEqual(NAV_LINKS.map((link) => copy[link.key]));
    expect(screen.getByRole('link', { name: copy.cta }).getAttribute('href')).toBe('/start');
    expect(screen.getByRole('link', { name: copy.home }).getAttribute('href')).toBe('/');
  });

  it('marks the section in view as the current location', async () => {
    restore = stubMedia({ reduce: true, wide: true, fine: true });
    const target = NAV_LINKS[1];
    if (target === undefined) throw new Error('no link');
    const section = document.createElement('section');
    section.id = target.anchor;
    document.body.append(section);
    stubIntersection(true);
    const { container } = renderStory('fr', <PillNav />);
    await act(async () => {
      await Promise.resolve();
    });
    const current = container.querySelectorAll('[aria-current="location"]');
    expect(current).toHaveLength(1);
    expect(current[0]?.getAttribute('href')).toBe(`#${target.anchor}`);
    section.remove();
  });

  it('shows the capsule in place under reduced motion', () => {
    expect(movingUnderReduce(readCss(import.meta.url, './pill-nav.css'))).toEqual([]);
  });
});
