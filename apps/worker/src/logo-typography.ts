import {
  FONT_FAMILIES,
  PAIRING_FAMILIES,
  type FontFamily,
  type PairingId,
  type Rasterizer,
} from '@app/contracts';
import type { Typography } from '@app/document';
import { letteringOf, type Face } from '@app/logo-kit';

// The titles of the charter in the typeface of the logo (ADR-053), when it is one the application serves.

/** Families whose files the application serves: those of the closed pairings (ADR-047). */
const SERVED = new Set<FontFamily>(
  Object.values(PAIRING_FAMILIES).flatMap(({ heading, body }) => [heading, body]),
);
/** Letters that lie this well on those of a typeface look the same to the eye. */
const SAME = 0.85;
const WIDTH = 1200;

/** Undefined when the name cannot be read in the logo, or when no served typeface has its letters. */
export async function logoTypography(
  svg: string,
  name: string,
  pairingId: PairingId,
  rasterizer: Rasterizer,
  faces: readonly Face[],
): Promise<Typography | undefined> {
  const image = await rasterizer.rasterize(svg, WIDTH);
  if (!image.ok) return undefined;
  const { width, height, rgba } = image.value;
  const alpha = Uint8Array.from({ length: width * height }, (_, at) => rgba[at * 4 + 3] ?? 0);
  const [largest] = letteringOf({ width, height, alpha }, name, faces);
  for (const { family, weight, score } of largest?.matches ?? []) {
    if (score < SAME) return undefined;
    const served = FONT_FAMILIES.find((known) => known === family && SERVED.has(known));
    if (served === undefined) continue;
    const { body } = PAIRING_FAMILIES[pairingId];
    return {
      pairingId,
      heading: { family: served, weights: [weight], origin: 'logo-detected' },
      body: { family: body, weights: [400, 700], origin: 'catalogue' },
    };
  }
  return undefined;
}
