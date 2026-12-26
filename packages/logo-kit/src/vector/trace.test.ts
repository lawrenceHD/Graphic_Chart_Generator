import type { Rasterizer } from '@app/contracts';
import { ok } from '@app/kernel';
import { describe, expect, it } from 'vitest';
import { createNodeRasterizer } from '@app/svg-engine/raster';
import type { RgbaRaster } from '../mono/fidelity.js';
import { coverageLayers } from './coverage.js';
import { edgeWidth, naturalSize } from './natural.js';
import { compressed, imagesBy, page } from './test-images.js';
import { vectorizeRaster } from './trace.js';

const rasterizer = createNodeRasterizer();
const { difference, upload } = imagesBy(rasterizer);

async function trace(raster: RgbaRaster, colors: readonly string[], background: string | null) {
  const result = await vectorizeRaster(raster, { colors, background, width: 1024 }, rasterizer);
  if (!result.ok) throw new Error(result.error.reason);
  return result.value;
}

const NAVY = '#363C52';
const GREY = '#27282C';
const RED = '#FE1E1E';
const BRICK = '#E8240E';
const pathsOf = (svg: string): number => (svg.match(/<path/gu) ?? []).length;
const row = (...pixels: readonly (readonly [number, number, number, number])[]) => ({
  width: pixels.length,
  height: 1,
  rgba: new Uint8Array(pixels.flat()),
});
const near = (values: Float32Array | undefined): number[] =>
  [...(values ?? [])].map((v) => Math.round(v * 100) / 100);

describe('coverageLayers — which ink each pixel holds, and how much', () => {
  it('unmixes anti-aliased edges against an opaque background', () => {
    const raster = row(
      [255, 255, 255, 255],
      [255, 0, 0, 255],
      [255, 128, 128, 255], // half red on white
      [0, 0, 255, 255],
    );
    const [red, blue] = coverageLayers(raster, ['#FF0000', '#0000FF'], '#FFFFFF');

    expect(near(red)).toEqual([0, 1, 0.5, 0]);
    expect(near(blue)).toEqual([0, 0, 0, 1]);
  });

  it('reads coverage from alpha on a transparent logo', () => {
    const raster = row([0, 0, 0, 0], [255, 0, 0, 128], [0, 0, 255, 255]);
    const [red, blue] = coverageLayers(raster, ['#FF0000', '#0000FF'], null);

    expect(near(red)).toEqual([0, 0.5, 0]);
    expect(near(blue)).toEqual([0, 0, 1]);
  });

  it('splits a pixel between two touching inks', () => {
    const raster = row([255, 0, 0, 255], [128, 0, 127, 255], [0, 0, 255, 255]);
    const [red, blue] = coverageLayers(raster, ['#FF0000', '#0000FF'], '#FFFFFF');

    expect(near(red)).toEqual([1, 0.5, 0]);
    expect(near(blue)).toEqual([0, 0.5, 1]);
  });

  it('never paints the soft edge of a shape with an ink of another shape', async () => {
    // A navy disc far from a dark grey one: the edge of the first is halfway to grey, and is not grey.
    const raster = compressed(
      await upload(
        `<circle cx="40" cy="40" r="28.3" fill="${NAVY}"/><circle cx="140" cy="40" r="20.7" fill="${GREY}"/>`,
        180,
        80,
      ),
    );
    const [, grey] = coverageLayers(raster, [NAVY, GREY], '#FFFFFF');
    let stray = 0;
    for (let y = 0; y < 80; y += 1)
      for (let x = 0; x < 80; x += 1) stray += grey?.[y * raster.width + x] ?? 0;

    expect(stray).toBe(0);
  });

  it('gives a patch of a near colour to the letter it lies in, and keeps two near inks apart', async () => {
    const patched = await upload(
      `<rect x="10" y="10" width="60" height="60" fill="${RED}"/><rect x="30" y="30" width="9" height="6" fill="${BRICK}"/><rect x="100" y="10" width="40" height="60" fill="${BRICK}"/>`,
      150,
      80,
    );
    const [red, brick] = coverageLayers(patched, [RED, BRICK], '#FFFFFF');

    expect(red?.[33 * 150 + 34]).toBe(1);
    expect(brick?.[33 * 150 + 34]).toBe(0);
    // The brick shape touches no red: it is an ink of the logo, not a patch.
    expect(brick?.[40 * 150 + 120]).toBe(1);
  });
});

describe('naturalSize — an enlarged logo comes back to the size it is worth', () => {
  const enlarge = (raster: RgbaRaster, factor: number): RgbaRaster => {
    const width = raster.width * factor;
    const height = raster.height * factor;
    const rgba = new Uint8Array(width * height * 4);
    const at = (x: number, y: number, channel: number) =>
      raster.rgba[
        (Math.min(raster.height - 1, Math.max(0, y)) * raster.width +
          Math.min(raster.width - 1, Math.max(0, x))) *
          4 +
          channel
      ] ?? 0;
    for (let y = 0; y < height; y += 1)
      for (let x = 0; x < width; x += 1) {
        const [sx, sy] = [(x + 0.5) / factor - 0.5, (y + 0.5) / factor - 0.5];
        const [x0, y0] = [Math.floor(sx), Math.floor(sy)];
        const [fx, fy] = [sx - x0, sy - y0];
        for (let channel = 0; channel < 4; channel += 1)
          rgba[(y * width + x) * 4 + channel] = Math.round(
            (at(x0, y0, channel) * (1 - fx) + at(x0 + 1, y0, channel) * fx) * (1 - fy) +
              (at(x0, y0 + 1, channel) * (1 - fx) + at(x0 + 1, y0 + 1, channel) * fx) * fy,
          );
      }
    return { width, height, rgba };
  };
  const mark = `<circle cx="100" cy="100" r="70.4" fill="${NAVY}"/><rect x="180.3" y="40.6" width="90" height="120" fill="${RED}"/>`;

  it('leaves a sharp upload as it is', async () => {
    const sharp = await upload(mark, 300, 200);

    expect(edgeWidth(sharp)).toBeLessThan(2.2);
    expect(naturalSize(sharp)).toBe(sharp);
  });

  it('brings an upload enlarged eight times back down', async () => {
    const blurred = enlarge(await upload(mark, 300, 200), 8);
    const back = naturalSize(blurred);

    expect(edgeWidth(blurred)).toBeGreaterThan(6);
    expect(back.width).toBeLessThanOrEqual(blurred.width / 3);
    expect(edgeWidth(back)).toBeLessThan(4);
  });
});

describe('vectorizeRaster — a logo comes out cleaner than it went in', () => {
  it('draws one clean shape per shape of the logo, in its colour', async () => {
    const body = `<path d="M20 140L70 20H95L145 140H116L105 112H60L49 140ZM69 88H96L82.5 53Z" fill="${NAVY}"/><circle cx="215" cy="80" r="44" fill="${RED}"/>`;
    const drawn = await trace(await upload(body, 280, 160), [NAVY, RED, GREY], '#FFFFFF');

    // The grey of the palette has no shape of its own here: no layer, no fringe.
    expect(drawn.colors).toEqual([NAVY, RED]);
    expect(pathsOf(drawn.svg)).toBe(2);
    expect(drawn.fidelity).toBeGreaterThan(0.98);
    // Seen eight times larger than the upload, it is the drawing the upload was made from.
    expect(await difference(drawn.svg, page(body, 280, 160), 2240)).toBeLessThan(0.004);
  });

  it('puts sharp corners back where soft edges had rounded them', async () => {
    const body = `<path d="M20.4 20.7H99.6V80.2H20.4Z" fill="${NAVY}"/>`;
    const { svg } = await trace(await upload(body, 120, 100), [NAVY], '#FFFFFF');
    const path = /<path d="([^"]*)"/u.exec(svg)?.[1] ?? '';
    const numbers = (path.match(/-?[\d.]+/gu) ?? []).map((value) => Number(value) / 9);

    // Four straight sides and nothing else, each corner within a seventh of a pixel of the truth.
    expect(path).not.toContain('C');
    expect(numbers).toHaveLength(10);
    for (const [index, value] of numbers.entries()) {
      const truth = index % 2 === 0 ? [20.4, 99.6] : [20.7, 80.2];
      expect(Math.min(...truth.map((side) => Math.abs(side - value)))).toBeLessThan(0.143);
    }
  });

  it('keeps the hole of a ring open', async () => {
    const body = `<circle cx="50" cy="50" r="30" fill="none" stroke="${NAVY}" stroke-width="12"/>`;
    const { svg } = await trace(await upload(body, 100, 100), [NAVY], '#FFFFFF');

    expect(pathsOf(svg)).toBe(1);
    expect(await difference(svg, page(body, 100, 100), 800)).toBeLessThan(0.01);
  });

  it('leaves no paper showing between two inks that touch', async () => {
    const body = `<rect x="10.5" y="10" width="50" height="60" fill="${NAVY}"/><rect x="60.5" y="10" width="50" height="60" fill="${RED}"/>`;
    const { svg } = await trace(await upload(body, 120, 80), [NAVY, RED], '#FFFFFF');
    const image = await rasterizer.rasterize(svg, 1200);
    if (!image.ok) throw new Error(image.error.reason);
    const seam: number[] = [];
    for (let x = 560; x < 650; x += 1)
      seam.push(image.value.rgba[(400 * image.value.width + x) * 4 + 3] ?? 0);

    expect(Math.min(...seam)).toBe(255);
  });

  it('keeps a hairline thinner than a pixel, unbroken and as wide as its ink', async () => {
    const body = `<rect x="30.3" y="10" width="0.4" height="60" fill="${NAVY}"/><rect x="60" y="10" width="40" height="60" fill="${NAVY}"/>`;
    const { svg } = await trace(await upload(body, 120, 80), [NAVY], '#FFFFFF');
    const image = await rasterizer.rasterize(svg, 2400);
    if (!image.ok) throw new Error(image.error.reason);
    const widths = [20, 35, 50, 65].map((y) => {
      let width = 0;
      for (let x = 500; x < 720; x += 1)
        width += (image.value.rgba[(y * 20 * 2400 + x) * 4 + 3] ?? 0) / 255;
      return width / 20;
    });

    expect(Math.min(...widths)).toBeGreaterThan(0.25);
    expect(Math.max(...widths)).toBeLessThan(0.65);
  });

  it('traces a transparent upload without a fringe of paper', async () => {
    const body = `<circle cx="50" cy="50" r="30.6" fill="${RED}"/>`;
    const drawn = await trace(await upload(body, 100, 100, true), [RED], null);

    expect(drawn.colors).toEqual([RED]);
    expect(await difference(drawn.svg, page(body, 100, 100), 800)).toBeLessThan(0.01);
  });

  it('scores a drawing that lost a shape, or painted it in another ink, as unfaithful', async () => {
    const raster = await upload(
      `<rect x="10" y="10" width="40" height="60" fill="${NAVY}"/><rect x="70" y="10" width="40" height="60" fill="${RED}"/>`,
      120,
      80,
    );
    const seenAs = (change: (rgba: Uint8Array, offset: number) => void): Rasterizer => ({
      ...rasterizer,
      rasterize: async (svg, width) => {
        const image = await rasterizer.rasterize(svg, width);
        if (!image.ok) return image;
        const rgba = image.value.rgba.slice();
        for (let y = 0; y < image.value.height; y += 1)
          for (let x = 60; x < image.value.width; x += 1)
            change(rgba, (y * image.value.width + x) * 4);
        return ok({ ...image.value, rgba });
      },
    });
    const options = { colors: [NAVY, RED], background: '#FFFFFF', width: 120 };
    const lost = await vectorizeRaster(
      raster,
      options,
      seenAs((rgba, at) => rgba.fill(0, at + 3, at + 4)),
    );
    const repainted = await vectorizeRaster(
      raster,
      options,
      seenAs((rgba, at) => {
        rgba.set([0x36, 0x3c, 0x52], at);
      }),
    );
    if (!lost.ok || !repainted.ok) throw new Error('trace failed');

    expect(lost.value.fidelity).toBeLessThan(0.6);
    expect(repainted.value.fidelity).toBeLessThan(0.6);
  });

  it('frames the drawing on its ink when asked: the margins of the upload are not the logo', async () => {
    const raster = await upload(
      `<rect x="60" y="50" width="80" height="20" fill="${NAVY}"/><circle cx="150" cy="60" r="10" fill="${RED}"/>`,
      240,
      150,
    );
    const options = { colors: [NAVY, RED], background: '#FFFFFF', width: 240 };
    const boxOf = async (frame: 'upload' | 'ink') => {
      const made = await vectorizeRaster(raster, { ...options, frame }, rasterizer);
      if (!made.ok) throw new Error(made.error.reason);
      return /viewBox="([^"]*)"/u.exec(made.value.svg)?.[1];
    };

    expect(await boxOf('upload')).toBe('0 0 240 150');
    expect(await boxOf('ink')).toBe('60 50 100 20');
  });
});
