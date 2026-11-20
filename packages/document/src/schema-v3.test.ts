import { PAGE_TYPES } from '@app/contracts';
import { describe, expect, it } from 'vitest';
import { PAGE_FORMATS, PAGE_FORMAT_SIZES, pageFormat } from './formats.js';
import { BrandDocumentSchema, colorOrigin, PageOverridesSchema } from './schema.js';
import { BlockOverrideSchema, GRID_COLUMNS, PAGE_SLOTS } from './slots.js';
import { resolveTypography, TypographySchema } from './typography.js';
import { makeDocument } from './test-fixtures.js';

const valid = (document: unknown) => BrandDocumentSchema.safeParse(document).success;

describe('palette origin (ADR-048)', () => {
  it('accepts measured, proposed and user origins and refuses any other', () => {
    const document = makeDocument();
    document.tokens.colors.accent = { hex: '#FFD60A', source: 'derived', origin: 'proposed' };
    expect(valid(document)).toBe(true);
    const wrong = { ...document.tokens.colors.accent, origin: 'guessed' };
    expect(
      valid({
        ...document,
        tokens: { ...document.tokens, colors: { ...document.tokens.colors, accent: wrong } },
      }),
    ).toBe(false);
  });

  it('deduces the origin of a colour that does not state it from its source', () => {
    expect(colorOrigin({ hex: '#000000', source: 'extracted' })).toBe('measured');
    expect(colorOrigin({ hex: '#000000', source: 'derived' })).toBe('proposed');
    expect(colorOrigin({ hex: '#000000', source: 'user' })).toBe('user');
    expect(colorOrigin({ hex: '#000000', source: 'extracted', origin: 'user' })).toBe('user');
  });
});

describe('named slots (ADR-045)', () => {
  it('declares slots for each of the 11 page types, unique within a type', () => {
    expect(Object.keys(PAGE_SLOTS).sort()).toEqual([...PAGE_TYPES].sort());
    for (const type of PAGE_TYPES) {
      const slots = PAGE_SLOTS[type];
      expect(slots.length).toBeGreaterThan(1);
      expect(new Set(slots).size).toBe(slots.length);
    }
  });

  it('bounds column, span, order and scale on the 12-column grid', () => {
    expect(GRID_COLUMNS).toBe(12);
    expect(BlockOverrideSchema.safeParse({ column: 1, span: 12 }).success).toBe(true);
    expect(BlockOverrideSchema.safeParse({ column: 4, span: 9 }).success).toBe(true);
    expect(BlockOverrideSchema.safeParse({ column: 4, span: 10 }).success).toBe(false);
    expect(BlockOverrideSchema.safeParse({ column: 0 }).success).toBe(false);
    expect(BlockOverrideSchema.safeParse({ span: 13 }).success).toBe(false);
    expect(BlockOverrideSchema.safeParse({ column: 1.5 }).success).toBe(false);
    expect(BlockOverrideSchema.safeParse({ order: 15, hidden: true }).success).toBe(true);
    expect(BlockOverrideSchema.safeParse({ order: 16 }).success).toBe(false);
    expect(BlockOverrideSchema.safeParse({ scale: 0.5 }).success).toBe(true);
    expect(BlockOverrideSchema.safeParse({ scale: 2 }).success).toBe(true);
    expect(BlockOverrideSchema.safeParse({ scale: 0.49 }).success).toBe(false);
    expect(BlockOverrideSchema.safeParse({ scale: 2.01 }).success).toBe(false);
    expect(BlockOverrideSchema.safeParse({}).success).toBe(false);
    expect(BlockOverrideSchema.safeParse({ x: 1 }).success).toBe(false);
  });

  it('accepts block overrides only on slots of the page type, with one slot left visible', () => {
    const document = makeDocument();
    const cover = document.pages[0];
    if (!cover) throw new Error('fixture');
    const withBlocks = (blocks: unknown) => ({
      ...document,
      pages: [{ ...cover, overrides: { blocks } }, ...document.pages.slice(1)],
    });
    expect(valid(withBlocks({ logo: { column: 7, span: 6, scale: 1.2 } }))).toBe(true);
    expect(valid(withBlocks({ swatches: { column: 1 } }))).toBe(false);
    const prototypeKey: unknown = JSON.parse('{"__proto__":{"column":1}}');
    expect(valid(withBlocks(prototypeKey))).toBe(false);
    expect(valid(withBlocks({ logo: { column: 1 }, constructor: { column: 1 } }))).toBe(false);
    const allHidden = Object.fromEntries(PAGE_SLOTS.cover.map((slot) => [slot, { hidden: true }]));
    expect(valid(withBlocks(allHidden))).toBe(false);
  });
});

describe('page formats (ADR-046)', () => {
  it('keeps landscape and portrait (A4) and adds A3, Letter and 16:9', () => {
    expect(PAGE_FORMATS).toEqual([
      'landscape',
      'portrait',
      'a3-landscape',
      'a3-portrait',
      'letter-landscape',
      'letter-portrait',
      'screen-16-9',
    ]);
    for (const format of PAGE_FORMATS) {
      expect(PageOverridesSchema.safeParse({ format }).success).toBe(true);
    }
    expect(PageOverridesSchema.safeParse({ format: 'square' }).success).toBe(false);
  });

  it('gives each format its size in millimetres, A4 landscape being the default', () => {
    expect(PAGE_FORMAT_SIZES.landscape).toEqual({ widthMm: 297, heightMm: 210 });
    expect(PAGE_FORMAT_SIZES.portrait).toEqual({ widthMm: 210, heightMm: 297 });
    expect(PAGE_FORMAT_SIZES['a3-landscape']).toEqual({ widthMm: 420, heightMm: 297 });
    expect(PAGE_FORMAT_SIZES['letter-portrait']).toEqual({ widthMm: 215.9, heightMm: 279.4 });
    const screen = PAGE_FORMAT_SIZES['screen-16-9'];
    expect(screen.widthMm / screen.heightMm).toBeCloseTo(16 / 9, 6);

    const document = makeDocument();
    const [cover, mockup] = document.pages;
    if (!cover || !mockup) throw new Error('fixture');
    expect(pageFormat(document, cover)).toBe('landscape');
    const a3 = { ...document, format: 'a3-portrait' as const };
    expect(valid(a3)).toBe(true);
    expect(pageFormat(a3, cover)).toBe('a3-portrait');
    expect(pageFormat(a3, { ...mockup, overrides: { format: 'screen-16-9' } })).toBe('screen-16-9');
    expect(valid({ ...document, format: 'square' })).toBe(false);
  });
});

describe('open typography (ADR-047)', () => {
  const families = {
    pairingId: 'warm-serif',
    heading: { family: 'Lora', weights: [600], origin: 'catalogue' },
    body: { family: 'Inter', weights: [400, 700], origin: 'logo-detected' },
  };

  it('accepts the former pairing and the families with their fallback pairing, nothing else', () => {
    expect(TypographySchema.safeParse({ pairingId: 'tech-grotesk' }).success).toBe(true);
    expect(TypographySchema.safeParse(families).success).toBe(true);
    expect(
      TypographySchema.safeParse({ heading: families.heading, body: families.body }).success,
    ).toBe(false);
    expect(TypographySchema.safeParse({ ...families, body: undefined }).success).toBe(false);
    expect(
      TypographySchema.safeParse({
        ...families,
        heading: { ...families.heading, family: 'Papyrus' },
      }).success,
    ).toBe(false);
    const document = makeDocument();
    expect(valid({ ...document, tokens: { ...document.tokens, typography: families } })).toBe(true);
  });

  it('resolves both forms to a heading and a body family', () => {
    expect(resolveTypography({ pairingId: 'warm-serif' })).toEqual({
      heading: { family: 'Fraunces', weights: [700], origin: 'catalogue' },
      body: { family: 'Work Sans', weights: [400, 700], origin: 'catalogue' },
    });
    const parsed = TypographySchema.parse(families);
    expect(resolveTypography(parsed)).toEqual({ heading: families.heading, body: families.body });
  });
});
