'use client';

import { ArrowUp } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { MAIN_ID } from '../../../components/skip-link-id';
import './back-to-top.css';

// Back to the top: appears after a screen and a half of scrolling or when the end of the page comes into
// reach. A 44 px icon button with a real name; it scrolls smoothly (instantly under reduced motion), then
// hands the focus back to the h1 (the main landmark when there is none), so a keyboard or screen-reader
// visitor does not stay stranded at the bottom of the page.

/** Scroll distance, in screens, after which the button shows. */
export const SHOW_AFTER_SCREENS = 1.5;
/** Distance from the end of the page, in screens, inside which the button shows too. */
export const NEAR_END_SCREENS = 1;

export function shouldShow(scrollY: number, viewport: number, pageHeight: number): boolean {
  if (viewport <= 0) return false;
  return (
    scrollY > viewport * SHOW_AFTER_SCREENS ||
    (scrollY > 0 && pageHeight - (scrollY + viewport) < viewport * NEAR_END_SCREENS)
  );
}

export function BackToTop() {
  const t = useTranslations('homeStory.nav');
  const [shown, setShown] = useState(false);
  useEffect(() => {
    let frame = 0;
    const measure = (): void => {
      frame = 0;
      setShown(
        shouldShow(window.scrollY, window.innerHeight, document.documentElement.scrollHeight),
      );
    };
    const onScroll = (): void => {
      if (frame === 0) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame !== 0) cancelAnimationFrame(frame);
    };
  }, []);
  if (!shown) return null;
  return (
    <button
      type="button"
      aria-label={t('backToTop')}
      className="back-to-top"
      onClick={() => {
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
        const target =
          document.querySelector<HTMLElement>('h1') ?? document.getElementById(MAIN_ID);
        if (target === null) return;
        if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }}
    >
      <ArrowUp aria-hidden="true" className="size-5" />
    </button>
  );
}
