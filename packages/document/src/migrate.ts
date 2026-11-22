import { err, ok, type Result } from '@app/kernel';
import { z } from 'zod';
import { BrandDocumentSchema, CURRENT_SCHEMA_VERSION, type BrandDocument } from './schema.js';

export type MigrationError =
  | { readonly code: 'UNKNOWN_SCHEMA_VERSION'; readonly version: unknown }
  | { readonly code: 'INVALID_DOCUMENT'; readonly issues: string[] };

const VersionHeaderSchema = z.object({ schemaVersion: z.unknown() }).loose();

// 1 → 2 (ADR-036): brand.tagline and brand.contact appear, both optional; only the number changes. Version 1
// never had them, so a version 1 body that carries them is refused rather than promoted.
function from1(input: object): Result<object, MigrationError> {
  const brand: unknown = Reflect.get(input, 'brand');
  if (
    typeof brand === 'object' &&
    brand !== null &&
    (Object.hasOwn(brand, 'tagline') || Object.hasOwn(brand, 'contact'))
  ) {
    return err({ code: 'INVALID_DOCUMENT', issues: ['brand : champ absent de la version 1'] });
  }
  return ok({ ...input, schemaVersion: 2 });
}

const VERSION_2_FORMATS: readonly unknown[] = ['landscape', 'portrait'];
const COLOR_KEYS = ['primary', 'accent', 'neutralLight', 'neutralDark'] as const;
const ORIGIN_OF_SOURCE: Readonly<Record<string, string>> = {
  extracted: 'measured',
  derived: 'proposed',
  user: 'user',
};

const isRecord = (value: unknown): value is object => typeof value === 'object' && value !== null;

// A version 2 body carries none of the fields of version 3 (ADR-048): such a body is refused, not promoted.
function hasVersion3Field(input: object): boolean {
  if (Object.hasOwn(input, 'format')) return true;
  const tokens: unknown = Reflect.get(input, 'tokens');
  if (isRecord(tokens)) {
    const typography: unknown = Reflect.get(tokens, 'typography');
    if (
      isRecord(typography) &&
      (Object.hasOwn(typography, 'heading') || Object.hasOwn(typography, 'body'))
    ) {
      return true;
    }
  }
  const pages: unknown = Reflect.get(input, 'pages');
  return (
    Array.isArray(pages) &&
    pages.some((page: unknown) => {
      const overrides: unknown = isRecord(page) ? Reflect.get(page, 'overrides') : undefined;
      if (!isRecord(overrides)) return false;
      return (
        Object.hasOwn(overrides, 'blocks') ||
        (Object.hasOwn(overrides, 'format') &&
          !VERSION_2_FORMATS.includes(Reflect.get(overrides, 'format')))
      );
    })
  );
}

// Writes the origin the colour's source implies; a body the schema refuses stays as it is and is reported.
// A colour that already states an origin keeps it: origin is a closed enum the schema checks, and an
// earlier body relabelled with an older version number must still open (ADR-048).
function withOrigin(color: unknown): unknown {
  if (!isRecord(color) || Object.hasOwn(color, 'origin')) return color;
  const source: unknown = Reflect.get(color, 'source');
  const origin =
    typeof source === 'string' && Object.hasOwn(ORIGIN_OF_SOURCE, source)
      ? ORIGIN_OF_SOURCE[source]
      : undefined;
  return origin === undefined ? color : { ...color, origin };
}

// 2 → 3 (ADR-048): each colour gets the origin of its source (extracted → measured, derived → proposed,
// user → user); nothing else changes, no page gets a block or a format.
function from2(input: object): Result<object, MigrationError> {
  if (hasVersion3Field(input)) {
    return err({ code: 'INVALID_DOCUMENT', issues: ['document : champ absent de la version 2'] });
  }
  const tokens: unknown = Reflect.get(input, 'tokens');
  const colors: unknown = isRecord(tokens) ? Reflect.get(tokens, 'colors') : undefined;
  if (!isRecord(tokens) || !isRecord(colors)) {
    return ok({ ...input, schemaVersion: 3 });
  }
  const extra: unknown = Reflect.get(colors, 'extra');
  const migrated = {
    ...colors,
    ...Object.fromEntries(
      COLOR_KEYS.filter((key) => Object.hasOwn(colors, key)).map((key) => [
        key,
        withOrigin(Reflect.get(colors, key)),
      ]),
    ),
    ...(Array.isArray(extra) ? { extra: extra.map(withOrigin) } : {}),
  };
  return ok({ ...input, schemaVersion: 3, tokens: { ...tokens, colors: migrated } });
}

const VERSION_4_PAGE_FIELDS = ['kind', 'chapter', 'opener', 'frame', 'composition', 'sceneId'];

// A version 3 body carries none of the fields of version 4 (ADR-049): such a body is refused, not promoted.
function hasVersion4Field(input: object): boolean {
  const tokens: unknown = Reflect.get(input, 'tokens');
  if (isRecord(tokens) && Object.hasOwn(tokens, 'signature')) return true;
  const pages: unknown = Reflect.get(input, 'pages');
  return (
    Array.isArray(pages) &&
    pages.some(
      (page: unknown) =>
        isRecord(page) && VERSION_4_PAGE_FIELDS.some((field) => Object.hasOwn(page, field)),
    )
  );
}

// 3 → 4 (ADR-049): every field of version 4 is optional; only the number changes. A migrated page has no
// kind and is drawn by its type and section as before; the document has no signature until it is composed.
function from3(input: object): Result<object, MigrationError> {
  if (hasVersion4Field(input)) {
    return err({ code: 'INVALID_DOCUMENT', issues: ['document : champ absent de la version 3'] });
  }
  return ok({ ...input, schemaVersion: 4 });
}

function isBrandDocument(input: unknown): input is BrandDocument {
  return BrandDocumentSchema.safeParse(input).success;
}

export function migrate(input: unknown): Result<BrandDocument, MigrationError> {
  try {
    if (typeof input !== 'object' || input === null || !Object.hasOwn(input, 'schemaVersion')) {
      return err({ code: 'INVALID_DOCUMENT', issues: ['schemaVersion manquant'] });
    }
    const header = VersionHeaderSchema.safeParse(input);
    if (!header.success) {
      return err({ code: 'INVALID_DOCUMENT', issues: ['schemaVersion manquant'] });
    }

    const version: unknown = header.data.schemaVersion;
    if (
      typeof version !== 'number' ||
      !Number.isInteger(version) ||
      version < 1 ||
      version > CURRENT_SCHEMA_VERSION
    ) {
      return err({ code: 'UNKNOWN_SCHEMA_VERSION', version });
    }

    let body: object = input;
    if (version === 1) {
      const step = from1(input);
      if (!step.ok) {
        return step;
      }
      body = step.value;
    }
    if (version <= 2) {
      const step = from2(body);
      if (!step.ok) {
        return step;
      }
      body = step.value;
    }
    if (version <= 3) {
      const step = from3(body);
      if (!step.ok) {
        return step;
      }
      body = step.value;
    }

    if (isBrandDocument(body)) {
      return ok(body);
    }

    const document = BrandDocumentSchema.safeParse(body);
    if (!document.success) {
      const issues = document.error.issues.map((issue) => {
        const path = issue.path.map(String).join('.');
        return `${path || 'document'} : ${issue.message}`;
      });
      return err({ code: 'INVALID_DOCUMENT', issues });
    }

    return ok(document.data);
  } catch {
    return err({ code: 'INVALID_DOCUMENT', issues: ['document invalide'] });
  }
}
