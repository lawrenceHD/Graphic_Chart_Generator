import {
  LandmarkPathSchema,
  LogoMeasuresSchema,
  type LogoMeasures,
  type NormalizedBox,
  type Rasterizer,
  type Rect,
} from '@app/contracts';
import { err, ok, type Result } from '@app/kernel';
import { measureLogo } from '../rules/index.js';
import { measureLogoShape, type LogoShapeMeasure, type ShapeError } from './shape.js';

// The value of the LogoMeasures contract (docs/research/2026-11-22-logo-measures-contract.md) for one logo:
// every field that could not be measured is omitted, never filled, so the document applies its stated
// default and says so.

export type LogoMeasuresError = ShapeError | 'MEASURES_OUT_OF_RANGE';

const MAX_LINES = 6;
const MAX_STROKE = 0.5;
const MAX_RATIO = 50;

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

/** A box in the frame of `outer`, as fractions; rounding on the edge never lets it leave the frame. */
function normalised(inner: Rect, outer: Rect): NormalizedBox {
  const x = clamp((inner.x - outer.x) / outer.width);
  const y = clamp((inner.y - outer.y) / outer.height);
  return {
    x,
    y,
    width: Math.min(1 - x, inner.width / outer.width),
    height: Math.min(1 - y, inner.height / outer.height),
  };
}

/** Contract value from the two measures; `clearSpaceX` is undefined when x is the 0.25 convention. */
export function toLogoMeasures(
  shape: LogoShapeMeasure,
  bbox: Rect,
  clearSpaceX: number | undefined,
): Result<LogoMeasures, LogoMeasuresError> {
  const box = normalised(shape.keyShape.source, bbox);
  // A path the contract cannot hold (too long, characters outside path data) is omitted, not fatal.
  const path = LandmarkPathSchema.safeParse(shape.keyShape.path);
  const clearSpace = clearSpaceX === undefined ? undefined : clearSpaceX / bbox.height;
  const candidate: LogoMeasures = {
    ...(shape.aspect > 0 && shape.aspect <= MAX_RATIO ? { ratio: shape.aspect } : {}),
    nature: shape.nature,
    ...(shape.nature === 'wordmark' && shape.lines >= 1 && shape.lines <= MAX_LINES
      ? { wordmarkLines: shape.lines }
      : {}),
    ...(shape.legibleLetters === undefined ? {} : { legibleLetters: shape.legibleLetters }),
    inkDensity: clamp(shape.density),
    ...(shape.stroke > 0 && shape.stroke <= MAX_STROKE ? { strokeWeight: shape.stroke } : {}),
    ...(clearSpace !== undefined && clearSpace > 0 && clearSpace <= 1 ? { clearSpace } : {}),
    landmark: {
      kind: shape.keyShape.kind,
      // Every primitive is a closed outline; a silhouette may be open (a stroke, an arc of letters).
      closed: shape.keyShape.kind !== 'silhouette',
      ...(box.width > 0 && box.height > 0 ? { box } : {}),
      ...(path.success ? { path: path.data } : {}),
    },
  };
  const parsed = LogoMeasuresSchema.safeParse(candidate);
  return parsed.success ? ok(parsed.data) : err('MEASURES_OUT_OF_RANGE');
}

/** Measures a sanitized SVG logo for the document: R6 measure for the symbol and x, then the shape. */
export async function logoMeasures(
  svg: string,
  rasterizer: Rasterizer,
): Promise<Result<LogoMeasures, LogoMeasuresError>> {
  const measured = await measureLogo(svg, rasterizer);
  if (!measured.ok) return measured;
  const { bbox, symbol, clearSpace } = measured.value;
  const shape = await measureLogoShape(svg, rasterizer, symbol);
  if (!shape.ok) return shape;
  return toLogoMeasures(
    shape.value,
    bbox,
    clearSpace.source === 'element' ? clearSpace.x : undefined,
  );
}
