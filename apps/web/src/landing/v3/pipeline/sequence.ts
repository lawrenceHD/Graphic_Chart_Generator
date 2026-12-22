// The 8 s sequence "a guideline gets made" (owner's request, 2026-11-29), as pure time arithmetic: the
// component reads the stage at the clock's time and draws it. Under reduced motion the same stages play, as fades.

export const SEQUENCE_MS = 8000;

/** Start of each stage, in ms from the moment the editor comes into view. */
export const MARK = {
  logo: 0,
  swatches: 1000,
  specimen: 3000,
  page: 4000,
  strip: 6500,
  export: 7000,
  end: 8000,
} as const;

export interface StageCounts {
  readonly swatches: number;
  readonly blocks: number;
  readonly thumbs: number;
}

export interface Stage {
  readonly logo: boolean;
  /** Swatches landed in the settings. */
  readonly swatches: number;
  readonly specimen: boolean;
  /** Page blocks mounted (the one mounting included). */
  readonly blocks: number;
  /** Strip thumbnails in place (the one arriving included). */
  readonly thumbs: number;
  readonly exported: boolean;
  readonly done: boolean;
}

/** Everything in place: the server and no-script render, and the end of the sequence. Counts mean "all". */
export const FULL_STAGE: Stage = {
  logo: true,
  swatches: Number.POSITIVE_INFINITY,
  specimen: true,
  blocks: Number.POSITIVE_INFINITY,
  thumbs: Number.POSITIVE_INFINITY,
  exported: true,
  done: true,
};

/** How many of `count` items, spread evenly over [start, end), have begun at `time`. */
function begun(time: number, start: number, end: number, count: number): number {
  if (count <= 0 || time < start) return 0;
  const slot = (end - start) / count;
  return Math.min(count, Math.floor((time - start) / slot) + 1);
}

/** The time slot of swatch `index` among `count`: 1 to 3 s split evenly. */
export function swatchSlot(index: number, count: number): { start: number; end: number } {
  const slot = (MARK.specimen - MARK.swatches) / Math.max(1, count);
  return { start: MARK.swatches + index * slot, end: MARK.swatches + (index + 1) * slot };
}

/** The swatch travelling from the logo to the settings at `time`, or null. */
export function flyingSwatch(time: number, count: number): number | null {
  if (count <= 0 || time < MARK.swatches || time >= MARK.specimen) return null;
  return begun(time, MARK.swatches, MARK.specimen, count) - 1;
}

export function stageAt(time: number, counts: StageCounts): Stage {
  const landed =
    time >= MARK.specimen
      ? counts.swatches
      : Math.max(0, begun(time, MARK.swatches, MARK.specimen, counts.swatches) - 1);
  return {
    logo: time >= MARK.logo,
    swatches: landed,
    specimen: time >= MARK.specimen,
    blocks: begun(time, MARK.page, MARK.strip, counts.blocks),
    thumbs: begun(time, MARK.strip, MARK.export, counts.thumbs),
    exported: time >= MARK.export,
    done: time >= MARK.end,
  };
}
