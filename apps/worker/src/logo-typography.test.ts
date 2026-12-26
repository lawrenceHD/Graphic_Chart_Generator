import { readFile } from 'node:fs/promises';
import { TypographySchema } from '@app/document';
import type { Face } from '@app/logo-kit';
import { createNodeRasterizer } from '@app/svg-engine/raster';
import { beforeAll, describe, expect, it } from 'vitest';
import { logoTypography } from './logo-typography.js';
import { loadTypefaces } from './typefaces.js';

// A real logo, redrawn from its owner's file: its name is written in Montserrat Bold.
const LOGO = new URL('../../web/public/demo/logos/people-power.svg', import.meta.url);

describe('logoTypography', () => {
  let svg = '';
  let faces: readonly Face[] = [];
  const read = (name: string, among = faces) =>
    logoTypography(svg, name, 'tech-grotesk', createNodeRasterizer(), among);
  beforeAll(async () => {
    svg = await readFile(LOGO, 'utf8');
    const loaded = await loadTypefaces();
    if (!loaded.ok) throw new Error(loaded.error);
    faces = loaded.value;
  });

  it('writes the titles in the typeface of the logo and keeps the text of the pairing', async () => {
    const typography = await read('People Power');
    expect(typography).toEqual({
      pairingId: 'tech-grotesk',
      heading: { family: 'Montserrat', weights: [700], origin: 'logo-detected' },
      body: { family: 'Inter', weights: [400, 700], origin: 'catalogue' },
    });
    expect(TypographySchema.safeParse(typography).success).toBe(true);
  });

  it('passes over a closer typeface the application does not serve', async () => {
    const renamed = faces.map((face) =>
      face.family === 'Montserrat' ? { ...face, family: 'Unknown' } : face,
    );
    const both = [...renamed, ...faces.filter(({ family }) => family === 'Montserrat')];
    const typography = await read('People Power', both);
    expect(typography).toMatchObject({ heading: { family: 'Montserrat' } });
  });

  it('leaves the pairing alone when nothing looks the same, or the name is not in the logo', async () => {
    const far = faces.filter(({ family }) => family === 'Playfair Display');
    expect(await read('People Power', far)).toBeUndefined();
    expect(await read('Another Name Entirely')).toBeUndefined();
    expect(
      await logoTypography('not a drawing', 'People', 'warm-serif', createNodeRasterizer(), faces),
    ).toBeUndefined();
  });
});
