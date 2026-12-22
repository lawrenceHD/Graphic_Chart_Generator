import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The startup hook (src/instrumentation.ts) is what stops Next.js when the environment is invalid: it throws
// from register(). It is exercised directly, with a controlled process.env, so that the test never depends on
// a `next dev` child process or on another dev server already running on the machine.
const validEnvironment: Record<string, string> = {
  DATABASE_URL: 'postgresql://postgres:local@localhost:5432/graphic_chart_dev',
  R2_ACCOUNT_ID: 'local',
  R2_ACCESS_KEY_ID: 'local',
  R2_SECRET_ACCESS_KEY: 'local',
  R2_BUCKET: 'local',
  AI_MODEL: 'local',
  AI_API_KEY: 'local',
  AUTH_SECRET: 'local',
  APP_URL: 'http://localhost:3001',
  TURNSTILE_SECRET: 'local',
  TURNSTILE_SITE_KEY: 'local',
};

async function startup(overrides: Record<string, string | undefined>): Promise<void> {
  vi.resetModules();
  vi.unstubAllEnvs();
  for (const [name, value] of Object.entries({ ...validEnvironment, ...overrides })) {
    vi.stubEnv(name, value); // undefined removes the variable
  }
  const { register } = await import('../instrumentation');
  register();
}

describe('application startup', () => {
  const saved = { ...process.env };

  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    process.env = { ...saved };
  });

  it('starts when the environment is valid', async () => {
    await expect(startup({})).resolves.toBeUndefined();
  });

  it.each([
    ['empty', ''],
    ['absent', undefined],
  ])('refuses to start, naming DATABASE_URL, when it is %s', async (_label, value) => {
    await expect(startup({ DATABASE_URL: value })).rejects.toThrow(
      'Invalid environment variables: DATABASE_URL',
    );
  });

  it('never prints the value of a secret in the startup error', async () => {
    const secret = 'sentinel-secret-value';
    const failure = await startup({ DATABASE_URL: undefined, AUTH_SECRET: secret }).catch(
      (error: unknown) => error,
    );

    expect(failure).toBeInstanceOf(Error);
    expect(String(failure)).not.toContain(secret);
  });
});
