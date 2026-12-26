import type { ReactNode, CSSProperties } from 'react';
import type { SheetContext } from './sheet';
import type { SheetLanguage } from './sheet-words';

export type Renderer = (props: { readonly context: SheetContext }) => ReactNode;

/** A percentage as the language of the document writes it: « 25 % » (no line break), “25%”. */
export const percent = (value: number, language: SheetLanguage): string =>
  `${String(value)}${language === 'fr' ? '\u00a0' : ''}%`;

export const hairline = (ink: string): CSSProperties => ({
  borderColor: `color-mix(in oklch, ${ink} 14%, transparent)`,
});
