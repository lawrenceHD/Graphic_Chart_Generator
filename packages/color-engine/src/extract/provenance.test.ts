import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { deltaE2000 } from '../delta-e-2000.js';
import { hexToLab } from '../lab.js';
import { toHex } from '../hex.js';
import {
  assignRoles,
  brandClusters,
  extractPalette,
  snapClustersToPaints,
  svgPaintHexes,
  type AnalyzedRoles,
  type DecodedImage,
} from './index.js';
import { makeImage, rgba, TRANSPARENT } from './test-images.js';

// The pure-package rules forbid node:fs even in tests: fixtures come through Vite (fixtures.d.ts), and the
// PNG is inflated with the web-standard DecompressionStream.
const svgs = import.meta.glob<string>('../../../svg-engine/fixtures/corpus/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const pngs = import.meta.glob<string>('../../../svg-engine/fixtures/corpus/*.png', {
  query: '?inline',
  import: 'default',
  eager: true,
});
const fixture = <T>(files: Record<string, T>, name: string): T => {
  const entry = Object.entries(files).find(([path]) => path.endsWith('/' + name));
  if (entry === undefined) throw new Error('missing fixture ' + name);
  return entry[1];
};
const text = (name: string): string => fixture(svgs, name);
const read = (name: string): Uint8Array =>
  Uint8Array.from(atob(fixture(pngs, name).split(',')[1] ?? ''), (char) => char.charCodeAt(0));

async function inflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([new Uint8Array(bytes)])
    .stream()
    .pipeThrough(new DecompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Minimal decoder for the corpus PNGs: 8-bit RGBA, non-interlaced. */
async function decodePng(file: Uint8Array): Promise<DecodedImage> {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  let offset = 8;
  let width = 0;
  let height = 0;
  const idat: Uint8Array[] = [];
  while (offset < file.length) {
    const length = view.getUint32(offset);
    const type = String.fromCharCode(...file.subarray(offset + 4, offset + 8));
    const body = file.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = view.getUint32(offset + 8);
      height = view.getUint32(offset + 12);
    } else if (type === 'IDAT') idat.push(body);
    offset += 12 + length;
  }
  const joined = new Uint8Array(idat.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of idat) {
    joined.set(part, at);
    at += part.length;
  }
  const raw = await inflate(joined);
  const stride = width * 4;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)] ?? 0;
    for (let i = 0; i < stride; i += 1) {
      const x = raw[y * (stride + 1) + 1 + i] ?? 0;
      const left = i >= 4 ? (data[y * stride + i - 4] ?? 0) : 0;
      const up = y > 0 ? (data[(y - 1) * stride + i] ?? 0) : 0;
      const upLeft = y > 0 && i >= 4 ? (data[(y - 1) * stride + i - 4] ?? 0) : 0;
      const p = left + up - upLeft;
      const pa = Math.abs(p - left);
      const pb = Math.abs(p - up);
      const pc = Math.abs(p - upLeft);
      const paeth = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
      const predictor = [0, left, up, (left + up) >> 1, paeth][filter] ?? 0;
      data[y * stride + i] = (x + predictor) & 0xff;
    }
  }
  return { width, height, data };
}

function rolesOf(image: DecodedImage): AnalyzedRoles {
  const palette = extractPalette(image);
  if (!palette.ok) throw new Error(palette.error);
  return assignRoles(brandClusters(palette.value));
}

/** Square-ish logo: coloured vertical bands on a transparent frame. */
function bands(colors: readonly string[]): DecodedImage {
  const size = 40;
  const width = colors.length * 10;
  return makeImage(width + 20, size, (x, y) => {
    if (x < 10 || x >= width + 10 || y < 5 || y >= size - 5) return TRANSPARENT;
    return rgba(colors[Math.floor((x - 10) / 10)] ?? '#000000');
  });
}

describe('provenance of the roles', () => {
  it('monochrome green leaf: primary measured, accent proposed', () => {
    const svg = text('s02-leaf.svg');
    expect(svgPaintHexes(svg)).toEqual(['#2E7D32']);
    // The rasteriser renders the flat fill over a transparent frame.
    const roles = rolesOf(bands(['#2E7D32']));
    expect(roles.primary).toMatchObject({
      hex: '#2E7D32',
      provenance: 'measured',
      source: 'extracted',
    });
    expect(roles.primary.share).toBeCloseTo(1, 6);
    expect(roles.accent).toMatchObject({ provenance: 'proposed', source: 'derived', share: null });
    expect(roles.neutralDark.provenance).toBe('proposed');
    expect(roles.neutralLight.provenance).toBe('proposed');
  });

  it('three-colour logo (s05-hexa palette): the accent is a measured logo colour', () => {
    const paints = svgPaintHexes(text('s05-hexa.svg'));
    expect(paints).toEqual(['#F94144', '#F9C74F', '#43AA8B']);
    const roles = rolesOf(bands(paints));
    expect(roles.accent.provenance).toBe('measured');
    expect(paints).toContain(roles.accent.hex);
    expect(paints).toContain(roles.primary.hex);
    expect(roles.accent.hex).not.toBe(roles.primary.hex);
    expect(roles.accent.share).toBeGreaterThan(0);
  });

  it('two close chromatic colours: the accent is still measured', () => {
    const roles = rolesOf(bands(['#2E7D32', '#3A9A40']));
    expect(roles.accent.provenance).toBe('measured');
    expect(['#2E7D32', '#3A9A40']).toContain(roles.accent.hex);
  });

  it('p01-hexa-transparent.png: every colour is read from the pixels', async () => {
    const roles = rolesOf(await decodePng(read('p01-hexa-transparent.png')));
    const expected = ['#F94144', '#F9C74F', '#43AA8B'];
    expect(expected).toContain(roles.primary.hex);
    expect(roles.primary.provenance).toBe('measured');
    expect(roles.accent.provenance).toBe('measured');
    expect(expected).toContain(roles.accent.hex);
    const total = [roles.primary, roles.accent, ...roles.extra].reduce(
      (sum, token) => sum + (token.share ?? 0),
      0,
    );
    expect(total).toBeGreaterThan(0.95);
    expect(total).toBeLessThanOrEqual(1 + 1e-9);
  });

  it('shares are within 0..1', () => {
    const roles = rolesOf(bands(['#F94144', '#F9C74F', '#43AA8B']));
    for (const token of [
      roles.primary,
      roles.accent,
      roles.neutralDark,
      roles.neutralLight,
      ...roles.extra,
    ]) {
      if (token.share !== null) {
        expect(token.share).toBeGreaterThanOrEqual(0);
        expect(token.share).toBeLessThanOrEqual(1);
      }
    }
  });

  it('property: every measured colour is within DeltaE2000 <= 2 of an input colour', () => {
    const channel = fc.integer({ min: 0, max: 255 });
    const color = fc.tuple(channel, channel, channel).map(([r, g, b]) => toHex({ r, g, b }));
    fc.assert(
      fc.property(fc.array(color, { minLength: 1, maxLength: 5 }), (input) => {
        const roles = rolesOf(bands(input));
        const measured = [
          roles.primary,
          roles.accent,
          roles.neutralDark,
          roles.neutralLight,
          ...roles.extra,
        ]
          .filter((token) => token.provenance === 'measured')
          .map((token) => token.hex);
        const inputLabs = input.map(hexToLab);
        for (const hex of measured) {
          const near = inputLabs.some((lab) => deltaE2000(hexToLab(hex), lab) <= 2);
          if (!near) return false;
        }
        return true;
      }),
      { numRuns: 200 },
    );
  });
});

describe('SVG paints are reproduced exactly', () => {
  it('reads fill, stroke, stop-color, style and short hex', () => {
    const svg =
      '<svg><path fill="#abc" stroke="rgb(1, 2, 3)"/><g style="fill:#112233;stroke-width:2"/>' +
      '<stop stop-color="#FF8800"/><path fill="none"/><path fill="url(#g)"/><path fill="#AABBCC"/></svg>';
    expect(svgPaintHexes(svg)).toEqual(['#AABBCC', '#010203', '#112233', '#FF8800']);
  });

  it('reads named colours, percentages and opaque alpha, skips translucent paints', () => {
    const svg =
      '<svg><path fill="Teal"/><path fill="#ff8800ff"/><path fill="#abcf"/><path fill="rgba(1,2,3,1)"/>' +
      '<path style="fill: rgb(100%, 0%, 0%)"/><path fill="rgb(4 5 6)"/><path fill="#11223380"/>' +
      '<path fill="rgba(9,9,9,.5)"/><path fill="transparent"/><path fill="currentColor"/></svg>';
    expect(svgPaintHexes(svg)).toEqual([
      '#008080',
      '#FF8800',
      '#AABBCC',
      '#010203',
      '#FF0000',
      '#040506',
    ]);
  });

  it('adds up two clusters that render the same declared paint', () => {
    const palette = extractPalette(bands(['#2E7D32', '#2E7D32', '#1B6A25']));
    if (!palette.ok) throw new Error(palette.error);
    const snapped = snapClustersToPaints(palette.value.clusters, ['#2E7D32'], 0.1);
    expect(snapped.map((c) => c.hex)).toEqual(['#2E7D32']);
    expect(snapped[0]?.share).toBeCloseTo(1, 9);
  });

  it('snaps a drifted cluster onto its declared fill, leaves foreign colours alone', () => {
    const image = bands(['#2E7D33', '#F2A901']);
    const palette = extractPalette(image);
    if (!palette.ok) throw new Error(palette.error);
    const snapped = snapClustersToPaints(palette.value.clusters, ['#2E7D32', '#F2A900']);
    expect(snapped.map((c) => c.hex).sort()).toEqual(['#2E7D32', '#F2A900']);
    const foreign = snapClustersToPaints(palette.value.clusters, ['#0000FF']);
    expect(foreign.map((c) => c.hex).sort()).toEqual(['#2E7D33', '#F2A901']);
  });
});
