// The fan of 18.jpg, measured on the image (736 px wide) and written in hundredths of the fan's width:
// seven A4 landscape cards, the centre one highest and widest, each pair lower and narrower, cut by the bottom
// of the section. `k` is the place from the centre (-3 to 3).

export interface FanSlot {
  readonly k: number;
  /** Horizontal offset of the card's centre from the fan's centre. */
  readonly x: number;
  /** Drop of the card's top below the centre card's top. */
  readonly y: number;
  /** Card width. */
  readonly w: number;
}

const STEP_X = 13.7;
const DROPS = [0, 5, 9.1, 13.6] as const;
const WIDTHS = [30.7, 27, 24.5, 22.4] as const;

/** The seven slots, left to right. */
export const FAN_SLOTS: readonly FanSlot[] = [-3, -2, -1, 0, 1, 2, 3].map((k) => {
  const step = Math.abs(k);
  return { k, x: k * STEP_X, y: DROPS[step] ?? 0, w: WIDTHS[step] ?? 0 };
});

/**
 * Which page goes in which slot: the first page (the cover) in the centre, the next ones alternating right
 * then left, so the reading order spreads out from the middle.
 */
export function slotOrder(count: number): readonly number[] {
  const order: number[] = [];
  for (let index = 0; index < Math.min(count, FAN_SLOTS.length); index += 1) {
    const step = Math.ceil(index / 2);
    const k = index === 0 ? 0 : index % 2 === 1 ? step : -step;
    order.push(k + 3);
  }
  return order;
}
