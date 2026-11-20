import { existsSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createGeminiTransport, type GeminiTransport } from '../../gemini/transport.js';
import { runCopilot } from '../copilot.js';
import { EVAL_CASES, EVAL_DOCUMENT, INJECTION_CASES } from './cases.js';
import { loadRecordings, RECORDINGS_URL } from './recordings.js';

// Records Gemini's answers for the golden set. Off by default (no network in CI): run once with
// COPILOT_RECORD=1, AI_API_KEY and AI_MODEL set. Resumable: cases already recorded are kept, the file is
// written after every case, and calls are spaced to stay under the free tier's per-minute limit.
const key = process.env.AI_API_KEY ?? '';
const model = process.env.AI_MODEL ?? '';
const enabled = process.env.COPILOT_RECORD === '1' && key !== '' && model !== '';
const SPACING_MS = 13_000;

describe.runIf(enabled)('record the copilot golden set', () => {
  it('records every case', { timeout: 1_800_000 }, async () => {
    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        setTimeout(resolve, ms);
      });
    const live = createGeminiTransport({
      apiKey: key,
      fetch: (url, init) => fetch(url, init),
      sleep,
      retries: 0,
    });
    const cases: Record<string, unknown[]> = existsSync(RECORDINGS_URL)
      ? { ...loadRecordings().cases }
      : {};
    const save = () => {
      const file = { model, recordedAt: new Date().toISOString(), source: 'gemini', cases };
      writeFileSync(RECORDINGS_URL, `${JSON.stringify(file, null, 2)}\n`);
    };
    const failed: string[] = [];
    for (const item of [...EVAL_CASES, ...INJECTION_CASES]) {
      if (cases[item.id] !== undefined) continue;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const payloads: unknown[] = [];
        const recording: GeminiTransport = async (name, method, body) => {
          const answer = await live(name, method, body);
          if (answer.ok) payloads.push(answer.value);
          return answer;
        };
        const result = await runCopilot(
          { transport: recording, model },
          {
            message: item.message,
            document: EVAL_DOCUMENT,
            ...(item.selectedPageId === undefined ? {} : { selectedPageId: item.selectedPageId }),
          },
        );
        if (result.ok) {
          // A message refused before any call has nothing to record: the replay needs no payload.
          if (payloads.length > 0) cases[item.id] = payloads;
          save();
          await sleep(payloads.length > 0 ? SPACING_MS : 0);
          break;
        }
        if (attempt === 2) failed.push(`${item.id} ${result.error.code}`);
        await sleep(65_000);
      }
    }
    expect(failed).toEqual([]);
  });
});
