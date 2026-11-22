import type { Charter } from './charter.js';
import type { SyncWarning } from './protocol.js';

/** Plugin-data key that marks what Charta created, so a second run updates instead of duplicating. */
export const CHARTA_KEY = 'charta:id';

export type SyncApi = Pick<
  PluginAPI,
  | 'root'
  | 'variables'
  | 'getLocalPaintStylesAsync'
  | 'getLocalTextStylesAsync'
  | 'createPaintStyle'
  | 'createTextStyle'
  | 'loadFontAsync'
  | 'createNodeFromSvg'
  | 'createFrame'
  | 'createText'
  | 'createRectangle'
  | 'createPage'
>;

/** Counts and warnings gathered while one charter is written into the file. */
export class SyncLog {
  created = 0;
  updated = 0;
  readonly #warnings: SyncWarning[] = [];

  warn(warning: SyncWarning): void {
    const known = this.#warnings.some(
      (item) => item.code === warning.code && item.detail === warning.detail,
    );
    if (!known) this.#warnings.push(warning);
  }

  get warnings(): readonly SyncWarning[] {
    return this.#warnings;
  }
}

/** `<brand slug>:<local id>`: two brands in the same file never overwrite each other. */
export const keyOf = (charter: Charter, local: string): string => `${charter.slug}:${local}`;

/** Finds the item Charta marked with `id`, or creates and marks a new one. */
export function upsert<T extends PluginDataHolder>(
  items: readonly T[],
  id: string,
  create: () => T,
  log: SyncLog,
): T {
  const found = items.find((item) => item.getPluginData(CHARTA_KEY) === id);
  if (found !== undefined) {
    log.updated += 1;
    return found;
  }
  const made = create();
  made.setPluginData(CHARTA_KEY, id);
  log.created += 1;
  return made;
}
