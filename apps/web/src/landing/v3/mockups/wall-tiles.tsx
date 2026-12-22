'use client';

import type { ReactNode } from 'react';
import type { SceneId } from '../../../studio/mockups/mockup-stage';
import type { LandingExample } from '../../example-source';
import { WallScene } from './wall-scene';

// What the wall of 13.jpg shows: a list of tiles given by a function, so the source can change without
// touching the wall. As in the image, every tile is a photographed object: the designers' Photoshop mockups
// (Firmbee, CC0) composed with the example brands' real logos by the studio's own compositor, which applies
// the usage rules (version for the background, clear space, placement on the object). No generated scene and
// no guideline page: the owner refused generated photographs (2026-11-27), and the pages have their sections.

export interface WallTile {
  /** Stable and unique in the list. */
  readonly key: string;
  readonly kind: 'page' | 'scene';
  /** The brand the tile shows. */
  readonly brand: string;
  /** `first` is true for the first place of the tile on the wall: that one renders, the others reuse. */
  readonly render: (first: boolean) => ReactNode;
}

export interface WallWords {
  readonly scene: (brand: string) => string;
  readonly failed: string;
  readonly retry: string;
}

export type WallSource = (
  examples: readonly LandingExample[],
  words: WallWords,
) => readonly WallTile[];

/**
 * Real designers' mockups of the catalogue (Firmbee, CC0), none generated. Seven, as many as a row: with the
 * wall's shift by one per row, the tile under a tile is never the same object.
 */
export const PHOTO_SCENES = [
  'mug-white',
  'cards-floating',
  'a4-sheet',
  'poster-held',
  'cards-stack',
  'mug-stripes',
  'poster-hanging',
] as const satisfies readonly SceneId[];

/** Compositions on the wall: one per scene for the active brand, each shown four times on 28 places. */
export const WALL_COMPOSITIONS = PHOTO_SCENES.length;

/**
 * The default source: the photographs in turn, composed with the brand given (the wall passes only the active
 * one), so two neighbours never show the same object and the wall never mixes brands.
 */
export const charterWallSource: WallSource = (examples, words) => {
  if (examples.length === 0) return [];
  const count = Math.min(WALL_COMPOSITIONS, PHOTO_SCENES.length * examples.length);
  return Array.from({ length: count }, (_value, index): WallTile | null => {
    const scene = PHOTO_SCENES[index % PHOTO_SCENES.length];
    const example = examples[index % examples.length];
    if (scene === undefined || example === undefined) return null;
    return {
      key: `scene-${example.id}-${scene}`,
      kind: 'scene',
      brand: example.name,
      render: (first) => (
        <WallScene
          scene={scene}
          exampleId={example.id}
          label={words.scene(example.name)}
          failedLabel={words.failed}
          retryLabel={words.retry}
          renders={first}
        />
      ),
    };
  }).filter((tile): tile is WallTile => tile !== null);
};

/**
 * The tiles laid on `rows` by `cols`, read row after row and wrapped around the list. Two neighbours (left,
 * right, above, below) are never the same tile as long as the list holds more tiles than a row.
 */
export function wallGrid<T>(
  tiles: readonly T[],
  rows: number,
  cols: number,
): readonly (readonly T[])[] {
  if (tiles.length === 0 || rows <= 0 || cols <= 0) return [];
  // A row as long as the list would put the same tile right under itself: shift each row by one more.
  const shift = tiles.length % cols === 0 || tiles.length <= cols ? 1 : 0;
  return Array.from({ length: rows }, (_row, row) =>
    Array.from({ length: cols }, (_col, col) => {
      const index = (row * (cols + shift) + col) % tiles.length;
      const tile = tiles[index];
      if (tile === undefined) throw new Error('wallGrid: index out of range');
      return tile;
    }),
  );
}
