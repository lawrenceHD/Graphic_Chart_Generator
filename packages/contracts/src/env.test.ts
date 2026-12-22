import { describe, expect, it } from 'vitest';
import { Env, loadEnv } from './env.js';

const validSource = {
  DATABASE_URL: 'postgresql://postgres:password@localhost:5432/graphic_chart_dev',
  R2_ACCOUNT_ID: 'development-account',
  R2_ACCESS_KEY_ID: 'development-access-key',
  R2_SECRET_ACCESS_KEY: 'development-secret-key',
  R2_BUCKET: 'development-assets',
  AI_MODEL: 'development-model',
  AI_API_KEY: 'development-ai-key',
  AUTH_SECRET: 'development-auth-secret',
  APP_URL: 'http://localhost:3000',
  TURNSTILE_SECRET: 'development-turnstile-secret',
  TURNSTILE_SITE_KEY: 'development-turnstile-site-key',
};

describe('loadEnv', () => {
  it('validates all required environment variables', () => {
    const result = loadEnv(validSource);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.DATABASE_URL).toBe(validSource.DATABASE_URL);
    }
  });

  it('accepts an optional storage endpoint: an origin, https or http on the local machine', () => {
    const accepted = ['http://localhost:9000', 'http://127.0.0.1:9000', 'https://s3.example.com'];
    for (const R2_ENDPOINT of accepted) {
      const result = loadEnv({ ...validSource, R2_ENDPOINT });
      expect(result.ok && result.value.R2_ENDPOINT).toBe(R2_ENDPOINT);
    }
    const refused = [
      'http://s3.example.com',
      'https://s3.example.com/bucket',
      'https://user:pass@s3.example.com',
      'https://s3.example.com/',
      'https://s3.example.com; script-src *',
      'ftp://localhost:9000',
    ];
    for (const R2_ENDPOINT of refused) {
      expect(loadEnv({ ...validSource, R2_ENDPOINT })).toEqual({
        ok: false,
        error: { invalidVariables: ['R2_ENDPOINT'] },
      });
    }
  });

  it('reports a missing variable by name without exposing values', () => {
    const source = Object.fromEntries(
      Object.entries(validSource).filter(([name]) => name !== 'DATABASE_URL'),
    );
    const result = loadEnv(source);

    expect(result).toEqual({
      ok: false,
      error: { invalidVariables: ['DATABASE_URL'] },
    });
    expect(JSON.stringify(result)).not.toContain('development-secret-key');
  });

  it('reports invalid values by variable name without exposing the value', () => {
    const secretSentinel = 'never-print-this-secret';
    const result = loadEnv({ ...validSource, APP_URL: secretSentinel });

    expect(result).toEqual({
      ok: false,
      error: { invalidVariables: ['APP_URL'] },
    });
    expect(JSON.stringify(result)).not.toContain(secretSentinel);
  });

  it('does not require variables that nothing reads', () => {
    const removed = [
      'AI_PROVIDER',
      'AI_DAILY_BUDGET_EUR',
      'AI_USER_DAILY_TOKENS',
      'EMAIL_API_KEY',
      'EMAIL_FROM',
      'SENTRY_DSN',
      'INTERNAL_PRINT_SECRET',
    ];

    expect(Object.keys(Env.shape).filter((name) => removed.includes(name))).toEqual([]);
    expect(loadEnv(validSource).ok).toBe(true);
  });

  it('rejects an R2 account id that could inject directives into the CSP', () => {
    const result = loadEnv({ ...validSource, R2_ACCOUNT_ID: 'acme; script-src *' });

    expect(result).toEqual({
      ok: false,
      error: { invalidVariables: ['R2_ACCOUNT_ID'] },
    });
  });
});
