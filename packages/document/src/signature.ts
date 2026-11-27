import { densityClass, ratioClass, type ResolvedLogoMeasures } from '@app/contracts';
import { contrast } from './collateral/ink.js';
import type { ColorRole, PatternVariant, Signature } from './signature-schema.js';

// ADR-049, spec 2026-11-22-charte-signature §3: the signature of a brand, derived once from the logo
// measures and the palette. The only free choices (cut of the watermark, rotation of each checker cell) are
// drawn from a generator seeded by the brand name: pure, no Math.random, the same brand gets the same pages.

export type SignatureColors = Readonly<Record<ColorRole, string>>;

const GRAPHIC_CONTRAST = 3; // WCAG 1.4.11, graphical objects
const LIGHT_PRIMARY = 0.85; // OKLab L above which the primary cannot carry a flat page (§4.1)
const ROTATION_CELLS = 16;
const ANGLES = [0, 90, 180, 270] as const;

// FNV-1a of the name, then mulberry32: a small, well-spread generator that needs nothing injected.
function seededRandom(seed: string): () => number {
  let state = 0x811c9dc5;
  for (const char of seed) {
    state ^= char.codePointAt(0) ?? 0;
    state = Math.imul(state, 0x01000193) >>> 0;
  }
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

const linear = (channel: number): number => {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** Lightness L of OKLab (0 black, 1 white) of a #RRGGBB colour. */
export function oklabLightness(hex: string): number {
  const r = linear(Number.parseInt(hex.slice(1, 3), 16));
  const g = linear(Number.parseInt(hex.slice(3, 5), 16));
  const b = linear(Number.parseInt(hex.slice(5, 7), 16));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
}

const TILING = { square: 'checker', wide: 'brick', tall: 'column', banner: 'ribbon' } as const;
const SCALE = { dense: 0.45, medium: 0.6, light: 0.8 } as const;

// The three variants of §3.2, in this order; a pair that does not pass 3:1 is left out. Dark neutral on
// light neutral is the last resort, so a pattern always has a variant.
const VARIANTS: readonly PatternVariant[] = [
  { ink: 'primary', ground: 'neutralLight' },
  { ink: 'neutralLight', ground: 'primary' },
  { ink: 'accent', ground: 'neutralDark' },
];
const FALLBACK_VARIANT: PatternVariant = { ink: 'neutralDark', ground: 'neutralLight' };

const CLOSED_PRIMITIVES: ReadonlySet<string> = new Set([
  'circle',
  'quarter-circle',
  'half-circle',
  'square',
  'triangle',
]);

export function deriveSignature(
  measures: ResolvedLogoMeasures,
  colors: SignatureColors,
  brandName: string,
): Signature {
  const random = seededRandom(brandName);
  const tiling = TILING[ratioClass(measures.ratio)];
  const rotates =
    tiling === 'checker' && measures.nature !== 'wordmark' && !measures.legibleLetters;
  const passing = VARIANTS.filter(
    ({ ink, ground }) => contrast(colors[ink], colors[ground]) >= GRAPHIC_CONTRAST,
  );
  const cut = 0.3 + 0.15 * random();
  return {
    watermark: {
      source:
        measures.nature !== 'wordmark'
          ? 'symbol'
          : measures.wordmarkLines <= 2
            ? 'full-logo'
            : 'first-line',
      cut: Math.round(cut * 1000) / 1000,
    },
    pattern: {
      tiling,
      scale: SCALE[densityClass(measures.inkDensity)],
      gap: Math.min(0.5, measures.clearSpace * 0.5),
      rotations: rotates
        ? Array.from({ length: ROTATION_CELLS }, () => ANGLES[Math.floor(random() * 4)] ?? 0)
        : [],
      variants: passing.length > 0 ? passing : [FALLBACK_VARIANT],
    },
    landmark: measures.landmark,
    tab: {
      onWhite: 'primary',
      onFlat: 'neutralLight',
      onDark:
        contrast(colors.primary, colors.neutralDark) >= GRAPHIC_CONTRAST ? 'primary' : 'accent',
    },
    numbering: {
      inLandmark: measures.landmark.closed && CLOSED_PRIMITIVES.has(measures.landmark.kind),
    },
    flatFrame: oklabLightness(colors.primary) > LIGHT_PRIMARY ? 'dark' : 'flat',
    defaulted: [...measures.defaulted],
  };
}
