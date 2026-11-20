import type { Oklab, Oklch } from '../types.js';

/** RGBA pixels, already reduced by the caller to 512 px max with a nearest-neighbour kernel (§2.4). */
export interface DecodedImage {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

export interface ExtractOptions {
  readonly mergeThreshold: number;
  readonly minShare: number;
  readonly maxClusters: number;
}

export interface PaletteCluster {
  readonly hex: string;
  readonly share: number;
  readonly oklab: Oklab;
  readonly oklch: Oklch;
}

export interface ExtractedPalette {
  readonly clusters: readonly PaletteCluster[];
  /** Uniform background removed at step 2, share of the retained pixels; null when none was removed. */
  readonly background: PaletteCluster | null;
}

export interface RoleOptions {
  readonly chromaticThreshold: number;
  readonly fallbackHue: number;
}

export interface RoleToken {
  readonly hex: string;
  readonly source: 'extracted' | 'derived';
}

export interface PaletteRoles {
  readonly primary: RoleToken;
  readonly accent: RoleToken;
  readonly neutralDark: RoleToken;
  readonly neutralLight: RoleToken;
  readonly extra: readonly RoleToken[];
}

/** Colour read in the logo: a real pixel or a real SVG fill. `share` is its surface share, 0..1. */
export interface MeasuredRoleToken extends RoleToken {
  readonly source: 'extracted';
  readonly provenance: 'measured';
  readonly share: number;
}

/** Colour derived by the engine (not present in the logo); to be shown as a suggestion. */
export interface ProposedRoleToken extends RoleToken {
  readonly source: 'derived';
  readonly provenance: 'proposed';
  readonly share: null;
}

export type AnalyzedRoleToken = MeasuredRoleToken | ProposedRoleToken;

/** What assignRoles returns: PaletteRoles plus provenance and surface share on every role. */
export interface AnalyzedRoles extends PaletteRoles {
  readonly primary: AnalyzedRoleToken;
  readonly accent: AnalyzedRoleToken;
  readonly neutralDark: AnalyzedRoleToken;
  readonly neutralLight: AnalyzedRoleToken;
  readonly extra: readonly MeasuredRoleToken[];
}
