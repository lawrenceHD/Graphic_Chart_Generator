'use client';

import { contrastRatio } from '../../../brand/color';
import { isLightMark, logoColours, type BrandView } from '../../workspace/brand-view';
import { LogoImage, logoOn } from '../sheet';
import { motifCells, type MotifField, type MotifKind } from './motif';

export const fieldColor = (view: BrandView, field: MotifField): string =>
  field === 'primary'
    ? view.colors.primary
    : field === 'accent'
      ? view.colors.accent
      : field === 'light'
        ? view.colors.neutralLight
        : view.colors.neutralDark;

/** The logo version that reads on a field (a flat of the brand), reversed on dark, colour on light. */
export const markOn = (view: BrandView, background: string): string =>
  contrastRatio(background, view.colors.primary) < 1.3
    ? logoOn(view, background, false)
    : logoOn(view, background, true);

/** Under this ratio a colour of the logo melts into the ground. */
const LOST = 1.3;

/** A white mark holds on a ground from this ratio (a mark, not body text). */
const REVERSED = 2.2;
const WHITE = '#FFFFFF';

/** True when the version set on this ground keeps all of its parts: one-colour, or no colour lost. */
export const readsOn = (view: BrandView, ground: string): boolean => {
  if (markOn(view, ground) !== view.logo.color) return true;
  if (isLightMark(view)) return contrastRatio(WHITE, ground) >= REVERSED;
  return [view.colors.primary, ...logoColours(view)].every(
    (hex) => contrastRatio(hex, ground) >= LOST,
  );
};

/** The ground wanted for the logo, else the first plain one where a version of it reads. */
export const groundFor = (view: BrandView, wanted: string): string =>
  [wanted, view.colors.neutralLight, '#FFFFFF', view.colors.neutralDark].find((ground) =>
    readsOn(view, ground),
  ) ?? view.colors.neutralLight;

/** Where the logo file itself is at home: the light neutral, or a dark flat of the brand for a white logo. */
export const homeOf = (view: BrandView): string => {
  if (!isLightMark(view)) return view.colors.neutralLight;
  const flats = [view.colors.primary, view.colors.neutralDark];
  return flats.find((ground) => contrastRatio(WHITE, ground) >= REVERSED) ?? '#000000';
};

/**
 * The mark as a pattern, edge to edge: a grid of flat cells, no gap, no frame, the logo set straight on
 * each flat (never in a plate), always upright. Drawn from the logo, so every brand gets its own.
 */
export function MotifGrid({
  view,
  kind,
  cols,
  rows,
}: {
  readonly view: BrandView;
  readonly kind: MotifKind;
  readonly cols: number;
  readonly rows: number;
}) {
  const cells = motifCells({ cols, rows, seed: view.name, kind });
  return (
    <div
      className="grid size-full"
      style={{
        gridTemplateColumns: `repeat(${String(cols)}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${String(rows)}, minmax(0, 1fr))`,
      }}
    >
      {cells.map((cell) => {
        const flat = fieldColor(view, cell.field);
        const background = cell.mark ? groundFor(view, flat) : flat;
        return (
          <div
            key={`${String(cell.col)}-${String(cell.row)}`}
            className="grid place-items-center overflow-hidden"
            style={{ background }}
            {...(cell.mark ? { 'data-ground': background } : {})}
          >
            {cell.mark ? (
              <LogoImage src={markOn(view, background)} className="h-[56%] w-[56%]" />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
