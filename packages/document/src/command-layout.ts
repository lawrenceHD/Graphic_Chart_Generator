import { err } from '@app/kernel';
import type { Command } from './command-schema.js';
import {
  expectationFailed,
  expectationFails,
  type OperationResult,
  replacePage,
  success,
} from './command-internal.js';
import type { BrandDocument, Page } from './schema.js';
import { BlockOverrideSchema, isPageSlot, type BlockOverrides } from './slots.js';

type LayoutCommand = Extract<
  Command,
  { readonly type: 'SetBlockOverride' | 'SetPageFormat' | 'SetTypography' }
>;

export function applyLayoutCommand(
  document: BrandDocument,
  command: LayoutCommand,
): OperationResult {
  switch (command.type) {
    case 'SetBlockOverride':
      return applyBlockOverride(document, command);
    case 'SetPageFormat':
      return applyPageFormat(document, command);
    case 'SetTypography': {
      const previous = document.tokens.typography;
      if (expectationFails(command.expect, previous)) {
        return expectationFailed();
      }
      return success(
        { ...document, tokens: { ...document.tokens, typography: command.typography } },
        { type: 'SetTypography', typography: previous, expect: command.typography },
      );
    }
  }
}

function applyBlockOverride(
  document: BrandDocument,
  command: Extract<Command, { readonly type: 'SetBlockOverride' }>,
): OperationResult {
  const page = document.pages.find((entry) => entry.id === command.pageId);
  if (!page) {
    return err({ code: 'PAGE_NOT_FOUND' });
  }
  if (!isPageSlot(page.type, command.slot, page.kind)) {
    return err({ code: 'FIELD_NOT_ALLOWED' });
  }
  const value = command.value === null ? null : BlockOverrideSchema.safeParse(command.value);
  if (value !== null && !value.success) {
    return err({ code: 'VALUE_OUT_OF_RANGE' });
  }
  const { blocks: current, ...others } = page.overrides;
  const blocks = current ?? {};
  const previous = Object.hasOwn(blocks, command.slot) ? blocks[command.slot] : undefined;
  if (expectationFails(command.expect, previous)) {
    return expectationFailed();
  }
  const rest: BlockOverrides = Object.fromEntries(
    Object.entries(blocks).filter(([slot]) => slot !== command.slot),
  );
  const next: BlockOverrides = value === null ? rest : { ...rest, [command.slot]: value.data };
  const overrides: Page['overrides'] =
    Object.keys(next).length === 0 ? others : { ...others, blocks: next };
  return success(
    replacePage(document, page.id, (entry) => ({ ...entry, overrides })),
    {
      type: 'SetBlockOverride',
      pageId: page.id,
      slot: command.slot,
      value: previous ?? null,
      expect: value === null ? null : value.data,
    },
  );
}

function applyPageFormat(
  document: BrandDocument,
  command: Extract<Command, { readonly type: 'SetPageFormat' }>,
): OperationResult {
  const { pageId, format } = command;
  if (pageId === null) {
    const { format: previous, ...rest } = document;
    if (expectationFails(command.expect, previous)) {
      return expectationFailed();
    }
    return success(format === null ? rest : { ...rest, format }, {
      type: 'SetPageFormat',
      pageId: null,
      format: previous ?? null,
      expect: format,
    });
  }
  const page = document.pages.find((entry) => entry.id === pageId);
  if (!page) {
    return err({ code: 'PAGE_NOT_FOUND' });
  }
  const { format: previous, ...others } = page.overrides;
  if (expectationFails(command.expect, previous)) {
    return expectationFailed();
  }
  const overrides: Page['overrides'] = format === null ? others : { ...others, format };
  return success(
    replacePage(document, page.id, (entry) => ({ ...entry, overrides })),
    { type: 'SetPageFormat', pageId, format: previous ?? null, expect: format },
  );
}
