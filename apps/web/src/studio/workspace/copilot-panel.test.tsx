// @vitest-environment jsdom
import type { Command } from '@app/document';
import { cleanup, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { demoFor } from '../../landing/demo';
import { frMessages, renderFr } from '../intl-test-utils';
import type { Timeline } from '../timeline';
import { CopilotPanel } from './copilot-panel';

const { document: DOCUMENT } = demoFor('la-meza');
const done = { state: 'done' } as const;
const TIMELINE: Timeline = { steps: [done, done, done, done], seq: 3, warnings: [] };
const ID = '3f1b1c7e-6a0e-4a53-9a4e-0d6a2a8f6a11';

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const PRIMARY = {
  type: 'SetColorToken',
  token: 'primary',
  hex: '#1F6F5C',
  source: 'user',
  expect: DOCUMENT.tokens.colors.primary.hex,
} as const;

function show(
  fetcher: (url: string, init?: RequestInit) => Promise<Response>,
  onRun: (commands: readonly Command[]) => Promise<boolean> = () => Promise.resolve(true),
) {
  renderFr(
    <CopilotPanel
      projectId={ID}
      fetcher={fetcher}
      phase="ready"
      timeline={TIMELINE}
      journal={[]}
      document={DOCUMENT}
      brief={null}
      selectedPageId={null}
      busy={false}
      onRun={onRun}
      onRetry={() => undefined}
    />,
  );
}

async function ask(text: string): Promise<void> {
  await userEvent.type(screen.getByRole('textbox'), text);
  await userEvent.click(screen.getByRole('button', { name: frMessages.workspace.send }));
}

beforeEach(() => {
  // jsdom has no layout: the thread scrolls itself on each message.
  Element.prototype.scrollTo = () => undefined;
});
afterEach(cleanup);

describe('copilot panel talking to the server copilot', () => {
  it('keeps a simple request local and never calls the server', async () => {
    const fetcher = vi.fn(() => Promise.resolve(json(200, { reply: 'x', commands: [] })));
    const onRun = vi.fn<(commands: readonly Command[]) => Promise<boolean>>(() =>
      Promise.resolve(true),
    );
    show(fetcher, onRun);
    await ask('accent #1f6f5c');
    await waitFor(() => {
      expect(onRun).toHaveBeenCalledTimes(1);
    });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('sends what the local reader does not understand, then shows the reply and runs each command in order', async () => {
    const second = { ...PRIMARY, token: 'accent', expect: DOCUMENT.tokens.colors.accent.hex };
    const fetcher = vi.fn(() =>
      Promise.resolve(json(200, { reply: 'Un vert plus profond.', commands: [PRIMARY, second] })),
    );
    const onRun = vi.fn<(commands: readonly Command[]) => Promise<boolean>>(() =>
      Promise.resolve(true),
    );
    show(fetcher, onRun);
    await ask('donne-lui un côté plus premium');
    expect(await screen.findByText('Un vert plus profond.')).toBeTruthy();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(onRun.mock.calls.map(([commands]) => commands.length)).toEqual([1, 1]);
    expect(onRun.mock.calls[0]?.[0][0]).toMatchObject({ token: 'primary' });
    expect(onRun.mock.calls[1]?.[0][0]).toMatchObject({ token: 'accent' });
  });

  it('stops at the first refused command and says how many were applied', async () => {
    const second = { ...PRIMARY, token: 'accent' };
    const fetcher = () =>
      Promise.resolve(
        json(200, { reply: 'Je change tout.', commands: [PRIMARY, second, PRIMARY] }),
      );
    const onRun = vi
      .fn<(commands: readonly Command[]) => Promise<boolean>>()
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);
    show(fetcher, onRun);
    await ask('refais tout');
    expect(await screen.findByText(/1 modification\(s\) sur 3/u)).toBeTruthy();
    expect(onRun).toHaveBeenCalledTimes(2);
  });

  it('falls back to the local answer with an offline mention on 503', async () => {
    show(() => Promise.resolve(json(503, { code: 'COPILOT_UNAVAILABLE' })));
    await ask('donne-lui un côté plus premium');
    expect(await screen.findByText(frMessages.workspace.copilotOffline)).toBeTruthy();
    expect(screen.getByText(frMessages.workspace.unknown)).toBeTruthy();
  });

  it('falls back the same way when the network fails', async () => {
    show(() => Promise.reject(new TypeError('Failed to fetch')));
    await ask('quelque chose');
    expect(await screen.findByText(frMessages.workspace.copilotOffline)).toBeTruthy();
  });

  it('says to wait on 429', async () => {
    show(() => Promise.resolve(json(429, { code: 'RATE_LIMITED' })));
    await ask('quelque chose');
    expect(await screen.findByText(frMessages.workspace.copilotRateLimited)).toBeTruthy();
    expect(screen.queryByText(frMessages.workspace.unknown)).toBeNull();
  });

  it.each([401, 403])('invites to create an account on %i', async (status) => {
    show(() => Promise.resolve(json(status, { code: 'FORBIDDEN' })));
    await ask('quelque chose');
    expect(await screen.findByText(frMessages.workspace.copilotAccountRequired)).toBeTruthy();
    expect(screen.queryByText(frMessages.workspace.unknown)).toBeNull();
  });

  it('says it could not answer on an unexpected answer, never "I do not know how"', async () => {
    show(() => Promise.resolve(json(200, { nope: true })));
    await ask('quelque chose');
    expect(await screen.findByText(frMessages.workspace.copilotError)).toBeTruthy();
    expect(screen.queryByText(frMessages.workspace.unknown)).toBeNull();
  });

  it('shows a reply without commands as a plain answer', async () => {
    const onRun = vi.fn<(commands: readonly Command[]) => Promise<boolean>>(() =>
      Promise.resolve(true),
    );
    show(
      () => Promise.resolve(json(200, { reply: 'Votre accent est le doré.', commands: [] })),
      onRun,
    );
    await ask('quel est mon accent ?');
    expect(await screen.findByText('Votre accent est le doré.')).toBeTruthy();
    expect(onRun).not.toHaveBeenCalled();
  });

  it('renders the reply as text, not as markup', async () => {
    show(() => Promise.resolve(json(200, { reply: '<img src=x onerror=alert(1)>', commands: [] })));
    await ask('quelque chose');
    expect(await screen.findByText('<img src=x onerror=alert(1)>')).toBeTruthy();
    expect(document.querySelector('img')).toBeNull();
  });
});
