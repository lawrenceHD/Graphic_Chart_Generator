import { describe, expect, it } from 'vitest';
import { migrate } from './migrate.js';
import {
  BrandDocumentSchema,
  CURRENT_SCHEMA_VERSION,
  type BrandDocument,
  type ColorToken,
} from './schema.js';
import { deepFreeze, makeDocument } from './test-fixtures.js';

describe('migrate', () => {
  it('reports a future schema version without inspecting its body', () => {
    expect(migrate({ schemaVersion: 5, value: 'private' })).toEqual({
      ok: false,
      error: { code: 'UNKNOWN_SCHEMA_VERSION', version: 5 },
    });
  });

  it('is at version 4 since ADR-049 (signature, page kinds, chapters, frames)', () => {
    expect(CURRENT_SCHEMA_VERSION).toBe(4);
    expect(makeDocument().schemaVersion).toBe(4);
  });

  it('migrates a version 1 document to version 4 through versions 2 and 3', () => {
    const current = makeDocument();
    const version1 = deepFreeze({ ...version2Of(current), schemaVersion: 1 });

    const result = migrate(version1);

    expect(result).toEqual({ ok: true, value: current });
    expect(version1.schemaVersion).toBe(1);
  });

  it('migrates a version 2 document, deducing each colour origin from its source', () => {
    const current = makeDocument();
    const version2 = deepFreeze(version2Of(current));
    const withExtra = deepFreeze({
      ...version2,
      tokens: {
        ...version2.tokens,
        colors: {
          ...version2.tokens.colors,
          extra: [{ hex: '#00FF00', source: 'extracted', share: 0.1 }],
        },
      },
    });

    expect(migrate(version2)).toEqual({ ok: true, value: current });
    const migrated = migrate(withExtra);
    if (!migrated.ok) throw new Error(migrated.error.code);
    expect(migrated.value.tokens.colors.extra).toEqual([
      { hex: '#00FF00', source: 'extracted', share: 0.1, origin: 'measured' },
    ]);
    expect(migrated.value.tokens.colors.accent.origin).toBe('proposed');
    expect(migrated.value.tokens.colors.neutralDark.origin).toBe('user');
    expect(version2.schemaVersion).toBe(2);
  });

  it.each<[string, (doc: Version2) => unknown]>([
    ['a document format', (doc) => ({ ...doc, format: 'landscape' })],
    [
      'open families',
      (doc) => ({
        ...doc,
        tokens: {
          ...doc.tokens,
          typography: {
            pairingId: 'warm-serif',
            heading: { family: 'Lora', weights: [600], origin: 'catalogue' },
            body: { family: 'Inter', weights: [400], origin: 'catalogue' },
          },
        },
      }),
    ],
    ['blocks', (doc) => withCoverOverrides(doc, { blocks: { logo: { order: 1 } } })],
    ['an A3 format', (doc) => withCoverOverrides(doc, { format: 'a3-landscape' })],
  ])('refuses a version 2 document that carries %s, a field of version 3', (_label, add) => {
    const result = migrate(add(version2Of(makeDocument())));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('INVALID_DOCUMENT');
  });

  it('keeps an origin a version 2 colour already states instead of deducing another', () => {
    const version2 = version2Of(makeDocument());
    const relabelled = {
      ...version2,
      tokens: {
        ...version2.tokens,
        colors: {
          ...version2.tokens.colors,
          accent: { hex: '#FFD60A', source: 'derived', origin: 'user' },
        },
      },
    };
    const result = migrate(relabelled);
    if (!result.ok) throw new Error(result.error.code);
    expect(result.value.tokens.colors.accent.origin).toBe('user');
    expect(migrate({ ...makeDocument(), schemaVersion: 1 }).ok).toBe(true);
  });

  it('refuses a version 1 document that carries fields version 1 never had', () => {
    const current = version2Of(makeDocument());
    const version1 = {
      ...current,
      schemaVersion: 1,
      brand: { ...current.brand, tagline: 'Le goût du marché' },
    };

    const result = migrate(version1);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('INVALID_DOCUMENT');
  });

  it('no longer reads a version 1 document as current without migrate', () => {
    expect(BrandDocumentSchema.safeParse({ ...makeDocument(), schemaVersion: 1 }).success).toBe(
      false,
    );
  });

  it.each([0, '1'])('rejects unsupported schema version %s', (version) => {
    const result = migrate({ schemaVersion: version });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toEqual({ code: 'UNKNOWN_SCHEMA_VERSION', version });
    }
  });

  it.each([{}, null])('reports a missing schema version for %s', (input) => {
    expect(migrate(input)).toEqual({
      ok: false,
      error: { code: 'INVALID_DOCUMENT', issues: ['schemaVersion manquant'] },
    });
  });

  it('reports validation paths but never includes rejected values', () => {
    const document = makeDocument();
    const rejectedValue = '<script>private-marker</script>';
    document.brand.name = rejectedValue;
    const result = migrate(document);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_DOCUMENT');
      if (result.error.code === 'INVALID_DOCUMENT') {
        expect(result.error.issues.length).toBeGreaterThan(0);
        expect(result.error.issues.join(' ')).not.toContain(rejectedValue);
        expect(result.error.issues.join(' ')).toContain('brand.name');
      }
    }
  });

  it('returns the exact valid current instance without mutating it', () => {
    const document = deepFreeze(makeDocument());

    const result = migrate(document);

    expect(result).toEqual({ ok: true, value: document });
    if (result.ok) {
      expect(result.value).toBe(document);
    }
  });
});

// A version 2 body: the same document without the colour origins of version 3.
function version2Of(document: BrandDocument) {
  const strip = (token: ColorToken) => ({
    hex: token.hex,
    source: token.source,
    ...(token.share === undefined ? {} : { share: token.share }),
  });
  const colors = document.tokens.colors;
  return {
    ...document,
    schemaVersion: 2,
    tokens: {
      ...document.tokens,
      colors: {
        primary: strip(colors.primary),
        accent: strip(colors.accent),
        neutralLight: strip(colors.neutralLight),
        neutralDark: strip(colors.neutralDark),
        extra: colors.extra.map(strip),
      },
    },
  };
}
type Version2 = ReturnType<typeof version2Of>;

function withCoverOverrides(document: Version2, overrides: Record<string, unknown>): unknown {
  return {
    ...document,
    pages: document.pages.map((page) =>
      page.id === 'page-cover' ? { ...page, overrides: { ...page.overrides, ...overrides } } : page,
    ),
  };
}
