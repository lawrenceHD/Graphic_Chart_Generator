// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSheetFollow, type Followed } from './use-sheet-follow';

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;
let callback: Callback = () => undefined;
let observed: Element[] = [];
let options: IntersectionObserverInit | undefined;

class FakeObserver {
  constructor(cb: Callback, init?: IntersectionObserverInit) {
    callback = cb;
    options = init;
  }
  observe(node: Element): void {
    observed.push(node);
  }
  disconnect(): void {
    observed = [];
  }
}

function Table({ ids, onFollow }: { ids: string[]; onFollow: (followed: Followed) => void }) {
  const area = useRef<HTMLDivElement | null>(null);
  useSheetFollow(area, ids, onFollow);
  return (
    <div ref={area}>
      {ids.map((id) => (
        <div key={id} data-sheet={id} />
      ))}
    </div>
  );
}

const hit = (id: string, isIntersecting: boolean): Partial<IntersectionObserverEntry> => ({
  isIntersecting,
  target: observed.find((node) => node.getAttribute('data-sheet') === id) ?? document.body,
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  observed = [];
});

describe('useSheetFollow', () => {
  it('reports the sheet that crosses the reading band while scrolling, not the first one seen', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    const onFollow = vi.fn();
    render(<Table ids={['a', 'b', 'c']} onFollow={onFollow} />);
    expect(observed).toHaveLength(3);
    expect(options?.rootMargin).toMatch(/^-\d+% 0px -\d+% 0px$/u);
    callback([hit('a', true)]);
    expect(onFollow).not.toHaveBeenCalled();
    callback([hit('a', false), hit('b', true)]);
    expect(onFollow).toHaveBeenCalledExactlyOnceWith({ kind: 'page', id: 'b' });
  });

  it('also follows the mockup scenes (data-mockup), and ignores the scenes drawn inside a page', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    const onFollow = vi.fn();
    function Mixed() {
      const area = useRef<HTMLDivElement | null>(null);
      useSheetFollow(area, ['a', 'mug'], onFollow);
      return (
        <div ref={area}>
          <div data-sheet="a">
            <div data-scene="laptop" />
          </div>
          <div data-mockup="mug" />
        </div>
      );
    }
    render(<Mixed />);
    expect(observed).toHaveLength(2);
    callback([hit('a', true)]);
    callback([
      {
        isIntersecting: true,
        target:
          observed.find((node) => node.getAttribute('data-mockup') === 'mug') ?? document.body,
      },
    ]);
    expect(onFollow).toHaveBeenCalledExactlyOnceWith({ kind: 'mockup', id: 'mug' });
  });

  it('stays quiet when a sheet leaves the band without another entering', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    const onFollow = vi.fn();
    render(<Table ids={['a', 'b']} onFollow={onFollow} />);
    callback([hit('a', true)]);
    callback([hit('a', false)]);
    expect(onFollow).not.toHaveBeenCalled();
  });
});
