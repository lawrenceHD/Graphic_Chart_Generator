import { hexToRgb } from './color.js';

// Boundary of the plugin: the DTCG file the studio exports (`dtcgTokens()`, apps/web) and the logo SVG,
// both picked by the designer, so untrusted. Hand-written guards stand in for Zod, which this package
// cannot resolve without a workspace entry (see P-005 §8).
export const MAX_TOKENS_CHARS = 1_000_000;
export const MAX_LOGO_CHARS = 500_000;
const MAX_COLORS = 32;
const MAX_NAME = 80;
const KEY = /^[a-z0-9][a-z0-9-]{0,39}$/u;

export type Result<T, E> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };

export type CharterError =
  | 'TOKENS_TOO_LARGE'
  | 'TOKENS_NOT_JSON'
  | 'TOKENS_NOT_CHARTA'
  | 'COLOR_INVALID'
  | 'FONT_MISSING'
  | 'LOGO_TOO_LARGE'
  | 'LOGO_NOT_SVG'
  | 'LOGO_UNSAFE';

export interface CharterColor {
  readonly key: string;
  readonly hex: string;
  readonly rgb: RGB;
}

export interface Charter {
  readonly slug: string;
  readonly name: string;
  readonly colors: readonly CharterColor[];
  readonly scale: readonly CharterColor[];
  readonly fonts: { readonly display: string; readonly text: string };
  readonly logo: {
    readonly svg: string | null;
    readonly clearSpace: number | null;
    readonly minSizePx: number | null;
  };
}

type Json = Record<string, unknown>;
const isRecord = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const fail = <T>(error: CharterError): Result<T, CharterError> => ({ ok: false, error });

/** Control and bidirectional-override characters could disguise a name in the Figma layer list. */
const clean = (text: string): string =>
  text
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .trim()
    .slice(0, MAX_NAME);

export function slugOf(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-|-$/gu, '');
  return slug === '' ? 'charta' : slug;
}

function brandName(description: unknown): string {
  if (typeof description !== 'string') return 'Charta';
  const cut = description.lastIndexOf(' — ');
  const name = clean(cut === -1 ? description : description.slice(0, cut));
  return name === '' ? 'Charta' : name;
}

function tokenValue(token: unknown, type: string): unknown {
  return isRecord(token) && token.$type === type ? token.$value : undefined;
}

function readColors(group: Json, skip: string): Result<CharterColor[], CharterError> {
  const colors: CharterColor[] = [];
  for (const [key, token] of Object.entries(group)) {
    if (key === skip) continue;
    const value = tokenValue(token, 'color');
    const rgb = typeof value === 'string' ? hexToRgb(value) : null;
    if (!KEY.test(key) || rgb === null || typeof value !== 'string') return fail('COLOR_INVALID');
    colors.push({ key, hex: value.toLowerCase(), rgb });
  }
  return colors.length > MAX_COLORS ? fail('COLOR_INVALID') : { ok: true, value: colors };
}

function readFont(group: unknown, key: string): string | null {
  const value = isRecord(group) ? tokenValue(group[key], 'fontFamily') : undefined;
  if (typeof value !== 'string') return null;
  const family = clean(value);
  return family === '' ? null : family;
}

function readLogoRules(group: unknown): { clearSpace: number | null; minSizePx: number | null } {
  if (!isRecord(group)) return { clearSpace: null, minSizePx: null };
  const clear = tokenValue(group['clear-space'], 'number');
  const min = tokenValue(group['min-size'], 'dimension');
  const px = typeof min === 'string' ? /^(\d{1,4}(?:\.\d+)?)px$/u.exec(min) : null;
  return {
    clearSpace: typeof clear === 'number' && Number.isFinite(clear) && clear >= 0 ? clear : null,
    minSizePx: px?.[1] === undefined ? null : Number(px[1]),
  };
}

function readLogo(svg: string | null): Result<string | null, CharterError> {
  if (svg === null) return { ok: true, value: null };
  if (svg.length > MAX_LOGO_CHARS) return fail('LOGO_TOO_LARGE');
  // The root element must be <svg>, after an optional XML prolog, comments or doctype.
  const body = svg.replace(
    /^﻿?\s*(?:<\?xml[^>]*\?>\s*|<!--[\s\S]*?-->\s*|<!DOCTYPE[^>]*>\s*)*/iu,
    '',
  );
  if (!isSafeSvg(svg)) return fail('LOGO_UNSAFE');
  return /^<svg[\s>]/iu.test(body) ? { ok: true, value: svg } : fail('LOGO_NOT_SVG');
}

// A logo needs none of these: scripts, embedded HTML, XML entities (expansion attacks) or links that
// leave the file. Refused outright rather than cleaned, the studio export never contains them.
const FORBIDDEN_MARKUP = /<(?:script|foreignObject)[\s/>]|<!ENTITY/iu;
const HREF = /(?:^|[\s"'/])(?:[\w.-]+:)?href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/giu;

function isSafeSvg(svg: string): boolean {
  if (FORBIDDEN_MARKUP.test(svg)) return false;
  for (const match of svg.matchAll(HREF)) {
    const target = (match[1] ?? match[2] ?? match[3] ?? '').trim();
    if (!target.startsWith('#')) return false;
  }
  return true;
}

export function parseCharter(
  tokensText: string,
  logoSvg: string | null,
): Result<Charter, CharterError> {
  if (tokensText.length > MAX_TOKENS_CHARS) return fail('TOKENS_TOO_LARGE');
  let data: unknown;
  try {
    // Editors on Windows often save with a byte order mark, which JSON.parse refuses.
    data = JSON.parse(tokensText.replace(/^﻿/u, ''));
  } catch {
    return fail('TOKENS_NOT_JSON');
  }
  if (!isRecord(data) || !isRecord(data.color)) return fail('TOKENS_NOT_CHARTA');
  const colors = readColors(data.color, 'primary-scale');
  if (!colors.ok) return colors;
  if (colors.value.length === 0) return fail('TOKENS_NOT_CHARTA');
  const scaleGroup = data.color['primary-scale'];
  const scale = isRecord(scaleGroup)
    ? readColors(scaleGroup, '')
    : { ok: true as const, value: [] };
  if (!scale.ok) return scale;
  const display = readFont(data.font, 'display');
  const text = readFont(data.font, 'text');
  if (display === null || text === null) return fail('FONT_MISSING');
  const logo = readLogo(logoSvg);
  if (!logo.ok) return logo;
  const name = brandName(data.$description);
  return {
    ok: true,
    value: {
      slug: slugOf(name),
      name,
      colors: colors.value,
      scale: scale.value,
      fonts: { display, text },
      logo: { svg: logo.value, ...readLogoRules(data.logo) },
    },
  };
}
