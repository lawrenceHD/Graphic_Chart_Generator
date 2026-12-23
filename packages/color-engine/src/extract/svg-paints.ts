import { CSS_COLOR_NAMES } from '../css-color-names.js';
import { toHex } from '../hex.js';
import { hexToOklab, hexToOklch } from '../oklab.js';
import { distanceOk } from './lab-cache.js';
import type { PaletteCluster } from './types.js';

// Paint properties that carry a colour: fill, stroke, gradient stops, flood and lighting colours.
const PAINT_PROPERTY =
  /(?:^|[\s;"'])(fill|stroke|stop-color)\s*[:=]\s*["']?\s*(rgba?\([^)]*\)|[^;"'>\s]+)/gi;
const HEX = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RGB = /^rgba?\(([^)]*)\)$/i;
const NUMBER = /^[+]?(?:\d+\.?\d*|\.\d+)%?$/;

const channelOf = (part: string): number =>
  Math.min(255, Math.round(part.endsWith('%') ? Number.parseFloat(part) * 2.55 : Number(part)));
const alphaOf = (part: string): number =>
  part.endsWith('%') ? Number.parseFloat(part) / 100 : Number(part);

function fromHex(digits: string): string | null {
  const full = digits.length <= 4 ? digits.replace(/./gu, (d) => d + d) : digits;
  // A translucent paint is mixed with what lies under it: its literal is not the colour one sees.
  if (full.length === 8 && full.slice(6).toLowerCase() !== 'ff') return null;
  return `#${full.slice(0, 6).toUpperCase()}`;
}

function fromRgb(content: string): string | null {
  const parts = content.split(/[\s,/]+/u).filter((part) => part !== '');
  if (parts.length < 3 || parts.length > 4 || !parts.every((part) => NUMBER.test(part)))
    return null;
  const [r = '', g = '', b = '', alpha = '1'] = parts;
  if (alphaOf(alpha) < 1) return null;
  return toHex({ r: channelOf(r), g: channelOf(g), b: channelOf(b) });
}

function normalise(value: string): string | null {
  const hex = HEX.exec(value)?.[1];
  if (hex !== undefined) return fromHex(hex);
  const rgb = RGB.exec(value)?.[1];
  if (rgb !== undefined) return fromRgb(rgb);
  // none, url(#id), currentColor, transparent: not a measurable literal.
  return CSS_COLOR_NAMES.get(value.toLowerCase()) ?? null;
}

/**
 * Opaque literal colours (hex, rgb(), rgba(), CSS names) painted by an SVG source, in order of first appearance, upper-case
 * #RRGGBB, without duplicates. Pure text scan: no parsing of the drawing, no I/O.
 */
export function svgPaintHexes(svg: string): readonly string[] {
  const seen = new Set<string>();
  for (const match of svg.matchAll(PAINT_PROPERTY)) {
    const hex = normalise((match[2] ?? '').trim());
    if (hex !== null) seen.add(hex);
  }
  return [...seen];
}

/** Largest OKLab distance at which a measured cluster is the rendering of a declared SVG paint. */
export const SVG_SNAP_DISTANCE = 0.04;

/**
 * Replaces the hex of every cluster by the exact declared paint it renders (nearest within `maxDistance`),
 * so anti-aliasing, resampling or colour rounding of the rasteriser cannot drift a measured colour.
 * Clusters without a nearby paint (a raster image embedded in the SVG, a gradient interior) are unchanged;
 * two clusters that render the same paint become one.
 */
export function snapClustersToPaints(
  clusters: readonly PaletteCluster[],
  paints: readonly string[],
  maxDistance: number = SVG_SNAP_DISTANCE,
): readonly PaletteCluster[] {
  const candidates = paints.map((hex) => ({ hex, oklab: hexToOklab(hex) }));
  const snapped = clusters.map((cluster) => {
    let best: { hex: string; distance: number } | undefined;
    for (const candidate of candidates) {
      const distance = distanceOk(cluster.oklab, candidate.oklab);
      if (distance <= maxDistance && (best === undefined || distance < best.distance)) {
        best = { hex: candidate.hex, distance };
      }
    }
    if (best === undefined || best.hex === cluster.hex) return cluster;
    return {
      hex: best.hex,
      share: cluster.share,
      oklab: hexToOklab(best.hex),
      oklch: hexToOklch(best.hex),
    };
  });
  const merged = new Map<string, PaletteCluster>();
  for (const cluster of snapped) {
    const same = merged.get(cluster.hex);
    merged.set(
      cluster.hex,
      same === undefined ? cluster : { ...same, share: same.share + cluster.share },
    );
  }
  return [...merged.values()].sort((first, second) => second.share - first.share);
}
