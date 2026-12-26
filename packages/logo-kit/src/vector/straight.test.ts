import { describe, expect, it } from 'vitest';
import { createNodeRasterizer } from '@app/svg-engine/raster';
import { compressed, imagesBy } from './test-images.js';
import type { Point } from './outline.js';
import { lineOf, straightRuns } from './straight.js';
import { vectorizeRaster } from './trace.js';

const rasterizer = createNodeRasterizer();
const { upload } = imagesBy(rasterizer);

const STEP = 0.5;
const walk = (count: number, at: (length: number) => Point): Point[] =>
  Array.from({ length: count }, (_, index) => at(index * STEP));
/** A wave of a third of a pixel, as compression leaves on an edge. */
const wave = (length: number) => 0.15 * Math.sin(length * 1.7);

describe('straightRuns — the straight parts of an outline', () => {
  it('finds the side of a bar that turns into an arc, and ends it where the arc starts', () => {
    // 30 px level, then a quarter turn of 20 px radius.
    const points = walk(122, (s) => {
      if (s <= 30) return [s, 10 + wave(s)];
      const turn = (s - 30) / 20;
      return [30 + 20 * Math.sin(turn), 10 + 20 * (1 - Math.cos(turn)) + wave(s)];
    });
    const [run, ...others] = straightRuns(points, STEP, 1);

    expect(others).toEqual([]);
    expect(run?.along).toEqual([1, 0]);
    expect(run?.from).toBe(0);
    expect((run?.to ?? 0) * STEP).toBeGreaterThan(24);
    expect((run?.to ?? 0) * STEP).toBeLessThan(33);
  });

  it('finds nothing straight on a wide circle', () => {
    const points = walk(600, (s) => [150 * Math.cos(s / 150), 150 * Math.sin(s / 150)]);

    expect(straightRuns(points, STEP, 1)).toEqual([]);
  });

  it('sets a side that nearly is level level, and leaves a sloping one alone', () => {
    const lean = (slope: number) => lineOf(walk(60, (s) => [s, 5 + s * slope])).along;

    expect(lean(0.02)).toEqual([1, 0]);
    expect(lean(0.1)[1]).toBeCloseTo(0.0995, 3);
  });
});

describe('the drawing of a compressed logo', () => {
  async function draw(body: string, width: number, height: number, colour: string) {
    const raster = compressed(await upload(body, width, height));
    const made = await vectorizeRaster(
      raster,
      { colors: [colour], background: '#FFFFFF', width: 1024 },
      rasterizer,
    );
    if (!made.ok) throw new Error(made.error.reason);
    return / d="([^"]*)"/u.exec(made.value.svg)?.[1] ?? '';
  }

  it('keeps the open corners of a folded bar, with straight sides only', async () => {
    // The arm of the People Power mark: two corners of 148 degrees, too open to be read on their own.
    const path = await draw(
      '<path d="M20 60L60.5 35H140V61H69L20 91.6Z" fill="#E3405F"/>',
      160,
      110,
      '#E3405F',
    );

    expect(path).not.toContain('C');
    expect(path.match(/[ML]/gu)?.length).toBeGreaterThanOrEqual(6);
    expect(path.match(/[ML]/gu)?.length).toBeLessThanOrEqual(8);
  });

  it('draws the top of a P level up to its bowl', async () => {
    const path = await draw(
      '<path fill-rule="evenodd" d="M20.3 15.4H50A17 17 0 0 1 50 49.4H30.3V70H20.3ZM30.3 24.4V40.4H49A8 8 0 0 0 49 24.4Z" fill="#000043"/>',
      90,
      85,
      '#000043',
    );
    const scale = Math.ceil(1024 / 90);
    // Its level sides, 16 px long and more: both ends at the same height.
    const top = [...path.matchAll(/(?<![\d.-])(-?[\d.]+) (-?[\d.]+)(?=L(-?[\d.]+) (-?[\d.]+))/gu)]
      .map((m) => m.slice(1).map(Number))
      .filter(([x0 = 0, , x1 = 0]) => Math.abs(x1 - x0) > 14 * scale);

    expect(top.length).toBeGreaterThanOrEqual(3);
    for (const [, y0, , y1] of top) expect(y1).toBe(y0);
  });

  it('keeps the round of small discs cut by an overlap', async () => {
    // The green dots of the People Power mark: 13 px of radius, half under the turn of a yellow bar.
    const at = [
      [41.3, 41.2],
      [121.6, 40.7],
      [200.9, 41.5],
    ] as const;
    const dots = at
      .map(([x, y], k) => {
        const id = `c${String(k)}`;
        const bar = `M${String(x - 34)} ${String(y - 25)}H${String(x - 14)}A34 34 0 0 1 ${String(x + 6)} ${String(y + 9)}H${String(x - 34)}Z`;
        return `<clipPath id="${id}"><path d="${bar}"/></clipPath><circle cx="${String(x)}" cy="${String(y)}" r="13" fill="#05B89B"/><path d="${bar}" fill="#DCB900"/><circle cx="${String(x)}" cy="${String(y)}" r="13" fill="#079100" clip-path="url(#${id})"/>`;
      })
      .join('');
    const made = await vectorizeRaster(
      compressed(await upload(dots, 240, 80)),
      { colors: ['#DCB900', '#05B89B', '#079100'], background: '#FFFFFF', width: 1024 },
      rasterizer,
    );
    if (!made.ok) throw new Error(made.error.reason);
    const image = await rasterizer.rasterize(made.value.svg, 2400);
    if (!image.ok) throw new Error(image.error.reason);
    const { rgba, width } = image.value;
    // Where the bar is, the round is told by the edge between the green and the yellow.
    const isDot = (x: number, y: number) => {
      const offset = (Math.round(y * 10) * width + Math.round(x * 10)) * 4;
      return (rgba[offset + 3] ?? 0) > 127 && (rgba[offset] ?? 0) < 110;
    };
    const errors = at.flatMap(([x, y]) =>
      [175, 190, 205, 220, 235, 250].map((degrees) => {
        const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
        let radius = 8;
        while (isDot(x + c * radius, y + s * radius)) radius += 0.1;
        return Math.abs(radius - 13);
      }),
    );

    // 0.6 px when the round is drawn as a free curve.
    expect(Math.max(...errors)).toBeLessThan(0.55);
  });

  it('keeps a small oval round', async () => {
    // The fingers of a hand-drawn paw, 11 x 15 px: their sides are nearly straight for 7 px.
    const path = await draw(
      '<ellipse cx="22" cy="22" rx="5.6" ry="7.6" transform="rotate(8 22 22)" fill="#E2B029"/>',
      44,
      44,
      '#E2B029',
    );

    expect(path).toContain('C');
    expect(path).not.toContain('L');
  });
});
