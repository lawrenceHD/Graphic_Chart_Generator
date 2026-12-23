import { oklchToHexMapped } from '../gamut.js';
import { distanceOk } from './lab-cache.js';
import type {
  AnalyzedRoles,
  MeasuredRoleToken,
  PaletteCluster,
  ProposedRoleToken,
  RoleOptions,
} from './types.js';

// 05_ENGINES.md §2.5 and §2.6.
export const DEFAULT_ROLE_OPTIONS: RoleOptions = { chromaticThreshold: 0.04, fallbackHue: 265 };
const ACCENT_MIN_SHARE = 0.02;
const ACCENT_MIN_DISTANCE = 0.12;
/** Below it a hue is no longer seen: a colour is grey. Between it and chromaticThreshold it is muted. */
const MUTED_THRESHOLD = 0.02;
const MUTED_ACCENT_MIN_SHARE = 0.05;
/** Under this lightness no hue is seen, whatever the chroma says: black, never an accent. */
const CHROMATIC_MIN_L = 0.12;
const NEUTRAL_DARK_MAX_L = 0.45;
const NEUTRAL_LIGHT_MIN_L = 0.9;
/** A smaller cluster is a rendering residue: it takes no role other than the primary. */
const ROLE_MIN_SHARE = 0.01;
/** Closer than this to a colour that has a role, a cluster is a shade of it (gradient, compression). */
export const SHADE_DISTANCE = 0.06;
/** Eight clusters at most (DEFAULT_EXTRACT_OPTIONS), two of them always primary and accent. */
const MAX_EXTRA = 6;

const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value));
const extracted = (cluster: PaletteCluster): MeasuredRoleToken => ({
  hex: cluster.hex,
  source: 'extracted',
  provenance: 'measured',
  share: clamp(cluster.share, 0, 1),
});
const derived = (L: number, C: number, h: number): ProposedRoleToken => ({
  hex: oklchToHexMapped(L, C, h),
  source: 'derived',
  provenance: 'proposed',
  share: null,
});
const byHex = (first: PaletteCluster, second: PaletteCluster): number =>
  first.hex < second.hex ? -1 : first.hex > second.hex ? 1 : 0;

function pick(
  clusters: readonly PaletteCluster[],
  accept: (cluster: PaletteCluster) => boolean,
  order: (first: PaletteCluster, second: PaletteCluster) => number,
): PaletteCluster | undefined {
  return clusters
    .filter(accept)
    .sort((first, second) => order(first, second) || byHex(first, second))[0];
}

/** What the eye retains of an accent: its vividness, weighted by the surface it covers. */
const salience = (cluster: PaletteCluster): number => cluster.oklch.C * Math.sqrt(cluster.share);

const byShare = (first: PaletteCluster, second: PaletteCluster): number =>
  second.share - first.share;

/** Up to MAX_EXTRA free clusters, largest first, none of them a shade of a colour already kept. */
function extraColours(
  clusters: readonly PaletteCluster[],
  taken: ReadonlySet<PaletteCluster>,
): readonly PaletteCluster[] {
  const kept = [...taken];
  const extra: PaletteCluster[] = [];
  const candidates = clusters
    .filter((cluster) => !taken.has(cluster) && cluster.share >= ROLE_MIN_SHARE)
    .sort((first, second) => byShare(first, second) || byHex(first, second));
  for (const cluster of candidates) {
    if (extra.length === MAX_EXTRA) break;
    if (kept.some((other) => distanceOk(cluster.oklab, other.oklab) < SHADE_DISTANCE)) continue;
    kept.push(cluster);
    extra.push(cluster);
  }
  return extra;
}

/**
 * Roles are exclusive and assigned in the order primary, accent, neutralDark, neutralLight, extra (ADR-050):
 * among the colours fit for a role, the one the logo shows most takes it, never a residue.
 */
export function assignRoles(
  clusters: readonly PaletteCluster[],
  options: Partial<RoleOptions> = {},
): AnalyzedRoles {
  const { chromaticThreshold, fallbackHue } = { ...DEFAULT_ROLE_OPTIONS, ...options };
  const chromatic = (cluster: PaletteCluster): boolean => cluster.oklch.C >= chromaticThreshold;
  const hued = (cluster: PaletteCluster): boolean =>
    chromatic(cluster) && cluster.oklch.L >= CHROMATIC_MIN_L;
  const taken = new Set<PaletteCluster>();
  const free = (cluster: PaletteCluster): boolean =>
    !taken.has(cluster) && cluster.share >= ROLE_MIN_SHARE;

  const primary =
    pick(clusters, hued, (a, b) => byShare(a, b) || b.oklch.C - a.oklch.C) ??
    pick(clusters, () => true, byShare);
  if (!primary) throw new RangeError('assignRoles needs at least one cluster.');
  taken.add(primary);

  const fromPrimary = (cluster: PaletteCluster): number => distanceOk(cluster.oklab, primary.oklab);
  const distinct = (cluster: PaletteCluster): boolean =>
    free(cluster) && fromPrimary(cluster) >= ACCENT_MIN_DISTANCE;
  // A vivid colour first, then a muted one, then any shade: a derived accent is not in the logo, so it is
  // proposed only when the logo has nothing else to offer.
  const accent =
    pick(
      clusters,
      (cluster) => distinct(cluster) && hued(cluster) && cluster.share >= ACCENT_MIN_SHARE,
      (a, b) => salience(b) - salience(a) || byShare(a, b),
    ) ??
    pick(
      clusters,
      (cluster) =>
        distinct(cluster) &&
        cluster.oklch.C >= MUTED_THRESHOLD &&
        cluster.oklch.L > NEUTRAL_DARK_MAX_L &&
        cluster.oklch.L < NEUTRAL_LIGHT_MIN_L &&
        cluster.share >= MUTED_ACCENT_MIN_SHARE,
      byShare,
    ) ??
    pick(
      clusters,
      (cluster) => free(cluster) && hued(cluster),
      (a, b) => fromPrimary(b) - fromPrimary(a) || byShare(a, b),
    );
  if (accent) taken.add(accent);
  const neutralDark = pick(
    clusters,
    (cluster) => free(cluster) && !hued(cluster) && cluster.oklch.L <= NEUTRAL_DARK_MAX_L,
    byShare,
  );
  if (neutralDark) taken.add(neutralDark);
  const neutralLight = pick(
    clusters,
    (cluster) => free(cluster) && !hued(cluster) && cluster.oklch.L >= NEUTRAL_LIGHT_MIN_L,
    byShare,
  );
  if (neutralLight) taken.add(neutralLight);
  const extra = extraColours(clusters, taken);

  // §2.6: derivations follow the primary's hue, or fallbackHue when the primary is achromatic.
  const { L: Lp, C: Cp, h } = primary.oklch;
  const primaryChromatic = chromatic(primary);
  const hp = primaryChromatic && h !== null ? h : fallbackHue;
  return {
    primary: extracted(primary),
    accent: accent
      ? extracted(accent)
      : derived(
          Lp < 0.6 ? 0.75 : 0.55,
          clamp(Cp, 0.1, 0.2),
          primaryChromatic ? (hp + 180) % 360 : fallbackHue,
        ),
    neutralDark: neutralDark
      ? extracted(neutralDark)
      : derived(0.2, primaryChromatic ? 0.02 : 0, hp),
    neutralLight: neutralLight
      ? extracted(neutralLight)
      : derived(0.97, primaryChromatic ? 0.01 : 0, hp),
    extra: extra.map(extracted),
  };
}
