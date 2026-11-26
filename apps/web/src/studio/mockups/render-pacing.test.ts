import { describe, expect, it } from 'vitest';
import { createRenderQueue, onceVisible, type VisibilityObserver } from './render-pacing';

// The studio froze the browser for 20 to 36 s at a time: every mockup stage of every page rendered at
// mount, chained in microtasks, each copy of the WebGL picture blocking the main thread (profile of
// 2026-11-22: 29 renders, 95 s in drawImage of the WebGL canvas). These tests bound that cost.

function gate() {
  const waiting: (() => void)[] = [];
  return {
    pause: () =>
      new Promise<void>((resolve) => {
        waiting.push(resolve);
      }),
    release: async () => {
      // Let the chain reach its next pause, release it, let the released job settle.
      for (let i = 0; i < 5; i += 1) await Promise.resolve();
      waiting.shift()?.();
      for (let i = 0; i < 5; i += 1) await Promise.resolve();
    },
  };
}

describe('createRenderQueue — one WebGL render at a time, the page breathing between them', () => {
  it('runs each render after its own pause, never two in the same turn', async () => {
    const turn = gate();
    const run = createRenderQueue(turn.pause);
    const done: number[] = [];
    const all = [1, 2, 3].map((n) => run(() => done.push(n)));

    await turn.release();
    expect(done).toEqual([1]);
    await turn.release();
    expect(done).toEqual([1, 2]);
    await turn.release();
    await Promise.all(all);
    expect(done).toEqual([1, 2, 3]);
  });

  it('keeps going after a failed render, whose own caller sees the failure', async () => {
    const run = createRenderQueue(() => Promise.resolve());
    const failed = run(() => {
      throw new Error('webgl2');
    });
    const next = run(() => 'drawn');

    await expect(failed).rejects.toThrow('webgl2');
    await expect(next).resolves.toBe('drawn');
  });
});

/** Blocks the thread like a drawImage of a WebGL canvas waiting on the GPU. */
function busy(ms: number) {
  const end = performance.now() + ms;
  while (performance.now() < end) {
    // spin
  }
}

/** How long a timer queued before the renders waits: the page's longest freeze. */
async function freezeOf(
  schedule: (job: () => void) => Promise<unknown>,
  jobs: number,
  cost: number,
) {
  const queued = performance.now();
  let waited = -1;
  setTimeout(() => {
    waited = performance.now() - queued;
  }, 0);
  await Promise.all(
    Array.from({ length: jobs }, () =>
      schedule(() => {
        busy(cost);
      }),
    ),
  );
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
  return waited;
}

describe('the freeze, measured — 10 renders of 30 ms', () => {
  it('the former microtask chain held the thread for every render in a row (the cause)', async () => {
    // The code before the fix: `queue = queue.then(job).catch(...)`, no macrotask between two renders.
    let chain: Promise<void> = Promise.resolve();
    const former = (job: () => void) => {
      const run = chain.then(job);
      chain = run.catch(() => undefined);
      return run;
    };
    expect(await freezeOf(former, 10, 30)).toBeGreaterThanOrEqual(10 * 30 - 5);
  });

  it('the paced queue lets the page answer after each render', async () => {
    const run = createRenderQueue(
      () =>
        new Promise<void>((resolve) => {
          setTimeout(resolve, 0);
        }),
    );
    expect(await freezeOf(run, 10, 30)).toBeLessThan(2 * 30);
  });
});

function fakeObservers() {
  const live: { notify: (seen: boolean) => void; disconnected: boolean }[] = [];
  const factory = (callback: (entries: readonly { isIntersecting: boolean }[]) => void) => {
    const entry = {
      notify: (seen: boolean) => {
        if (!entry.disconnected) callback([{ isIntersecting: seen }]);
      },
      disconnected: false,
    };
    live.push(entry);
    const observer: VisibilityObserver = {
      observe: () => undefined,
      disconnect: () => {
        entry.disconnected = true;
      },
    };
    return observer;
  };
  return { live, factory };
}

describe('onceVisible — a stage renders only once it comes near the view', () => {
  it('starts no render for the stages of pages off screen', () => {
    const { live, factory } = fakeObservers();
    let started = 0;
    // 29 stages in the studio (the profiled chart), 3 on the page in view.
    for (let i = 0; i < 29; i += 1) onceVisible({}, () => (started += 1), factory);
    live.slice(0, 3).forEach((entry) => {
      entry.notify(true);
    });
    live.slice(3).forEach((entry) => {
      entry.notify(false);
    });

    expect(started).toBe(3);
  });

  it('starts once, then stops watching; the cleanup stops a stage never seen', () => {
    const { live, factory } = fakeObservers();
    let started = 0;
    onceVisible({}, () => (started += 1), factory);
    const watch = onceVisible({}, () => (started += 1), factory);
    const [first, second] = live;
    first?.notify(true);
    first?.notify(true);
    watch.stop();
    second?.notify(true);

    expect(started).toBe(1);
    expect(first?.disconnected).toBe(true);
    expect(second?.disconnected).toBe(true);
    expect(watch.now()).toBeUndefined();
    expect(started).toBe(1);
  });

  it('starts a stage never seen when printing, and only once', () => {
    const { live, factory } = fakeObservers();
    let started = 0;
    const watch = onceVisible({}, () => (started += 1), factory);

    expect(watch.now()).toBe(1);
    expect(watch.now()).toBe(1);
    live[0]?.notify(true);
    expect(started).toBe(1);
    expect(live[0]?.disconnected).toBe(true);
  });

  it('starts at once where the browser has no observer', () => {
    let started = 0;
    onceVisible({}, () => (started += 1), undefined);

    expect(started).toBe(1);
  });
});
