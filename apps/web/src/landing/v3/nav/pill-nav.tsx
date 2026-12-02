'use client';

import { Menu, X } from 'lucide-react';
import { LayoutGroup, motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { DURATION, EASE, seconds } from '../../../ui/motion-tokens';
import { LocaleSwitch, ThemeSwitch } from '../../../ui/preferences';
import { useReducedMotionSafe } from '../../../ui/reduced-motion';
import { NAV_LINKS } from './anchors';
import './pill-nav.css';

// 0 · Navigation in a pill (14.jpg): a dark capsule centred at the top, a round mark on the left, quiet
// links, one white button on the right. The pill follows the section in view. The capsule is dark in both
// themes (the template's own mode); language and theme sit in a second small capsule at the right edge.

/** The link whose section holds the middle of the viewport; null above the first one. */
function useActiveAnchor(anchors: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const nodes = anchors
      .map((anchor) => document.getElementById(anchor))
      .filter((node): node is HTMLElement => node !== null);
    if (nodes.length === 0) return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        setActive(anchors.find((anchor) => visible.has(anchor)) ?? null);
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    for (const node of nodes) observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, [anchors]);
  return active;
}

const ANCHOR_LIST = NAV_LINKS.map((link) => link.anchor);

export function PillNav() {
  const t = useTranslations('homeStory.nav');
  const reduced = useReducedMotionSafe();
  const active = useActiveAnchor(ANCHOR_LIST);
  const dialog = useRef<HTMLDialogElement>(null);
  const close = (): void => {
    dialog.current?.close();
  };
  return (
    <header className="theme-night pill-nav pointer-events-none fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:pt-4">
      <div className="relative mx-auto flex max-w-[90rem] items-center justify-center">
        <div className="pill-nav-capsule pointer-events-auto flex h-14 items-center gap-1 rounded-full border border-white/12 bg-[oklch(0.17_0.004_60/0.86)] p-1.5 pr-1.5 shadow-[0_10px_40px_-12px_rgb(0_0_0/0.6)] backdrop-blur-md">
          <Link
            href="/"
            aria-label={t('home')}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-white/[0.08] text-white no-underline ring-1 ring-white/10 transition-colors hover:bg-white/15"
          >
            <CharMark />
          </Link>
          <nav aria-label={t('label')} className="hidden md:block">
            <LayoutGroup id="pill-nav">
              <ul className="m-0 flex list-none items-center p-0">
                {NAV_LINKS.map((link) => {
                  const current = active === link.anchor;
                  return (
                    <li key={link.key} className="relative">
                      {current ? (
                        <motion.span
                          layoutId="pill-nav-active"
                          aria-hidden="true"
                          className="absolute inset-0 rounded-full bg-white/[0.09] ring-1 ring-white/10"
                          transition={
                            reduced
                              ? { duration: 0.2 }
                              : { duration: seconds(DURATION.slow), ease: EASE.outExpo }
                          }
                        />
                      ) : null}
                      <a
                        href={`#${link.anchor}`}
                        aria-current={current ? 'location' : undefined}
                        className={`relative inline-flex h-11 items-center px-3.5 text-[13px] font-medium tracking-[-0.005em] no-underline transition-colors lg:px-4 ${
                          current ? 'text-white' : 'text-white/72 hover:text-white'
                        }`}
                      >
                        {t(link.key)}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </LayoutGroup>
          </nav>
          <Link
            href="/start"
            className="ml-1 inline-flex h-11 items-center rounded-full bg-white px-5 text-[13px] font-semibold text-[oklch(0.17_0.004_60)] no-underline shadow-[inset_0_-1px_0_rgb(0_0_0/0.12)] transition-transform hover:scale-[1.03] active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:scale-100"
          >
            {t('cta')}
          </Link>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => {
              dialog.current?.showModal();
            }}
            className="ml-0.5 grid size-11 cursor-pointer place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white xl:hidden"
          >
            <Menu aria-hidden="true" className="size-5" />
            <span className="sr-only">{t('menu')}</span>
          </button>
        </div>

        <div className="pill-nav-prefs pointer-events-auto absolute right-0 hidden items-center gap-1.5 rounded-full border border-white/12 bg-[oklch(0.17_0.004_60/0.86)] p-1.5 backdrop-blur-md xl:flex">
          <LocaleSwitch />
          <ThemeSwitch />
        </div>
      </div>

      <dialog
        ref={dialog}
        aria-label={t('label')}
        className="theme-night pointer-events-auto m-0 mt-3 mr-3 ml-auto max-h-[calc(100dvh-1.5rem)] w-[min(22rem,calc(100vw-1.5rem))] rounded-[28px] border border-white/12 bg-canvas p-5 text-ink backdrop:bg-black/50"
      >
        <div className="flex items-center justify-between">
          <span className="font-display text-xl font-bold">Charta</span>
          <button
            type="button"
            onClick={close}
            className="grid size-11 cursor-pointer place-items-center rounded-full border border-line-strong"
          >
            <X aria-hidden="true" className="size-5" />
            <span className="sr-only">{t('close')}</span>
          </button>
        </div>
        <nav aria-label={t('label')} className="mt-4 flex flex-col">
          {NAV_LINKS.map((link) => (
            <a
              key={link.key}
              href={`#${link.anchor}`}
              onClick={close}
              className="flex min-h-12 items-center text-lg text-ink no-underline"
            >
              {t(link.key)}
            </a>
          ))}
          <Link
            href="/connexion"
            onClick={close}
            className="flex min-h-12 items-center text-lg text-ink no-underline"
          >
            {t('login')}
          </Link>
        </nav>
        <div className="mt-4 flex items-center justify-between gap-3">
          <LocaleSwitch />
          <ThemeSwitch />
        </div>
      </dialog>
    </header>
  );
}

/** Charta's mark at nav size: a sheet with a folded corner, drawn in the current colour. */
function CharMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-[18px]" fill="none">
      <path
        d="M5 2.5h7l3.5 3.5v11.5H5z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M12 2.5V6h3.5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path
        d="M8 10.5h4.5M8 13.5h3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
