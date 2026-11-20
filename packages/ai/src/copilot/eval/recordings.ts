import { readFileSync } from 'node:fs';
import { ok } from '@app/kernel';
import { z } from 'zod';
import type { AiError, GeminiTransport } from '../../gemini/transport.js';
import type { Result } from '@app/kernel';

// Gemini answers of the golden set, read from disk: untrusted until Zod says otherwise.
export const RecordingsSchema = z.object({
  model: z.string().min(1),
  recordedAt: z.string().min(1),
  source: z.enum(['gemini', 'hand-written']),
  cases: z.record(z.string(), z.array(z.unknown()).min(1).max(2)),
});
export type Recordings = z.infer<typeof RecordingsSchema>;

export const RECORDINGS_URL = new URL('./recordings.json', import.meta.url);

export function loadRecordings(): Recordings {
  return RecordingsSchema.parse(JSON.parse(readFileSync(RECORDINGS_URL, 'utf8')));
}

// A hand-written fixture stores only the model's JSON answer; it is wrapped as Gemini would send it.
const HandWritten = z.object({ answer: z.unknown() });

function asGeminiPayload(entry: unknown): unknown {
  const hand = HandWritten.safeParse(entry);
  if (!hand.success) return entry;
  return {
    candidates: [{ content: { parts: [{ text: JSON.stringify(hand.data.answer) }] } }],
    usageMetadata: { promptTokenCount: 1500, candidatesTokenCount: 90 },
  };
}

/** Transport answering, call after call, the payloads recorded for one case. */
export function replayTransport(payloads: readonly unknown[]): {
  transport: GeminiTransport;
  bodies: unknown[];
} {
  const bodies: unknown[] = [];
  let index = 0;
  const transport: GeminiTransport = (_model, _method, body) => {
    bodies.push(body);
    const payload = payloads[Math.min(index, payloads.length - 1)];
    index += 1;
    const answer: Result<unknown, AiError> = ok(asGeminiPayload(payload));
    return Promise.resolve(answer);
  };
  return { transport, bodies };
}
