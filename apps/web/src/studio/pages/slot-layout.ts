import { GRID_COLUMNS, type BlockOverride } from '@app/document';

// ADR-045: an archetype places each named slot on a 12-column grid; the page may override column, span,
// order, visibility and scale (page.overrides.blocks). These are the pure rules; slot-grid.tsx draws them.
export interface Placement {
  readonly column: number;
  readonly span: number;
}

export interface ResolvedBlock extends Placement {
  /** Reading order asked by the override; null keeps the archetype's. */
  readonly order: number | null;
  readonly scale: number;
}

/** The block as drawn: the archetype's placement overridden field by field; null when hidden. */
export function resolveBlock(
  defaults: Placement,
  override: BlockOverride | undefined,
): ResolvedBlock | null {
  if (override?.hidden === true) return null;
  const column = override?.column ?? defaults.column;
  // A column moved alone cannot push the block off the grid: the span is cut to what is left.
  const span = Math.min(override?.span ?? defaults.span, GRID_COLUMNS - column + 1);
  return { column, span, order: override?.order ?? null, scale: override?.scale ?? 1 };
}

export const gridColumn = (block: Placement): string =>
  `${String(block.column)} / span ${String(block.span)}`;

/**
 * Row of each block when the page stacks them (portrait): by the overridden order, an override wins a tie, absent orders
 * keep the archetype's own sequence. `blocks` is given in that sequence.
 */
export function rankRows(
  blocks: readonly { readonly slot: string; readonly order?: number | null }[],
): ReadonlyMap<string, number> {
  const ranked = blocks
    .map((block, position) => ({
      slot: block.slot,
      key: block.order ?? position,
      asked: block.order != null,
      position,
    }))
    .sort((a, b) => a.key - b.key || Number(b.asked) - Number(a.asked) || a.position - b.position);
  return new Map(ranked.map((block, index) => [block.slot, index + 1]));
}
