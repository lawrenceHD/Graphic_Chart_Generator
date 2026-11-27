import { MAX_LOGO_CHARS, MAX_TOKENS_CHARS } from './charter.js';
import type { Locale, SyncWarning, UiMessage } from './protocol.js';
import { isFileTooLarge } from './protocol.js';
import { uiTextFor } from './ui-messages.js';

// Plugin iframe: reads the files the designer picks and hands their text to the sandbox. Every text is
// written with textContent, never as HTML.
const locale: Locale = navigator.language.toLowerCase().startsWith('fr') ? 'fr' : 'en';
const copy = uiTextFor(locale);
document.documentElement.lang = locale;

function element<T extends HTMLElement>(id: string, kind: new () => T): T {
  const found = document.getElementById(id);
  if (!(found instanceof kind)) throw new Error(`Missing #${id} in ui.html`);
  return found;
}

const form = element('charta-form', HTMLFormElement);
const tokensInput = element('charta-tokens', HTMLInputElement);
const logoInput = element('charta-logo', HTMLInputElement);
const submit = element('charta-submit', HTMLButtonElement);
const status = element('charta-status', HTMLElement);
const warnings = element('charta-warnings', HTMLUListElement);

element('charta-title', HTMLElement).textContent = copy.title;
element('charta-intro', HTMLElement).textContent = copy.intro;
element('charta-tokens-label', HTMLElement).textContent = copy.tokens;
element('charta-logo-label', HTMLElement).textContent = copy.logo;
submit.textContent = copy.submit;

const send = (message: UiMessage): void => {
  parent.postMessage({ pluginMessage: message }, '*');
};

function show(text: string, items: readonly string[] = []): void {
  status.textContent = text;
  warnings.replaceChildren(
    ...items.map((item) => {
      const li = document.createElement('li');
      li.textContent = item;
      return li;
    }),
  );
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const tokens = tokensInput.files?.[0];
  if (tokens === undefined) {
    show(copy.error('TOKENS_REQUIRED'));
    return;
  }
  const logo = logoInput.files?.[0];
  if (isFileTooLarge(tokens.size, MAX_TOKENS_CHARS)) {
    show(copy.error('TOKENS_TOO_LARGE'));
    return;
  }
  if (logo !== undefined && isFileTooLarge(logo.size, MAX_LOGO_CHARS)) {
    show(copy.error('LOGO_TOO_LARGE'));
    return;
  }
  submit.disabled = true;
  show(copy.working);
  Promise.all([tokens.text(), logo === undefined ? null : logo.text()]).then(
    ([tokensText, logoText]) => {
      send({ type: 'sync', tokens: tokensText, logo: logoText, locale });
    },
    () => {
      submit.disabled = false;
      show(copy.error('TOKENS_NOT_JSON'));
    },
  );
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isWarning = (value: unknown): value is SyncWarning =>
  isRecord(value) &&
  (value.code === 'FONT_FALLBACK' ||
    value.code === 'LOGO_MISSING' ||
    value.code === 'LOGO_INVALID') &&
  typeof value.detail === 'string';

window.addEventListener('message', (event: MessageEvent<unknown>) => {
  const message = isRecord(event.data) ? event.data.pluginMessage : undefined;
  if (!isRecord(message)) return;
  submit.disabled = false;
  if (message.type === 'error' && typeof message.code === 'string') {
    const detail = typeof message.detail === 'string' ? message.detail : '';
    show(`${copy.error(message.code)} ${detail}`.trim());
    return;
  }
  const report = message.report;
  if (message.type !== 'done' || !isRecord(report)) return;
  const created = typeof report.created === 'number' ? report.created : 0;
  const updated = typeof report.updated === 'number' ? report.updated : 0;
  const list = Array.isArray(report.warnings) ? report.warnings.filter(isWarning) : [];
  show(copy.done(created, updated), list.map(copy.warning));
});
