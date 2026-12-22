import { createGeminiTransport, MAX_COPILOT_MESSAGE, type CopilotDeps } from '@app/ai';
import type { Actor } from '@app/contracts';
import { z } from 'zod';
import { copilotTurn, type CopilotServiceError } from './copilot-service';
import { clientIp, problemResponse, readJson, tooManyRequests } from './http';
import type { Limit, RateLimiter } from './rate-limiter';
import { guardProject, type RouteDeps, type RouteParams } from './route-guard';

// POST /api/v1/projects/:id/copilot (07_AI_COPILOT.md §4, ADR-025). Order: authentication, Origin (SEC-06),
// can('copilot:use') — accounts only, verified e-mail —, body, rate limits, then Gemini. The answer carries
// commands that are NOT applied here: the client runs them through POST /commands (undoable revisions).
// Contract: 200 { reply, commands } · 503 COPILOT_UNAVAILABLE (no key, quota, outage) · 429 RATE_LIMITED.

const CopilotBody = z
  .object({
    message: z.string().trim().min(1).max(MAX_COPILOT_MESSAGE),
    selectedPageId: z.string().min(1).max(200).optional(),
  })
  .strict();

/** Free tier first (ADR-027): 20 Gemini requests a day per model on the free tier (measured 2026-11-20). */
export const COPILOT_PER_PROJECT_DAY: Limit = { max: 20, windowMs: 86_400_000 };
export const COPILOT_PER_ACTOR_MINUTE: Limit = { max: 6, windowMs: 60_000 };

/** What is written to the log: identifiers, counts and codes, never the message or the reply (§7). */
export type CopilotLogEntry =
  | {
      readonly event: 'copilot_turn';
      readonly projectId: string;
      readonly calls: number;
      readonly inputTokens: number;
      readonly outputTokens: number;
      readonly commands: number;
      readonly rejected: number;
    }
  | { readonly event: 'copilot_unavailable'; readonly projectId: string; readonly reason: string };

export interface CopilotRouteDeps extends RouteDeps {
  /** Null when no Gemini key is configured: the route answers 503 and the client keeps its own parser. */
  readonly ai: CopilotDeps | null;
  readonly limiter: RateLimiter;
  readonly log: (entry: CopilotLogEntry) => void;
}

const STATUS: Readonly<Record<CopilotServiceError['code'], number>> = {
  PROJECT_NOT_FOUND: 404,
  DOCUMENT_NOT_READY: 409,
  CORRUPTED_DOCUMENT: 500,
  COPILOT_UNAVAILABLE: 503,
};

function identity(actor: Actor): string {
  switch (actor.kind) {
    case 'user':
      return `user:${actor.userId}`;
    case 'guest':
      return `guest:${actor.guestSessionId}`;
    case 'share':
      return `share:${actor.projectId}`;
    case 'system':
      return 'system';
  }
}

export function copilotHandlers(deps: CopilotRouteDeps) {
  return {
    async ask(request: Request, context: { params: RouteParams }): Promise<Response> {
      const guard = await guardProject(deps, request, context.params, 'copilot:use');
      if (!guard.ok) return guard.error;
      const { actor, params } = guard.value;
      const body = await readJson(request, CopilotBody);
      if (!body.ok) return body.error;
      if (deps.ai === null) {
        deps.log({
          event: 'copilot_unavailable',
          projectId: params.id,
          reason: 'AI_NOT_CONFIGURED',
        });
        return problemResponse(request, 503, 'COPILOT_UNAVAILABLE', 'copilot not configured');
      }
      const wait = await deps.limiter.hit([
        { key: `copilot-project:${params.id}`, limit: COPILOT_PER_PROJECT_DAY },
        { key: `copilot-actor:${identity(actor)}`, limit: COPILOT_PER_ACTOR_MINUTE },
        {
          key: `copilot-ip:${clientIp(request, deps.trustedProxyHops) ?? 'unknown'}`,
          limit: COPILOT_PER_PROJECT_DAY,
        },
      ]);
      if (wait > 0) return tooManyRequests(request, wait);
      const turn = await copilotTurn(deps.orm, deps.ai, {
        projectId: params.id,
        message: body.value.message,
        ...(body.value.selectedPageId === undefined
          ? {}
          : { selectedPageId: body.value.selectedPageId }),
      });
      if (!turn.ok) {
        const { error } = turn;
        if (error.code === 'COPILOT_UNAVAILABLE') {
          deps.log({ event: 'copilot_unavailable', projectId: params.id, reason: error.reason });
        }
        const code = error.code === 'PROJECT_NOT_FOUND' ? 'NOT_FOUND' : error.code;
        return problemResponse(request, STATUS[error.code], code, 'copilot turn refused');
      }
      deps.log({
        event: 'copilot_turn',
        projectId: params.id,
        calls: turn.value.usage.calls,
        inputTokens: turn.value.usage.inputTokens,
        outputTokens: turn.value.usage.outputTokens,
        commands: turn.value.commands.length,
        rejected: turn.value.rejected,
      });
      return Response.json({ reply: turn.value.reply, commands: turn.value.commands });
    },
  };
}

/** Gemini for the copilot, or null when AI_API_KEY / AI_MODEL hold the placeholders of .env.example. */
export function copilotAi(
  env: { readonly AI_API_KEY: string; readonly AI_MODEL: string },
  fetcher: (url: string, init: RequestInit) => Promise<Response>,
): CopilotDeps | null {
  const placeholder = /^(replace-me|development)/u;
  if (placeholder.test(env.AI_API_KEY) || placeholder.test(env.AI_MODEL)) return null;
  return {
    model: env.AI_MODEL,
    // A chat turn waits for its answer: shorter than the 30 s of a background analysis, one retry at most.
    transport: createGeminiTransport({
      apiKey: env.AI_API_KEY,
      fetch: fetcher,
      sleep: (ms) =>
        new Promise<void>((resolve) => {
          setTimeout(resolve, Math.min(ms, 4_000));
        }),
      generateTimeoutMs: 20_000,
      retries: 1,
    }),
  };
}
