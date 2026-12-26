// @vitest-environment jsdom
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LogoMask } from './signature';

const DRAWING =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><g fill="#3D485A"><path d="M0 0H4V9H0Z"/></g><path fill="none" stroke="#FF1E1E" d="M6 0V9"/></svg>';

const serve = (body: string, type: string) => {
  const load = vi.fn(() =>
    Promise.resolve(new Response(body, { headers: { 'content-type': type } })),
  );
  vi.stubGlobal('fetch', load);
  return load;
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('LogoMask', () => {
  it('draws the logo itself in the colour asked for, without a mask that a printer would rasterise', async () => {
    serve(DRAWING, 'image/svg+xml');
    const { container } = render(<LogoMask src="/one.svg" color="#C8922A" />);
    await waitFor(() => {
      expect(container.querySelector('img')).not.toBeNull();
    });
    const drawn = decodeURIComponent(container.querySelector('img')?.src ?? '');
    expect(drawn).toContain('<g fill="#C8922A">');
    expect(drawn).toContain('fill="none" stroke="#C8922A"');
    expect(drawn).not.toMatch(/#3D485A|#FF1E1E/iu);
    expect(container.innerHTML).not.toContain('mask');
  });

  it('reads the file once for all the cells of a pattern', async () => {
    const load = serve(DRAWING, 'image/svg+xml');
    const { container } = render(
      <>
        {Array.from({ length: 40 }, (_, cell) => (
          <LogoMask key={cell} src="/many.svg" color={cell % 2 === 0 ? '#111111' : '#EEEEEE'} />
        ))}
      </>,
    );
    await waitFor(() => {
      expect(container.querySelectorAll('img')).toHaveLength(40);
    });
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('keeps the silhouette of a picture that is not a drawing', async () => {
    const load = serve('PNG', 'image/png');
    const { container } = render(<LogoMask src="/photo.png" color="#C8922A" />);
    await waitFor(() => {
      expect(load).toHaveBeenCalled();
    });
    await Promise.resolve();
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('span')).not.toBeNull();
  });
});
