// One sheet unit: a hundredth of the long side of the page (page-format.ts), scaled by --u on a block.
export const u = (value: number): string => `calc(var(--u) * ${String(value)})`;

/**
 * Smallest text of a guideline page, in sheet units (1u = 2.97 mm = 8.4 pt on A4): captions print at 7.6 pt,
 * running text at 9.5 pt. A page never sets smaller type, except a drawing that shows a size on purpose.
 */
export const TEXT_FLOOR = { caption: 0.9, body: 1.13 } as const;
