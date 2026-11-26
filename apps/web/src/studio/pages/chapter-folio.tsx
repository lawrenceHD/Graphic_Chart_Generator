'use client';

import type { Landmark } from '@app/contracts';
import { inkOn } from '../../brand/color';
import type { BrandView } from '../workspace/brand-view';
import type { FramePaint } from './frames';
import { LandmarkShape } from './signature';
import { u } from './units';

// Folio `chapter.page` (spec §3.5): inside the landmark of the logo when the signature says it is a
// closed primitive, bare otherwise. Tabular figures, never a monospace face.

/** The landmark that holds the folio, or null when the folio stays bare. */
export function folioHolder(view: BrandView): Landmark | null {
  const signature = view.signature;
  if (signature === undefined || !signature.numbering.inLandmark) return null;
  return signature.landmark.kind === 'silhouette' ? null : signature.landmark;
}

export function ChapterFolio({
  view,
  paint,
  folio,
}: {
  readonly view: BrandView;
  readonly paint: FramePaint;
  readonly folio: string;
}) {
  const holder = folioHolder(view);
  if (holder === null)
    return (
      <span className="tabular shrink-0" data-folio={folio}>
        {folio}
      </span>
    );
  return (
    <span
      className="tabular relative inline-flex shrink-0 items-center justify-center"
      data-folio={folio}
      style={{ width: u(2.6), height: u(2.6), color: inkOn(paint.tab) }}
    >
      <LandmarkShape
        landmark={holder}
        color={paint.tab}
        className="absolute inset-0 h-full w-full"
      />
      <span className="relative">{folio}</span>
    </span>
  );
}
