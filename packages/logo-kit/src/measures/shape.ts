import {
  densityClass,
  ratioClass,
  type DensityClass,
  type Rasterizer,
  type RatioClass,
  type Rect,
} from '@app/contracts';
import { err, ok, type Result } from '@app/kernel';
import { sanitizeSvgTree } from '@app/svg-engine';
import { coverageMask, type RgbaRaster } from '../mono/index.js';
import { keyShapeOf, mostSingular, type KeyShapeOutline } from './key-shape.js';
import { holdsLetters, natureOf, type LogoNature } from './nature.js';
import { labelPieces, type Piece } from './pieces.js';
import { medianStroke } from './stroke.js';

// Inputs of charte-signature §2 read on the logo: A (aspect), K (nature), D (ink density), T (median stroke),
// S (key shape). The thresholds are the specification's starting values, checked on the corpus logos.

const RESOLUTION = 1024;
/** Same floor as rules/measure.ts: dots and specks never decide the nature nor the key shape. */
const MIN_AREA = 0.004;

export type ShapeError = 'INVALID_SVG' | 'RENDER_FAILED' | 'EMPTY_LOGO';

export interface KeyShape extends KeyShapeOutline {
  /** Box of the piece it comes from, in the logo's user units. */
  readonly source: Rect;
}

export interface LogoShapeMeasure {
  /** Width over height of the inked box. */
  readonly aspect: number;
  readonly aspectClass: RatioClass;
  readonly nature: LogoNature;
  /** Lines of a wordmark; 0 for a lockup or an emblem. */
  readonly lines: number;
  /** The repeated mark holds legible letters; undefined when it cannot be told. */
  readonly legibleLetters: boolean | undefined;
  /** Inked share of the inked box. */
  readonly density: number;
  readonly densityClass: DensityClass;
  /** Median stroke width over the logo height. */
  readonly stroke: number;
  readonly keyShape: KeyShape;
}

const centre = (piece: Piece): readonly [number, number] => [
  (piece.left + piece.right) / 2,
  (piece.top + piece.bottom) / 2,
];

/**
 * Measures a logo rendered as `raster`, which shows the user-unit box `frame`. `symbol` is the symbol box of
 * a lockup (LogoMeasure.symbol): its presence makes the logo a lockup and the key shape is taken from it.
 */
export function measureShapeOfRaster(
  raster: RgbaRaster,
  frame: Rect,
  symbol?: Rect,
): Result<LogoShapeMeasure, ShapeError> {
  const { width, height } = raster;
  const mask = coverageMask(raster);
  const { labels, pieces } = labelPieces(mask, width, height);
  const ink = pieces.reduce((sum, piece) => sum + piece.area, 0);
  if (ink === 0) return err('EMPTY_LOGO');
  let [left, top, right, bottom] = [width, height, 0, 0];
  for (const piece of pieces) {
    left = Math.min(left, piece.left);
    top = Math.min(top, piece.top);
    right = Math.max(right, piece.right);
    bottom = Math.max(bottom, piece.bottom);
  }
  const [inkWidth, inkHeight] = [right - left, bottom - top];
  const [sx, sy] = [frame.width / width, frame.height / height];
  const significant = pieces.filter((piece) => piece.area >= ink * MIN_AREA);

  // The key shape of a lockup comes from its symbol: the pieces whose centre lies in the symbol box.
  const inSymbol =
    symbol === undefined
      ? significant
      : significant.filter((piece) => {
          const [x, y] = centre(piece);
          const [ux, uy] = [frame.x + x * sx, frame.y + y * sy];
          return (
            ux >= symbol.x &&
            ux <= symbol.x + symbol.width &&
            uy >= symbol.y &&
            uy <= symbol.y + symbol.height
          );
        });
  const { nature, lines, symbol: found } = natureOf(significant, symbol !== undefined);
  const symbolPieces = found ?? (inSymbol.length > 0 ? inSymbol : significant);
  const chosen = mostSingular(symbolPieces);
  if (chosen === undefined) return err('EMPTY_LOGO');
  const outline = keyShapeOf({ labels, pieces }, width, chosen);

  const aspect = (inkWidth * sx) / (inkHeight * sy);
  const density = ink / (inkWidth * inkHeight);
  // The pattern repeats the symbol (or the whole mark): a wordmark is letters by definition.
  const legibleLetters =
    nature === 'wordmark'
      ? true
      : holdsLetters(
          nature === 'lockup' ? symbolPieces : significant,
          outline.kind !== 'silhouette',
        );
  return ok({
    aspect,
    aspectClass: ratioClass(aspect),
    nature,
    lines,
    legibleLetters,
    density,
    densityClass: densityClass(density),
    stroke: medianStroke(mask, width, height) / inkHeight,
    keyShape: {
      ...outline,
      source: {
        x: frame.x + chosen.left * sx,
        y: frame.y + chosen.top * sy,
        width: (chosen.right - chosen.left) * sx,
        height: (chosen.bottom - chosen.top) * sy,
      },
    },
  });
}

/** Measures a sanitized SVG logo, rendered through the injected rasterizer on its viewBox. */
export async function measureLogoShape(
  svg: string,
  rasterizer: Rasterizer,
  symbol?: Rect,
): Promise<Result<LogoShapeMeasure, ShapeError>> {
  const tree = sanitizeSvgTree(new TextEncoder().encode(svg));
  if (!tree.ok) return err('INVALID_SVG');
  const box = (tree.value.root.attributes.get('viewBox') ?? '')
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  const [x = 0, y = 0, width = 0, height = 0] = box;
  if (box.length !== 4 || !box.every(Number.isFinite) || !(width > 0 && height > 0))
    return err('INVALID_SVG');
  const raster = await rasterizer.rasterize(svg, RESOLUTION);
  if (!raster.ok) return err('RENDER_FAILED');
  return measureShapeOfRaster(raster.value, { x, y, width, height }, symbol);
}
