import { z } from 'zod';

// The brand universes a mockup scene belongs to (docs/research/2026-11-22-scene-universes.md): mockups are
// chosen by what the brand is, so a travel brand never receives a restaurant menu.
export const SCENE_UNIVERSES = [
  'restaurant',
  'craft-food',
  'hospitality',
  'travel',
  'tech',
  'finance',
  'health',
  'education',
  'real-estate',
  'fashion',
  'beauty',
  'luxury',
  'sport',
  'culture',
  'kids',
  'retail',
] as const;
export const SceneUniverseSchema = z.enum(SCENE_UNIVERSES);
export type SceneUniverse = z.infer<typeof SceneUniverseSchema>;

/** `any`: the scene may also be shown to a brand of any other universe (stationery, screens, posters). */
export const SceneUniversesSchema = z
  .array(z.union([SceneUniverseSchema, z.literal('any')]))
  .min(1)
  .max(SCENE_UNIVERSES.length + 1)
  .refine((list) => new Set(list).size === list.length, { message: 'universes must be unique' });
export type SceneUniverses = z.infer<typeof SceneUniversesSchema>;

/** How strongly the scene speaks for its universes: 1 the emblematic object, 0.2 a filler. */
export const SceneAffinitySchema = z.number().min(0).max(1);

// Table objects (menu, napkin, place card) exist only where food is served.
const TABLE_UNIVERSES: ReadonlySet<string> = new Set(['restaurant', 'craft-food', 'hospitality']);

/** Why the universes of a scene of this category are refused, or null when they are allowed. */
export function universesRefusal(
  category: string | undefined,
  universes: SceneUniverses | undefined,
): string | null {
  if (category !== 'hospitality' || universes === undefined) return null;
  return universes.every((entry) => TABLE_UNIVERSES.has(entry))
    ? null
    : 'a hospitality scene names only restaurant, craft-food or hospitality';
}
