import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { RETIRED_SCENES, SCENES } from './mockup-stage';
import { SCENE_CATALOGUE, SCENE_FILES, finishChoices, isSceneId } from './scene-catalogue';

const FOLDER = join(import.meta.dirname, '../../../public/scenes');

describe('scene catalogue (docs/research/2026-11-22-scene-universes.md)', () => {
  it('reads every scene folder, so a new scene cannot be forgotten', () => {
    const folders = readdirSync(FOLDER, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
    expect(Object.keys(SCENE_FILES).sort()).toEqual(folders);
  });

  it('offers every scene in use with its universes, and no retired one', () => {
    expect(SCENE_CATALOGUE.map((scene) => scene.id).sort()).toEqual([...SCENES].sort());
    for (const retired of RETIRED_SCENES) {
      expect(SCENE_CATALOGUE.some((scene) => scene.id === retired)).toBe(false);
    }
  });

  it('keeps every table object out of the neutral scenes', () => {
    const table = SCENE_CATALOGUE.filter((scene) => scene.category === 'hospitality');
    expect(table.map((scene) => scene.id).sort()).toEqual([
      'menu-table',
      'napkin-plate',
      'place-cards',
    ]);
    for (const scene of table) expect(scene.universes).not.toContain('any');
  });

  it('reads the finishes, materials and logo frame of a photographed scene', () => {
    const menu = SCENE_CATALOGUE.find((scene) => scene.id === 'menu-table');
    expect(menu).toMatchObject({
      finishes: ['foil', 'print'],
      materials: ['card'],
      logoAspect: 1.04,
      affinity: 1,
    });
    const sheet = SCENE_CATALOGUE.find((scene) => scene.id === 'a4-sheet');
    expect(sheet).toMatchObject({ category: 'stationery', logoAspect: null, finishes: ['print'] });
  });

  it('imposes a finish only on the surfaces that declare it', () => {
    expect(finishChoices('stationery-flatlay', null)).toEqual({});
    const choices = finishChoices('tote-terracotta', 'embroidery');
    expect(Object.values(choices)).toEqual([{ finish: 'embroidery' }]);
    expect(finishChoices('laptop-desk', 'foil')).toEqual({});
  });

  it('tells a scene id from any other text', () => {
    expect(isSceneId('menu-table')).toBe(true);
    expect(isSceneId('menu')).toBe(false);
  });
});
