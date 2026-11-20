import { CommandSchema, type Command } from '@app/document';
import { z } from 'zod';
import type { Fetcher } from '../upload';

// Browser side of POST /api/v1/projects/:id/copilot: a request the local reader did not understand goes to
// the server copilot, which answers with a sentence and typed commands (the same Command schema as the
// inspector). The answer is validated here; the studio then runs the commands one by one through its own
// undoable, journalled run().
export interface CopilotRequest {
  readonly message: string;
  readonly selectedPageId?: string;
}

export type CopilotAnswer =
  | { readonly kind: 'answer'; readonly reply: string; readonly commands: readonly Command[] }
  /** 503, or no answer at all (offline): the studio falls back to the local reader. */
  | { readonly kind: 'unavailable' }
  | { readonly kind: 'rate-limited' }
  /** 401 or 403: the copilot is reserved to verified accounts (ADR-025, copilot:use). */
  | { readonly kind: 'account-required' }
  | { readonly kind: 'invalid' }
  | { readonly kind: 'error' };

const Request = z.object({
  message: z.string().trim().min(1).max(1000),
  selectedPageId: z.string().min(1).optional(),
});

const Answer = z.object({ reply: z.string(), commands: z.array(CommandSchema) });

export async function askCopilot(
  fetcher: Fetcher,
  projectId: string,
  request: CopilotRequest,
): Promise<CopilotAnswer> {
  const body = Request.safeParse(request);
  if (!body.success) return { kind: 'invalid' };
  let response: Response;
  try {
    response = await fetcher(`/api/v1/projects/${encodeURIComponent(projectId)}/copilot`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body.data),
    });
  } catch (error) {
    // fetch rejects only when no answer came back (offline, DNS).
    if (error instanceof TypeError) return { kind: 'unavailable' };
    throw error;
  }
  if (response.status === 503) return { kind: 'unavailable' };
  if (response.status === 429) return { kind: 'rate-limited' };
  if (response.status === 401 || response.status === 403) return { kind: 'account-required' };
  if (!response.ok) return { kind: 'error' };
  const parsed = Answer.safeParse(await response.json().catch(() => null));
  return parsed.success ? { kind: 'answer', ...parsed.data } : { kind: 'invalid' };
}
