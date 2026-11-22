// Primitives of charte-signature §3.3 (circle, quarter and half circle, square, triangle), each drawn in the
// box of the piece it is matched against: u and v run from 0 to 1 across that box.

export type PrimitiveKind = 'circle' | 'half-circle' | 'quarter-circle' | 'square' | 'triangle';
/**
 * Half circle: the side its dome points to. Quarter circle: the corner holding its centre. Triangle: the
 * side its apex points to (isosceles), or the corner of its right angle.
 */
export type Orientation =
  'up' | 'down' | 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface Primitive {
  readonly kind: PrimitiveKind;
  readonly orientation?: Orientation;
  /** Width over height of the boxes it may describe; absent: any proportion. */
  readonly aspect?: number;
  readonly inside: (u: number, v: number) => boolean;
  /** Path data in a box w × h. */
  readonly path: (w: number, h: number) => string;
}

const n = (value: number): string => String(Math.round(value * 100) / 100);
const polygon = (points: readonly (readonly [number, number])[]) => (w: number, h: number) =>
  points.map(([u, v], index) => `${index === 0 ? 'M' : 'L'}${n(u * w)} ${n(v * h)}`).join('') + 'Z';

export const PRIMITIVES: readonly Primitive[] = [
  {
    kind: 'circle',
    aspect: 1,
    inside: (u, v) => (u - 0.5) ** 2 + (v - 0.5) ** 2 <= 0.25,
    path: (w, h) =>
      `M0 ${n(h / 2)}A${n(w / 2)} ${n(h / 2)} 0 1 0 ${n(w)} ${n(h / 2)}A${n(w / 2)} ${n(h / 2)} 0 1 0 0 ${n(h / 2)}Z`,
  },
  {
    kind: 'square',
    aspect: 1,
    inside: () => true,
    path: polygon([
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]),
  },
  {
    kind: 'half-circle',
    orientation: 'up',
    aspect: 2,
    inside: (u, v) => ((u - 0.5) / 0.5) ** 2 + (v - 1) ** 2 <= 1,
    path: (w, h) => `M0 ${n(h)}A${n(w / 2)} ${n(h)} 0 0 1 ${n(w)} ${n(h)}Z`,
  },
  {
    kind: 'half-circle',
    orientation: 'down',
    aspect: 2,
    inside: (u, v) => ((u - 0.5) / 0.5) ** 2 + v ** 2 <= 1,
    path: (w, h) => `M0 0A${n(w / 2)} ${n(h)} 0 0 0 ${n(w)} 0Z`,
  },
  {
    kind: 'half-circle',
    orientation: 'left',
    aspect: 0.5,
    inside: (u, v) => (u - 1) ** 2 + ((v - 0.5) / 0.5) ** 2 <= 1,
    path: (w, h) => `M${n(w)} 0A${n(w)} ${n(h / 2)} 0 0 0 ${n(w)} ${n(h)}Z`,
  },
  {
    kind: 'half-circle',
    orientation: 'right',
    aspect: 0.5,
    inside: (u, v) => u ** 2 + ((v - 0.5) / 0.5) ** 2 <= 1,
    path: (w, h) => `M0 0A${n(w)} ${n(h / 2)} 0 0 1 0 ${n(h)}Z`,
  },
  {
    kind: 'quarter-circle',
    orientation: 'top-left',
    aspect: 1,
    inside: (u, v) => u ** 2 + v ** 2 <= 1,
    path: (w, h) => `M0 0L${n(w)} 0A${n(w)} ${n(h)} 0 0 1 0 ${n(h)}Z`,
  },
  {
    kind: 'quarter-circle',
    orientation: 'top-right',
    aspect: 1,
    inside: (u, v) => (1 - u) ** 2 + v ** 2 <= 1,
    path: (w, h) => `M${n(w)} 0L${n(w)} ${n(h)}A${n(w)} ${n(h)} 0 0 1 0 0Z`,
  },
  {
    kind: 'quarter-circle',
    orientation: 'bottom-left',
    aspect: 1,
    inside: (u, v) => u ** 2 + (1 - v) ** 2 <= 1,
    path: (w, h) => `M0 ${n(h)}L0 0A${n(w)} ${n(h)} 0 0 1 ${n(w)} ${n(h)}Z`,
  },
  {
    kind: 'quarter-circle',
    orientation: 'bottom-right',
    aspect: 1,
    inside: (u, v) => (1 - u) ** 2 + (1 - v) ** 2 <= 1,
    path: (w, h) => `M${n(w)} ${n(h)}L0 ${n(h)}A${n(w)} ${n(h)} 0 0 1 ${n(w)} 0Z`,
  },
  {
    kind: 'triangle',
    orientation: 'up',
    inside: (u, v) => Math.abs(u - 0.5) <= v / 2,
    path: polygon([
      [0.5, 0],
      [1, 1],
      [0, 1],
    ]),
  },
  {
    kind: 'triangle',
    orientation: 'down',
    inside: (u, v) => Math.abs(u - 0.5) <= (1 - v) / 2,
    path: polygon([
      [0, 0],
      [1, 0],
      [0.5, 1],
    ]),
  },
  {
    kind: 'triangle',
    orientation: 'left',
    inside: (u, v) => Math.abs(v - 0.5) <= u / 2,
    path: polygon([
      [0, 0.5],
      [1, 0],
      [1, 1],
    ]),
  },
  {
    kind: 'triangle',
    orientation: 'right',
    inside: (u, v) => Math.abs(v - 0.5) <= (1 - u) / 2,
    path: polygon([
      [0, 0],
      [1, 0.5],
      [0, 1],
    ]),
  },
  {
    kind: 'triangle',
    orientation: 'top-left',
    inside: (u, v) => u + v <= 1,
    path: polygon([
      [0, 0],
      [1, 0],
      [0, 1],
    ]),
  },
  {
    kind: 'triangle',
    orientation: 'top-right',
    inside: (u, v) => 1 - u + v <= 1,
    path: polygon([
      [0, 0],
      [1, 0],
      [1, 1],
    ]),
  },
  {
    kind: 'triangle',
    orientation: 'bottom-left',
    inside: (u, v) => u + 1 - v <= 1,
    path: polygon([
      [0, 0],
      [1, 1],
      [0, 1],
    ]),
  },
  {
    kind: 'triangle',
    orientation: 'bottom-right',
    inside: (u, v) => 2 - u - v <= 1,
    path: polygon([
      [1, 0],
      [1, 1],
      [0, 1],
    ]),
  },
];
