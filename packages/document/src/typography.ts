import { FontRoleSchema, PAIRING_FAMILIES, PairingIdSchema, type FontRole } from '@app/contracts';
import { z } from 'zod';

// ADR-047: the former closed pairing, or two open families. The families form keeps a pairingId, the
// nearest closed pairing, so that a reader that does not know families yet still draws a coherent page.
export const PairingTypographySchema = z.object({ pairingId: PairingIdSchema }).strict();
export const FamiliesTypographySchema = z
  .object({ pairingId: PairingIdSchema, heading: FontRoleSchema, body: FontRoleSchema })
  .strict();
export const TypographySchema = z.union([FamiliesTypographySchema, PairingTypographySchema]);
export type Typography = z.infer<typeof TypographySchema>;

export interface ResolvedTypography {
  readonly heading: FontRole;
  readonly body: FontRole;
}

/** Heading and body families of either form; a pairing reads as its two catalogue families. */
export function resolveTypography(typography: Typography): ResolvedTypography {
  if ('heading' in typography) {
    return { heading: typography.heading, body: typography.body };
  }
  const families = PAIRING_FAMILIES[typography.pairingId];
  return {
    heading: { family: families.heading, weights: [700], origin: 'catalogue' },
    body: { family: families.body, weights: [400, 700], origin: 'catalogue' },
  };
}
