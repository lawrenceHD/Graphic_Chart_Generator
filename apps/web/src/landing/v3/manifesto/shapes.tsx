import type { ReactNode } from 'react';

// The seven glyph-sized shapes of 3.jpg (dome, clover, tulip, hourglass, battlement, step, cup), drawn on a
// 100 unit square so they sit on the text baseline at cap height. Fill comes from the caller.
export const SHAPES: readonly ((fill: string) => ReactNode)[] = [
  (fill) => <path fill={fill} d="M12 96V52a38 38 0 0 1 76 0v44zM4 96h92v-8H4z" />,
  (fill) => (
    <path
      fill={fill}
      d="M50 8c12 0 22 10 22 22 12 0 22 10 22 22S84 74 72 74c0 12-10 22-22 22S28 86 28 74C16 74 6 64 6 52s10-22 22-22C28 18 38 8 50 8z"
    />
  ),
  (fill) => <path fill={fill} d="M8 10 30 32 50 8l20 24L92 10v46a42 40 0 0 1-84 0z" />,
  (fill) => (
    <path
      fill={fill}
      d="M10 4h80l-4 10 6 8-6 8-14 20 14 20 6 8-6 8 4 10H10l4-10-6-8 6-8 14-20-14-20-6-8 6-8z"
    />
  ),
  (fill) => (
    <path
      fill={fill}
      d="M8 96V26c0-8 6-14 14-14s14 6 14 14v-6c0-8 6-14 14-14s14 6 14 14v6c0-8 6-14 14-14s14 6 14 14v70z"
    />
  ),
  (fill) => <path fill={fill} d="M40 4h20v24h14v24h18v44H8V52h18V28h14z" />,
  (fill) => <path fill={fill} d="M6 14h56l12 10 20-10v40a44 42 0 0 1-88 0z" />,
];

export function Shape({ index, fill }: { readonly index: number; readonly fill: string }) {
  const draw = SHAPES[index % SHAPES.length];
  return (
    <svg viewBox="0 0 100 100" className="block size-full" aria-hidden="true" focusable="false">
      {draw === undefined ? null : draw(fill)}
    </svg>
  );
}
