import type { SyncApi } from '../core.js';

// In-memory stand-in for the parts of the Figma API the sync uses. It records state like Figma does
// (a created page joins the document, a node lives in one parent) so tests assert on outcomes.
let counter = 0;
const nextId = (prefix: string): string => {
  counter += 1;
  return `${prefix}:${String(counter)}`;
};

class Data implements PluginDataHolder {
  readonly #data = new Map<string, string>();
  setPluginData(key: string, value: string): void {
    this.#data.set(key, value);
  }
  getPluginData(key: string): string {
    return this.#data.get(key) ?? '';
  }
}

class FakeNode extends Data {
  readonly id = nextId('node');
  name = '';
  parent: Container | null = null;
  width = 100;
  height = 100;
  fills: readonly SolidPaint[] = [];
  remove(): void {
    this.parent?.detach(this);
    this.parent = null;
  }
  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }
}

class Container extends FakeNode {
  #children: SceneNode[] = [];
  get children(): readonly SceneNode[] {
    return this.#children;
  }
  appendChild(child: SceneNode): void {
    if (child instanceof FakeNode) {
      child.remove();
      child.parent = this;
    }
    this.#children.push(child);
  }
  detach(child: FakeNode): void {
    this.#children = this.#children.filter((node) => node.id !== child.id);
  }
}

export class FakeFrame extends Container implements FrameNode {
  readonly type = 'FRAME';
  x = 0;
  y = 0;
  layoutMode: FrameNode['layoutMode'] = 'NONE';
  layoutWrap: FrameNode['layoutWrap'] = 'NO_WRAP';
  primaryAxisSizingMode: FrameNode['primaryAxisSizingMode'] = 'FIXED';
  counterAxisSizingMode: FrameNode['counterAxisSizingMode'] = 'FIXED';
  itemSpacing = 0;
  paddingTop = 0;
  paddingRight = 0;
  paddingBottom = 0;
  paddingLeft = 0;
  constructor(readonly svg: string | null = null) {
    super();
  }
}

export class FakePage extends Container implements PageNode {
  readonly type = 'PAGE';
  loaded = false;
  override get children(): readonly SceneNode[] {
    if (!this.loaded) throw new Error('page not loaded');
    return super.children;
  }
  loadAsync(): Promise<void> {
    this.loaded = true;
    return Promise.resolve();
  }
}

export class FakeText extends FakeNode implements TextNode {
  readonly type = 'TEXT';
  characters = '';
  fontName: FontName = { family: 'Inter', style: 'Regular' };
  fontSize = 12;
  textStyleId = '';
  setTextStyleIdAsync(styleId: string): Promise<void> {
    this.textStyleId = styleId;
    return Promise.resolve();
  }
}

class FakeRectangle extends FakeNode implements RectangleNode {
  readonly type = 'RECTANGLE';
  cornerRadius = 0;
}

class FakePaintStyle extends Data implements PaintStyle {
  readonly id = nextId('paint');
  name = '';
  paints: readonly SolidPaint[] = [];
}

class FakeTextStyle extends Data implements TextStyle {
  readonly id = nextId('text');
  name = '';
  fontName: FontName = { family: 'Inter', style: 'Regular' };
  fontSize = 12;
}

class FakeCollection extends Data implements VariableCollection {
  readonly id = nextId('collection');
  readonly defaultModeId = nextId('mode');
  readonly modes = [{ modeId: this.defaultModeId, name: 'Mode 1' }];
  constructor(public name: string) {
    super();
  }
}

export class FakeVariable extends Data implements Variable {
  readonly id = nextId('variable');
  readonly values = new Map<string, VariableValue>();
  constructor(
    public name: string,
    readonly variableCollectionId: string,
    readonly resolvedType: VariableResolvedDataType,
  ) {
    super();
  }
  setValueForMode(modeId: string, value: VariableValue): void {
    this.values.set(modeId, value);
  }
}

/** A paint bound to a variable keeps a trace of the binding for assertions. */
export interface BoundPaint extends SolidPaint {
  readonly boundTo: string;
}

export function isBoundPaint(paint: SolidPaint | undefined): paint is BoundPaint {
  return paint !== undefined && 'boundTo' in paint;
}

export interface FakeFigma extends SyncApi {
  readonly root: { readonly children: FakePage[] };
  readonly paintStyles: FakePaintStyle[];
  readonly textStyles: FakeTextStyle[];
  readonly collections: FakeCollection[];
  readonly allVariables: FakeVariable[];
  readonly missingFonts: Set<string>;
  readonly invalidSvg: Set<string>;
  /** Message of the error thrown for an SVG listed in `invalidSvg`. */
  svgError: string;
}

export function fakeFigma(): FakeFigma {
  const pages: FakePage[] = [new FakePage()];
  const paintStyles: FakePaintStyle[] = [];
  const textStyles: FakeTextStyle[] = [];
  const collections: FakeCollection[] = [];
  const allVariables: FakeVariable[] = [];
  const missingFonts = new Set<string>();
  const invalidSvg = new Set<string>();
  const track = <T>(list: T[], item: T): T => {
    list.push(item);
    return item;
  };
  const api: FakeFigma = {
    root: { children: pages },
    paintStyles,
    textStyles,
    collections,
    allVariables,
    missingFonts,
    invalidSvg,
    svgError: 'invalid svg',
    variables: {
      getLocalVariableCollectionsAsync: () => Promise.resolve([...collections]),
      getLocalVariablesAsync: (type) =>
        Promise.resolve(allVariables.filter((v) => type === undefined || v.resolvedType === type)),
      createVariableCollection: (name) => track(collections, new FakeCollection(name)),
      createVariable: (name, collection, type) =>
        track(allVariables, new FakeVariable(name, collection.id, type)),
      setBoundVariableForPaint: (paint, _field, variable) => ({ ...paint, boundTo: variable.id }),
    },
    getLocalPaintStylesAsync: () => Promise.resolve([...paintStyles]),
    getLocalTextStylesAsync: () => Promise.resolve([...textStyles]),
    createPaintStyle: () => track(paintStyles, new FakePaintStyle()),
    createTextStyle: () => track(textStyles, new FakeTextStyle()),
    loadFontAsync: (font) =>
      missingFonts.has(font.family)
        ? Promise.reject(new Error(`font ${font.family} unavailable`))
        : Promise.resolve(),
    createNodeFromSvg: (svg) => {
      if (invalidSvg.has(svg)) throw new Error(api.svgError);
      return new FakeFrame(svg);
    },
    createFrame: () => new FakeFrame(),
    createText: () => new FakeText(),
    createRectangle: () => new FakeRectangle(),
    createPage: () => track(pages, new FakePage()),
  };
  return api;
}

/** Every node under a container, depth first. */
export function descendants(node: { readonly children: readonly SceneNode[] }): SceneNode[] {
  return node.children.flatMap((child) =>
    child.type === 'FRAME' ? [child, ...descendants(child)] : [child],
  );
}
