import { rgbOf } from '../../../brand/color';
import type { BrandView } from '../../workspace/brand-view';
import { moodOf, type Mood } from '../art/mood';

// One grading per brand, the same on every picture (spec §5.4): colours calmed down, shadows drawn towards
// the dark neutral and highlights towards the light one. Pure numbers, applied by an SVG filter.

export interface Grading {
  /** Share of the saturation kept, 0 to 1. */
  readonly saturation: number;
  readonly shadows: number;
  readonly highlights: number;
}

const BY_MOOD: Readonly<Record<Mood, Grading>> = {
  warm: { saturation: 0.85, shadows: 0.22, highlights: 0.16 },
  strict: { saturation: 0.4, shadows: 0.24, highlights: 0.14 },
  editorial: { saturation: 0.6, shadows: 0.34, highlights: 0.22 },
};

export const gradingOf = (view: BrandView): Grading => BY_MOOD[moodOf(view.tone.axes)];

/** Output of each channel at black and at white, 0 to 1: a straight line between the two. */
export function gradingRamps(
  view: BrandView,
  grading: Grading,
): readonly (readonly [number, number])[] {
  const dark = rgbOf(view.colors.neutralDark);
  const light = rgbOf(view.colors.neutralLight);
  return [0, 1, 2].map((index) => [
    ((dark[index] ?? 0) / 255) * grading.shadows,
    1 - grading.highlights * (1 - (light[index] ?? 255) / 255),
  ]);
}
