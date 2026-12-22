// @vitest-environment jsdom
import { act, cleanup, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { demoFor } from '../../demo';
import { listExamples } from '../../example-source';
import { stubIntersection, stubMedia } from '../../home/motion/test-media';
import { LOCALES, STORY, movingUnderReduce, readCss, renderStory } from '../nav/story-test-env';
import { ProofDashboard } from './proof-dashboard';
import { STEP_IDS, proofData } from './proof-data';

let restore = (): void => undefined;
afterEach(() => {
  cleanup();
  restore();
});

const first = listExamples()[0];
if (first === undefined) throw new Error('no example brand');

describe('ProofDashboard', () => {
  it.each(LOCALES)('prints the values computed on the example brand, in %s', (locale) => {
    restore = stubMedia({ reduce: true, wide: true, fine: false });
    stubIntersection(false);
    const { container } = renderStory(locale, <ProofDashboard />);
    const copy = STORY[locale].homeStory.proof;
    expect(container.querySelector('section#preuve')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
      copy.title.replace('{brand}', first.name),
    );
    const data = proofData(first, demoFor(first.id).view, demoFor(first.id).document);
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(data.pairs.length + 1);
    for (const pair of data.pairs) expect(table.textContent).toContain(pair.ratio);
    expect(container.textContent).toContain(copy.table.cta);
    expect(screen.getByRole('link', { name: copy.table.cta }).getAttribute('href')).toBe('/start');
  });

  it('shows the final state before the board is in view, even under reduced motion', () => {
    restore = stubMedia({ reduce: true, wide: true, fine: false });
    stubIntersection(false);
    const { container } = renderStory('fr', <ProofDashboard />);
    const steps = container.querySelectorAll('.pd-step-card');
    expect(steps).toHaveLength(STEP_IDS.length);
    for (const step of steps) expect(step.classList.contains('pd-done')).toBe(true);
    expect(container.querySelector('[aria-current="step"]')).toBeNull();
    expect(steps[STEP_IDS.length - 1]?.classList.contains('pd-lift')).toBe(true);
  });

  it('still replays the steps under reduced motion (a sequence, not a movement)', async () => {
    restore = stubMedia({ reduce: true, wide: true, fine: false });
    stubIntersection(true);
    const { container } = renderStory('fr', <ProofDashboard />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.querySelector('[aria-current="step"]')).not.toBeNull();
  });

  it('fills the avatar with the brand logo (initials only when no logo file exists)', () => {
    restore = stubMedia({ reduce: true, wide: true, fine: false });
    stubIntersection(false);
    const { container } = renderStory('fr', <ProofDashboard />);
    const avatar = container.querySelector('.pd-avatar');
    const source = avatar?.querySelector('img')?.getAttribute('src');
    expect(source ?? avatar?.textContent).toMatch(/^(\/|data:|\p{Lu}{1,2}$)/u);
  });

  it('replays the analysis once in view when motion is allowed', async () => {
    restore = stubMedia({ reduce: false, wide: true, fine: false });
    stubIntersection(true);
    const { container } = renderStory('en', <ProofDashboard />);
    await act(async () => {
      await Promise.resolve();
    });
    const running = container.querySelector('[aria-current="step"]');
    expect(running?.textContent).toContain(STORY.en.homeStory.proof.steps.read);
  });

  it('stops the breathing shape and the spinner under reduced motion', () => {
    expect(movingUnderReduce(readCss(import.meta.url, './proof-dashboard.css'))).toEqual([]);
  });
});
