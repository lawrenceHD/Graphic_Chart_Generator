import { afterEach, describe, expect, it, vi } from 'vitest';
import { fallbackOn, noteFailure } from './soft-failure';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('soft failures — absorbed on purpose, never silently', () => {
  it('reports the failure with its scope and its cause, then yields the fallback', async () => {
    const report = vi.fn();
    vi.stubGlobal('reportError', report);
    const cause = new Error('network down');

    const value = await Promise.reject(cause).catch(fallbackOn('mask load', null));

    expect(value).toBeNull();
    expect(report).toHaveBeenCalledTimes(1);
    const reported: unknown = report.mock.calls[0]?.[0];
    expect(reported).toBeInstanceOf(Error);
    expect(reported instanceof Error && reported.message).toBe('studio: mask load failed');
    expect(reported instanceof Error && reported.cause).toBe(cause);
  });

  it('does not report anything when the promise resolves', async () => {
    const report = vi.fn();
    vi.stubGlobal('reportError', report);
    await expect(Promise.resolve('ok').catch(fallbackOn('mask load', null))).resolves.toBe('ok');
    expect(report).not.toHaveBeenCalled();
  });

  it('stays safe where reportError does not exist', () => {
    vi.stubGlobal('reportError', undefined);
    expect(() => {
      noteFailure('fonts', new Error('x'));
    }).not.toThrow();
  });
});
