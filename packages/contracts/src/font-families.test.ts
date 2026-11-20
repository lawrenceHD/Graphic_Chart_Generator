import { describe, expect, it } from 'vitest';
import { FONT_FAMILIES, FontFamilySchema, FontRoleSchema, PAIRING_FAMILIES } from './index.js';

describe('open font families (ADR-047)', () => {
  it('lists every family of the closed pairings, so a pairing can always be written as families', () => {
    for (const families of Object.values(PAIRING_FAMILIES)) {
      expect(FONT_FAMILIES).toContain(families.heading);
      expect(FONT_FAMILIES).toContain(families.body);
    }
  });

  it('holds unique names and refuses a family outside the list', () => {
    expect(new Set(FONT_FAMILIES).size).toBe(FONT_FAMILIES.length);
    expect(FontFamilySchema.safeParse('Inter').success).toBe(true);
    expect(FontFamilySchema.safeParse('Comic Sans MS').success).toBe(false);
    expect(FontFamilySchema.safeParse('inter').success).toBe(false);
  });

  it('accepts a role with 1 to 4 distinct weights in hundreds and a known origin', () => {
    const role = { family: 'Fraunces', weights: [400, 700], origin: 'catalogue' };
    expect(FontRoleSchema.safeParse(role).success).toBe(true);
    expect(FontRoleSchema.safeParse({ ...role, origin: 'logo-detected' }).success).toBe(true);
    expect(FontRoleSchema.safeParse({ ...role, origin: 'guessed' }).success).toBe(false);
    expect(FontRoleSchema.safeParse({ ...role, weights: [] }).success).toBe(false);
    expect(FontRoleSchema.safeParse({ ...role, weights: [450] }).success).toBe(false);
    expect(FontRoleSchema.safeParse({ ...role, weights: [1000] }).success).toBe(false);
    expect(FontRoleSchema.safeParse({ ...role, weights: [400, 400] }).success).toBe(false);
    expect(FontRoleSchema.safeParse({ ...role, weights: [100, 300, 500, 700, 900] }).success).toBe(
      false,
    );
    expect(FontRoleSchema.safeParse({ ...role, url: 'https://cdn' }).success).toBe(false);
  });
});
