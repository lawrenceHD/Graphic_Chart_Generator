import { PAGE_KINDS } from '@app/contracts';
import { describe, expect, it } from 'vitest';
import { composeInitialDocument } from './compose.js';
import { migrate } from './migrate.js';
import { standardChartPlan } from './plans.js';
import { BrandDocumentSchema, type BrandDocument } from './schema.js';
import { isPageSlot, KIND_SLOTS, slotsOf } from './slots.js';
import { makeDocument } from './test-fixtures.js';

// ADR-049: schema v4, additive. Pages carry a kind, a chapter, a frame, a composition and, for a mockup,
// the scene chosen for it; the tokens carry the signature derived from the logo.

const valid = (document: unknown) => BrandDocumentSchema.safeParse(document).success;

const withPage = (document: BrandDocument, page: Record<string, unknown>): unknown => ({
  ...document,
  pages: [...document.pages, { position: 'z9', title: 'P', data: {}, overrides: {}, ...page }],
});

const SIGNATURE = {
  watermark: { source: 'symbol', cut: 0.4 },
  pattern: {
    tiling: 'checker',
    scale: 0.6,
    gap: 0.125,
    rotations: [0, 90, 180, 270],
    variants: [{ ink: 'primary', ground: 'neutralLight' }],
  },
  landmark: { kind: 'circle', closed: true },
  tab: { onWhite: 'primary', onFlat: 'neutralLight', onDark: 'accent' },
  numbering: { inLandmark: true },
  flatFrame: 'flat',
  defaulted: [],
};

describe('page fields of the signature charter (ADR-049)', () => {
  it('accepts a divider with its chapter, frame and composition', () => {
    const document = makeDocument();
    const page = {
      id: 'page-divider',
      type: 'manifesto',
      kind: 'divider',
      chapter: 'logo',
      frame: 'flat',
      composition: 'b',
    };
    expect(valid(withPage(document, page))).toBe(true);
  });

  it('accepts a scene id on a mockup page only', () => {
    const document = makeDocument();
    const object = { id: 'page-object', type: 'mockup', kind: 'object', sceneId: 'luggage-tag' };
    expect(valid(withPage(document, object))).toBe(true);
    expect(valid(withPage(document, { ...object, sceneId: 'Bad Id' }))).toBe(false);
    expect(valid(withPage(document, { id: 'p', type: 'palette', sceneId: 'gift-box' }))).toBe(
      false,
    );
  });

  it('refuses a kind on another type, an opener without chapter and unknown values', () => {
    const document = makeDocument();
    const refused = [
      { id: 'p', type: 'cover', kind: 'divider' },
      { id: 'p', type: 'palette', opener: true },
      { id: 'p', type: 'palette', frame: 'grey' },
      { id: 'p', type: 'palette', composition: 'z' },
      { id: 'p', type: 'palette', chapter: 'ending' },
    ];
    for (const page of refused) {
      expect(valid(withPage(document, page)), JSON.stringify(page)).toBe(false);
    }
  });

  it('checks block overrides against the slots of the kind, not of the base type', () => {
    const document = makeDocument();
    const page = { id: 'page-object', type: 'mockup', kind: 'object' };
    expect(
      valid(withPage(document, { ...page, overrides: { blocks: { spec: { span: 3 } } } })),
    ).toBe(true);
    expect(
      valid(withPage(document, { ...page, overrides: { blocks: { caption: { span: 3 } } } })),
    ).toBe(false);
    const hidden = Object.fromEntries(KIND_SLOTS.object.map((slot) => [slot, { hidden: true }]));
    expect(valid(withPage(document, { ...page, overrides: { blocks: hidden } }))).toBe(false);
  });
});

describe('slots of the page kinds', () => {
  it('declares at least two unique slots for each kind', () => {
    expect(Object.keys(KIND_SLOTS).sort()).toEqual([...PAGE_KINDS].sort());
    for (const kind of PAGE_KINDS) {
      expect(KIND_SLOTS[kind].length, kind).toBeGreaterThan(1);
      expect(new Set(KIND_SLOTS[kind]).size, kind).toBe(KIND_SLOTS[kind].length);
    }
  });

  it('reads the slots of the kind when there is one', () => {
    expect(slotsOf('mockup', 'object')).toEqual(KIND_SLOTS.object);
    expect(isPageSlot('mockup', 'spec', 'object')).toBe(true);
    expect(isPageSlot('mockup', 'spec')).toBe(false);
    expect(isPageSlot('mockup', 'caption')).toBe(true);
  });
});

describe('tokens.signature (ADR-049, spec §3)', () => {
  const withSignature = (signature: unknown): unknown => {
    const document = makeDocument();
    return { ...document, tokens: { ...document.tokens, signature } };
  };

  it('accepts the five mechanisms', () => {
    expect(valid(withSignature(SIGNATURE))).toBe(true);
  });

  it('refuses out of range cuts, more than three variants, a bad rotation and unknown keys', () => {
    const variant = { ink: 'primary', ground: 'neutralLight' };
    const refused = [
      { ...SIGNATURE, watermark: { source: 'symbol', cut: 0.6 } },
      {
        ...SIGNATURE,
        pattern: { ...SIGNATURE.pattern, variants: [variant, variant, variant, variant] },
      },
      { ...SIGNATURE, pattern: { ...SIGNATURE.pattern, variants: [] } },
      { ...SIGNATURE, pattern: { ...SIGNATURE.pattern, rotations: [45] } },
      { ...SIGNATURE, extra: true },
    ];
    for (const signature of refused) {
      expect(valid(withSignature(signature))).toBe(false);
    }
  });
});

describe('migration 3 → 4', () => {
  const version3 = (document: BrandDocument) => ({ ...document, schemaVersion: 3 });

  it('promotes a version 3 document unchanged but for its number', () => {
    const current = makeDocument();
    expect(migrate(version3(current))).toEqual({ ok: true, value: current });
  });

  // Like the colour origin of ADR-048 §4: a version 4 document relabelled with an older number (rollback, a
  // tab left open) still opens. Every field of version 4 is a closed value the schema checks.
  it('opens a composed version 4 charter relabelled as version 3, 2 or 1, keeping its v4 fields', () => {
    const composed = composeInitialDocument(
      {
        brandName: 'Atelier',
        language: 'fr',
        logoSanitizedId: 'logo-1',
        colors: {
          primary: { hex: '#1F4BFF', source: 'extracted' },
          accent: { hex: '#FF7A00', source: 'extracted' },
          neutralLight: { hex: '#F4F4FC', source: 'derived' },
          neutralDark: { hex: '#15151F', source: 'derived' },
          extra: [],
        },
        variants: [],
      },
      standardChartPlan('fr'),
    );
    if (!composed.ok) throw new Error(composed.error.code);
    for (const schemaVersion of [3, 2, 1]) {
      expect(migrate({ ...composed.value, schemaVersion })).toEqual({
        ok: true,
        value: composed.value,
      });
    }
  });

  it.each<[string, (document: BrandDocument) => object]>([
    [
      'a signature',
      (doc) => ({ ...doc, tokens: { ...doc.tokens, signature: { flatFrame: 'x' } } }),
    ],
    ['a page kind', (doc) => pageWith(doc, { kind: 'divider' })],
    ['a frame', (doc) => pageWith(doc, { frame: 'grey' })],
    ['a scene id', (doc) => pageWith(doc, { sceneId: 'Gift Box' })],
  ])('refuses a relabelled body whose %s is invalid', (_label, add) => {
    const result = migrate({ ...add(makeDocument()), schemaVersion: 3 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('INVALID_DOCUMENT');
  });
});

function pageWith(document: BrandDocument, fields: Record<string, unknown>): object {
  return { ...document, pages: document.pages.map((page) => ({ ...page, ...fields })) };
}
