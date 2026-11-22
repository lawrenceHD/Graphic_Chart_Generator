import { describe, expect, it } from 'vitest';
import { MAX_LOGO_BYTES, MAX_TOKENS_BYTES, parseCharter } from './charter.js';
import { LOGO_SVG, STUDIO_TOKENS, studioTokensText } from './testing/studio-tokens.js';

const withTokens = (patch: Record<string, unknown>): string =>
  JSON.stringify({ ...STUDIO_TOKENS, ...patch });

describe('parseCharter', () => {
  it('reads the studio DTCG export into a charter', () => {
    const result = parseCharter(studioTokensText(), LOGO_SVG);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const charter = result.value;
    expect(charter.name).toBe('Maison Ébène');
    expect(charter.slug).toBe('maison-ebene');
    expect(charter.colors.map((color) => color.key)).toEqual([
      'primary',
      'accent',
      'neutral-light',
      'neutral-dark',
    ]);
    expect(charter.colors[0]?.rgb).toEqual({ r: 0.2, g: 0.4, b: 0.6 });
    expect(charter.scale.map((step) => step.key)).toEqual(['50', '500', '900']);
    expect(charter.fonts).toEqual({ display: 'Fraunces', text: 'Inter' });
    expect(charter.logo).toEqual({ svg: LOGO_SVG, clearSpace: 0.25, minSizePx: 24 });
  });

  it('accepts a file saved with a byte order mark', () => {
    expect(parseCharter(`﻿${studioTokensText()}`, null)).toMatchObject({ ok: true });
  });

  it('keeps going without a logo or logo rules', () => {
    const result = parseCharter(withTokens({ logo: undefined }), null);
    expect(result).toMatchObject({
      ok: true,
      value: { logo: { svg: null, clearSpace: null, minSizePx: null } },
    });
  });

  it('falls back to a neutral name and strips control characters', () => {
    const unnamed = parseCharter(withTokens({ $description: undefined }), null);
    expect(unnamed).toMatchObject({ ok: true, value: { name: 'Charta', slug: 'charta' } });
    const hostile = parseCharter(withTokens({ $description: 'A\u0000B‮ — x' }), null);
    expect(hostile).toMatchObject({ ok: true, value: { name: 'AB' } });
  });

  it.each([
    ['not json', 'TOKENS_NOT_JSON'],
    ['[]', 'TOKENS_NOT_CHARTA'],
    [JSON.stringify({ font: STUDIO_TOKENS.font }), 'TOKENS_NOT_CHARTA'],
    [withTokens({ color: { primary: { $type: 'color', $value: 'red' } } }), 'COLOR_INVALID'],
    [withTokens({ color: { 'Bad Key!': { $type: 'color', $value: '#000000' } } }), 'COLOR_INVALID'],
    [withTokens({ font: { display: STUDIO_TOKENS.font.display } }), 'FONT_MISSING'],
    [' '.repeat(MAX_TOKENS_BYTES + 1), 'TOKENS_TOO_LARGE'],
  ])('rejects invalid tokens (%#)', (text, code) => {
    expect(parseCharter(text, null)).toEqual({ ok: false, error: code });
  });

  it('rejects a logo that is not an SVG document or is too large', () => {
    expect(parseCharter(studioTokensText(), '<html><svg></svg></html>')).toEqual({
      ok: false,
      error: 'LOGO_NOT_SVG',
    });
    const huge = `<svg>${' '.repeat(MAX_LOGO_BYTES)}</svg>`;
    expect(parseCharter(studioTokensText(), huge)).toEqual({ ok: false, error: 'LOGO_TOO_LARGE' });
  });
});
