// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { jumpToSheet } from './sheet-jump';

function rect(top: number, height: number): DOMRect {
  return {
    top,
    height,
    bottom: top + height,
    left: 0,
    right: 100,
    width: 100,
    x: 0,
    y: top,
    toJSON: () => ({}),
  };
}

function stillMotion(reduce: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: reduce,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

/** A drafting table scrolled by 200 px, at 50 px from the viewport top, holding one sheet. */
function table(id: string): { table: HTMLDivElement; scrollTo: ReturnType<typeof vi.fn> } {
  const drafting = document.createElement('div');
  drafting.className = 'drafting';
  drafting.scrollTop = 200;
  const scrollTo = vi.fn();
  drafting.scrollTo = scrollTo;
  vi.spyOn(drafting, 'getBoundingClientRect').mockReturnValue(rect(50, 600));
  const sheet = document.createElement('article');
  sheet.dataset.sheet = id;
  sheet.style.scrollMarginTop = '24px';
  // Under a 0.5 CSS zoom: 800 px of layout drawn as 400 px on screen.
  Object.defineProperty(sheet, 'offsetHeight', { value: 800 });
  vi.spyOn(sheet, 'getBoundingClientRect').mockReturnValue(rect(450, 400));
  drafting.append(sheet);
  document.body.append(drafting);
  return { table: drafting, scrollTo };
}

describe('jump to a sheet of the drafting table', () => {
  beforeEach(() => {
    stillMotion(false);
  });
  afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('scrolls only the table, to the sheet top minus its margin scaled by the zoom', () => {
    const { scrollTo } = table('p-1');
    jumpToSheet('p-1');
    // 200 + 450 - 50 - 24 * 0.5
    expect(scrollTo).toHaveBeenCalledWith({ top: 588, behavior: 'smooth' });
  });

  it('jumps without animation when reduced motion is asked', () => {
    stillMotion(true);
    const { scrollTo } = table('p-1');
    jumpToSheet('p-1');
    expect(scrollTo).toHaveBeenCalledWith({ top: 588, behavior: 'auto' });
  });

  it('finds an id that needs escaping', () => {
    const { scrollTo } = table('a"b c');
    expect(jumpToSheet('a"b c')).toBe(true);
    expect(scrollTo).toHaveBeenCalledOnce();
  });

  it('does nothing for an unknown sheet or a sheet outside the table', () => {
    const { scrollTo } = table('p-1');
    expect(jumpToSheet('p-2')).toBe(false);
    const loose = document.createElement('article');
    loose.dataset.sheet = 'p-3';
    document.body.append(loose);
    expect(jumpToSheet('p-3')).toBe(false);
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
