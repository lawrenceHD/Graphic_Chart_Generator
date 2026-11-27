import type { PageFrame } from '@app/contracts';
import { contrastRatio, hexToOklch, inkOn, rgbOf, withLightness } from '../../brand/color';
import type { BrandView, ColorRole } from '../workspace/brand-view';

// ADR-049, spec §4.1: three frames, all drawn from the palette. White is the brand's light neutral (no more
// fixed #FFFFFF), flat the primary, dark the dark neutral. Every text set on a frame passes AA (4.5:1)
// against the paper AND against the watermark under it (spec §3.1); a watermark that would break it is
// dropped rather than shown.

const AA = 4.5;

export interface Watermark {
  readonly color: string;
  /** Opacity of the shape over the paper, 0 to 1. */
  readonly opacity: number;
}

export interface FramePaint {
  readonly frame: PageFrame;
  readonly paper: string;
  readonly ink: string;
  /** Colour of the tab band and of the folio holder (spec §3.4). */
  readonly tab: string;
  /** Tone-on-tone watermark of the frame (spec §3.1); null when no text could be read over it. */
  readonly watermark: Watermark | null;
}

const hex2 = (value: number): string =>
  Math.round(Math.min(255, Math.max(0, value)))
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();

/** The colour a watermark shows once laid over the paper (alpha blending, as the browser composes it). */
export function overPaper(watermark: Watermark, paper: string): string {
  const top = rgbOf(watermark.color);
  const under = rgbOf(paper);
  const mix = (index: number): string =>
    hex2((top[index] ?? 0) * watermark.opacity + (under[index] ?? 0) * (1 - watermark.opacity));
  return `#${mix(0)}${mix(1)}${mix(2)}`;
}

function paperOfFrame(view: BrandView, frame: PageFrame): string {
  if (frame === 'white') return view.colors.neutralLight;
  if (frame === 'dark') return view.colors.neutralDark;
  return view.signature?.flatFrame === 'dark' ? view.colors.neutralDark : view.colors.primary;
}

function watermarkOf(view: BrandView, frame: PageFrame, paper: string): Watermark {
  if (frame === 'white') return { color: view.colors.neutralDark, opacity: 0.05 };
  if (paper === view.colors.neutralDark) return { color: view.colors.neutralLight, opacity: 0.07 };
  // On the primary: the primary moved 14 % of the way to the light neutral, in OKLCH lightness only.
  const from = hexToOklch(paper).L;
  const to = hexToOklch(view.colors.neutralLight).L;
  return { color: withLightness(paper, from + (to - from) * 0.14), opacity: 1 };
}

// The two ends of the sRGB range, not design colours: the last resort of an ink.
const PURE = { black: '#000000', white: '#FFFFFF' } as const;
const extremeInk = (paper: string): string =>
  contrastRatio(PURE.black, paper) >= contrastRatio(PURE.white, paper) ? PURE.black : PURE.white;

const TAB_KEY = { white: 'onWhite', flat: 'onFlat', dark: 'onDark' } as const;
const TAB_DEFAULT: Readonly<Record<PageFrame, ColorRole>> = {
  white: 'primary',
  flat: 'neutralLight',
  dark: 'primary',
};

export function framePaint(view: BrandView, frame: PageFrame): FramePaint {
  const paper = paperOfFrame(view, frame);
  const mark = watermarkOf(view, frame, paper);
  const under = overPaper(mark, paper);
  const { neutralDark, neutralLight } = view.colors;
  const neutrals =
    contrastRatio(neutralDark, paper) >= contrastRatio(neutralLight, paper)
      ? [neutralDark, neutralLight]
      : [neutralLight, neutralDark];
  const readsOn = (ink: string, ground: string): boolean => contrastRatio(ink, ground) >= AA;
  // A brand neutral first; then the plain near-black or white; then pure black or white, of which one
  // always reaches 4.58:1 on any colour, so a mid-tone primary still carries body text.
  const candidates = [...neutrals, inkOn(paper), extremeInk(paper)];
  const withMark = candidates.find((ink) => readsOn(ink, paper) && readsOn(ink, under));
  const ink = withMark ?? candidates.find((candidate) => readsOn(candidate, paper)) ?? inkOn(paper);
  const role = view.signature?.tab[TAB_KEY[frame]] ?? TAB_DEFAULT[frame];
  return {
    frame,
    paper,
    ink,
    tab: view.colors[role],
    watermark: withMark === undefined ? null : mark,
  };
}
