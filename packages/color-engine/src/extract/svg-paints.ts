import { toHex } from '../hex.js';
import { hexToOklab, hexToOklch } from '../oklab.js';
import { distanceOk } from './lab-cache.js';
import type { PaletteCluster } from './types.js';

// Paint properties that carry a colour: fill, stroke, gradient stops, flood and lighting colours.
const PAINT_PROPERTY =
  /(?:^|[\s;"'])(fill|stroke|stop-color)\s*[:=]\s*["']?\s*(rgb\([^)]*\)|[^;"'>\s]+)/gi;
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const RGB = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i;

function normalise(value: string): string | null {
  const hex = HEX.exec(value);
  if (hex?.[1]) {
    const digits = hex[1].length === 3 ? [...hex[1]].map((d) => d + d).join('') : hex[1];
    return `#${digits.toUpperCase()}`;
  }
  const rgb = RGB.exec(value);
  if (rgb) {
    const [r, g, b] = [rgb[1], rgb[2], rgb[3]].map((part) => Math.min(255, Number(part)));
    if (r === undefined || g === undefined || b === undefined) return null;
    return toHex({ r, g, b });
  }
  return null; // none, url(#id), currentColor, named colours: not a measurable literal
}

/**
 * Literal colours (#RGB, #RRGGBB, rgb()) painted by an SVG source, in order of first appearance, upper-case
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
 * Clusters without a nearby paint (a raster image embedded in the SVG, a gradient interior) are unchanged.
 */
export function snapClustersToPaints(
  clusters: readonly PaletteCluster[],
  paints: readonly string[],
  maxDistance: number = SVG_SNAP_DISTANCE,
): readonly PaletteCluster[] {
  const candidates = paints.map((hex) => ({ hex, oklab: hexToOklab(hex) }));
  return clusters.map((cluster) => {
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
}
