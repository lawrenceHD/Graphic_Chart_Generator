import { createTranslator } from 'next-intl';
import type { ReactNode } from 'react';
import en from '../../../messages/charter.en.json' with { type: 'json' };
import fr from '../../../messages/charter.fr.json' with { type: 'json' };
import type { SheetLanguage } from './sheet-words';

// The words of the signature charter (ADR-049) live in messages/charter.*.json, FR and EN, and follow the
// language of the document, not the interface. A page title marks its one italic word with <em> (spec
// §4.3), rendered here as an element: the markup never reaches the page as text.

const TRANSLATORS = {
  fr: createTranslator({ locale: 'fr', messages: fr, namespace: 'charter' }),
  en: createTranslator({ locale: 'en', messages: en, namespace: 'charter' }),
} as const;

type Translator = (typeof TRANSLATORS)['fr'];
export type CharterKey = Parameters<Translator>[0];
type Values = Readonly<Record<string, string | number>>;

/**
 * The italic word. `font-synthesis: none` forbids the browser's slanted fake when the face has no italic;
 * the lighter weight keeps the word apart from the rest of the title even then (spec §4.3).
 */
const emphasis = (chunks: ReactNode) => (
  <em style={{ fontStyle: 'italic', fontSynthesis: 'none', fontWeight: 300 }}>{chunks}</em>
);

export interface CharterWords {
  readonly language: SheetLanguage;
  /** A title with its italic word. */
  readonly rich: (key: CharterKey, values?: Values) => ReactNode;
  /** The same title as plain text (labels, alternative text). */
  readonly plain: (key: CharterKey, values?: Values) => string;
  /** A message without markup. */
  readonly text: (key: CharterKey, values?: Values) => string;
}

export function charterWords(language: SheetLanguage): CharterWords {
  const t = TRANSLATORS[language];
  return {
    language,
    rich: (key, values = {}) => t.rich(key, { ...values, em: emphasis }),
    plain: (key, values = {}) => t.markup(key, { ...values, em: (chunks: string) => chunks }),
    text: (key, values = {}) => t(key, values),
  };
}
