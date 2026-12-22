import { afterEach, describe, expect, it } from 'vitest';
import { createDatabase } from './index.js';
import { integrationDatabaseUrl } from './testing.js';

const url = integrationDatabaseUrl();

// Busy-waits: the event loop cannot run timers or sockets meanwhile, as when Next.js compiles a route.
function blockEventLoop(milliseconds: number): void {
  const end = Date.now() + milliseconds;
  while (Date.now() < end) {
    // blocked on purpose
  }
}

describe.skipIf(url === '')('pool connection timeout on a blocked event loop', () => {
  const pools: { end: () => Promise<void> }[] = [];
  afterEach(async () => {
    await Promise.all(pools.splice(0).map((pool) => pool.end()));
  });

  it('answers the first query although the loop was blocked longer than the connection timeout', async () => {
    const database = createDatabase({ DATABASE_URL: url }, () => undefined, {
      connectionTimeoutMs: 1_000,
    });
    pools.push(database.pool);

    const pending = database.pool.query('select 1 as one');
    blockEventLoop(1_800); // the pool timer is now overdue although the socket may well be connected
    const result = await pending;

    expect(result.rows).toEqual([{ one: 1 }]);
  });

  it('still fails when the database is really unreachable', async () => {
    const database = createDatabase(
      { DATABASE_URL: 'postgresql://user:secret@127.0.0.1:1/none' },
      () => undefined,
      { connectionTimeoutMs: 200 },
    );
    pools.push(database.pool);

    await expect(database.pool.query('select 1')).rejects.toThrow();
  });
});
