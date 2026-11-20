import { describe, expect, it } from 'vitest';
import { apply, applyInverse } from './commands.js';
import type { BrandDocument } from './schema.js';
import { makeDocument } from './test-fixtures.js';

function applied(document: BrandDocument, command: unknown) {
  const result = apply(document, command);
  if (!result.ok) throw new Error(result.error.code);
  return result.value;
}

// The inverse brings the document back exactly (ADR-018).
function roundTrip(document: BrandDocument, command: unknown): BrandDocument {
  const forward = applied(document, command);
  const back = applyInverse(forward.doc, forward.inverse);
  if (!back.ok) throw new Error(back.error.code);
  expect(back.value.doc).toEqual(document);
  return forward.doc;
}

const cover = (document: BrandDocument) => document.pages.find((page) => page.id === 'page-cover');

describe('SetBlockOverride (ADR-045)', () => {
  it('sets a block of a named slot, keeps the other overrides, and undoes exactly', () => {
    const document = makeDocument();
    const next = roundTrip(document, {
      type: 'SetBlockOverride',
      pageId: 'page-mockup',
      slot: 'scene',
      value: { column: 4, span: 9, scale: 1.5 },
    });
    expect(next.pages[1]?.overrides).toEqual({
      layout: 'split',
      blocks: { scene: { column: 4, span: 9, scale: 1.5 } },
    });
    const replaced = roundTrip(next, {
      type: 'SetBlockOverride',
      pageId: 'page-mockup',
      slot: 'scene',
      value: { hidden: true },
      expect: { column: 4, span: 9, scale: 1.5 },
    });
    expect(replaced.pages[1]?.overrides.blocks).toEqual({ scene: { hidden: true } });
  });

  it('clears a block with null and drops the empty blocks map', () => {
    const set = applied(makeDocument(), {
      type: 'SetBlockOverride',
      pageId: 'page-cover',
      slot: 'logo',
      value: { order: 2 },
    }).doc;
    const cleared = roundTrip(set, {
      type: 'SetBlockOverride',
      pageId: 'page-cover',
      slot: 'logo',
      value: null,
    });
    expect(cover(cleared)?.overrides).toEqual({});
  });

  it('refuses a slot of another page type, out-of-range values and a stale expectation', () => {
    const document = makeDocument();
    const base = { type: 'SetBlockOverride', pageId: 'page-cover' };
    expect(apply(document, { ...base, slot: 'swatches', value: { column: 1 } })).toEqual({
      ok: false,
      error: { code: 'FIELD_NOT_ALLOWED' },
    });
    expect(apply(document, { ...base, slot: 'logo', value: { column: 6, span: 8 } })).toEqual({
      ok: false,
      error: { code: 'VALUE_OUT_OF_RANGE' },
    });
    expect(apply(document, { ...base, slot: 'logo', value: { scale: 3 } })).toEqual({
      ok: false,
      error: { code: 'VALUE_OUT_OF_RANGE' },
    });
    expect(apply(document, { ...base, slot: 'logo', value: { column: 'one' } })).toEqual({
      ok: false,
      error: { code: 'INVALID_COMMAND' },
    });
    expect(
      apply(document, { ...base, slot: 'logo', value: { order: 1 }, expect: { order: 2 } }),
    ).toEqual({ ok: false, error: { code: 'EXPECTATION_FAILED' } });
    expect(apply(document, { ...base, pageId: 'missing', slot: 'logo', value: null })).toEqual({
      ok: false,
      error: { code: 'PAGE_NOT_FOUND' },
    });
  });
});

describe('SetPageFormat (ADR-046)', () => {
  it('sets the format of one page or of the whole document, and undoes exactly', () => {
    const document = makeDocument();
    const page = roundTrip(document, {
      type: 'SetPageFormat',
      pageId: 'page-cover',
      format: 'a3-portrait',
    });
    expect(cover(page)?.overrides.format).toBe('a3-portrait');
    const whole = roundTrip(document, {
      type: 'SetPageFormat',
      pageId: null,
      format: 'screen-16-9',
    });
    expect(whole.format).toBe('screen-16-9');
    const cleared = roundTrip(whole, {
      type: 'SetPageFormat',
      pageId: null,
      format: null,
      expect: 'screen-16-9',
    });
    expect(Object.hasOwn(cleared, 'format')).toBe(false);
  });

  it('extends SetPageOverride to the new formats and refuses an unknown one', () => {
    roundTrip(makeDocument(), {
      type: 'SetPageOverride',
      pageId: 'page-cover',
      key: 'format',
      value: 'letter-landscape',
    });
    expect(apply(makeDocument(), { type: 'SetPageFormat', pageId: null, format: 'a5' })).toEqual({
      ok: false,
      error: { code: 'INVALID_COMMAND' },
    });
    expect(
      apply(makeDocument(), {
        type: 'SetPageFormat',
        pageId: null,
        format: 'portrait',
        expect: 'landscape',
      }),
    ).toEqual({ ok: false, error: { code: 'EXPECTATION_FAILED' } });
  });
});

describe('SetTypography (ADR-047)', () => {
  const families = {
    pairingId: 'warm-serif',
    heading: { family: 'Lora', weights: [600], origin: 'catalogue' },
    body: { family: 'Inter', weights: [400, 700], origin: 'logo-detected' },
  } as const;

  it('writes open families and undoes back to the pairing', () => {
    const next = roundTrip(makeDocument(), { type: 'SetTypography', typography: families });
    expect(next.tokens.typography).toEqual(families);
    const back = roundTrip(next, {
      type: 'SetTypography',
      typography: { pairingId: 'tech-grotesk' },
      expect: families,
    });
    expect(back.tokens.typography).toEqual({ pairingId: 'tech-grotesk' });
  });

  it('lets SetTypographyPairing replace families and undo back to them', () => {
    const withFamilies = applied(makeDocument(), {
      type: 'SetTypography',
      typography: families,
    }).doc;
    const paired = roundTrip(withFamilies, {
      type: 'SetTypographyPairing',
      pairingId: 'bold-display',
    });
    expect(paired.tokens.typography).toEqual({ pairingId: 'bold-display' });
  });

  it('refuses a family outside the list and a stale expectation', () => {
    const papyrus = { ...families, body: { ...families.body, family: 'Papyrus' } };
    expect(apply(makeDocument(), { type: 'SetTypography', typography: papyrus })).toEqual({
      ok: false,
      error: { code: 'INVALID_COMMAND' },
    });
    expect(
      apply(makeDocument(), {
        type: 'SetTypography',
        typography: families,
        expect: { pairingId: 'tech-grotesk' },
      }),
    ).toEqual({ ok: false, error: { code: 'EXPECTATION_FAILED' } });
  });
});

describe('SetColorToken and the colour origin (ADR-048)', () => {
  it('marks an edited colour as the user’s and restores origin and share on undo', () => {
    const document = makeDocument();
    document.tokens.colors.primary = {
      hex: '#1F4BFF',
      source: 'extracted',
      origin: 'measured',
      share: 0.6,
    };
    const next = roundTrip(document, { type: 'SetColorToken', token: 'primary', hex: '#102030' });
    expect(next.tokens.colors.primary).toEqual({ hex: '#102030', source: 'user', origin: 'user' });
  });

  it('keeps a colour written without origin free of one, so undo stays exact', () => {
    const document = makeDocument();
    document.tokens.colors.accent = { hex: '#FFD60A', source: 'derived' };
    roundTrip(document, { type: 'SetColorToken', token: 'accent', hex: '#AA0000' });
  });

  it('accepts an explicit proposed origin for an accent proposed by Charta', () => {
    const next = applied(makeDocument(), {
      type: 'SetColorToken',
      token: 'accent',
      hex: '#E4572E',
      source: 'derived',
      origin: 'proposed',
    }).doc;
    expect(next.tokens.colors.accent).toEqual({
      hex: '#E4572E',
      source: 'derived',
      origin: 'proposed',
    });
  });
});
