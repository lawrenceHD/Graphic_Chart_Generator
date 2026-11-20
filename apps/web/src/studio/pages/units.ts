// One sheet unit: a hundredth of the long side of the page (page-format.ts), scaled by --u on a block.
export const u = (value: number): string => `calc(var(--u) * ${String(value)})`;
