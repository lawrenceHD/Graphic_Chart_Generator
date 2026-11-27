import { LandmarkSchema } from '@app/contracts';
import { z } from 'zod';

// ADR-049, spec 2026-11-22-charte-signature §3: the signature derived from the logo, computed once per brand
// by compose (signature.ts) and drawn by the studio on every page. Colours are roles of the palette, never
// hex values, so that a palette edit carries the signature with it.

export const COLOR_ROLES = ['primary', 'accent', 'neutralLight', 'neutralDark'] as const;
export const ColorRoleSchema = z.enum(COLOR_ROLES);
export type ColorRole = z.infer<typeof ColorRoleSchema>;

/** Measure fields that carried their default when the signature was derived: the charter says so. */
const MEASURE_KEYS = [
  'ratio',
  'nature',
  'wordmarkLines',
  'legibleLetters',
  'inkDensity',
  'strokeWeight',
  'clearSpace',
  'landmark',
] as const;

export const PatternVariantSchema = z
  .object({ ink: ColorRoleSchema, ground: ColorRoleSchema })
  .strict()
  .refine((variant) => variant.ink !== variant.ground, { message: 'Two colours per variant.' });
export type PatternVariant = z.infer<typeof PatternVariantSchema>;

export const SignatureSchema = z
  .object({
    /** §3.1: cut = share of the shape outside the page; the corner turns with the chapter (index mod 4). */
    watermark: z
      .object({
        source: z.enum(['symbol', 'full-logo', 'first-line']),
        cut: z.number().min(0.3).max(0.45),
      })
      .strict(),
    /** §3.2: cell = symbol box + gap (fraction of the symbol height); rotations cycle over the cells. */
    pattern: z
      .object({
        tiling: z.enum(['checker', 'brick', 'column', 'ribbon']),
        scale: z.number().min(0.3).max(0.9),
        gap: z.number().min(0).max(0.5),
        rotations: z
          .array(z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]))
          .max(16),
        variants: z.array(PatternVariantSchema).min(1).max(3),
      })
      .strict(),
    /** §3.3: the shape extracted from the logo (bullet, folio holder, photo mask, sticker). */
    landmark: LandmarkSchema,
    /** §3.4: colour of the tab band on each frame. */
    tab: z
      .object({ onWhite: ColorRoleSchema, onFlat: ColorRoleSchema, onDark: ColorRoleSchema })
      .strict(),
    /** §3.5: folio `chapter.page`, inside the landmark when it is a closed primitive. */
    numbering: z.object({ inLandmark: z.boolean() }).strict(),
    /** §4.1: a very light primary (OKLab L > 0.85) cannot carry a flat page: flats are drawn dark. */
    flatFrame: z.enum(['flat', 'dark']),
    defaulted: z.array(z.enum(MEASURE_KEYS)).max(MEASURE_KEYS.length),
  })
  .strict();
export type Signature = z.infer<typeof SignatureSchema>;
