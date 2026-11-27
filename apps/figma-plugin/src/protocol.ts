import { MAX_LOGO_CHARS, MAX_TOKENS_CHARS } from './charter.js';

// Messages between the plugin iframe (ui.ts) and the sandbox (code.ts). The sandbox checks every message:
// the iframe is the less trusted side.
export type Locale = 'fr' | 'en';

export type UiMessage =
  | {
      readonly type: 'sync';
      readonly tokens: string;
      readonly logo: string | null;
      readonly locale: Locale;
    }
  | { readonly type: 'close' };

export type SyncWarningCode = 'FONT_FALLBACK' | 'LOGO_MISSING' | 'LOGO_INVALID';

export interface SyncWarning {
  readonly code: SyncWarningCode;
  /** Font family for FONT_FALLBACK, empty otherwise. */
  readonly detail: string;
}

export interface SyncReport {
  readonly created: number;
  readonly updated: number;
  readonly warnings: readonly SyncWarning[];
}

export type SandboxMessage =
  | { readonly type: 'done'; readonly report: SyncReport }
  | { readonly type: 'error'; readonly code: string; readonly detail: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const isLocale = (value: unknown): value is Locale => value === 'fr' || value === 'en';

/**
 * Checked in the iframe before `file.text()`, so a huge file is never read. UTF-8 spends at most
 * 3 bytes per UTF-16 code unit: a larger file cannot fit `maxChars`. The sandbox checks the exact length.
 */
export const isFileTooLarge = (bytes: number, maxChars: number): boolean => bytes > maxChars * 3;

export function parseUiMessage(raw: unknown): UiMessage | null {
  if (!isRecord(raw)) return null;
  if (raw.type === 'close') return { type: 'close' };
  if (raw.type !== 'sync') return null;
  const { tokens, logo, locale } = raw;
  if (typeof tokens !== 'string' || tokens.length > MAX_TOKENS_CHARS) return null;
  if (logo !== null && (typeof logo !== 'string' || logo.length > MAX_LOGO_CHARS)) return null;
  if (!isLocale(locale)) return null;
  return { type: 'sync', tokens, logo, locale };
}
