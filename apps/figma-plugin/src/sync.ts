import type { Charter } from './charter.js';
import type { SyncApi } from './core.js';
import { SyncLog } from './core.js';
import { labelsFor } from './labels.js';
import type { Locale, SyncReport } from './protocol.js';
import { syncSheets } from './sheets.js';
import { syncPaintStyles, syncTextStyles, syncVariables } from './styles.js';

export { CHARTA_KEY } from './core.js';
export type { SyncApi } from './core.js';

export interface SyncOutcome extends SyncReport {
  readonly page: PageNode;
}

/** Writes the charter into the open Figma file: variables, styles, then one sheet per page. */
export async function syncCharter(
  api: SyncApi,
  charter: Charter,
  locale: Locale,
): Promise<SyncOutcome> {
  const log = new SyncLog();
  const variables = await syncVariables(api, charter, log);
  await syncPaintStyles(api, charter, variables, log);
  const text = await syncTextStyles(api, charter, log);
  const page = await syncSheets(api, charter, { variables, text, labels: labelsFor(locale) }, log);
  return { created: log.created, updated: log.updated, warnings: log.warnings, page };
}
