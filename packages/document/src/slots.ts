import type { PageKind, PageType } from '@app/contracts';
import { z } from 'zod';

// ADR-045: each page type is an archetype with named slots placed on a 12-column grid. A page may override
// the placement of a slot (column, span, order, visibility, relative scale), always within these bounds;
// the archetype draws the slot where it wants when there is no override.
export const GRID_COLUMNS = 12;
export const MAX_BLOCK_ORDER = 15;
export const BLOCK_SCALE = { min: 0.5, max: 2 } as const;

export const PAGE_SLOTS = {
  cover: ['title', 'subtitle', 'logo', 'meta'],
  manifesto: ['lead', 'statement', 'values', 'aside'],
  logo: ['lead', 'logo', 'versions', 'aside'],
  'clear-space': ['lead', 'diagram', 'minimum-size', 'aside'],
  'do-dont': ['lead', 'do', 'dont', 'aside'],
  palette: ['lead', 'swatches', 'proportions', 'aside'],
  contrast: ['lead', 'pairs', 'aside'],
  typography: ['lead', 'specimen', 'scale', 'aside'],
  'tone-of-voice': ['lead', 'axes', 'examples', 'aside'],
  mockup: ['lead', 'scene', 'caption', 'aside'],
  tokens: ['lead', 'table', 'code', 'aside'],
} as const satisfies Record<PageType, readonly string[]>;

export type PageSlot<T extends PageType = PageType> = (typeof PAGE_SLOTS)[T][number];

// ADR-049: the slots of each page kind of the signature charter (spec 2026-11-22-charte-signature §5). A
// page with a kind is laid out by them, not by the slots of its base type.
export const KIND_SLOTS = {
  divider: ['number', 'title', 'watermark', 'tab'],
  'logo-on-photo': ['lead', 'photos', 'refused', 'aside'],
  'app-icon': ['lead', 'sizes', 'screen', 'aside'],
  'color-proportions': ['lead', 'ratio', 'layout', 'aside'],
  'forbidden-combinations': ['lead', 'matrix', 'aside'],
  pattern: ['lead', 'pattern', 'variants', 'cell'],
  iconography: ['lead', 'icons', 'grid', 'aside'],
  photography: ['lead', 'photos', 'grading', 'aside'],
  'brand-in-action': ['title', 'scene', 'aside'],
  governance: ['lead', 'owner', 'deliverables', 'aside'],
  closing: ['logo', 'pattern', 'meta'],
  object: ['title', 'object', 'spec', 'aside'],
} as const satisfies Record<PageKind, readonly string[]>;

export type KindSlot<K extends PageKind = PageKind> = (typeof KIND_SLOTS)[K][number];

/** Slots of a page: those of its kind when it has one, else those of its type. */
export function slotsOf(type: PageType, kind?: PageKind): readonly string[] {
  return kind === undefined ? PAGE_SLOTS[type] : KIND_SLOTS[kind];
}

export function isPageSlot(type: PageType, slot: string, kind?: PageKind): boolean {
  return slotsOf(type, kind).includes(slot);
}

const GridIndexSchema = z.number().int().min(1).max(GRID_COLUMNS);

export const BlockOverrideSchema = z
  .object({
    /** First column, 1 to 12. */
    column: GridIndexSchema.optional(),
    /** Number of columns, 1 to 12; column + span - 1 stays within the grid. */
    span: GridIndexSchema.optional(),
    /** Reading order among the slots of the page, 0 to 15. */
    order: z.number().int().min(0).max(MAX_BLOCK_ORDER).optional(),
    hidden: z.boolean().optional(),
    /** Size relative to the archetype's, 0.5 to 2. */
    scale: z.number().min(BLOCK_SCALE.min).max(BLOCK_SCALE.max).optional(),
  })
  .strict()
  .refine((block) => Object.keys(block).length > 0, { message: 'Empty block override.' })
  .refine((block) => (block.column ?? 1) + (block.span ?? 1) - 1 <= GRID_COLUMNS, {
    message: 'Block overflows the grid.',
  });
export type BlockOverride = z.infer<typeof BlockOverrideSchema>;

// Keys are checked against the slots of the page type by PageSchema, which knows the type.
// A key such as __proto__ would be dropped silently by the record: it is refused before parsing.
export const BlockOverridesSchema = z
  .unknown()
  .superRefine((value, context) => {
    if (typeof value !== 'object' || value === null) return;
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== 'string' || ['__proto__', 'constructor', 'prototype'].includes(key)) {
        context.addIssue({ code: 'custom', message: 'Dangerous block key.' });
      }
    }
  })
  .pipe(z.record(z.string(), BlockOverrideSchema));
export type BlockOverrides = z.infer<typeof BlockOverridesSchema>;
