import { deltaEOk, SHADE_DISTANCE } from '@app/color-engine';
import type { ComposeColor, ComposeInput } from '@app/document';
import type { LogoMeasure } from '@app/logo-kit';

// Inputs of the document composition measured on the logo (ADR-035): the share of each colour and the
// logo rules per version. Pure, so the step reads the same as its tests.

interface RoleColor {
  readonly hex: string;
  readonly source: 'extracted' | 'derived';
}

interface Roles<Color> {
  readonly primary: Color;
  readonly accent: Color;
  readonly neutralLight: Color;
  readonly neutralDark: Color;
  readonly extra: readonly Color[];
}

/** The role colour a measured cluster belongs to: the same hex, else the nearest one it is a shade of. */
function ownerOf(hex: string, colors: readonly RoleColor[]): RoleColor | undefined {
  const near = colors
    .map((color) => ({ color, distance: deltaEOk(color.hex, hex) }))
    .filter(({ distance }) => distance < SHADE_DISTANCE)
    .sort((first, second) => first.distance - second.distance);
  return near[0]?.color;
}

/**
 * Each extracted colour with its share of the role colours measured on the logo: a hex held by two roles is
 * counted once (first role), a shade that has no role counts with the colour it belongs to, the shares are
 * scaled to sum to 1, a derived colour is not in the logo.
 */
export function withShares(
  roles: Roles<RoleColor>,
  clusters: readonly { readonly hex: string; readonly share: number }[],
): Roles<ComposeColor> {
  const ordered = [
    roles.primary,
    roles.accent,
    roles.neutralLight,
    roles.neutralDark,
    ...roles.extra,
  ].filter((color) => color.source === 'extracted');
  const counted = new Map<RoleColor, number>();
  for (const { hex, share } of clusters) {
    const owner = ownerOf(hex, ordered);
    if (owner !== undefined) counted.set(owner, (counted.get(owner) ?? 0) + share);
  }
  const total = [...counted.values()].reduce((sum, share) => sum + share, 0);
  const shared = (color: RoleColor): ComposeColor => {
    const share = counted.get(color);
    return share === undefined || total <= 0 ? color : { ...color, share: share / total };
  };
  return {
    primary: shared(roles.primary),
    accent: shared(roles.accent),
    neutralLight: shared(roles.neutralLight),
    neutralDark: shared(roles.neutralDark),
    extra: roles.extra.map(shared),
  };
}

/** R6, R7: x as a share of the logo height, the minimum of the logo and of its symbol alone. */
export function rulesOf(
  measure: Pick<LogoMeasure, 'bbox' | 'clearSpace' | 'minimum' | 'symbolMinimum'>,
): NonNullable<ComposeInput['logoRules']> {
  const { bbox, clearSpace, minimum, symbolMinimum } = measure;
  return {
    clearSpaceRatio: clearSpace.x / bbox.height,
    minSizePx: minimum.widthPx,
    minSizeMm: minimum.widthMm,
    clearSpaceSource: clearSpace.source,
    versions:
      symbolMinimum === undefined ? { full: minimum } : { full: minimum, symbol: symbolMinimum },
  };
}
