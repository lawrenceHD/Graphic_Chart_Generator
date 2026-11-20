import { describe, expect, it } from 'vitest';
import { askCopilot } from './copilot-client';

const ID = '3f1b1c7e-6a0e-4a53-9a4e-0d6a2a8f6a11';
const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const bodyOf = (init: RequestInit | undefined): string => {
  const body = init?.body;
  if (typeof body !== 'string') throw new Error('expected a JSON string body');
  return body;
};

const SET_PRIMARY = {
  type: 'SetColorToken',
  token: 'primary',
  hex: '#1F6F5C',
  source: 'user',
  expect: '#000000',
};

describe('askCopilot', () => {
  it('posts the message and the selected page, and returns the validated answer', async () => {
    const calls: { url: string; init: RequestInit | undefined }[] = [];
    const answer = await askCopilot(
      (url, init) => {
        calls.push({ url, init });
        return Promise.resolve(json(200, { reply: 'Voilà.', commands: [SET_PRIMARY] }));
      },
      ID,
      { message: 'un vert plus profond', selectedPageId: 'page-1' },
    );
    expect(answer.kind).toBe('answer');
    if (answer.kind !== 'answer') return;
    expect(answer.reply).toBe('Voilà.');
    expect(answer.commands).toHaveLength(1);
    expect(calls[0]?.url).toBe(`/api/v1/projects/${ID}/copilot`);
    expect(calls[0]?.init?.method).toBe('POST');
    expect(JSON.parse(bodyOf(calls[0]?.init))).toEqual({
      message: 'un vert plus profond',
      selectedPageId: 'page-1',
    });
  });

  it('omits selectedPageId when no page is selected', async () => {
    let body = '';
    await askCopilot(
      (_url, init) => {
        body = bodyOf(init);
        return Promise.resolve(json(200, { reply: 'ok', commands: [] }));
      },
      ID,
      { message: 'bonjour' },
    );
    expect(JSON.parse(body)).toEqual({ message: 'bonjour' });
  });

  it('rejects an answer whose command is not a valid Command', async () => {
    const answer = await askCopilot(
      () => Promise.resolve(json(200, { reply: 'x', commands: [{ type: 'DropEverything' }] })),
      ID,
      { message: 'x' },
    );
    expect(answer).toEqual({ kind: 'invalid' });
  });

  it('rejects a malformed body', async () => {
    const answer = await askCopilot(() => Promise.resolve(json(200, { nope: 1 })), ID, {
      message: 'x',
    });
    expect(answer).toEqual({ kind: 'invalid' });
  });

  it.each([
    [503, { code: 'COPILOT_UNAVAILABLE' }, 'unavailable'],
    [429, { code: 'RATE_LIMITED' }, 'rate-limited'],
    [401, { code: 'UNAUTHENTICATED' }, 'account-required'],
    [403, { code: 'FORBIDDEN' }, 'account-required'],
    [500, { code: 'INTERNAL' }, 'error'],
    [400, { code: 'VALIDATION' }, 'error'],
  ])('maps HTTP %i to %s', async (status, body, kind) => {
    const answer = await askCopilot(() => Promise.resolve(json(status, body)), ID, {
      message: 'x',
    });
    expect(answer.kind).toBe(kind);
  });

  it('treats a 503 without the expected code as unavailable too', async () => {
    const answer = await askCopilot(() => Promise.resolve(new Response('', { status: 503 })), ID, {
      message: 'x',
    });
    expect(answer.kind).toBe('unavailable');
  });

  it('treats a network failure as unavailable', async () => {
    const answer = await askCopilot(() => Promise.reject(new TypeError('Failed to fetch')), ID, {
      message: 'x',
    });
    expect(answer.kind).toBe('unavailable');
  });

  it('refuses an empty or over-long message without calling the server', async () => {
    let called = 0;
    const fetcher = (): Promise<Response> => {
      called += 1;
      return Promise.resolve(json(200, { reply: 'x', commands: [] }));
    };
    expect(await askCopilot(fetcher, ID, { message: '   ' })).toEqual({ kind: 'invalid' });
    expect(await askCopilot(fetcher, ID, { message: 'a'.repeat(1001) })).toEqual({
      kind: 'invalid',
    });
    expect(called).toBe(0);
  });
});
