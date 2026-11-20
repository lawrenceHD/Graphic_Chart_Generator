// @vitest-environment jsdom
import { act } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useReducedMotionSafe } from './reduced-motion';

function Probe() {
  return <p>{useReducedMotionSafe() ? 'still' : 'moving'}</p>;
}

const stubMatchMedia = (reduce: boolean): void => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduce && query === '(prefers-reduced-motion: reduce)',
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
};

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('useReducedMotionSafe', () => {
  it('renders the moving state on the server, whatever the visitor prefers', () => {
    expect(renderToString(<Probe />)).toContain('moving');
  });

  it('hydrates without a mismatch, then follows the visitor who asked for reduced motion', async () => {
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
    stubMatchMedia(true);
    const container = document.createElement('div');
    container.innerHTML = renderToString(<Probe />);
    document.body.append(container);
    const recoverable = vi.fn();
    await act(async () => {
      hydrateRoot(container, <Probe />, { onRecoverableError: recoverable });
      await Promise.resolve();
    });
    expect(recoverable).not.toHaveBeenCalled();
    expect(container.textContent).toBe('still');
  });

  it('keeps the motion for a visitor with no preference', async () => {
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
    stubMatchMedia(false);
    const container = document.createElement('div');
    container.innerHTML = renderToString(<Probe />);
    document.body.append(container);
    await act(async () => {
      hydrateRoot(container, <Probe />);
      await Promise.resolve();
    });
    expect(container.textContent).toBe('moving');
  });
});
