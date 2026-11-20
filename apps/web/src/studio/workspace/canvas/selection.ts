import type { SceneId } from '../../mockups/mockup-stage';

// What the person has picked on the drafting table: a guideline page, or a mockup scene (and one object in it).
export type Selection =
  | { readonly kind: 'page'; readonly id: string }
  | { readonly kind: 'mockup'; readonly id: SceneId; readonly object?: string };
