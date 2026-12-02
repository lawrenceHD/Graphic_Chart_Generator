// Test helpers for the motion components under jsdom, which has neither matchMedia nor IntersectionObserver.
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';

interface MediaAnswers {
  readonly reduce: boolean;
  readonly wide: boolean;
  readonly fine: boolean;
}

const STILL_DESKTOP: MediaAnswers = { reduce: false, wide: false, fine: false };

function install(answers: MediaAnswers): void {
  const matches = (query: string): boolean => {
    if (query.includes('prefers-reduced-motion')) return answers.reduce;
    if (query.includes('min-width')) return answers.wide;
    if (query.includes('pointer: fine')) return answers.fine;
    return false;
  };
  window.matchMedia = (query: string): MediaQueryList =>
    Object.assign(new EventTarget(), {
      matches: matches(query),
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
    });
}

/** Answers the media queries; the returned function puts back a matchMedia that matches nothing. */
export function stubMedia(answers: MediaAnswers): () => void {
  install(answers);
  return () => {
    install(STILL_DESKTOP);
  };
}

/** Every observed element is reported as intersecting at once (or never, with `visible: false`). */
export function stubIntersection(visible = true): void {
  class Observer implements IntersectionObserver {
    readonly root = null;
    readonly rootMargin = '';
    readonly scrollMargin = '';
    readonly thresholds: readonly number[] = [];
    private readonly callback: IntersectionObserverCallback;
    constructor(callback: IntersectionObserverCallback) {
      this.callback = callback;
    }
    observe(target: Element): void {
      if (!visible) return;
      const entry: IntersectionObserverEntry = {
        isIntersecting: true,
        intersectionRatio: 1,
        target,
        boundingClientRect: target.getBoundingClientRect(),
        intersectionRect: target.getBoundingClientRect(),
        rootBounds: null,
        time: 0,
      };
      queueMicrotask(() => {
        this.callback([entry], this);
      });
    }
    unobserve(): void {}
    disconnect(): void {}
    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
  }
  Reflect.set(window, 'IntersectionObserver', Observer);
  Reflect.set(globalThis, 'IntersectionObserver', Observer);
}

const roots: Root[] = [];

/** Renders on the client (no hydration) and waits for the effects. */
export async function mount(node: ReactNode): Promise<HTMLElement> {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  roots.push(root);
  await act(async () => {
    root.render(node);
    await Promise.resolve();
  });
  return container;
}

/** Unmounts every root mounted by `mount`, then empties the body. */
export function unmountAll(): void {
  for (const root of roots.splice(0)) {
    act(() => {
      root.unmount();
    });
  }
  document.body.innerHTML = '';
}

install(STILL_DESKTOP);
