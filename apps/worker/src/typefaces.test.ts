import { readFile } from 'node:fs/promises';
import { loadFontCatalogue } from '@app/ai';
import { letteringOf } from '@app/logo-kit';
import { createNodeRasterizer } from '@app/svg-engine/raster';
import { describe, expect, it } from 'vitest';
import { loadTypefaces } from './typefaces.js';

// A real logo, redrawn from its owner's file: its name is written in Montserrat Bold.
const LOGO = new URL('../../web/public/demo/logos/people-power.svg', import.meta.url);

describe('loadTypefaces', () => {
  it('has the letters of every family the studio can recommend', async () => {
    const faces = await loadTypefaces();
    if (!faces.ok) throw new Error(faces.error);
    const drawn = new Set(faces.value.map(({ family }) => family));
    expect(loadFontCatalogue().filter(({ family }) => !drawn.has(family))).toEqual([]);
  });

  it('finds the typeface of a real logo', async () => {
    const faces = await loadTypefaces();
    if (!faces.ok) throw new Error(faces.error);
    const image = await createNodeRasterizer().rasterize(await readFile(LOGO, 'utf8'), 1200);
    if (!image.ok) throw new Error(image.error.code);
    const { width, height, rgba } = image.value;
    const alpha = Uint8Array.from({ length: width * height }, (_, at) => rgba[at * 4 + 3] ?? 0);
    const [name] = letteringOf({ width, height, alpha }, 'People Power', faces.value);
    expect(name?.words).toEqual(['People', 'Power']);
    expect(name?.matches[0]).toMatchObject({ family: 'Montserrat', weight: 700 });
  }, 30_000);

  it('says so when the file is missing or is not one', async () => {
    const missing = await loadTypefaces(new URL('./nothing.bin.gz', import.meta.url));
    expect(missing).toEqual({ ok: false, error: 'TYPEFACES_UNREADABLE' });
    expect(await loadTypefaces(LOGO)).toEqual({ ok: false, error: 'TYPEFACES_UNREADABLE' });
  });
});
