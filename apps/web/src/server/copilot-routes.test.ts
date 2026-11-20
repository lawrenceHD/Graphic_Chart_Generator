import { randomBytes } from 'node:crypto';
import type { GeminiTransport } from '@app/ai';
import type { Actor } from '@app/contracts';
import { documents, guestSessions, projects, user, workspaceMembers, workspaces } from '@app/db';
import { createTestDatabase, integrationDatabaseUrl, type TestDatabase } from '@app/db/testing';
import { makeDocument } from '@app/document/testing';
import { err, ok, uuidV7 } from '@app/kernel';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { copilotAi, copilotHandlers, type CopilotLogEntry } from './copilot-routes';
import { summarizeDocument } from './copilot-service';
import type { RateLimiter } from './rate-limiter';

const adminUrl = integrationDatabaseUrl();
const APP_URL = 'http://localhost:3000';
const id = (): string => uuidV7(Date.now(), randomBytes(10));

const geminiAnswer = (json: unknown) => ({
  candidates: [{ content: { parts: [{ text: JSON.stringify(json) }] } }],
  usageMetadata: { promptTokenCount: 1200, candidatesTokenCount: 80 },
});

describe('summarizeDocument', () => {
  it('lists colours, pairing and pages in order with their editable text fields only', () => {
    const summary = summarizeDocument(makeDocument());
    expect(summary.colors.map((color) => color.role)).toEqual([
      'primary',
      'accent',
      'neutralLight',
      'neutralDark',
    ]);
    const cover = summary.pages.find((page) => page.id === 'page-cover');
    expect(cover?.textFields).toEqual(['subtitle']);
    const mockup = summary.pages.find((page) => page.id === 'page-mockup');
    expect(mockup?.textFields).toEqual(['caption']);
  });
});

describe('copilotAi', () => {
  it('is null for the placeholders of .env.example', () => {
    const fetcher = () => Promise.resolve(new Response('{}'));
    expect(copilotAi({ AI_API_KEY: 'replace-me', AI_MODEL: 'gemini-x' }, fetcher)).toBeNull();
    expect(copilotAi({ AI_API_KEY: 'k', AI_MODEL: 'development' }, fetcher)).toBeNull();
    expect(copilotAi({ AI_API_KEY: 'real-key', AI_MODEL: 'gemini-x' }, fetcher)?.model).toBe(
      'gemini-x',
    );
  });
});

describe.runIf(adminUrl !== '')('POST /projects/:id/copilot', () => {
  let test: TestDatabase;
  const projectId = id();
  const guestProjectId = id();
  const actors: Record<string, Actor> = {};
  const logs: CopilotLogEntry[] = [];
  let next: Awaited<ReturnType<GeminiTransport>> = ok({});
  let waitSeconds = 0;
  const limiter: RateLimiter = { hit: () => Promise.resolve(waitSeconds) };
  const transport: GeminiTransport = () => Promise.resolve(next);

  beforeAll(async () => {
    test = await createTestDatabase(adminUrl);
    const { orm } = test.database;
    for (const name of ['owner', 'viewer', 'unverified', 'stranger']) {
      const userId = id();
      await orm.insert(user).values({ id: userId, name, email: `${userId}@example.invalid` });
      actors[name] = { kind: 'user', userId, emailVerified: name !== 'unverified' };
    }
    const userIdOf = (name: string) => {
      const actor = actors[name];
      return actor?.kind === 'user' ? actor.userId : '';
    };
    const workspaceId = id();
    await orm
      .insert(workspaces)
      .values({ id: workspaceId, name: 'W', ownerUserId: userIdOf('owner') });
    await orm.insert(workspaceMembers).values([
      { workspaceId, userId: userIdOf('owner'), role: 'owner' },
      { workspaceId, userId: userIdOf('viewer'), role: 'viewer' },
      { workspaceId, userId: userIdOf('unverified'), role: 'editor' },
    ]);
    await orm.insert(projects).values({ id: projectId, title: 'P', workspaceId });
    const guestId = id();
    await orm
      .insert(guestSessions)
      .values({ id: guestId, tokenHash: guestId, expiresAt: new Date(Date.now() + 3_600_000) });
    actors.guest = { kind: 'guest', guestSessionId: guestId };
    await orm.insert(projects).values({ id: guestProjectId, title: 'G', guestSessionId: guestId });
    await orm
      .insert(documents)
      .values({ projectId, schemaVersion: 2, body: makeDocument(), seq: 0 });
  });
  afterAll(async () => {
    await test.dispose();
  });
  beforeEach(() => {
    logs.length = 0;
    waitSeconds = 0;
    next = ok(
      geminiAnswer({
        reply: 'Couleur principale en bleu nuit.',
        commands: [{ type: 'SetColorToken', token: 'primary', hex: '#0B1D3A' }],
      }),
    );
  });

  function call(
    actor: string,
    body: unknown,
    options: { origin?: string; ai?: boolean; project?: string } = {},
  ): Promise<Response> {
    const handlers = copilotHandlers({
      orm: test.database.orm,
      appUrl: APP_URL,
      resolveActor: (request) =>
        Promise.resolve(actors[request.headers.get('x-test-actor') ?? ''] ?? null),
      ai: options.ai === false ? null : { transport, model: 'gemini-test' },
      limiter,
      log: (entry) => logs.push(entry),
    });
    const request = new Request(`${APP_URL}/api/v1/projects/${projectId}/copilot`, {
      method: 'POST',
      headers: {
        'x-test-actor': actor,
        origin: options.origin ?? APP_URL,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    return handlers.ask(request, { params: Promise.resolve({ id: options.project ?? projectId }) });
  }

  it('answers 200 { reply, commands } and leaves the document untouched', async () => {
    const response = await call('owner', { message: 'Mets le primaire en bleu nuit' });
    expect(response.status).toBe(200);
    const body: unknown = await response.json();
    expect(body).toEqual({
      reply: 'Couleur principale en bleu nuit.',
      commands: [
        {
          type: 'SetColorToken',
          token: 'primary',
          hex: '#0B1D3A',
          source: 'user',
          expect: makeDocument().tokens.colors.primary.hex,
        },
      ],
    });
    const [row] = await test.database.orm.select({ seq: documents.seq }).from(documents);
    expect(row?.seq).toBe(0);
  });

  it('logs identifiers and counts, never the message or the reply', async () => {
    await call('owner', { message: 'Mets le primaire en bleu nuit', selectedPageId: 'page-cover' });
    expect(logs).toEqual([
      {
        event: 'copilot_turn',
        projectId,
        calls: 1,
        inputTokens: 1200,
        outputTokens: 80,
        commands: 1,
        rejected: 0,
      },
    ]);
    expect(JSON.stringify(logs)).not.toMatch(/bleu|primaire/u);
  });

  it.each([
    ['no actor', '', 401],
    ['a stranger', 'stranger', 404],
    ['a viewer', 'viewer', 403],
  ])('refuses %s', async (_label, actor, status) => {
    expect((await call(actor, { message: 'x' })).status).toBe(status);
  });

  it('refuses a guest, even on its own project (ADR-025: accounts only)', async () => {
    const response = await call('guest', { message: 'x' }, { project: guestProjectId });
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: 'VERIFIED_ACCOUNT_REQUIRED' });
  });

  it('refuses a foreign Origin and an unknown project', async () => {
    expect((await call('owner', { message: 'x' }, { origin: 'https://evil.test' })).status).toBe(
      403,
    );
    expect((await call('owner', { message: 'x' }, { project: id() })).status).toBe(404);
  });

  it.each([
    ['empty message', { message: '   ' }],
    ['message over 1000 characters', { message: 'x'.repeat(1001) }],
    ['unknown field', { message: 'x', baseSeq: 0 }],
  ])('answers 400 for an %s', async (_label, body) => {
    expect((await call('owner', body)).status).toBe(400);
  });

  it('answers 503 COPILOT_UNAVAILABLE without a key, on quota and on outage', async () => {
    const noKey = await call('owner', { message: 'x' }, { ai: false });
    expect(noKey.status).toBe(503);
    expect(await noKey.json()).toMatchObject({ code: 'COPILOT_UNAVAILABLE' });
    next = err({ code: 'AI_QUOTA', message: 'daily quota reached' });
    const quota = await call('owner', { message: 'Mets le fond en noir' });
    expect(quota.status).toBe(503);
    expect(await quota.json()).toMatchObject({ code: 'COPILOT_UNAVAILABLE' });
    next = err({ code: 'AI_UNAVAILABLE', message: 'down' });
    expect((await call('owner', { message: 'Mets le fond en noir' })).status).toBe(503);
    expect(logs.map((entry) => entry.event)).toEqual([
      'copilot_unavailable',
      'copilot_unavailable',
      'copilot_unavailable',
    ]);
  });

  it('answers 429 RATE_LIMITED with Retry-After past the ceiling, before calling Gemini', async () => {
    waitSeconds = 3600;
    next = err({ code: 'AI_UNAVAILABLE', message: 'must not be called' });
    const response = await call('owner', { message: 'x' });
    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('3600');
    expect(await response.json()).toMatchObject({ code: 'RATE_LIMITED' });
  });
});
