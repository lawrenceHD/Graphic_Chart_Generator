// @vitest-environment jsdom
import { act } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { useMotionMode } from './mode';
import { mount, stubMedia, unmountAll } from './test-media';

function Probe() {
  const mode = useMotionMode();
  return (
    <p>
      {[
        mode.hydrated ? 'hydrated' : 'server',
        mode.still ? 'still' : 'moving',
        mode.wide ? 'wide' : 'narrow',
        mode.finePointer ? 'fine' : 'coarse',
      ].join(' ')}
    </p>
  );
}

let restore = (): void => undefined;
afterEach(() => {
  unmountAll();
  restore();
  delete document.documentElement.dataset.motionPaused;
});

describe('useMotionMode', () => {
  it('answers the static, final state on the server', () => {
    expect(renderToString(<Probe />)).toContain('server moving narrow coarse');
  });

  it('reads the viewport and the pointer once hydrated', async () => {
    restore = stubMedia({ reduce: false, wide: true, fine: true });
    const container = await mount(<Probe />);
    expect(container.textContent).toBe('hydrated moving wide fine');
  });

  it('is still when the visitor asked for reduced motion', async () => {
    restore = stubMedia({ reduce: true, wide: true, fine: true });
    const container = await mount(<Probe />);
    expect(container.textContent).toContain('still');
  });

  it('is still when the page motion was paused by the motion toggle', async () => {
    restore = stubMedia({ reduce: false, wide: true, fine: true });
    const container = await mount(<Probe />);
    expect(container.textContent).toContain('moving');
    await act(async () => {
      document.documentElement.dataset.motionPaused = '';
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(container.textContent).toContain('still');
  });
});
