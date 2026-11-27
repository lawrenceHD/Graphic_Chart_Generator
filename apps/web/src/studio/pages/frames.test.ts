import { PAGE_FRAMES } from '@app/contracts';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../../brand/color';
import { composeCharter, KORA, type Palette } from './charter.fixture';
import { framePaint, overPaper } from './frames';

// Palettes chosen to stress the inks: a dark primary, a pale primary, a mid-tone primary no neutral reads
// on, and a palette whose light neutral is not light at all.
const PALETTES: readonly Palette[] = [
  KORA,
  { primary: '#1E3A8A', accent: '#F59E0B', neutralLight: '#F8FAFC', neutralDark: '#0F172A' },
  { primary: '#FDE68A', accent: '#7C3AED', neutralLight: '#FFFBEB', neutralDark: '#292524' },
  { primary: '#7A7A7A', accent: '#DB2777', neutralLight: '#9CA3AF', neutralDark: '#4B5563' },
];

describe('frames of the page (spec §4.1)', () => {
  it('paints white with the light neutral, flat with the primary, dark with the dark neutral', () => {
    const { view } = composeCharter();
    expect(framePaint(view, 'white').paper).toBe(KORA.neutralLight);
    expect(framePaint(view, 'flat').paper).toBe(KORA.primary);
    expect(framePaint(view, 'dark').paper).toBe(KORA.neutralDark);
  });

  it('never keeps the fixed white paper', () => {
    const { view } = composeCharter();
    for (const frame of PAGE_FRAMES) expect(framePaint(view, frame).paper).not.toBe('#FFFFFF');
  });

  it.each(PALETTES)(
    'sets text that passes AA on every frame and on its watermark (%o)',
    (palette) => {
      const { view } = composeCharter({ palette });
      for (const frame of PAGE_FRAMES) {
        const paint = framePaint(view, frame);
        expect(contrastRatio(paint.ink, paint.paper), `${frame} ink`).toBeGreaterThanOrEqual(4.5);
        if (paint.watermark !== null) {
          const under = overPaper(paint.watermark, paint.paper);
          expect(contrastRatio(paint.ink, under), `${frame} watermark`).toBeGreaterThanOrEqual(4.5);
        }
      }
    },
  );

  it('prefers a brand neutral as ink when it reads', () => {
    const { view } = composeCharter();
    expect(framePaint(view, 'white').ink).toBe(KORA.neutralDark);
    expect(framePaint(view, 'dark').ink).toBe(KORA.neutralLight);
  });

  it('draws the tab band in the colour role the signature gives each frame (spec §3.4)', () => {
    const KEY = { white: 'onWhite', flat: 'onFlat', dark: 'onDark' } as const;
    for (const palette of PALETTES) {
      const { view } = composeCharter({ palette });
      const signature = view.signature;
      expect(signature).toBeDefined();
      for (const frame of PAGE_FRAMES) {
        const role = signature?.tab[KEY[frame]] ?? 'primary';
        expect(framePaint(view, frame).tab, frame).toBe(view.colors[role]);
      }
    }
  });

  it('paints a flat frame dark when the signature says the primary cannot carry it', () => {
    const { view } = composeCharter({ palette: PALETTES[2] ?? KORA });
    expect(view.signature?.flatFrame).toBe('dark');
    expect(framePaint(view, 'flat').paper).toBe(view.colors.neutralDark);
  });
});
