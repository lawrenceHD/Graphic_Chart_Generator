import type { Charter, CharterColor } from './charter.js';
import type { SyncApi, SyncLog } from './core.js';
import { keyOf, upsert } from './core.js';

export type TextRole = 'display' | 'text';

export interface LoadedTextStyle {
  readonly style: TextStyle;
  readonly font: FontName;
}

/** Variables by name (`color/primary`, `color/primary-scale/500`, `logo/min-size`). */
export type VariableMap = ReadonlyMap<string, Variable>;

const FALLBACK_FAMILY = 'Inter';
const TEXT_ROLES: readonly {
  readonly role: TextRole;
  readonly styles: readonly string[];
  readonly size: number;
}[] = [
  { role: 'display', styles: ['Bold', 'Regular'], size: 48 },
  { role: 'text', styles: ['Regular'], size: 16 },
];

/** Roles first, then the primary scale, under the names the variables and styles share. */
export const colorEntries = (
  charter: Charter,
): readonly { name: string; color: CharterColor }[] => [
  ...charter.colors.map((color) => ({ name: color.key, color })),
  ...charter.scale.map((color) => ({ name: `primary-scale/${color.key}`, color })),
];

export async function syncVariables(
  api: SyncApi,
  charter: Charter,
  log: SyncLog,
): Promise<VariableMap> {
  const title = `Charta — ${charter.name}`;
  const collections = await api.variables.getLocalVariableCollectionsAsync();
  const collection = upsert(
    collections,
    keyOf(charter, 'collection'),
    () => api.variables.createVariableCollection(title),
    log,
  );
  collection.name = title;
  const existing = (await api.variables.getLocalVariablesAsync()).filter(
    (variable) => variable.variableCollectionId === collection.id,
  );
  const variables = new Map<string, Variable>();
  const put = (name: string, type: VariableResolvedDataType, value: VariableValue): void => {
    const variable = upsert(
      existing,
      keyOf(charter, `var/${name}`),
      () => api.variables.createVariable(name, collection, type),
      log,
    );
    variable.name = name;
    variable.setValueForMode(collection.defaultModeId, value);
    variables.set(name, variable);
  };
  for (const entry of colorEntries(charter)) put(`color/${entry.name}`, 'COLOR', entry.color.rgb);
  const { clearSpace, minSizePx } = charter.logo;
  if (clearSpace !== null) put('logo/clear-space', 'FLOAT', clearSpace);
  if (minSizePx !== null) put('logo/min-size', 'FLOAT', minSizePx);
  return variables;
}

/** A solid paint bound to the colour variable, so editing the variable recolours every use. */
export function boundPaint(
  api: SyncApi,
  variables: VariableMap,
  name: string,
  rgb: RGB,
): SolidPaint {
  const variable = variables.get(`color/${name}`);
  const paint: SolidPaint = { type: 'SOLID', color: rgb };
  return variable === undefined
    ? paint
    : api.variables.setBoundVariableForPaint(paint, 'color', variable);
}

export async function syncPaintStyles(
  api: SyncApi,
  charter: Charter,
  variables: VariableMap,
  log: SyncLog,
): Promise<void> {
  const styles = await api.getLocalPaintStylesAsync();
  for (const entry of colorEntries(charter)) {
    const style = upsert(
      styles,
      keyOf(charter, `paint/${entry.name}`),
      () => api.createPaintStyle(),
      log,
    );
    style.name = `${charter.name}/${entry.name}`;
    style.paints = [boundPaint(api, variables, entry.name, entry.color.rgb)];
  }
}

async function firstLoadable(
  api: SyncApi,
  family: string,
  styles: readonly string[],
): Promise<FontName | null> {
  for (const style of styles) {
    const font = { family, style };
    // A rejection means the designer does not have this font: try the next style, then Inter.
    const loaded = await api.loadFontAsync(font).then(
      () => true,
      () => false,
    );
    if (loaded) return font;
  }
  return null;
}

export async function syncTextStyles(
  api: SyncApi,
  charter: Charter,
  log: SyncLog,
): Promise<ReadonlyMap<TextRole, LoadedTextStyle>> {
  const styles = await api.getLocalTextStylesAsync();
  const loaded = new Map<TextRole, LoadedTextStyle>();
  for (const { role, styles: wanted, size } of TEXT_ROLES) {
    const family = charter.fonts[role];
    let font = await firstLoadable(api, family, wanted);
    if (font === null) {
      log.warn({ code: 'FONT_FALLBACK', detail: family });
      font = await firstLoadable(api, FALLBACK_FAMILY, wanted);
    }
    if (font === null) throw new Error(`Neither ${family} nor ${FALLBACK_FAMILY} could be loaded`);
    const style = upsert(styles, keyOf(charter, `text/${role}`), () => api.createTextStyle(), log);
    style.name = `${charter.name}/${role}`;
    style.fontName = font;
    style.fontSize = size;
    loaded.set(role, { style, font });
  }
  return loaded;
}
