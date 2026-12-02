// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOCALES, STORY, renderStory } from './story-test-env';
import { BackToTop, shouldShow } from './back-to-top';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('shouldShow', () => {
  it('stays hidden near the top and shows after a screen and a half', () => {
    expect(shouldShow(0, 800, 6000)).toBe(false);
    expect(shouldShow(900, 800, 6000)).toBe(false);
    expect(shouldShow(1300, 800, 6000)).toBe(true);
  });
  it('shows when the end of the page is within a screen', () => {
    expect(shouldShow(700, 800, 1900)).toBe(true);
  });
  it('never shows without a viewport', () => {
    expect(shouldShow(5000, 0, 6000)).toBe(false);
  });
});

describe('BackToTop', () => {
  it.each(LOCALES)('is a named button once the page is scrolled, in %s', async (locale) => {
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(800);
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(2000);
    renderStory(locale, <BackToTop />);
    const button = await screen.findByRole('button', {
      name: STORY[locale].homeStory.nav.backToTop,
    });
    expect(button.getAttribute('type')).toBe('button');
  });

  it.each([
    [false, 'smooth'],
    [true, 'auto'],
  ])(
    'scrolls to the top (reduced motion %s: %s) and hands the focus to the h1',
    async (reduced, behavior) => {
      vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduced, media: query }));
      vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(800);
      vi.spyOn(window, 'scrollY', 'get').mockReturnValue(2000);
      const scrollTo = vi.fn();
      vi.stubGlobal('scrollTo', scrollTo);
      window.scrollTo = scrollTo;
      const heading = document.createElement('h1');
      document.body.append(heading);
      renderStory('fr', <BackToTop />);
      fireEvent.click(await screen.findByRole('button'));
      expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior });
      expect(document.activeElement).toBe(heading);
      heading.remove();
    },
  );
});
