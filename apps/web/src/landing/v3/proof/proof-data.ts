import { buildScale, contrastRatio, type WcagLevel } from '@app/color-engine';
import type { BrandDocument } from '@app/document';
import type { BrandView } from '../../../studio/workspace/brand-view';
import type { LandingExample } from '../../example-source';
import { colorOf } from '../../home/palette-tools';

// Everything the proof dashboard prints, computed from the example's document and view. Pure: no value is
// typed by hand, so a brand switch recomputes the whole board and a test can check each number.

export const STEP_IDS = ['read', 'palette', 'write', 'assemble'] as const;
export type StepId = (typeof STEP_IDS)[number];

export interface ProofPair {
  readonly id: string;
  readonly foreground: string;
  readonly background: string;
  readonly ratio: string;
  readonly level: WcagLevel;
  readonly pass: boolean;
}

export interface ProofData {
  readonly colorCount: number;
  readonly pairs: readonly ProofPair[];
  readonly best: ProofPair | null;
  readonly palette: readonly { readonly role: string; readonly hex: string }[];
  readonly scale: readonly { readonly step: number; readonly hex: string }[];
  readonly primary: string;
  readonly variants: number;
  readonly pages: number;
}

export function proofData(
  example: LandingExample,
  view: BrandView,
  document: BrandDocument,
): ProofData {
  const pairs = example.contrasts.map((pair): ProofPair => {
    const foreground = colorOf(example, pair.foreground);
    const background = colorOf(example, pair.background);
    return {
      id: `${pair.foreground}-${pair.background}`,
      foreground,
      background,
      ratio: pair.ratio,
      level: pair.level,
      pass: pair.level !== 'fail',
    };
  });
  const best = pairs.reduce<ProofPair | null>(
    (top, pair) =>
      top === null ||
      contrastRatio(pair.foreground, pair.background) >
        contrastRatio(top.foreground, top.background)
        ? pair
        : top,
    null,
  );
  const primary = colorOf(example, 'primary');
  const variants = Object.values(view.logo).filter((file) => typeof file === 'string').length;
  return {
    colorCount: example.colors.length + view.extra.length,
    pairs,
    best,
    palette: [
      ...example.colors.map((color) => ({ role: color.role, hex: color.hex })),
      ...view.extra.map((hex, index) => ({ role: `extra-${String(index + 1)}`, hex })),
    ],
    scale: buildScale(primary).map((entry) => ({ step: entry.step, hex: entry.hex })),
    primary,
    variants,
    pages: document.pages.length,
  };
}

export type StepState = 'done' | 'running' | 'pending';

/** State of each step at a moment of the replay: `cursor` steps are done, the next one runs. */
export function stepStates(cursor: number): readonly StepState[] {
  return STEP_IDS.map((_, index) =>
    index < cursor ? 'done' : index === cursor ? 'running' : 'pending',
  );
}
