import {
  ArchetypeSchema,
  BrandContactSchema,
  BrandValueSchema,
  ChapterIdSchema,
  KIND_BASE_TYPE,
  PageCompositionSchema,
  PageFrameSchema,
  PageKindSchema,
  PageTypeSchema,
  TaglineSchema,
  ToneSchema,
  VariantRefSchema,
} from '@app/contracts';
import { z } from 'zod';
import { PageFormatSchema } from './formats.js';
import { SignatureSchema } from './signature-schema.js';
import { BlockOverridesSchema, isPageSlot, slotsOf } from './slots.js';
import { TypographySchema } from './typography.js';

// 2 since ADR-036 (brand.tagline, brand.contact): a reader of version 1 must refuse them, not drop them.
// 3 since ADR-048 (colour origin, block overrides, page formats, open typography).
// 4 since ADR-049 (signature, page kinds, chapters, frames, compositions, scene of a mockup page).
export const CURRENT_SCHEMA_VERSION = 4;

/** Same pattern as the id of a mockup scene (`@app/contracts` mockup-scene, Slug). */
export const SceneIdSchema = z
  .string()
  .max(64)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u);
export const MAX_DOCUMENT_BYTES = 512 * 1024;

export const DocumentTextSchema = z
  .string()
  .max(2000)
  .refine((value) => value === value.normalize('NFC'))
  .refine((value) => !/<[A-Za-z/!]/u.test(value));

function isDocumentText(value: string): boolean {
  return value.length <= 2000 && value === value.normalize('NFC') && !/<[A-Za-z/!]/u.test(value);
}

type PendingValue = { readonly value: unknown; readonly leaving: boolean };

function isJsonSerializable(root: unknown): boolean {
  const active = new WeakSet();
  const pending: PendingValue[] = [{ value: root, leaving: false }];

  while (pending.length > 0) {
    const item = pending.pop();
    if (!item) {
      continue;
    }
    const value = item.value;

    if (typeof value === 'string') {
      if (!isDocumentText(value)) {
        return false;
      }
      continue;
    }
    if (value === null || typeof value === 'boolean') {
      continue;
    }
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) {
        return false;
      }
      continue;
    }
    if (typeof value !== 'object') {
      return false;
    }

    if (item.leaving) {
      active.delete(value);
      continue;
    }
    if (active.has(value) || Object.getOwnPropertySymbols(value).length > 0) {
      return false;
    }
    active.add(value);
    pending.push({ value, leaving: true });

    if (Array.isArray(value)) {
      const array: readonly unknown[] = value;
      for (let index = array.length - 1; index >= 0; index -= 1) {
        const descriptor = Object.getOwnPropertyDescriptor(array, String(index));
        if (!descriptor) {
          pending.push({ value: null, leaving: false });
        } else if ('value' in descriptor) {
          pending.push({ value: descriptor.value, leaving: false });
        } else {
          return false;
        }
      }
      continue;
    }

    const prototype = Reflect.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      return false;
    }
    for (const key of Reflect.ownKeys(value)) {
      if (
        typeof key !== 'string' ||
        key === '__proto__' ||
        key === 'constructor' ||
        key === 'prototype'
      ) {
        return false;
      }
      if (!isDocumentText(key)) {
        return false;
      }
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !('value' in descriptor)) {
        return false;
      }
      pending.push({ value: descriptor.value, leaving: false });
    }
  }

  return true;
}

export const JsonDataValueSchema = z.unknown().superRefine((value, context) => {
  if (!isJsonSerializable(value)) {
    context.addIssue({ code: 'custom', message: 'Invalid JSON value.' });
  }
});

const DataKeySchema = DocumentTextSchema.refine(
  (key) => key !== '__proto__' && key !== 'constructor' && key !== 'prototype',
);

const SafePageDataInputSchema = z.unknown().superRefine((value, context) => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return;
  }
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key === 'string' && ['__proto__', 'constructor', 'prototype'].includes(key)) {
      context.addIssue({ code: 'custom', message: 'Dangerous data key.' });
    }
  }
});

export const PageDataSchema = SafePageDataInputSchema.pipe(
  z.record(DataKeySchema, JsonDataValueSchema),
);
export type PageData = z.infer<typeof PageDataSchema>;

export const PageOverridesSchema = z
  .object({
    background: z
      .string()
      .regex(/^#[0-9A-F]{6}$/u)
      .optional(),
    layout: z.enum(['split', 'grid', 'full-bleed', 'minimal']).optional(),
    // ADR-046 (corrects ADR-027 §4): absent means the document's format, else A4 landscape (297 × 210 mm),
    // the size the sheet is drawn at; 'landscape' and 'portrait' are A4.
    format: PageFormatSchema.optional(),
    // ADR-045: placement of named slots of the page archetype; keys checked by PageSchema.
    blocks: BlockOverridesSchema.optional(),
  })
  .strict();
export type PageOverrides = z.infer<typeof PageOverridesSchema>;

export const COLOR_ORIGINS = ['measured', 'proposed', 'user'] as const;
export const ColorOriginSchema = z.enum(COLOR_ORIGINS);
export type ColorOrigin = z.infer<typeof ColorOriginSchema>;

export const ColorTokenSchema = z
  .object({
    hex: z.string().regex(/^#[0-9A-F]{6}$/u),
    source: z.enum(['extracted', 'derived', 'user']),
    // Share of the logo's surface in this colour, measured at extraction (ADR-035); absent when the colour
    // is derived or was edited, never guessed.
    share: z.number().min(0).max(1).optional(),
    // ADR-048: what the charter says about the colour — measured on the logo, proposed by Charta (an accent
    // for a monochrome logo, a derived neutral) or chosen by the user. Written by compose and migrate;
    // optional in the type so that older literals still compile, read through colorOrigin().
    origin: ColorOriginSchema.optional(),
  })
  .strict();
export type ColorToken = z.infer<typeof ColorTokenSchema>;

const ORIGIN_OF_SOURCE: Readonly<Record<ColorToken['source'], ColorOrigin>> = {
  extracted: 'measured',
  derived: 'proposed',
  user: 'user',
};

/** Origin of a colour, deduced from its source when it does not state one (ADR-048). */
export function colorOrigin(token: ColorToken): ColorOrigin {
  return token.origin ?? ORIGIN_OF_SOURCE[token.source];
}

export const PageSchema = z
  .object({
    id: DocumentTextSchema.min(1),
    type: PageTypeSchema,
    position: DocumentTextSchema.min(1),
    title: DocumentTextSchema,
    data: PageDataSchema,
    overrides: PageOverridesSchema,
    // ADR-049, all optional: older pages and pages added in the studio have none. The kind rides on its base
    // type; an opener is the first page of a chapter carrying its divider (compact edition); the scene of a
    // mockup page is chosen by mockup-engine (chooseMockups) and written later, never by compose.
    kind: PageKindSchema.optional(),
    chapter: ChapterIdSchema.optional(),
    opener: z.literal(true).optional(),
    frame: PageFrameSchema.optional(),
    composition: PageCompositionSchema.optional(),
    sceneId: SceneIdSchema.optional(),
  })
  .strict()
  .superRefine((page, context) => {
    if (page.kind !== undefined && KIND_BASE_TYPE[page.kind] !== page.type) {
      context.addIssue({
        code: 'custom',
        path: ['kind'],
        message: 'A kind rides on its base type.',
      });
    }
    if (page.opener === true && page.chapter === undefined) {
      context.addIssue({ code: 'custom', path: ['opener'], message: 'An opener opens a chapter.' });
    }
    if (page.sceneId !== undefined && page.type !== 'mockup') {
      context.addIssue({
        code: 'custom',
        path: ['sceneId'],
        message: 'Only a mockup page has a scene.',
      });
    }
    const blocks = page.overrides.blocks;
    if (blocks === undefined) {
      return;
    }
    const slots = Reflect.ownKeys(blocks);
    if (slots.some((slot) => typeof slot !== 'string' || !isPageSlot(page.type, slot, page.kind))) {
      context.addIssue({
        code: 'custom',
        path: ['overrides', 'blocks'],
        message: 'Unknown slot for this page type.',
      });
    }
    const hidden = Object.values(blocks).filter((block) => block.hidden === true).length;
    if (
      Reflect.getPrototypeOf(blocks) !== Object.prototype ||
      hidden >= slotsOf(page.type, page.kind).length
    ) {
      context.addIssue({
        code: 'custom',
        path: ['overrides', 'blocks'],
        message: 'A page keeps at least one visible slot.',
      });
    }
  });
export type Page = z.infer<typeof PageSchema>;

// Minimum size of one version of the logo (R7), in px for the screen and mm for print.
export const MinimumSizeSchema = z
  .object({
    heightPx: z.number().int().min(1).max(4096),
    widthPx: z.number().int().min(1).max(4096),
    heightMm: z.number().min(0.5).max(1000),
    widthMm: z.number().min(0.5).max(1000),
  })
  .strict();
export type MinimumSize = z.infer<typeof MinimumSizeSchema>;

const LogoRulesSchema = z
  .object({
    clearSpaceRatio: z.number().min(0.1).max(0.5),
    minSizePx: z.number().int().min(8).max(512),
    minSizeMm: z.number().min(2).max(100),
    // ADR-035, all optional so that older documents still read: whether the values were measured on the
    // logo or are the defaults of 05_ENGINES.md §5.5, what x is, and a minimum per version.
    origin: z.enum(['measured', 'default']).optional(),
    clearSpaceSource: z.enum(['element', 'convention']).optional(),
    versions: z
      .object({ full: MinimumSizeSchema, symbol: MinimumSizeSchema.optional() })
      .strict()
      .optional(),
  })
  .strict();

const AssetsSchema = z
  .object({
    logoSanitizedId: DocumentTextSchema,
    variants: z
      .array(VariantRefSchema)
      .max(8)
      .refine(
        (variants) => new Set(variants.map((variant) => variant.kind)).size === variants.length,
      ),
  })
  .strict();

/** ADR-050: eight colours can be read in a logo, two of them always primary and accent. */
export const MAX_EXTRA_COLORS = 6;

export const BrandDocumentSchema = z
  .object({
    schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
    brand: z
      .object({
        name: DocumentTextSchema,
        mission: DocumentTextSchema,
        vision: DocumentTextSchema,
        values: z.tuple([BrandValueSchema, BrandValueSchema, BrandValueSchema, BrandValueSchema]),
        archetype: ArchetypeSchema,
        tone: ToneSchema,
        // ADR-036: typed by the user, never invented; optional so that older documents still read.
        tagline: TaglineSchema.optional(),
        contact: BrandContactSchema.optional(),
      })
      .strict(),
    tokens: z
      .object({
        colors: z
          .object({
            primary: ColorTokenSchema,
            accent: ColorTokenSchema,
            neutralLight: ColorTokenSchema,
            neutralDark: ColorTokenSchema,
            extra: z.array(ColorTokenSchema).max(MAX_EXTRA_COLORS),
          })
          .strict(),
        typography: TypographySchema,
        logo: LogoRulesSchema,
        // ADR-049: written by compose; optional so that a migrated document and older literals still read.
        signature: SignatureSchema.optional(),
      })
      .strict(),
    assets: AssetsSchema,
    // ADR-046: format of every page without its own; absent means A4 landscape.
    format: PageFormatSchema.optional(),
    pages: z.array(PageSchema),
  })
  .strict()
  .superRefine((document, context) => {
    if (new Set(document.pages.map((page) => page.id)).size !== document.pages.length) {
      context.addIssue({ code: 'custom', path: ['pages'], message: 'Page ids must be unique.' });
    }
    if (new Set(document.pages.map((page) => page.position)).size !== document.pages.length) {
      context.addIssue({
        code: 'custom',
        path: ['pages'],
        message: 'Page positions must be unique.',
      });
    }
    const serialized = JSON.stringify(document);
    if (
      typeof serialized !== 'string' ||
      new TextEncoder().encode(serialized).length > MAX_DOCUMENT_BYTES
    ) {
      context.addIssue({ code: 'custom', message: 'DOCUMENT_TOO_LARGE' });
    }
  });

export type BrandDocument = z.infer<typeof BrandDocumentSchema>;
