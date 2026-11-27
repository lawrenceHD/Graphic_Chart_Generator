// Pacing of the mockup renders. Copying a WebGL picture onto a stage's canvas blocks the main thread for
// as long as the GPU (or SwiftShader) takes to finish it; the studio holds a stage per mockup of every
// page. Rendered all at mount and chained in microtasks, they froze the page for 20 to 36 s at a time.
// So: a stage renders once it comes near the view, one render at a time, the page breathing in between.

/** Runs jobs one at a time, each after its own pause (a macrotask: input, scroll and paint get through). */
export function createRenderQueue(pause: () => Promise<void>) {
  let tail: Promise<void> = Promise.resolve();
  return function run<T>(job: () => T): Promise<T> {
    const result = tail.then(pause).then(job);
    // The chain only waits for this job to end: its own failure goes to its caller through `result`.
    tail = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  };
}

export interface VisibilityObserver<N = unknown> {
  observe(node: N): void;
  disconnect(): void;
}

export type VisibilityCallback = (entries: readonly { readonly isIntersecting: boolean }[]) => void;

/** Builds the observer (an IntersectionObserver in the browser). */
export type ObserverFactory<N> = (callback: VisibilityCallback) => VisibilityObserver<N>;

export interface Watch<R> {
  /** Stops watching (unmount): `start` will not be called any more. */
  stop(): void;
  /**
   * Starts now if not started yet (printing needs every stage, seen or not) and returns what `start`
   * returned; `undefined` once stopped before starting.
   */
  now(): R | undefined;
}

/**
 * Calls `start` once, the first time `node` comes near the view (or on `now()`), then stops watching.
 * Without an observer (an old browser, a test) it starts at once.
 */
export function onceVisible<N, R>(
  node: N,
  start: () => R,
  observe: ObserverFactory<N> | undefined,
): Watch<R> {
  let started: { readonly value: R } | undefined;
  let stopped = false;
  let observer: VisibilityObserver<N> | undefined;
  const begin = (): R | undefined => {
    if (started !== undefined) return started.value;
    if (stopped) return undefined;
    observer?.disconnect();
    started = { value: start() };
    return started.value;
  };
  if (observe === undefined) begin();
  else {
    observer = observe((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) begin();
    });
    observer.observe(node);
  }
  return {
    stop: () => {
      stopped = true;
      observer?.disconnect();
    },
    now: begin,
  };
}

/** A promise and the function that resolves it (a stage tells the print it has committed its picture). */
export function deferred(): { readonly promise: Promise<void>; readonly resolve: () => void } {
  let resolve = (): void => undefined;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

/** The wait ran past its deadline (a scene or a logo that never loads). */
export class DeadlineExceeded extends Error {
  constructor(readonly ms: number) {
    super(`not ready after ${String(ms)} ms`);
    this.name = 'DeadlineExceeded';
  }
}

/** `work`, or a `DeadlineExceeded` rejection once `ms` have passed. */
export function withDeadline<T>(work: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new DeadlineExceeded(ms));
    }, ms);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}

/** Runs `task` unless a previous run is still going: then `undefined`, nothing started. */
export function exclusive<T>(task: () => Promise<T>): () => Promise<T> | undefined {
  let busy = false;
  return () => {
    if (busy) return undefined;
    busy = true;
    return task().finally(() => {
      busy = false;
    });
  };
}

/**
 * Settles every entry, each once, including the entries added while the first ones settle (a stage
 * mounted after the click), with a pause between two rounds so pending mounts get committed.
 */
export async function settleEvery<E>(
  entries: () => Iterable<E>,
  settle: (entry: E) => Promise<void>,
  pause: () => Promise<void>,
): Promise<void> {
  const done = new Set<E>();
  for (;;) {
    await pause();
    const fresh = [...entries()].filter((entry) => !done.has(entry));
    if (fresh.length === 0) return;
    for (const entry of fresh) done.add(entry);
    await Promise.all(fresh.map(settle));
  }
}

/** The nearest ancestor that scrolls (the studio's drafting canvas), or null for the viewport. */
export function scrollRootOf<N>(
  node: N,
  parentOf: (node: N) => N | null,
  scrolls: (node: N) => boolean,
): N | null {
  for (let parent = parentOf(node); parent !== null; parent = parentOf(parent)) {
    if (scrolls(parent)) return parent;
  }
  return null;
}
