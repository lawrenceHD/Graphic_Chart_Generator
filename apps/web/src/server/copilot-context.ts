import { getDatabase } from '../lib/database';
import { getRuntimeEnv } from '../lib/runtime-env';
import { appLogger } from '../logger';
import { getTrustedProxyHops, resolveActor } from './context';
import { copilotAi, copilotHandlers } from './copilot-routes';
import { createRateLimiter } from './rate-limiter';

// Built on first use, never at import time: `next build` must not need the runtime environment.
let routes: ReturnType<typeof copilotHandlers> | undefined;

export function getCopilotHandlers(): ReturnType<typeof copilotHandlers> {
  if (routes !== undefined) return routes;
  const env = getRuntimeEnv();
  const orm = getDatabase().orm;
  routes = copilotHandlers({
    orm,
    appUrl: env.APP_URL,
    resolveActor,
    trustedProxyHops: getTrustedProxyHops(),
    ai: copilotAi(env, (url, init) => fetch(url, init)),
    limiter: createRateLimiter(orm, () => new Date()),
    log: (entry) => {
      if (entry.event === 'copilot_turn') appLogger().info(entry);
      else appLogger().warn(entry);
    },
  });
  return routes;
}
