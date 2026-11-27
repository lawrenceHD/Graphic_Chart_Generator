// Minimal subset of the Figma plugin API used by this plugin, written from the official reference
// (developers.figma.com/docs/plugins/api). Kept local: `@figma/plugin-typings` is not an authorised
// dependency (P-005 §8, decision c pending). Only the members we call are declared.

interface RGB {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

interface FontName {
  readonly family: string;
  readonly style: string;
}

interface SolidPaint {
  readonly type: 'SOLID';
  readonly color: RGB;
}

interface PluginDataHolder {
  setPluginData(key: string, value: string): void;
  /** Empty string when the key is absent. */
  getPluginData(key: string): string;
}

interface PaintStyle extends PluginDataHolder {
  readonly id: string;
  name: string;
  paints: readonly SolidPaint[];
}

interface TextStyle extends PluginDataHolder {
  readonly id: string;
  name: string;
  fontName: FontName;
  fontSize: number;
}

type VariableResolvedDataType = 'BOOLEAN' | 'COLOR' | 'FLOAT' | 'STRING';
type VariableValue = boolean | string | number | RGB;

interface VariableCollection extends PluginDataHolder {
  readonly id: string;
  name: string;
  readonly modes: readonly { readonly modeId: string; readonly name: string }[];
  readonly defaultModeId: string;
}

interface Variable extends PluginDataHolder {
  readonly id: string;
  name: string;
  readonly resolvedType: VariableResolvedDataType;
  readonly variableCollectionId: string;
  setValueForMode(modeId: string, value: VariableValue): void;
}

interface BaseSceneNode extends PluginDataHolder {
  readonly id: string;
  name: string;
  remove(): void;
}

interface FrameNode extends BaseSceneNode {
  readonly type: 'FRAME';
  readonly children: readonly SceneNode[];
  appendChild(child: SceneNode): void;
  resize(width: number, height: number): void;
  x: number;
  y: number;
  layoutMode: 'NONE' | 'HORIZONTAL' | 'VERTICAL';
  layoutWrap: 'NO_WRAP' | 'WRAP';
  primaryAxisSizingMode: 'FIXED' | 'AUTO';
  counterAxisSizingMode: 'FIXED' | 'AUTO';
  itemSpacing: number;
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
  fills: readonly SolidPaint[];
}

interface TextNode extends BaseSceneNode {
  readonly type: 'TEXT';
  characters: string;
  fontName: FontName;
  fontSize: number;
  /** Under `documentAccess: dynamic-page` the `textStyleId` setter is read-only. */
  setTextStyleIdAsync(styleId: string): Promise<void>;
}

interface RectangleNode extends BaseSceneNode {
  readonly type: 'RECTANGLE';
  resize(width: number, height: number): void;
  cornerRadius: number;
  fills: readonly SolidPaint[];
}

type SceneNode = FrameNode | TextNode | RectangleNode;

interface PageNode extends PluginDataHolder {
  readonly id: string;
  readonly type: 'PAGE';
  name: string;
  /** Throws for a page that is not current and not loaded (dynamic-page). */
  readonly children: readonly SceneNode[];
  appendChild(child: SceneNode): void;
  loadAsync(): Promise<void>;
}

interface DocumentNode {
  readonly children: readonly PageNode[];
}

interface VariablesAPI {
  getLocalVariableCollectionsAsync(): Promise<VariableCollection[]>;
  getLocalVariablesAsync(type?: VariableResolvedDataType): Promise<Variable[]>;
  createVariableCollection(name: string): VariableCollection;
  createVariable(
    name: string,
    collection: VariableCollection,
    resolvedType: VariableResolvedDataType,
  ): Variable;
  /** Returns a new paint; the caller assigns it back. */
  setBoundVariableForPaint(paint: SolidPaint, field: 'color', variable: Variable): SolidPaint;
}

interface UIAPI {
  postMessage(message: unknown): void;
  onmessage: ((message: unknown) => void) | undefined;
}

interface ShowUIOptions {
  readonly width?: number;
  readonly height?: number;
  readonly themeColors?: boolean;
}

interface PluginAPI {
  readonly root: DocumentNode;
  readonly variables: VariablesAPI;
  readonly ui: UIAPI;
  getLocalPaintStylesAsync(): Promise<PaintStyle[]>;
  getLocalTextStylesAsync(): Promise<TextStyle[]>;
  createPaintStyle(): PaintStyle;
  createTextStyle(): TextStyle;
  /** Rejects when the font is not available to the user. */
  loadFontAsync(font: FontName): Promise<void>;
  /** Throws when the SVG cannot be parsed. */
  createNodeFromSvg(svg: string): FrameNode;
  createFrame(): FrameNode;
  createText(): TextNode;
  createRectangle(): RectangleNode;
  /** The new page is appended to the document. */
  createPage(): PageNode;
  setCurrentPageAsync(page: PageNode): Promise<void>;
  showUI(html: string, options?: ShowUIOptions): void;
  notify(message: string): void;
  closePlugin(message?: string): void;
}

declare const figma: PluginAPI;
/** Contents of the manifest `ui` file, injected by Figma. */
declare const __html__: string;
