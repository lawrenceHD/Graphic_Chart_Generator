import { describe, expect, it } from 'vitest';
import { createNodeRasterizer } from '@app/svg-engine/raster';
import type { RgbaRaster } from '../mono/fidelity.js';
import { coverageLayers } from './coverage.js';
import { inkShares, surfaceClusters } from './shares.js';
import { compressed, imagesBy, page } from './test-images.js';
import { vectorizeRaster } from './trace.js';

const rasterizer = createNodeRasterizer();
const { difference, upload } = imagesBy(rasterizer);

// Defects seen on ten real logos found on the web (2026-12-26): the palette of the brand has eight colours at
// most, a logo may hold more, and hold colours that change along a shape.

const YELLOW = '#FEC804';
const CRIMSON = '#E20451';
const ORANGE = '#F08A00';
const GREY = '#A9A9A9';

async function trace(raster: RgbaRaster, colors: readonly string[], background: string | null) {
  const result = await vectorizeRaster(raster, { colors, background, width: 1024 }, rasterizer);
  if (!result.ok) throw new Error(result.error.reason);
  return result.value;
}

async function pixels(svg: string, width: number): Promise<Uint8Array> {
  const image = await rasterizer.rasterize(svg, width);
  if (!image.ok) throw new Error(image.error.reason);
  return image.value.rgba;
}

/** Mean distance between the colours of two renders, where both are painted. */
function offColour(a: Uint8Array, b: Uint8Array): number {
  let [sum, count] = [0, 0];
  for (let at = 0; at < a.length; at += 4) {
    if ((a[at + 3] ?? 0) < 250 || (b[at + 3] ?? 0) < 250) continue;
    count += 1;
    sum += Math.hypot(...[0, 1, 2].map((c) => (a[at + c] ?? 0) - (b[at + c] ?? 0)));
  }
  return sum / Math.max(1, count);
}
const count = (svg: string, piece: string): number => svg.split(piece).length - 1;

describe('colours the palette does not hold', () => {
  it('paints a small area far from every ink in its own colour', async () => {
    const body = `<rect x="10" y="10" width="80" height="60" fill="${YELLOW}"/><rect x="80" y="10" width="80" height="60" fill="${CRIMSON}"/><rect x="80" y="10" width="10" height="60" fill="${ORANGE}"/>`;
    const { svg } = await trace(await upload(body, 170, 80, true), [YELLOW, CRIMSON], null);
    const drawn = await pixels(svg, 170);
    const at = (40 * 170 + 85) * 4;

    expect([...drawn.subarray(at, at + 3)]).toEqual([0xf0, 0x8a, 0x00]);
  });

  it('reads a pale veil of an ink on the ground as that ink, not as a new one', async () => {
    const body = `<rect x="10" y="10" width="80" height="60" fill="${CRIMSON}"/><rect x="110" y="20" width="8" height="8" fill="#F081A8"/>`;
    const { colors } = await trace(await upload(body, 130, 80), [CRIMSON], '#FFFFFF');

    expect(colors).toEqual([CRIMSON]);
  });

  it('draws a colour that changes along a shape as one gradient, not as bands', async () => {
    const body = `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="290" y2="60"><stop offset="0" stop-color="#7090FF"/><stop offset="0.4" stop-color="#FF00A0"/><stop offset="1" stop-color="#FFC820"/></linearGradient></defs><path d="M10 50C60 0 100 0 150 40S240 80 290 30V65C240 115 200 115 150 75S60 35 10 85Z" fill="url(#g)"/><rect x="10" y="120" width="60" height="20" fill="#333333"/>`;
    const raster = compressed(await upload(body, 300, 150, true));
    const bands = ['#7F7BF3', '#D82AC1', '#FF1F95', '#FF6664', '#FFC229', '#333333'];
    const { svg, fidelity } = await trace(raster, bands, null);

    expect(count(svg, '<linearGradient')).toBe(1);
    expect(count(svg, '<path')).toBe(2);
    expect(offColour(await pixels(svg, 300), raster.rgba)).toBeLessThan(6);
    expect(fidelity).toBeGreaterThan(0.95);
  });

  it('tells two flat colours apart across a blurred edge', async () => {
    // A dark overlap on a wide shape, its edge spread over four pixels: no step is large enough to see.
    const ramp = [1, 2, 3, 4]
      .map((k) => {
        const mix = (a: number, b: number) => String(Math.round(a + ((b - a) * k) / 5));
        return `<rect x="${String(89 + k)}" y="10" width="1" height="60" fill="rgb(${mix(5, 4)},${mix(167, 134)},${mix(143, 86)})"/>`;
      })
      .join('');
    const body = `<rect x="10" y="10" width="80" height="60" fill="#05A78F"/>${ramp}<rect x="94" y="10" width="10" height="60" fill="#048656"/>`;
    const { colors, svg } = await trace(await upload(body, 120, 80, true), ['#05A78F'], null);

    expect(colors).toEqual(['#05A78F', '#048656']);
    expect(svg).not.toContain('Gradient');
  });

  it('does not take two colours with a blurred edge for a gradient', async () => {
    const steps = Array.from(
      { length: 12 },
      (_, k) =>
        `<rect x="${String(60 + k)}" y="10" width="1" height="60" fill="rgb(${String(54 + k * 16)},${String(60 - k * 2)},${String(82 - k * 4)})"/>`,
    ).join('');
    const body = `<rect x="10" y="10" width="50" height="60" fill="#363C52"/>${steps}<rect x="72" y="10" width="50" height="60" fill="#FE1E1E"/>`;
    const { svg } = await trace(await upload(body, 132, 80, true), ['#363C52', '#FE1E1E'], null);

    expect(svg).not.toContain('Gradient');
  });
});

describe('thin details', () => {
  it('leaves no speck of an ink on a shape of another one it does not touch', async () => {
    const lines = Array.from({ length: 5 }, (_, k) => {
      const x = 20 + k * 40;
      return `<path d="M${String(x)} 10h9v28l-9 9z" fill="${GREY}"/><path d="M${String(x - 9)} 62L${String(x + 22)} 30" stroke="#D2023C" stroke-width="7"/>`;
    }).join('');
    const raster = compressed(await upload(lines, 230, 80, true));
    const { svg } = await trace(raster, ['#D2023C', GREY], null);
    const red = /<g fill="#D2023C">(.*?)<\/g>/u.exec(svg)?.[1] ?? '';

    expect(count(red, '<path')).toBe(5);
  });

  it('keeps thin letters cut out of a shape open from end to end', async () => {
    // A stroke 1.1 px wide, knocked out of an orange label: the transparent pixels are never fully clear.
    const body =
      '<path fill-rule="evenodd" d="M5 5H115V45H5ZM20.4 12.3H21.5V36H20.4ZM40.7 12.3H41.8V36H40.7ZM60.2 20.6H90V21.7H60.2Z" fill="#FF9000"/>';
    const { svg } = await trace(await upload(body, 120, 50, true), ['#FF9000'], null);

    expect(count(svg.replace(/[^Z]/gu, ''), 'Z')).toBe(4);
    expect(await difference(svg, page(body, 120, 50), 1200)).toBeLessThan(0.008);
  });
});

describe('inkShares — which colours of the palette the logo really holds', () => {
  it('gives nothing to a colour that only lives on soft edges', async () => {
    const raster = await upload(
      `<circle cx="50" cy="50" r="40.3" fill="${CRIMSON}"/><circle cx="150" cy="50" r="28.5" fill="${GREY}"/>`,
      200,
      100,
    );
    const [crimson = 0, edge, grey = 0] = inkShares(raster, [CRIMSON, '#E9768F', GREY], '#FFFFFF');

    expect(edge).toBe(0);
    expect(crimson + grey).toBeCloseTo(1, 6);
    // 40.3² against 28.5²: the surface each colour covers.
    expect(crimson).toBeCloseTo(0.667, 1);
  });

  it('counts near-blacks that no eye tells apart as one', async () => {
    const raster = await upload(
      '<rect x="10" y="10" width="60" height="60" fill="#010101"/><rect x="80" y="10" width="30" height="60" fill="#060606"/><rect x="120" y="10" width="60" height="60" fill="#2E28EA"/>',
      190,
      80,
    );
    const shares = inkShares(raster, ['#2E28EA', '#010101', '#060606'], '#FFFFFF');

    expect(shares.map((share) => Math.round(share * 100))).toEqual([40, 60, 0]);
  });
});

describe('surfaceClusters — the palette of the charter', () => {
  it('keeps the colours that cover a surface, the widest first, behind a coloured background', async () => {
    const raster = await upload(
      `<rect width="200" height="100" fill="#2E28EA"/><circle cx="50" cy="50" r="20.3" fill="${GREY}"/><circle cx="140" cy="50" r="35.4" fill="${YELLOW}"/>`,
      200,
      100,
      true,
    );
    const read = ['#2E28EA', GREY, '#8F78A0', YELLOW].map((hex) => ({ hex, share: 0.25 }));
    const kept = surfaceClusters(raster, read, '#2E28EA');

    expect(kept.map(({ hex }) => hex)).toEqual(['#2E28EA', YELLOW, GREY]);
    expect(kept.reduce((sum, { share }) => sum + share, 0)).toBeCloseTo(1, 6);
    // Nothing found: the palette read is kept rather than lost.
    const other = [{ hex: '#00FF00', share: 1 }];
    const clear = { width: 4, height: 4, rgba: new Uint8Array(64) };
    expect(surfaceClusters(clear, other, null)).toBe(other);
  });

  it('leaves out a speck, and keeps a small mark that is one colour in a hundred', async () => {
    // 200 x 100 px: a speck of 8 x 8 px is 0.3 % of the logo, a dot of 16 x 16 px 1.3 %.
    const kept = async (side: number) => {
      const raster = await upload(
        `<rect width="200" height="100" fill="#2E28EA"/><rect x="20" y="20" width="${String(side)}" height="${String(side)}" fill="${YELLOW}"/>`,
        200,
        100,
        true,
      );
      const read = ['#2E28EA', YELLOW].map((hex) => ({ hex, share: 0.5 }));
      return surfaceClusters(raster, read, null).map(({ hex }) => hex);
    };

    expect(await kept(8)).toEqual(['#2E28EA']);
    expect(await kept(16)).toEqual(['#2E28EA', YELLOW]);
  });
});

describe('coverageLayers on a drawing of one ink', () => {
  it('takes its transparency as it is', async () => {
    const raster = await upload('<circle cx="20" cy="20" r="12.7" fill="#000000"/>', 40, 40, true);
    const [ink] = coverageLayers(raster, ['#000000'], null);

    expect([...(ink ?? [])].map((share) => Math.round(share * 255))).toEqual(
      [...raster.rgba].filter((_, at) => at % 4 === 3),
    );
  });
});
