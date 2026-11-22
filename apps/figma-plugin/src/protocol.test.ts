import { describe, expect, it } from 'vitest';
import { MAX_LOGO_CHARS, MAX_TOKENS_CHARS } from './charter.js';
import { isFileTooLarge, parseUiMessage } from './protocol.js';

describe('isFileTooLarge', () => {
  it('refuses before reading a file that cannot fit the text limit', () => {
    // UTF-8 spends at most 3 bytes per UTF-16 code unit, so beyond 3 × the limit the text is too long.
    expect(isFileTooLarge(MAX_LOGO_CHARS * 3 + 1, MAX_LOGO_CHARS)).toBe(true);
    expect(isFileTooLarge(MAX_LOGO_CHARS * 3, MAX_LOGO_CHARS)).toBe(false);
    expect(isFileTooLarge(0, MAX_TOKENS_CHARS)).toBe(false);
  });
});

describe('parseUiMessage', () => {
  it('accepts a sync request with or without a logo', () => {
    expect(parseUiMessage({ type: 'sync', tokens: '{}', logo: '<svg/>', locale: 'en' })).toEqual({
      type: 'sync',
      tokens: '{}',
      logo: '<svg/>',
      locale: 'en',
    });
    expect(parseUiMessage({ type: 'sync', tokens: '{}', logo: null, locale: 'fr' })).toMatchObject({
      logo: null,
    });
    expect(parseUiMessage({ type: 'close' })).toEqual({ type: 'close' });
  });

  it.each([
    null,
    'sync',
    { type: 'delete' },
    { type: 'sync', tokens: 1, logo: null, locale: 'fr' },
    { type: 'sync', tokens: '{}', logo: null, locale: 'de' },
    { type: 'sync', tokens: '{}', logo: 3, locale: 'fr' },
    { type: 'sync', tokens: 'x'.repeat(MAX_TOKENS_CHARS + 1), logo: null, locale: 'fr' },
    { type: 'sync', tokens: '{}', logo: 'x'.repeat(MAX_LOGO_CHARS + 1), locale: 'fr' },
  ])('rejects %#', (message) => {
    expect(parseUiMessage(message)).toBeNull();
  });
});
