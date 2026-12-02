import { normalizeRaster } from '@app/svg-engine/raster';
import { describe, expect, it } from 'vitest';
import { cutOut } from './cutout.js';

const DIR = '../../../svg-engine/fixtures/corpus/';
const rasters = import.meta.glob<string>('../../../svg-engine/fixtures/corpus/*.{png,jpg}', {
  query: '?inline',
  import: 'default',
  eager: true,
});
function decodeDataUrl(url: string): Uint8Array {
  const binary = atob(url.slice(url.indexOf(',') + 1));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

type Pixel = readonly [number, number, number, number];
const row = (...pixels: readonly Pixel[]) => ({
  width: pixels.length,
  height: 1,
  rgba: new Uint8Array(pixels.flat()),
});
const pixel = (rgba: Uint8Array, index: number): number[] => [
  ...rgba.subarray(index * 4, index * 4 + 4),
];

/** The cut-out laid back on its background: what the upload showed. */
function onGround(rgba: Uint8Array, ground: readonly [number, number, number]): Uint8Array {
  const out = new Uint8Array(rgba.length);
  for (let offset = 0; offset < rgba.length; offset += 4) {
    const alpha = (rgba[offset + 3] ?? 0) / 255;
    for (let channel = 0; channel < 3; channel += 1)
      out[offset + channel] = Math.round(
        alpha * (rgba[offset + channel] ?? 0) + (1 - alpha) * (ground[channel] ?? 0),
      );
    out[offset + 3] = 255;
  }
  return out;
}
const maxError = (a: Uint8Array, b: Uint8Array): number => {
  let worst = 0;
  for (let index = 0; index < a.length; index += 1)
    worst = Math.max(worst, Math.abs((a[index] ?? 0) - (b[index] ?? 0)));
  return worst;
};

describe('cutOut — the upload without its background, pixels kept', () => {
  it('makes the background and its compression noise transparent', () => {
    const cut = cutOut(row([255, 255, 255, 255], [252, 254, 251, 255]), '#FFFFFF', ['#1F4BFF']);
    if (!cut.ok) throw new Error(cut.error.reason);

    expect(pixel(cut.value.rgba, 0)[3]).toBe(0);
    expect(pixel(cut.value.rgba, 1)[3]).toBe(0);
  });

  it('keeps an ink pixel exactly, fully opaque', () => {
    const cut = cutOut(row([31, 75, 255, 255], [30, 77, 250, 255]), '#FFFFFF', ['#1F4BFF']);
    if (!cut.ok) throw new Error(cut.error.reason);

    expect(pixel(cut.value.rgba, 0)).toEqual([31, 75, 255, 255]);
    // JPEG noise inside the ink is not read as a lighter, translucent pixel.
    expect(pixel(cut.value.rgba, 1)).toEqual([30, 77, 250, 255]);
  });

  it('turns a half-covered edge into half alpha of the ink, not a pale opaque pixel', () => {
    // #1F4BFF half over white.
    const cut = cutOut(row([143, 165, 255, 255]), '#FFFFFF', ['#1F4BFF']);
    if (!cut.ok) throw new Error(cut.error.reason);
    const [r = 0, g = 0, b = 0, a = 0] = pixel(cut.value.rgba, 0);

    expect(a).toBeGreaterThanOrEqual(124);
    expect(a).toBeLessThanOrEqual(132);
    expect(Math.abs(r - 31)).toBeLessThanOrEqual(4);
    expect(Math.abs(g - 75)).toBeLessThanOrEqual(4);
    expect(b).toBe(255);
  });

  it('keeps every colour of a gradient: no quantization to the inks', () => {
    const ramp: Pixel[] = [];
    for (let step = 0; step < 32; step += 1)
      ramp.push([232 + Math.floor(step / 2), 93 + step * 2, 4 + step, 255]);
    const cut = cutOut(row(...ramp), '#FFFFFF', ['#E85D04', '#FCA311']);
    if (!cut.ok) throw new Error(cut.error.reason);
    const colours = new Set<string>();
    for (let index = 0; index < ramp.length; index += 1)
      colours.add(pixel(cut.value.rgba, index).join());

    expect(colours.size).toBe(ramp.length);
    expect(
      maxError(onGround(cut.value.rgba, [255, 255, 255]), row(...ramp).rgba),
    ).toBeLessThanOrEqual(1);
  });

  it.each([
    ['w01-wave-white.png', ['#1D3557', '#E63946']],
    ['j01-monogram.jpg', ['#264653', '#2A9D8F', '#E9C46A']],
    ['j02-flare.jpg', ['#E85D04', '#FCA311', '#14213D']],
  ])('%s: gives back the upload when laid on its own background', async (file, inks) => {
    const image = await normalizeRaster(decodeDataUrl(rasters[DIR + file] ?? ''));
    if (!image.ok) throw new Error(image.error.reason);
    const cut = cutOut(image.value, '#FFFFFF', inks);
    if (!cut.ok) throw new Error(cut.error.reason);

    expect(cut.value.width).toBe(image.value.width);
    // Background pixels within the noise are dropped (≤ 6 levels), nothing else moves beyond rounding.
    expect(
      maxError(onGround(cut.value.rgba, [255, 255, 255]), image.value.rgba),
    ).toBeLessThanOrEqual(6);
    expect(pixel(cut.value.rgba, 0)[3]).toBe(0); // corner: background
  });

  it('refuses a background that is not a colour', () => {
    expect(cutOut(row([0, 0, 0, 255]), 'white', []).ok).toBe(false);
  });
});
