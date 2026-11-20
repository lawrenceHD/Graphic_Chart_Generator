/**
 * Failures the studio absorbs on purpose (a font that does not load, a mask that is missing) still have to
 * leave a trace: `reportError` is the browser's own channel (console, `window.onerror`, any monitoring
 * hooked to it) and `no-console` stays on. The caller keeps its fallback value.
 */
export function noteFailure(scope: string, cause: unknown): void {
  const error = new Error(`studio: ${scope} failed`, { cause });
  if (typeof globalThis.reportError === 'function') globalThis.reportError(error);
}

/** A `.catch` handler that reports the failure, then resolves to `fallback`. */
export function fallbackOn<T>(scope: string, fallback: T): (cause: unknown) => T {
  return (cause) => {
    noteFailure(scope, cause);
    return fallback;
  };
}
