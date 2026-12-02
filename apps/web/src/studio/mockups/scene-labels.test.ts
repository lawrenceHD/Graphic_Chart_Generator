import { describe, expect, it } from 'vitest';
import en from '../../../messages/en.json' with { type: 'json' };
import fr from '../../../messages/fr.json' with { type: 'json' };
import { RETIRED_SCENES, SCENES } from './mockup-stage';

describe('scene labels', () => {
  it.each([
    ['fr', fr.workspace.scenes],
    ['en', en.workspace.scenes],
  ] as const)(
    'names every scene of the library in %s, so no raw key reaches the screen',
    (_, labels) => {
      const names: Readonly<Record<string, string>> = labels;
      for (const scene of [...SCENES, ...RETIRED_SCENES]) {
        expect(names[scene], scene).toEqual(expect.stringMatching(/\S/u));
      }
    },
  );
});
