import { describe, expect, it } from 'vitest';
import { PsdSceneSchema, SceneDefinition } from './mockup-scene.js';
import { SCENE_UNIVERSES, SceneAffinitySchema, SceneUniversesSchema } from './scene-universe.js';

const photo = (extra: Record<string, unknown>) => ({
  id: 'menu-01',
  schemaVersion: 2,
  category: 'hospitality',
  size: { width: 1000, height: 800 },
  surfaces: [
    {
      id: 'front',
      quad: [
        [100, 100],
        [600, 120],
        [580, 600],
        [90, 580],
      ],
      logoBox: { aspect: 1, fit: 'contain', paddingRatio: 0.2 },
      baseTint: [0.9, 0.9, 0.9],
      light: { direction: [0, 0, 1] },
      finishes: ['print'],
    },
  ],
  ...extra,
});

const psd = (extra: Record<string, unknown>) => ({
  id: 'sheet-01',
  kind: 'psd',
  schemaVersion: 3,
  size: { width: 100, height: 100 },
  layers: [{ type: 'image', src: 'base.png', blend: 'normal', opacity: 1 }],
  ...extra,
});

describe('scene universes (docs/research/2026-11-22-scene-universes.md)', () => {
  it('lists the sixteen universes of the contract', () => {
    expect(SCENE_UNIVERSES).toHaveLength(16);
    expect(SCENE_UNIVERSES).toContain('travel');
    expect(SCENE_UNIVERSES).not.toContain('any');
  });

  it('accepts named universes, with or without any, and refuses duplicates or strangers', () => {
    expect(SceneUniversesSchema.safeParse(['restaurant', 'craft-food']).success).toBe(true);
    expect(SceneUniversesSchema.safeParse(['any']).success).toBe(true);
    expect(SceneUniversesSchema.safeParse(['tech', 'any']).success).toBe(true);
    expect(SceneUniversesSchema.safeParse([]).success).toBe(false);
    expect(SceneUniversesSchema.safeParse(['tech', 'tech']).success).toBe(false);
    expect(SceneUniversesSchema.safeParse(['travelling']).success).toBe(false);
  });

  it('keeps the affinity between 0 and 1', () => {
    expect(SceneAffinitySchema.safeParse(0.8).success).toBe(true);
    expect(SceneAffinitySchema.safeParse(1.2).success).toBe(false);
    expect(SceneAffinitySchema.safeParse(-0.1).success).toBe(false);
  });

  it('reads both fields on a photographed scene and on a Photoshop scene', () => {
    const scene = SceneDefinition.parse(photo({ universes: ['restaurant'], affinity: 1 }));
    expect(scene.universes).toEqual(['restaurant']);
    const sheet = PsdSceneSchema.parse(
      psd({ category: 'stationery', universes: ['any'], affinity: 0.7 }),
    );
    expect(sheet.universes).toEqual(['any']);
    expect(sheet.category).toBe('stationery');
  });

  it('never lets a hospitality scene be shown to every brand or to an unrelated universe', () => {
    expect(SceneDefinition.safeParse(photo({ universes: ['restaurant', 'any'] })).success).toBe(
      false,
    );
    expect(SceneDefinition.safeParse(photo({ universes: ['travel'] })).success).toBe(false);
    expect(
      SceneDefinition.safeParse(photo({ universes: ['restaurant', 'hospitality'] })).success,
    ).toBe(true);
    expect(
      PsdSceneSchema.safeParse(psd({ category: 'hospitality', universes: ['any'] })).success,
    ).toBe(false);
  });
});
