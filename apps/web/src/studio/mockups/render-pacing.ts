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
