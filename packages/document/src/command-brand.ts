import { err } from '@app/kernel';
import type { Command } from './command-schema.js';
import {
  expectationFailed,
  expectationFails,
  type OperationResult,
  success,
} from './command-internal.js';
import type { BrandDocument, ColorToken } from './schema.js';

type BrandCommand = Extract<
  Command,
  { readonly type: 'SetColorToken' | 'SetTypographyPairing' | 'SetBrandField' | 'SetLogoRules' }
>;

export function applyBrandCommand(document: BrandDocument, command: BrandCommand): OperationResult {
  switch (command.type) {
    case 'SetColorToken': {
      const previous = document.tokens.colors[command.token];
      if (expectationFails(command.expect, previous.hex)) {
        return expectationFailed();
      }
      // ADR-048: an edit by the user makes the colour the user's; a share is kept only when given.
      const origin = command.origin ?? (command.source === 'user' ? 'user' : undefined);
      const written: ColorToken = {
        hex: command.hex,
        source: command.source,
        ...(command.share === undefined ? {} : { share: command.share }),
        ...(origin === undefined ? {} : { origin }),
      };
      const colors = { ...document.tokens.colors, [command.token]: written };
      return success(
        { ...document, tokens: { ...document.tokens, colors } },
        {
          type: 'SetColorToken',
          token: command.token,
          hex: previous.hex,
          source: previous.source,
          ...(previous.share === undefined ? {} : { share: previous.share }),
          ...(previous.origin === undefined ? {} : { origin: previous.origin }),
          expect: command.hex,
        },
      );
    }
    case 'SetTypographyPairing': {
      const previous = document.tokens.typography;
      if (expectationFails(command.expect, previous.pairingId)) {
        return expectationFailed();
      }
      const written = { pairingId: command.pairingId };
      // Replacing open families by a pairing is undone by restoring the families whole (ADR-047).
      return success(
        { ...document, tokens: { ...document.tokens, typography: written } },
        'heading' in previous
          ? { type: 'SetTypography', typography: previous, expect: written }
          : {
              type: 'SetTypographyPairing',
              pairingId: previous.pairingId,
              expect: command.pairingId,
            },
      );
    }
    case 'SetBrandField':
      return applyBrandField(document, command);
    case 'SetLogoRules':
      return applyLogoRules(document, command);
  }
}

function applyBrandField(
  document: BrandDocument,
  command: Extract<Command, { readonly type: 'SetBrandField' }>,
): OperationResult {
  if (expectationFails(command.expect, document.brand[command.field])) {
    return expectationFailed();
  }
  // One branch per field keeps each value paired with its own schema type.
  switch (command.field) {
    case 'name':
      return success(
        { ...document, brand: { ...document.brand, name: command.value } },
        { type: 'SetBrandField', field: 'name', value: document.brand.name, expect: command.value },
      );
    case 'mission':
      return success(
        { ...document, brand: { ...document.brand, mission: command.value } },
        {
          type: 'SetBrandField',
          field: 'mission',
          value: document.brand.mission,
          expect: command.value,
        },
      );
    case 'vision':
      return success(
        { ...document, brand: { ...document.brand, vision: command.value } },
        {
          type: 'SetBrandField',
          field: 'vision',
          value: document.brand.vision,
          expect: command.value,
        },
      );
    case 'values':
      return success(
        { ...document, brand: { ...document.brand, values: command.value } },
        {
          type: 'SetBrandField',
          field: 'values',
          value: document.brand.values,
          expect: command.value,
        },
      );
    case 'archetype':
      return success(
        { ...document, brand: { ...document.brand, archetype: command.value } },
        {
          type: 'SetBrandField',
          field: 'archetype',
          value: document.brand.archetype,
          expect: command.value,
        },
      );
    case 'tagline': {
      // null removes the field, so that an empty tagline never stands for a real one.
      const { tagline: previous, ...rest } = document.brand;
      const brand = command.value === null ? rest : { ...rest, tagline: command.value };
      return success(
        { ...document, brand },
        { type: 'SetBrandField', field: 'tagline', value: previous ?? null, expect: command.value },
      );
    }
    case 'contact': {
      const { contact: previous, ...rest } = document.brand;
      const brand = command.value === null ? rest : { ...rest, contact: command.value };
      return success(
        { ...document, brand },
        { type: 'SetBrandField', field: 'contact', value: previous ?? null, expect: command.value },
      );
    }
  }
}

function applyLogoRules(
  document: BrandDocument,
  command: Extract<Command, { readonly type: 'SetLogoRules' }>,
): OperationResult {
  const valid =
    command.clearSpaceRatio >= 0.1 &&
    command.clearSpaceRatio <= 0.5 &&
    Number.isInteger(command.minSizePx) &&
    command.minSizePx >= 8 &&
    command.minSizePx <= 512 &&
    command.minSizeMm >= 2 &&
    command.minSizeMm <= 100;
  if (!valid) {
    return err({ code: 'VALUE_OUT_OF_RANGE' });
  }
  const previous = document.tokens.logo;
  if (expectationFails(command.expect, previous)) {
    return expectationFailed();
  }
  const logo = {
    clearSpaceRatio: command.clearSpaceRatio,
    minSizePx: command.minSizePx,
    minSizeMm: command.minSizeMm,
  };
  return success(
    { ...document, tokens: { ...document.tokens, logo } },
    { type: 'SetLogoRules', ...previous, expect: logo },
  );
}
