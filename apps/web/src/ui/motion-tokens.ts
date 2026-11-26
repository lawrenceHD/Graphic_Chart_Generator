// The motion scale of ADR-039, mirrored from the CSS variables of app/globals.css for motion, which needs
// numbers. A test keeps the two equal: change a value in both places or the test fails.

export type CubicBezier = readonly [number, number, number, number];

/** Durations in milliseconds, named by speed (`--dur-*`). */
export const DURATION = {
  instant: 100,
  fast: 160,
  base: 240,
  slow: 480,
  stage: 800,
} as const;

/** Cascade step (`--stagger`) and the longest cascade allowed, in elements. */
export const STAGGER = { step: 60, max: 8 } as const;

/** The two curves (`--ease-out-expo` for arrivals, `--ease-in-out` for a drawn line). */
export const EASE = {
  outExpo: [0.16, 1, 0.3, 1],
  inOut: [0.65, 0, 0.35, 1],
} as const satisfies Record<string, CubicBezier>;

/** The pointer spring, reserved to pointer interactions of the home page. */
export const SPRING = {
  pointer: { type: 'spring', stiffness: 220, damping: 18 },
} as const;

/** An exit lasts 0.6 times its entrance. */
export const EXIT_RATIO = 0.6;

/** The longest fade allowed when the visitor asked for reduced motion, in milliseconds. */
export const REDUCED_FADE_MAX = 150;

export function cubicBezier(curve: CubicBezier): string {
  return `cubic-bezier(${curve.join(', ')})`;
}

/** motion counts in seconds. */
export function seconds(milliseconds: number): number {
  return milliseconds / 1000;
}

/** The CSS form of each token, as declared in globals.css. */
export const CSS_MOTION_TOKENS: Readonly<Record<string, string>> = {
  '--dur-instant': `${String(DURATION.instant)}ms`,
  '--dur-fast': `${String(DURATION.fast)}ms`,
  '--dur-base': `${String(DURATION.base)}ms`,
  '--dur-slow': `${String(DURATION.slow)}ms`,
  '--dur-stage': `${String(DURATION.stage)}ms`,
  '--stagger': `${String(STAGGER.step)}ms`,
  '--ease-out-expo': cubicBezier(EASE.outExpo),
  '--ease-in-out': cubicBezier(EASE.inOut),
};
