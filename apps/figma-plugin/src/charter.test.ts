import { describe, expect, it } from 'vitest';
import { MAX_LOGO_CHARS, MAX_TOKENS_CHARS, parseCharter } from './charter.js';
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
    [' '.repeat(MAX_TOKENS_CHARS + 1), 'TOKENS_TOO_LARGE'],
  ])('rejects invalid tokens (%#)', (text, code) => {
    expect(parseCharter(text, null)).toEqual({ ok: false, error: code });
  });

  it('rejects a logo that is not an SVG document or is too large', () => {
    expect(parseCharter(studioTokensText(), '<html><svg></svg></html>')).toEqual({
      ok: false,
      error: 'LOGO_NOT_SVG',
    });
    const huge = `<svg>${' '.repeat(MAX_LOGO_CHARS)}</svg>`;
    expect(parseCharter(studioTokensText(), huge)).toEqual({ ok: false, error: 'LOGO_TOO_LARGE' });
  });

  it('caps the logo at about 500 kB of text', () => {
    expect(MAX_LOGO_CHARS).toBe(500_000);
  });

  const svg = (inner: string): string =>
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">${inner}</svg>`;

  it.each([
    ['a script', svg('<script>alert(1)</script>')],
    ['a script in upper case', svg('<SCRIPT src="x.js"/>')],
    ['a foreignObject', svg('<foreignObject><div>x</div></foreignObject>')],
    ['an entity', `<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY x "y">]>${svg('')}`],
    ['a remote href', svg('<image href="https://evil.example/p.png"/>')],
    ['a remote xlink:href', svg("<use xlink:href='http://evil.example/s.svg#a'/>")],
    ['a data href', svg('<image href="data:image/svg+xml;base64,AAAA"/>')],
    ['a javascript href', svg('<a href = "javascript:alert(1)"><rect/></a>')],
    ['an unquoted href', svg('<image href=//evil.example/p.png />')],
  ])('rejects a logo with %s', (_label, trapped) => {
    expect(parseCharter(studioTokensText(), trapped)).toEqual({
      ok: false,
      error: 'LOGO_UNSAFE',
    });
  });

  it('accepts local references inside the logo', () => {
    const local = svg(
      '<defs><linearGradient id="g"/></defs><use href="#g"/><rect xlink:href="#g"/>',
    );
    expect(parseCharter(studioTokensText(), local)).toMatchObject({ ok: true });
  });
});
