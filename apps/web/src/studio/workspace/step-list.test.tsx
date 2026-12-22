// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { frMessages, renderFr } from '../intl-test-utils';
import type { Timeline } from '../timeline';
import { StepList } from './copilot-panel';
import type { JournalEntry } from './use-studio';

const done = { state: 'done' } as const;
const timelineWith = (warnings: readonly string[]): Timeline => ({
  steps: [done, done, done, done],
  seq: 3,
  warnings,
});

function show(warnings: readonly string[]): void {
  renderFr(<StepList timeline={timelineWith(warnings)} journal={[]} onRetry={() => undefined} />);
}

afterEach(cleanup);

describe('StepList notice in the studio', () => {
  it('says the guideline uses the standard plan when the research was unavailable', () => {
    show(['RESEARCH_UNAVAILABLE']);
    expect(screen.getByRole('status').textContent).toBe(frMessages.analysis.notice.standard);
  });

  it('says the research was partial for other warnings', () => {
    show(['RESEARCH_FAILED_SOME']);
    expect(screen.getByRole('status').textContent).toBe(frMessages.analysis.notice.partial);
  });

  it.each([[[]], [['DOCUMENT_KEPT']], [['RESEARCH_RECORDING_FAILED']]])(
    'shows nothing for %j',
    (warnings) => {
      show(warnings);
      expect(screen.queryByRole('status')).toBeNull();
    },
  );

  it('keeps the step list', () => {
    show(['RESEARCH_UNAVAILABLE']);
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
  });
});

const stepAt = (id: number, step: 1 | 2 | 3 | 4, at: number): JournalEntry => ({
  id,
  at,
  event: { type: 'analysis.step', data: { step, state: 'done' } },
});

function showJournal(journal: readonly JournalEntry[]): void {
  renderFr(<StepList timeline={timelineWith([])} journal={journal} onRetry={() => undefined} />);
}

describe('StepList timings', () => {
  it('shows the time of each step when they really arrived apart', () => {
    showJournal([stepAt(1, 1, 1200), stepAt(2, 2, 3400), stepAt(3, 3, 6900)]);
    expect(screen.getByText('6.9 s')).toBeTruthy();
  });

  it('shows no timing for a replayed history (all events at once after a reload)', () => {
    showJournal([stepAt(1, 1, 6900), stepAt(2, 2, 6900), stepAt(3, 3, 6901)]);
    expect(screen.queryByText(/\d s$/)).toBeNull();
  });
});
