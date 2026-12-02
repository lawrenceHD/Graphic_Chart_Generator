import { contrastRatio } from '@app/color-engine';
import type { ColorRole } from '../../example-source';

// The page wears one accent: the active example's primary. These custom properties carry it (home.css declares
// them with @property, so a change of brand interpolates over --dur-slow). The brand field is the primary as is;
// text in the brand colour picks, per theme, the first brand colour that reads at 4.5:1 on that paper.

/** Papers of the home page (01-direction §2): the day paper and the night paper the text colours are measured on. */
export const DAY_PAPER = '#F4F0E8';
export const NIGHT_PAPER = '#121010';
const DAY_INK = '#1B1713';
const NIGHT_INK = '#EEE8DE';
const WHITE = '#FFFFFF';
const NEAR_BLACK = '#111111';
const TEXT_FLOOR = 4.5;

export interface BrandVars {
  readonly '--brand': string;
  readonly '--on-brand': string;
  readonly '--brand-ink-day': string;
  readonly '--brand-ink-night': string;
}

function readable(candidates: readonly string[], paper: string, fallback: string): string {
  return candidates.find((hex) => contrastRatio(hex, paper) >= TEXT_FLOOR) ?? fallback;
}

export function brandVars(colors: Readonly<Record<ColorRole, string>>): BrandVars {
  const { primary, accent, neutralLight, neutralDark } = colors;
  const onBrand =
    contrastRatio(WHITE, primary) >= contrastRatio(NEAR_BLACK, primary) ? WHITE : NEAR_BLACK;
  return {
    '--brand': primary,
    '--on-brand': onBrand,
    '--brand-ink-day': readable([primary, accent, neutralDark], DAY_PAPER, DAY_INK),
    '--brand-ink-night': readable([primary, accent, neutralLight], NIGHT_PAPER, NIGHT_INK),
  };
}
