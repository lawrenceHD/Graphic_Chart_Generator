import { z } from 'zod';
import type { PairingId } from './document-types.js';

// ADR-047: families of the open typography, Google Fonts names exactly as the catalogue writes them. The
// files are served by our own server (no CDN). Initial list, extended by lot S3, which also checks every
// name against the full catalogue; a document only ever holds a name of this list.
export const FONT_FAMILIES = [
  // Families of the closed pairings (apps/web/src/brand/pairings.ts), kept first.
  'Playfair Display',
  'Source Sans 3',
  'Plus Jakarta Sans',
  'Inter',
  'Space Grotesk',
  'Fraunces',
  'Work Sans',
  'Cormorant Garamond',
  'Montserrat',
  'DM Serif Display',
  'DM Sans',
  'Bricolage Grotesque',
  'Libre Baskerville',
  'Lato',
  // Common open families, sans then serif then display and mono.
  'Roboto',
  'Open Sans',
  'Poppins',
  'Nunito Sans',
  'Manrope',
  'Outfit',
  'Sora',
  'Figtree',
  'IBM Plex Sans',
  'Archivo',
  'Barlow',
  'Rubik',
  'Karla',
  'Raleway',
  'Josefin Sans',
  'Lora',
  'Merriweather',
  'EB Garamond',
  'Libre Caslon Text',
  'Crimson Pro',
  'Spectral',
  'Source Serif 4',
  'IBM Plex Serif',
  'Instrument Serif',
  'Bebas Neue',
  'Oswald',
  'Syne',
  'Unbounded',
  'Abril Fatface',
  'JetBrains Mono',
  'IBM Plex Mono',
] as const;

export const FontFamilySchema = z.enum(FONT_FAMILIES);
export type FontFamily = z.infer<typeof FontFamilySchema>;

export const FONT_ORIGINS = ['catalogue', 'logo-detected'] as const;
export const FontOriginSchema = z.enum(FONT_ORIGINS);
export type FontOrigin = z.infer<typeof FontOriginSchema>;

const FontWeightSchema = z
  .number()
  .int()
  .min(100)
  .max(900)
  .refine((weight) => weight % 100 === 0);

// One role of the typography (heading or body): a family, the weights the charter uses, and whether the
// family was picked in the catalogue or detected in the logo (never guessed by the model, ADR-029).
export const FontRoleSchema = z
  .object({
    family: FontFamilySchema,
    weights: z
      .array(FontWeightSchema)
      .min(1)
      .max(4)
      .refine((weights) => new Set(weights).size === weights.length),
    origin: FontOriginSchema,
  })
  .strict();
export type FontRole = z.infer<typeof FontRoleSchema>;

// The families behind each closed pairing, so that a pairing can be written as open families.
export const PAIRING_FAMILIES: Readonly<
  Record<PairingId, { readonly heading: FontFamily; readonly body: FontFamily }>
> = {
  'editorial-classic': { heading: 'Playfair Display', body: 'Source Sans 3' },
  'modern-geometric': { heading: 'Plus Jakarta Sans', body: 'Inter' },
  'tech-grotesk': { heading: 'Space Grotesk', body: 'Inter' },
  'warm-serif': { heading: 'Fraunces', body: 'Work Sans' },
  'luxury-light': { heading: 'Cormorant Garamond', body: 'Montserrat' },
  'friendly-soft': { heading: 'DM Serif Display', body: 'DM Sans' },
  'bold-display': { heading: 'Bricolage Grotesque', body: 'Inter' },
  'humanist-book': { heading: 'Libre Baskerville', body: 'Lato' },
};
