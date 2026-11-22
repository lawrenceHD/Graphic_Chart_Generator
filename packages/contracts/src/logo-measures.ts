import { z } from 'zod';

// ADR-049, contract of docs/research/2026-11-22-logo-measures-contract.md: what logo-kit measures on the logo
// and the document reads to pick frames, compositions and the signature (spec 2026-11-22-charte-signature
// §2, §3). Every field is optional: one that could not be measured is omitted, never invented, and the
// document applies its stated default. Lengths are unitless fractions; boxes are normalised to 0..1.

export const LOGO_NATURES = ['lockup', 'wordmark', 'emblem'] as const;
export const LogoNatureSchema = z.enum(LOGO_NATURES);
export type LogoNature = z.infer<typeof LogoNatureSchema>;

export const LANDMARK_KINDS = [
  'circle',
  'quarter-circle',
  'half-circle',
  'square',
  'triangle',
  'arc',
  'silhouette',
] as const;
export const LandmarkKindSchema = z.enum(LANDMARK_KINDS);
export type LandmarkKind = z.infer<typeof LandmarkKindSchema>;

const unit = z.number().min(0).max(1);

export const NormalizedBoxSchema = z
  .object({ x: unit, y: unit, width: unit.positive(), height: unit.positive() })
  .strict()
  .refine((box) => box.x + box.width <= 1 && box.y + box.height <= 1, {
    message: 'Box leaves its frame.',
  });
export type NormalizedBox = z.infer<typeof NormalizedBoxSchema>;

/** Bound of a text of the document (DocumentTextSchema): the landmark is stored in tokens.signature. */
export const LANDMARK_PATH_MAX = 2000;

// Path data only: commands, numbers, separators. No quote, parenthesis or angle bracket, so the value can
// never close an attribute, call url() or open markup when the studio writes it into a <path d>.
export const LandmarkPathSchema = z
  .string()
  .min(2)
  .max(LANDMARK_PATH_MAX)
  .regex(/^[Mm][MmLlHhVvCcSsQqTtAaZz0-9eE.,+\-\s]*$/u);

export const LandmarkSchema = z
  .object({
    kind: LandmarkKindSchema,
    /** A closed primitive holds the folio and masks a photo (spec §3.3, §3.5). */
    closed: z.boolean(),
    /** Box of the source component, in the box of the full logo. */
    box: NormalizedBoxSchema.optional(),
    /** SVG path of the shape, normalised in a box of 100 (logo-kit keyShape.path): pattern, watermark. */
    path: LandmarkPathSchema.optional(),
  })
  .strict();
export type Landmark = z.infer<typeof LandmarkSchema>;

export const LogoMeasuresSchema = z
  .object({
    /** A: width / height of the full logo. */
    ratio: z.number().positive().max(50).optional(),
    /** K: symbol and name, name alone, or name inside the shape. */
    nature: LogoNatureSchema.optional(),
    /** Baselines of the name: source of the watermark (spec §3.1). */
    wordmarkLines: z.number().int().min(1).max(6).optional(),
    /** The symbol holds legible letters: the pattern never rotates it (spec §3.2). */
    legibleLetters: z.boolean().optional(),
    /** D: covered area / area of the box. */
    inkDensity: unit.optional(),
    /** T: median stroke weight / logo height. */
    strokeWeight: z.number().positive().max(0.5).optional(),
    /** clearSpace.x / logo height. */
    clearSpace: z.number().positive().max(1).optional(),
    /** S: the shape extracted from the logo (spec §3.3). */
    landmark: LandmarkSchema.optional(),
    /** Calm zone of a photo for the logo on photography (spec §5, page 11), in the photo's frame. */
    calmZone: NormalizedBoxSchema.optional(),
  })
  .strict();
export type LogoMeasures = z.infer<typeof LogoMeasuresSchema>;

type Defaulted = Exclude<keyof LogoMeasures, 'calmZone'>;

export const DEFAULT_LOGO_MEASURES = {
  ratio: 1,
  nature: 'wordmark',
  wordmarkLines: 1,
  legibleLetters: true,
  inkDensity: 0.33,
  strokeWeight: 0.08,
  clearSpace: 0.25,
  landmark: { kind: 'silhouette', closed: false },
} as const satisfies Required<Pick<LogoMeasures, Defaulted>>;

const DEFAULTED_KEYS: readonly Defaulted[] = [
  'ratio',
  'nature',
  'wordmarkLines',
  'legibleLetters',
  'inkDensity',
  'strokeWeight',
  'clearSpace',
  'landmark',
];

export interface ResolvedLogoMeasures {
  readonly ratio: number;
  readonly nature: LogoNature;
  readonly wordmarkLines: number;
  readonly legibleLetters: boolean;
  readonly inkDensity: number;
  readonly strokeWeight: number;
  readonly clearSpace: number;
  readonly landmark: Landmark;
  readonly calmZone?: NormalizedBox;
  /** Fields that were not measured and carry their default: the charter says so. */
  readonly defaulted: readonly Defaulted[];
}

/** Validates the measures at the boundary; an invalid input gives the full defaults, never an exception. */
export function resolveLogoMeasures(input?: unknown): ResolvedLogoMeasures {
  const parsed = LogoMeasuresSchema.safeParse(input ?? {});
  const measures: LogoMeasures = parsed.success ? parsed.data : {};
  return {
    ratio: measures.ratio ?? DEFAULT_LOGO_MEASURES.ratio,
    nature: measures.nature ?? DEFAULT_LOGO_MEASURES.nature,
    wordmarkLines: measures.wordmarkLines ?? DEFAULT_LOGO_MEASURES.wordmarkLines,
    legibleLetters: measures.legibleLetters ?? DEFAULT_LOGO_MEASURES.legibleLetters,
    inkDensity: measures.inkDensity ?? DEFAULT_LOGO_MEASURES.inkDensity,
    strokeWeight: measures.strokeWeight ?? DEFAULT_LOGO_MEASURES.strokeWeight,
    clearSpace: measures.clearSpace ?? DEFAULT_LOGO_MEASURES.clearSpace,
    landmark: measures.landmark ?? { ...DEFAULT_LOGO_MEASURES.landmark },
    ...(measures.calmZone === undefined ? {} : { calmZone: measures.calmZone }),
    defaulted: DEFAULTED_KEYS.filter((key) => measures[key] === undefined),
  };
}

export const RATIO_CLASSES = ['tall', 'square', 'wide', 'banner'] as const;
export type RatioClass = (typeof RATIO_CLASSES)[number];
export const DENSITY_CLASSES = ['light', 'medium', 'dense'] as const;
export type DensityClass = (typeof DENSITY_CLASSES)[number];

/** A (spec §2): tall < 0.8, square below 1.6, wide up to 3.5, banner beyond. Thresholds not calibrated yet. */
export function ratioClass(ratio: number): RatioClass {
  if (ratio < 0.8) return 'tall';
  if (ratio < 1.6) return 'square';
  return ratio <= 3.5 ? 'wide' : 'banner';
}

/**
 * D: light < 0.30, dense > 0.55. Calibrated on 79 real logos (median 0.427, terciles 0.35 / 0.52); the
 * spec's 0.22 / 0.45 classed only 4 of them as light (ADR-049).
 */
export function densityClass(inkDensity: number): DensityClass {
  if (inkDensity < 0.3) return 'light';
  return inkDensity > 0.55 ? 'dense' : 'medium';
}
