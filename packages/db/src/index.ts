import type { Env } from '@app/contracts';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool, type PoolClient } from 'pg';
import * as schema from './schema/index.js';

export * from './schema/index.js';
export * from './events.js';

// A health check must answer "degraded" quickly instead of hanging on an unreachable host.
const CONNECTION_TIMEOUT_MS = 3_000;

export type PoolErrorHandler = (error: Error) => void;

export interface DatabaseOptions {
  readonly connectionTimeoutMs?: number;
}

type ConnectCallback = (
  error: Error | undefined,
  client: PoolClient | undefined,
  done: (release?: unknown) => void,
) => void;

/**
 * pg measures the connection timeout with a timer of this process. When the event loop is blocked longer than
 * that (a cold start that compiles or loads a route), the timer fires first although the server answered: the
 * first request of the process then failed. A timeout noticed late says nothing about the server: ask once more.
 */
class ResilientPool extends Pool {
  readonly #timeoutMs: number;

  constructor(connectionString: string, timeoutMs: number) {
    super({ connectionString, connectionTimeoutMillis: timeoutMs });
    this.#timeoutMs = timeoutMs;
  }

  override connect(): Promise<PoolClient>;
  override connect(callback: ConnectCallback): void;
  override connect(callback?: ConnectCallback): Promise<PoolClient> | undefined {
    const client = this.#connect();
    if (callback === undefined) return client;
    client.then(
      (ready) => {
        callback(undefined, ready, (release) => {
          ready.release(release instanceof Error || release === true ? release : undefined);
        });
      },
      (error: unknown) => {
        callback(error instanceof Error ? error : new Error(String(error)), undefined, () => {
          // nothing was borrowed
        });
      },
    );
    return undefined;
  }

  async #connect(): Promise<PoolClient> {
    const start = Date.now();
    try {
      return await super.connect();
    } catch (error) {
      const late = Date.now() - start > this.#timeoutMs * 1.5;
      if (!late || !(error instanceof Error) || !/timeout/iu.test(error.message)) throw error;
      return super.connect();
    }
  }
}

// The handler is mandatory: an idle client losing its connection (database restart, network cut) emits
// 'error' on the pool, and an unhandled 'error' event terminates the Node process.
export function createDatabase(
  configuration: Pick<Env, 'DATABASE_URL'>,
  onPoolError: PoolErrorHandler,
  options: DatabaseOptions = {},
) {
  const pool = new ResilientPool(
    configuration.DATABASE_URL,
    options.connectionTimeoutMs ?? CONNECTION_TIMEOUT_MS,
  );
  pool.on('error', onPoolError);

  return {
    orm: drizzle(pool, { schema }),
    pool,
  };
}

// Query operators from the same drizzle-orm instance as the schema: a second copy in a consumer
// (pnpm peer variants) would make column types incompatible.
export { and, desc, eq, inArray, isNotNull, isNull, lte, sql } from 'drizzle-orm';
