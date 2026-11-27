import type { Charter } from './charter.js';
import type { SyncApi, SyncLog } from './core.js';
import { keyOf, upsert } from './core.js';
import type { Labels } from './labels.js';
import type { LoadedTextStyle, TextRole, VariableMap } from './styles.js';
import { boundPaint, colorEntries } from './styles.js';

export interface SheetContext {
  readonly variables: VariableMap;
  readonly text: ReadonlyMap<TextRole, LoadedTextStyle>;
  readonly labels: Labels;
}

interface Sheet {
  readonly api: SyncApi;
  readonly charter: Charter;
  readonly context: SheetContext;
  readonly log: SyncLog;
}

// A4 landscape at 96 dpi, the page format of the Charta studio sheets.
const SHEET_WIDTH = 1123;
const SHEET_HEIGHT = 794;
const SHEET_GAP = 120;
const SWATCH = { width: 160, height: 120 };
const WHITE: RGB = { r: 1, g: 1, b: 1 };
const MAX_DETAIL = 200;

function autoLayout(frame: FrameNode, direction: 'HORIZONTAL' | 'VERTICAL', gap: number): void {
  frame.layoutMode = direction;
  frame.primaryAxisSizingMode = 'AUTO';
  frame.counterAxisSizingMode = 'AUTO';
  frame.itemSpacing = gap;
  frame.fills = [];
}

async function text(sheet: Sheet, characters: string, role: TextRole): Promise<TextNode> {
  const loaded = sheet.context.text.get(role);
  if (loaded === undefined) throw new Error(`Text style ${role} was not synchronised`);
  const node = sheet.api.createText();
  node.fontName = loaded.font;
  node.characters = characters;
  await node.setTextStyleIdAsync(loaded.style.id);
  return node;
}

function logoNode(sheet: Sheet): FrameNode | null {
  const svg = sheet.charter.logo.svg;
  if (svg === null) {
    sheet.log.warn({ code: 'LOGO_MISSING', detail: '' });
    return null;
  }
  try {
    const node = sheet.api.createNodeFromSvg(svg);
    node.name = sheet.context.labels.logo;
    return node;
  } catch (error) {
    // Figma's parser refused the file: the rest of the charter is still worth writing, and the
    // designer sees the parser's reason.
    const detail = error instanceof Error ? error.message.slice(0, MAX_DETAIL) : '';
    sheet.log.warn({ code: 'LOGO_INVALID', detail });
    return null;
  }
}

async function cover(sheet: Sheet, frame: FrameNode): Promise<void> {
  const logo = logoNode(sheet);
  if (logo !== null) frame.appendChild(logo);
  frame.appendChild(await text(sheet, sheet.charter.name, 'display'));
  frame.appendChild(await text(sheet, sheet.context.labels.subtitle, 'text'));
}

async function logo(sheet: Sheet, frame: FrameNode): Promise<void> {
  const { labels } = sheet.context;
  const { clearSpace, minSizePx } = sheet.charter.logo;
  frame.appendChild(await text(sheet, labels.logo, 'display'));
  const node = logoNode(sheet);
  frame.appendChild(node ?? (await text(sheet, labels.noLogo, 'text')));
  if (clearSpace !== null)
    frame.appendChild(await text(sheet, labels.clearSpace(clearSpace), 'text'));
  if (minSizePx !== null) frame.appendChild(await text(sheet, labels.minSize(minSizePx), 'text'));
}

async function swatchRow(
  sheet: Sheet,
  entries: ReturnType<typeof colorEntries>,
): Promise<FrameNode> {
  const row = sheet.api.createFrame();
  autoLayout(row, 'HORIZONTAL', 24);
  row.layoutWrap = 'WRAP';
  for (const { name, color } of entries) {
    const card = sheet.api.createFrame();
    autoLayout(card, 'VERTICAL', 8);
    card.name = name;
    const swatch = sheet.api.createRectangle();
    swatch.resize(SWATCH.width, SWATCH.height);
    swatch.cornerRadius = 8;
    swatch.fills = [boundPaint(sheet.api, sheet.context.variables, name, color.rgb)];
    card.appendChild(swatch);
    card.appendChild(await text(sheet, name, 'text'));
    card.appendChild(await text(sheet, color.hex, 'text'));
    row.appendChild(card);
  }
  return row;
}

async function palette(sheet: Sheet, frame: FrameNode): Promise<void> {
  const { labels } = sheet.context;
  const entries = colorEntries(sheet.charter);
  const roles = entries.filter((entry) => !entry.name.startsWith('primary-scale/'));
  const scale = entries.filter((entry) => entry.name.startsWith('primary-scale/'));
  frame.appendChild(await text(sheet, labels.colours, 'display'));
  frame.appendChild(await swatchRow(sheet, roles));
  if (scale.length === 0) return;
  frame.appendChild(await text(sheet, labels.scale, 'text'));
  frame.appendChild(await swatchRow(sheet, scale));
}

async function typography(sheet: Sheet, frame: FrameNode): Promise<void> {
  const { labels } = sheet.context;
  const { fonts } = sheet.charter;
  frame.appendChild(await text(sheet, labels.typography, 'display'));
  frame.appendChild(await text(sheet, `${labels.display} — ${fonts.display}`, 'text'));
  frame.appendChild(await text(sheet, labels.sample, 'display'));
  frame.appendChild(await text(sheet, `${labels.text} — ${fonts.text}`, 'text'));
  frame.appendChild(await text(sheet, labels.paragraph, 'text'));
}

const SHEETS: readonly {
  readonly id: string;
  readonly title: (labels: Labels) => string;
  readonly build: (sheet: Sheet, frame: FrameNode) => Promise<void>;
}[] = [
  { id: 'cover', title: (labels) => labels.subtitle, build: cover },
  { id: 'logo', title: (labels) => labels.logo, build: logo },
  { id: 'palette', title: (labels) => labels.colours, build: palette },
  { id: 'typography', title: (labels) => labels.typography, build: typography },
];

const isFrame = (node: SceneNode): node is FrameNode => node.type === 'FRAME';

/** The "Charta — <brand>" page, with one auto-layout frame per charter page, rebuilt on each run. */
export async function syncSheets(
  api: SyncApi,
  charter: Charter,
  context: SheetContext,
  log: SyncLog,
): Promise<PageNode> {
  const page = upsert(api.root.children, keyOf(charter, 'page'), () => api.createPage(), log);
  page.name = `Charta — ${charter.name}`;
  // dynamic-page: the children of a page that is not current are only readable once loaded.
  await page.loadAsync();
  const sheet: Sheet = { api, charter, context, log };
  for (const [index, spec] of SHEETS.entries()) {
    const frames = page.children.filter(isFrame);
    const frame = upsert(
      frames,
      keyOf(charter, `frame/${spec.id}`),
      () => {
        const made = api.createFrame();
        page.appendChild(made);
        return made;
      },
      log,
    );
    for (const child of [...frame.children]) child.remove();
    frame.name = `${charter.name} — ${spec.title(context.labels)}`;
    frame.resize(SHEET_WIDTH, SHEET_HEIGHT);
    frame.layoutMode = 'VERTICAL';
    frame.primaryAxisSizingMode = 'AUTO';
    frame.counterAxisSizingMode = 'FIXED';
    frame.itemSpacing = 32;
    frame.paddingTop = frame.paddingRight = frame.paddingBottom = frame.paddingLeft = 64;
    const background = context.variables.has('color/neutral-light') ? 'neutral-light' : '';
    const backgroundColor = charter.colors.find((color) => color.key === background)?.rgb ?? WHITE;
    frame.fills = [boundPaint(api, context.variables, background, backgroundColor)];
    frame.x = index * (SHEET_WIDTH + SHEET_GAP);
    frame.y = 0;
    await spec.build(sheet, frame);
  }
  return page;
}
