import { parseCharter } from './charter.js';
import type { SandboxMessage } from './protocol.js';
import { parseUiMessage } from './protocol.js';
import { syncCharter } from './sync.js';

// Figma sandbox entry: no network, no DOM. The designer picks the files in the iframe (ui.ts); every
// message is checked here before anything touches the document.
const post = (message: SandboxMessage): void => {
  figma.ui.postMessage(message);
};

async function handle(raw: unknown): Promise<void> {
  const message = parseUiMessage(raw);
  if (message === null) {
    post({ type: 'error', code: 'MESSAGE_INVALID', detail: '' });
    return;
  }
  if (message.type === 'close') {
    figma.closePlugin();
    return;
  }
  const charter = parseCharter(message.tokens, message.logo);
  if (!charter.ok) {
    post({ type: 'error', code: charter.error, detail: '' });
    return;
  }
  try {
    const outcome = await syncCharter(figma, charter.value, message.locale);
    await figma.setCurrentPageAsync(outcome.page);
    const { created, updated, warnings } = outcome;
    post({ type: 'done', report: { created, updated, warnings } });
  } catch (error) {
    // An API refusal mid-way leaves what was already written; the designer sees why and can rerun.
    post({
      type: 'error',
      code: 'SYNC_FAILED',
      detail: error instanceof Error ? error.message.slice(0, 300) : '',
    });
  }
}

figma.showUI(__html__, { width: 360, height: 480, themeColors: true });
figma.ui.onmessage = (raw: unknown) => {
  void handle(raw);
};
