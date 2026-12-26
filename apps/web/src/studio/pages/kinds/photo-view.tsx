'use client';

import type { ReactNode } from 'react';
import type { Photo, Rect } from './photo-library';

// A crop of a scene photograph as an SVG: the crop is a viewBox, so the picture fills its block at any size,
// a logo is placed in the pixels of the photograph, and the grading is a filter that prints.

/** Largest rectangle of an aspect inside `bounds`, centred on `focus` as far as the bounds allow. */
export function frameAround(bounds: Rect, focus: Rect, aspect: number): Rect {
  const width = Math.min(bounds.width, bounds.height * aspect);
  const height = width / aspect;
  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
  const at = (start: number, size: number, from: number, length: number, side: number) =>
    clamp(start + size / 2 - side / 2, from, from + length - side);
  return {
    x: at(focus.x, focus.width, bounds.x, bounds.width, width),
    y: at(focus.y, focus.height, bounds.y, bounds.height, height),
    width,
    height,
  };
}

export function PhotoView({
  photo,
  frame = photo.crop,
  label,
  filter,
  children,
}: {
  readonly photo: Photo;
  readonly frame?: Rect;
  /** Alternative text; the empty string for a repeat of a picture already described. */
  readonly label: string;
  /** Id of an SVG filter of the page. */
  readonly filter?: string | undefined;
  readonly children?: ReactNode;
}) {
  return (
    <svg
      viewBox={[frame.x, frame.y, frame.width, frame.height].map(String).join(' ')}
      preserveAspectRatio="xMidYMid slice"
      className="block size-full"
      {...(label === '' ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
    >
      <image
        href={photo.file ?? `/scenes/${photo.scene}/base.webp`}
        width={photo.image.width}
        height={photo.image.height}
        {...(filter === undefined ? {} : { filter: `url(#${filter})` })}
      />
      {children}
    </svg>
  );
}
