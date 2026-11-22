import { describe, expect, it } from 'vitest';
import { MAX_LOGO_BYTES, MAX_TOKENS_BYTES } from './charter.js';
import { parseUiMessage } from './protocol.js';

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
    { type: 'sync', tokens: 'x'.repeat(MAX_TOKENS_BYTES + 1), logo: null, locale: 'fr' },
    { type: 'sync', tokens: '{}', logo: 'x'.repeat(MAX_LOGO_BYTES + 1), locale: 'fr' },
  ])('rejects %#', (message) => {
    expect(parseUiMessage(message)).toBeNull();
  });
});
