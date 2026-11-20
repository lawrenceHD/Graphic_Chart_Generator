import {
  ARCHETYPES,
  BrandContactSchema,
  BrandValueSchema,
  HexColor,
  PageTypeSchema,
  PAIRING_IDS,
  TaglineSchema,
} from '@app/contracts';
import { z } from 'zod';
import {
  ColorOriginSchema,
  DocumentTextSchema,
  JsonDataValueSchema,
  PageDataSchema,
  PageOverridesSchema,
  PageSchema,
} from './schema.js';
import { PageFormatSchema } from './formats.js';
import { normalizeNfcDeep } from './text.js';
import { TypographySchema } from './typography.js';

const CommandTextSchema = z
  .string()
  .max(2000)
  .refine((value) => !/<[A-Za-z/!]/u.test(value))
  .transform((value) => value.normalize('NFC'));

const PageIdSchema = CommandTextSchema.refine((value) => value.length > 0);
const PositionSchema = DocumentTextSchema.min(1);
const LayoutSchema = z.enum(['split', 'grid', 'full-bleed', 'minimal']);
const FormatSchema = PageFormatSchema;
const BrandValuesSchema = z.preprocess(
  (value) => normalizeNfcDeep(value),
  z.tuple([BrandValueSchema, BrandValueSchema, BrandValueSchema, BrandValueSchema]),
);

// ADR-036: null removes the field; the schema of the document checks the bounds again after apply().
const TaglineValueSchema = CommandTextSchema.pipe(TaglineSchema).nullable();
const ContactValueSchema = z
  .preprocess((value) => normalizeNfcDeep(value), BrandContactSchema)
  .nullable();

// ADR-018: `expect` is the value the command expects to find; `null` stands for "absent".
const SetColorTokenSchema = z
  .object({
    type: z.literal('SetColorToken'),
    token: z.enum(['primary', 'accent', 'neutralLight', 'neutralDark']),
    hex: HexColor,
    source: z.enum(['extracted', 'derived', 'user']).default('user'),
    // ADR-048: absent, a user edit writes origin 'user' and any other source writes none (read from the
    // source); the inverse carries the previous origin and share so that undo is exact.
    origin: ColorOriginSchema.optional(),
    share: z.number().optional(),
    expect: HexColor.optional(),
  })
  .strict();

const SetTypographyPairingSchema = z
  .object({
    type: z.literal('SetTypographyPairing'),
    pairingId: z.enum(PAIRING_IDS),
    expect: z.enum(PAIRING_IDS).optional(),
  })
  .strict();

// ADR-047: writes either form of the typography whole; expect is the whole previous value.
const SetTypographySchema = z
  .object({
    type: z.literal('SetTypography'),
    typography: TypographySchema,
    expect: TypographySchema.optional(),
  })
  .strict();

// ADR-045: shapes only; bounds and the slot of the page type are checked by apply() so that they yield
// VALUE_OUT_OF_RANGE and FIELD_NOT_ALLOWED. null removes the block override.
const BlockShapeSchema = z
  .object({
    column: z.number().optional(),
    span: z.number().optional(),
    order: z.number().optional(),
    hidden: z.boolean().optional(),
    scale: z.number().optional(),
  })
  .strict();

const SetBlockOverrideSchema = z
  .object({
    type: z.literal('SetBlockOverride'),
    pageId: PageIdSchema,
    slot: CommandTextSchema,
    value: BlockShapeSchema.nullable(),
    expect: BlockShapeSchema.nullable().optional(),
  })
  .strict();

// ADR-046: pageId null sets the document's format; format null removes it (back to the default).
const SetPageFormatSchema = z
  .object({
    type: z.literal('SetPageFormat'),
    pageId: PageIdSchema.nullable(),
    format: PageFormatSchema.nullable(),
    expect: PageFormatSchema.nullable().optional(),
  })
  .strict();

function brandField<F extends string, V extends z.ZodType>(field: F, value: V) {
  return z
    .object({
      type: z.literal('SetBrandField'),
      field: z.literal(field),
      value,
      expect: value.optional(),
    })
    .strict();
}

const SetBrandFieldSchema = z.discriminatedUnion('field', [
  brandField('name', CommandTextSchema),
  brandField('mission', CommandTextSchema),
  brandField('vision', CommandTextSchema),
  brandField('values', BrandValuesSchema),
  brandField('archetype', z.enum(ARCHETYPES)),
  brandField('tagline', TaglineValueSchema),
  brandField('contact', ContactValueSchema),
]);

const SetPageFieldSchema = z
  .object({
    type: z.literal('SetPageField'),
    pageId: PageIdSchema,
    field: CommandTextSchema,
    value: CommandTextSchema,
    expect: CommandTextSchema.optional(),
  })
  .strict();

// Exported for the inverse built by command-page-fields.ts; not part of the public index.
export const SetPageOverrideInverseSchema = z.discriminatedUnion('key', [
  z
    .object({
      type: z.literal('SetPageOverride'),
      pageId: PageIdSchema,
      key: z.literal('background'),
      value: HexColor,
      expect: HexColor.nullable().optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal('SetPageOverride'),
      pageId: PageIdSchema,
      key: z.literal('layout'),
      value: LayoutSchema,
      expect: LayoutSchema.nullable().optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal('SetPageOverride'),
      pageId: PageIdSchema,
      key: z.literal('format'),
      value: FormatSchema,
      expect: FormatSchema.nullable().optional(),
    })
    .strict(),
]);

const ClearPageOverrideSchema = z
  .object({
    type: z.literal('ClearPageOverride'),
    pageId: PageIdSchema,
    key: z.enum(['background', 'layout', 'format']),
    expect: z.union([HexColor, LayoutSchema, FormatSchema]).nullable().optional(),
  })
  .strict();

// Bounds are checked by apply() so that they yield VALUE_OUT_OF_RANGE, not INVALID_COMMAND.
const LogoRulesShape = {
  clearSpaceRatio: z.number(),
  minSizePx: z.number(),
  minSizeMm: z.number(),
};

const SetLogoRulesSchema = z
  .object({
    type: z.literal('SetLogoRules'),
    ...LogoRulesShape,
    expect: z.object(LogoRulesShape).strict().optional(),
  })
  .strict();

const ReorderPageSchema = z
  .object({
    type: z.literal('ReorderPage'),
    pageId: PageIdSchema,
    afterPageId: PageIdSchema.nullable(),
    position: PositionSchema.optional(),
    expect: PageIdSchema.nullable().optional(),
  })
  .strict();

// `type` is the command discriminator, so the page type travels as `pageType`.
const AddPageSchema = z
  .object({
    type: z.literal('AddPage'),
    pageId: PageIdSchema,
    pageType: PageTypeSchema,
    afterPageId: PageIdSchema.nullable(),
    title: CommandTextSchema.optional(),
    data: z.preprocess((value) => normalizeNfcDeep(value), PageDataSchema).optional(),
    overrides: PageOverridesSchema.optional(),
    position: PositionSchema.optional(),
    expect: z.null().optional(),
  })
  .strict();

const RemovePageSchema = z
  .object({ type: z.literal('RemovePage'), pageId: PageIdSchema, expect: PageSchema.optional() })
  .strict();

const SelectSceneSchema = z
  .object({
    type: z.literal('SelectScene'),
    pageId: PageIdSchema,
    sceneId: CommandTextSchema,
    finish: z.enum(['flat', 'emboss', 'deboss', 'foil']),
    expect: JsonDataValueSchema.optional(),
  })
  .strict();

const COMMAND_SCHEMAS = [
  SetColorTokenSchema,
  SetTypographyPairingSchema,
  SetTypographySchema,
  SetBlockOverrideSchema,
  SetPageFormatSchema,
  SetBrandFieldSchema,
  SetPageFieldSchema,
  SetPageOverrideInverseSchema,
  ClearPageOverrideSchema,
  SetLogoRulesSchema,
  ReorderPageSchema,
  AddPageSchema,
  RemovePageSchema,
  SelectSceneSchema,
] as const;

export const CommandSchema = z.discriminatedUnion('type', COMMAND_SCHEMAS);
export type Command = z.infer<typeof CommandSchema>;

// Internal inverse of SelectScene: restores data.mockup, including its absence (owner decision).
const RestoreMockupSchema = z.discriminatedUnion('hadMockup', [
  z
    .object({
      type: z.literal('RestoreMockup'),
      pageId: PageIdSchema,
      hadMockup: z.literal(true),
      previousMockup: JsonDataValueSchema,
      expect: JsonDataValueSchema.optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal('RestoreMockup'),
      pageId: PageIdSchema,
      hadMockup: z.literal(false),
      expect: JsonDataValueSchema.optional(),
    })
    .strict(),
]);

export const ApplyInputSchema = z.discriminatedUnion('type', [
  ...COMMAND_SCHEMAS,
  RestoreMockupSchema,
]);
export type ApplyInput = z.infer<typeof ApplyInputSchema>;
